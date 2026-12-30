// Puts every lever together: brackets, the Social Security rate and cap, the corporate rate, spending, and interest.
// The method is in docs/combining.md. No page code and no file loading in here.
// Money is in billions of dollars, fiscal years.
import { RATES } from "./engine.js";
import { STATUSES, estimateBrackets, fitCurves, samePosition, withLowEnd } from "./brackets.js";
import { HIGH_PAY, REMOVE_CAP, scaleCap } from "./cap-cbo.js";
import { CURRENT_RATE, scaleCbo } from "./corporate-cbo.js";
import { interestSaved } from "./interest.js";
import { SOCIAL_SECURITY_RATE, estimatePayroll } from "./payroll.js";

export const MAX_PAYROLL_POINTS = 4;
export const CHECKED_PAYROLL_POINTS = 2; // the largest increase CBO's tests cover. Above it, our number is a rough picture.
export const RESULT_YEARS = [2028, 2036]; // the balance year, and the last year of CBO's projections
export const TODAY_PAYROLL = SOCIAL_SECURITY_RATE * 100; // percent, employers and employees together

const sum = (byYear) => Object.values(byYear).reduce((t, v) => t + v, 0);
const spread = (middle, all) => ({ middle, from: Math.min(...all), to: Math.max(...all) });

// The average rate on a next dollar of ordinary income, before and after, for one year.
// Each person counts by their ordinary income, or once each if weight is "returns".
export function averageNextDollarRate(inputs, fit, singleStarts, brackets, year, weight = "income") {
  let people = 0, before = 0, after = 0;
  for (const status of STATUSES) {
    const today = fit.starts[status];
    const mine = brackets.map((b) => ({ rate: b.rate, start: samePosition(b.start, singleStarts, today) }));
    const cuts = [...new Set([...today, ...mine.map((b) => b.start)])].sort((p, q) => p - q);
    cuts.forEach((lo, i) => {
      const j = today.findLastIndex((s) => s <= lo), oldRate = RATES[j];
      const slice = fit.curves[status][j](lo, cuts[i + 1] ?? Infinity);
      const growth = inputs.cboCalendarYear.incomeInBracket[oldRate][year] / inputs.irs2023.incomeAtRate[oldRate];
      if (!Number.isFinite(growth)) throw new Error(`No CBO projection for ${year}`);
      const size = weight === "returns" ? slice.returns : slice.group * growth;
      people += size;
      before += size * oldRate;
      after += size * mine.findLast((b) => b.start <= lo).rate;
    });
  }
  return { before: before / people, after: after / people };
}

// CBO's payroll projections, with its income tax rate on pay moved in step with the new brackets.
export function payrollBaselineFor(inputs, fit, baseline, singleStarts, brackets, weight) {
  const incomeTaxRateOnLabor = {}, combinedRateOnLabor = {};
  for (let year = baseline.firstYear; year <= baseline.lastYear; year++) {
    const rate = averageNextDollarRate(inputs, fit, singleStarts, brackets, year, weight);
    const old = baseline.incomeTaxRateOnLabor[year];
    incomeTaxRateOnLabor[year] = old * (rate.after / rate.before);
    combinedRateOnLabor[year] = baseline.combinedRateOnLabor[year] + (incomeTaxRateOnLabor[year] - old);
  }
  return { ...baseline, incomeTaxRateOnLabor, combinedRateOnLabor };
}

// The three runs for Social Security: the middle and the two ends of its range.
// estimatePayrollWithRange gives only the 10-year ends, so this finds the runs behind them.
export function payrollRuns(baseline, points) {
  if (!(points >= 0 && points <= MAX_PAYROLL_POINTS)) throw new RangeError(`The Social Security change must be from 0 to ${MAX_PAYROLL_POINTS} points`);
  return [{}, { response: 0.15 }, { flatOffset: 0.1 }].map((options) => estimatePayroll(baseline, points, options).byYear);
}

// How much less is borrowed, before interest, with the spending changes picked. Below zero means more.
// These are CBO's own numbers added up, with no range, because CBO gives none.
// spending: data/spending.json. ids: the changes picked, such as ["premiums", "freeze"].
// Changes in one group overlap, so only one from each group is allowed.
export function spendingEffect(spending, ids) {
  const picked = ids.map((id) => {
    const change = spending?.changes.find((c) => c.id === id);
    if (!change) throw new RangeError(`There is no spending change called ${id}`);
    return change;
  });
  if (new Set(picked.map((c) => c.group)).size < picked.length) throw new RangeError("Pick only one spending change from each group");
  const items = Object.fromEntries(picked.map(({ id, use, rows }) => {
    const byYear = Object.fromEntries(Object.entries(rows[use].byYear).map(([year, amount]) => {
      if (!Number.isFinite(amount)) throw new Error(`No CBO number for ${id} in ${year}`);
      return [year, 0 - amount];
    }));
    // CBO's printed 10-year total can differ from the sum of its years by rounding.
    return [id, { byYear, tenYear: rows[use].tenYear === null ? sum(byYear) : 0 - rows[use].tenYear }];
  }));
  return { items, total: (year) => Object.values(items).reduce((t, item) => t + item.byYear[year], 0), tenYear: Object.values(items).reduce((t, item) => t + item.tenYear, 0) };
}

// What is still borrowed in 2028 and 2036, against CBO's projected deficits. Below zero means money left over.
// The ends cover the taxes only. If only spending, the corporate rate, or the cap has changed, they equal the middle.
export const borrowingLeft = (deficits, effect) => Object.fromEntries(RESULT_YEARS.map((year) => {
  const { middle, from, to } = effect.both.byYear[year];
  return [year, { today: deficits[year], middle: deficits[year] - middle, low: deficits[year] - to, high: deficits[year] - from }];
}));

