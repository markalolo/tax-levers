// Puts every lever together: brackets, the Social Security rate, the corporate rate, and interest.
// The method is in docs/combining.md. No page code and no file loading in here.
// Money is in billions of dollars, fiscal years.
import { RATES } from "./engine.js";
import { STATUSES, estimateBrackets, fitCurves, samePosition, withLowEnd } from "./brackets.js";
import { CURRENT_RATE, scaleCbo } from "./corporate-cbo.js";
import { interestSaved } from "./interest.js";
import { SOCIAL_SECURITY_RATE, estimatePayroll } from "./payroll.js";

export const MAX_PAYROLL_POINTS = 2; // the largest increase CBO's tests cover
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

// data: { inputs, payroll, corporate, averageRate, singleStarts }
//   payroll: the "Current" edition in data/payroll-baselines.json
//   corporate: the December 2026 edition in data/cbo-tests-corporate.json
// plan: { brackets, payrollPoints, corporateRate }
// Returns brackets, payroll, corporate, revenue (all three), interest, and both (revenue and interest).
// Each has byYear[year] and tenYear, as { middle, from, to }. Corporate has no range, so its ends are its middle.
export function planEffect(data, plan, { fit = fitCurves(data.inputs), weight } = {}) {
  const { inputs, singleStarts } = data, { brackets, payrollPoints = 0, corporateRate = CURRENT_RATE } = plan;
  const bracketRuns = ["middle", "less", "more"].map((end) => {
    const { byYear } = estimateBrackets(inputs, singleStarts, brackets, { fit, response: withLowEnd(end) });
    return Object.fromEntries(Object.entries(byYear).map(([year, part]) => [year, part.total]));
  });
  const payroll = payrollRuns(payrollBaselineFor(inputs, fit, data.payroll, singleStarts, brackets, weight), payrollPoints);
  const corporate = scaleCbo(data.corporate, corporateRate);
  const years = Object.keys(bracketRuns[0]);
  // CBO's printed 10-year total differs from the sum of its years by rounding.
  const rounding = corporate.tenYear - sum(corporate.byYear);

  const pairs = bracketRuns.flatMap((b) => payroll.map((p) => {
    const revenue = Object.fromEntries(years.map((y) => [y, b[y] + p[y] + corporate.byYear[y]]));
    const interest = interestSaved(data.averageRate, revenue).byYear;
    return { revenue, interest, both: Object.fromEntries(years.map((y) => [y, revenue[y] + interest[y]])) };
  }));
  const collect = (runs, extra = 0) => ({
    byYear: Object.fromEntries(years.map((y) => [y, spread(runs[0][y], runs.map((r) => r[y]))])),
    tenYear: spread(sum(runs[0]) + extra, runs.map((r) => sum(r) + extra)),
  });
  return {
    brackets: collect(bracketRuns),
    payroll: collect(payroll),
    corporate: collect([corporate.byYear], rounding),
    revenue: collect(pairs.map((p) => p.revenue), rounding),
    interest: collect(pairs.map((p) => p.interest)),
    both: collect(pairs.map((p) => p.both), rounding),
  };
}

// The workers' half of a higher Social Security rate, in dollars a year, with pay held the same.
// The cap applies to each worker, so for a couple it depends on who earns what.
export function workersShare(household, points, cap) {
  const most = household.status === "joint" ? 2 : 1;
  const on = (limit) => (Math.min(household.wages, limit) * points) / 200;
  return { from: on(cap), to: on(cap * most) };
}