// data: { inputs, payroll, corporate, averageRate, singleStarts, spending, cap, capChanges }
//   payroll: the "Current" edition in data/payroll-baselines.json
//   corporate: the December 2026 edition in data/cbo-tests-corporate.json
//   spending: data/spending.json, needed only when a spending change is picked
//   cap: the December 2026 edition in data/cbo-tests-cap.json. capChanges: data/social-security-page.json. Needed only with a cap choice
// plan: { brackets, payrollPoints, corporateRate, spending, cap }. cap is one code from engine/cap-cbo.js, or "" for no change.
// Returns brackets, payroll, corporate, cap, revenue (all four), capBenefits, spending, interest,
// and both (revenue, added benefits, spending, and interest).
// Each has byYear[year] and tenYear, as { middle, from, to }, and more than zero means less borrowing.
// cap is the added tax, with the added points on newly taxed pay. capBenefits is what added benefits cost, so it is zero or less.
// Corporate, the cap, and spending have no range, so their ends are their middle.
export function planEffect(data, plan, { fit = fitCurves(data.inputs), weight } = {}) {
  const { inputs, singleStarts } = data, { brackets, payrollPoints = 0, corporateRate = CURRENT_RATE, spending: ids = [], cap: capChoice = "" } = plan;
  const bracketRuns = ["middle", "less", "more"].map((end) => {
    const { byYear } = estimateBrackets(inputs, singleStarts, brackets, { fit, response: withLowEnd(end) });
    return Object.fromEntries(Object.entries(byYear).map(([year, part]) => [year, part.total]));
  });
  const payroll = payrollRuns(payrollBaselineFor(inputs, fit, data.payroll, singleStarts, brackets, weight), payrollPoints);
  const corporate = scaleCbo(data.corporate, corporateRate);
  const years = Object.keys(bracketRuns[0]);
  const cap = capChoice === "" ? null : scaleCap(data.cap, data.capChanges, capChoice, payrollPoints);
  const capTax = cap?.tax.byYear ?? Object.fromEntries(years.map((y) => [y, 0]));
  const capBenefits = Object.fromEntries(years.map((y) => [y, 0 - (cap?.benefits.byYear[y] ?? 0)]));
  // CBO's printed 10-year totals differ from the sum of their years by rounding.
  const corporateRounding = corporate.tenYear - sum(corporate.byYear), capRounding = cap ? cap.tax.tenYear - sum(capTax) : 0;
  const rounding = corporateRounding + capRounding;
  const { items, total, tenYear: spendingTotal } = spendingEffect(data.spending, ids);
  const spending = Object.fromEntries(years.map((y) => [y, total(y)]));
  const spendingRounding = spendingTotal - sum(spending);

  const pairs = bracketRuns.flatMap((b) => payroll.map((p) => {
    const revenue = Object.fromEntries(years.map((y) => [y, b[y] + p[y] + corporate.byYear[y] + capTax[y]]));
    // Interest runs once, on taxes, added benefits, and spending together.
    const before = Object.fromEntries(years.map((y) => [y, revenue[y] + capBenefits[y] + spending[y]]));
    const interest = interestSaved(data.averageRate, before).byYear;
    return { revenue, interest, both: Object.fromEntries(years.map((y) => [y, before[y] + interest[y]])) };
  }));
  const collect = (runs, extra = 0) => ({
    byYear: Object.fromEntries(years.map((y) => [y, spread(runs[0][y], runs.map((r) => r[y]))])),
    tenYear: spread(sum(runs[0]) + extra, runs.map((r) => sum(r) + extra)),
  });
  return {
    brackets: collect(bracketRuns),
    payroll: collect(payroll),
    corporate: collect([corporate.byYear], corporateRounding),
    cap: collect([capTax], capRounding),
    capBenefits: collect([capBenefits]),
    revenue: collect(pairs.map((p) => p.revenue), rounding),
    spending: { ...collect([spending], spendingRounding), items },
    interest: collect(pairs.map((p) => p.interest)),
    both: collect(pairs.map((p) => p.both), rounding + spendingRounding),
  };
}

// The workers' half of a higher Social Security rate and a cap change, in dollars a year, with pay held the same.
// The cap applies to each worker, so for a couple it depends on who earns what. This gives the lowest and highest over every split.
// cap: today's cap in dollars. choice: a code from engine/cap-cbo.js, or "".
// We do not have the first year's cap when it rises in steps, so that part is left out, and capLeftOut is true if it could matter.
export function workersShare(household, points, cap, choice = "") {
  const { wages, status } = household;
  const owes = (pay) => (choice === REMOVE_CAP ? pay : Math.min(pay, cap) + (choice === "E2.5" ? Math.max(0, pay - HIGH_PAY) : 0));
  const added = (pay) => (owes(pay) * points) / 200 + ((owes(pay) - Math.min(pay, cap)) * SOCIAL_SECURITY_RATE) / 2;
  // The amount changes in straight lines between these splits, so the lowest and highest are at one of them.
  const splits = status === "joint" ? [wages / 2, wages, cap, HIGH_PAY, wages - cap, wages - HIGH_PAY].filter((pay) => pay >= 0 && pay <= wages) : [wages];
  const amounts = splits.map((pay) => added(pay) + (status === "joint" ? added(wages - pay) : 0));
  return { from: Math.min(...amounts), to: Math.max(...amounts), ...(choice === "E3.1" && wages > cap ? { capLeftOut: true } : {}) };
}
