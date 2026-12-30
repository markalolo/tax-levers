// Reads the saved files and holds the pass rules for the retirement fund tests, R1 to R5.
// Used by tests/compare-retirement.js. The rules are in docs/social-security-balance.md, "Part 5".
// They were committed before any of these tests was run. Do not change them afterward.
import { pairIncome } from "../engine/retirement-fund.js";
import { number, readCsv } from "./ssa-tables.js";

export const FUND_HEADER = "year,payroll_tax,tax_on_benefits,interest,total_income,total_cost,reserves_end_of_year";
export const RUNS_HEADER = "code,run,runs_out,effect_75,url,retrieved,usable,reason";
export const STEPS_HEADER = "code,first_year,last_year,points_first,points_last";
export const PAIRS_HEADER = "pair,date,trustees_report,url,retrieved,page,rate_points,rate_alone,cap_alone,cap_credit,together,overlap";
const need = (ok, message) => { if (!ok) throw new Error(message); };
const DATE = /^\d{4}-\d\d-\d\d$/;

// The retirement fund under today's law. fundText is table IV.A1; ratesText is table IV.B1.
export function readRetirementLaw(combined, ratesText, fundText) {
  const law = { firstYear: combined.firstYear, lastYear: combined.lastYear, taxedPay: combined.taxedPay, interestFactor: combined.interestFactor, incomeRate: {}, costRate: {}, disabilityCostRate: {} };
  const rates = readCsv(ratesText);
  need(rates.length === 75, "Expected 75 years of rates");
  rates.forEach((r, i) => {
    const year = number(r.year);
    need(year === law.firstYear + i, `Expected ${law.firstYear + i}, found ${year}`);
    law.incomeRate[year] = number(r.oasi_income_rate);
    law.costRate[year] = number(r.oasi_cost_rate);
    law.disabilityCostRate[year] = number(r.di_cost_rate);
    need(Math.abs(law.costRate[year] + law.disabilityCostRate[year] - number(r.oasdi_cost_rate)) < 0.0151, `${year}: the two funds do not add to the total`);
  });
  const fund = readCsv(fundText, FUND_HEADER).map((r) => ({
    year: number(r.year), payroll: number(r.payroll_tax), onBenefits: number(r.tax_on_benefits), interest: number(r.interest),
    income: number(r.total_income), cost: number(r.total_cost), reserves: number(r.reserves_end_of_year) }));
  need(fund.map((f) => f.year).join() === "2025,2026,2027,2028,2029,2030,2031", "The fund table must have 2025 to 2031");
  for (const [i, f] of fund.entries()) {
    need(Math.abs(f.payroll + f.onBenefits + f.interest - f.income) <= 0.5, `${f.year}: the parts do not add to total income`);
    if (i) need(Math.abs(fund[i - 1].reserves + f.income - f.cost - f.reserves) <= 0.2, `${f.year}: the fund does not follow from the year before`);
  }
  law.startingFund = fund[0].reserves;
  return { law, published: fund.slice(1) };
}

// The extra tables: E2.5 (an input), and E1.8 and E1.9 (tests).
export function readRuns(text, codes) {
  const rows = readCsv(text, RUNS_HEADER);
  need(rows.map((r) => r.code).sort().join() === [...codes].sort().join(), `This file must list ${codes.join(" and ")} once each`);
  for (const r of rows) {
    need(/^\d{3}$/.test(r.run) && r.url.endsWith(`table_run${r.run}.html`) && DATE.test(r.retrieved), `${r.code}: check the run, link, and date`);
    need(r.usable === "yes" ? r.reason === "-" : r.usable === "no" && r.reason === "not_only_rate", `${r.code}: check usable and reason`);
    if (r.usable === "no") {
      need(r.runs_out === "-" && r.effect_75 === "-", `${r.code}: an unusable row has "-" for runs_out and effect_75`);
      continue;
    }
    need(/^(20\d\d|2100|N\/A)$/.test(r.runs_out), `${r.code}: check runs_out`);
    number(r.effect_75);
  }
  return rows.map((r) => ({ ...r, runsOut: ["N/A", "-"].includes(r.runs_out) ? null : Number(r.runs_out) }));
}

// Added points for each year. Each row is a straight line from its first year to its last. Other years are zero.
export function readSteps(text, code, firstYear, lastYear) {
  const points = {};
  for (let year = firstYear; year <= lastYear; year++) points[year] = 0;
  const rows = readCsv(text, STEPS_HEADER).filter((r) => r.code === code);
  need(rows.length > 0, `No steps for ${code}`);
  let before = firstYear - 1;
  for (const r of rows) {
    const [a, b, p, q] = [r.first_year, r.last_year, r.points_first, r.points_last].map(number);
    need(a > before && b >= a && b <= lastYear, `${code}: check the years in the steps`);
    for (let year = a; year <= b; year++) points[year] = a === b ? p : p + ((q - p) * (year - a)) / (b - a);
    before = b;
  }
  need(before === lastYear, `${code}: the steps must reach ${lastYear}`);
  return points;
}

// R1, today's law. Every year end within 1 percent of the year's cost, 2032 exactly, and the shares payable within 1 point.
export function gradeRetirementToday(result, published, facts) {
  const rows = published.map(({ year, reserves, cost }) => {
    const ours = result.byYear[year]?.fund, miss = ours === undefined ? NaN : ((ours - reserves) / cost) * 100;
    return { year, ours, reserves, miss, ok: Math.abs(miss) <= 1 };
  });
  const shares = [[result.payable(facts.runsOutIn), facts.pays], [result.payable(2100), facts.pays2100]];
  const pass = rows.length > 0 && rows.every((r) => r.ok) && result.runsOutIn === facts.runsOutIn && shares.every(([a, b]) => Math.abs(a - b) <= 1);
  return { rows, shares, pass };
}

// R2, one scaled rate against its official table, both funds together. The yearly change in the balance must be
// within 0.05 points, or 5 percent if larger, and the run-out year the same. One year off is close.
export function gradeRate(ours, official, ourRunOut, theirRunOut, firstYear, lastYear) {
  let worst = null;
  for (let year = firstYear; year <= lastYear; year++) {
    const a = ours.incomeRate[year] - ours.costRate[year], b = official.incomeRate[year] - official.costRate[year];
    need(Number.isFinite(a) && Number.isFinite(b), `Missing number for ${year}`);
    const share = Math.abs(a - b) / Math.max(0.05, 0.05 * Math.abs(b));
    if (!worst || share > worst.share) worst = { year, ours: a, official: b, share };
  }
  const levels = worst.share <= 1 + 1e-9, same = ourRunOut === theirRunOut;
  const near = ourRunOut !== null && theirRunOut !== null && Math.abs(ourRunOut - theirRunOut) === 1;
  return { worst, grade: levels && same ? "pass" : levels && near ? "close" : "fail" };
}

// R3, a rate change with a cap change, in 75-year effects.
export function readPairs(text) {
  const rows = readCsv(text, PAIRS_HEADER);
  need(new Set(rows.map((r) => r.pair)).size === rows.length, "A pair is listed twice");
  return rows.map((r) => {
    need(DATE.test(r.date) && DATE.test(r.retrieved) && /^20\d\d$/.test(r.trustees_report) && r.url.startsWith("https://www.ssa.gov/OACT/solvency/") && /^[1-9]\d*$/.test(r.page), `${r.pair}: check the dates, report, link, and page`);
    need(["none", "some"].includes(r.cap_credit), `${r.pair}: cap_credit must be none or some`);
    need((r.together === "-") !== (r.overlap === "-"), `${r.pair}: give together or overlap, as printed, and "-" for the other`);
    const [points, rate, cap] = [r.rate_points, r.rate_alone, r.cap_alone].map(number);
    need(points > 0 && rate > 0 && cap > 0, `${r.pair}: the rate and cap effects must be above zero`);
    const extra = r.overlap === "-" ? number(r.together) - rate - cap : number(r.overlap);
    return { pair: r.pair, points, rate, cap, credit: r.cap_credit, extra, together: rate + cap + extra };
  });
}
// Pass: the total within 5 percent, and the extra within 25 percent, or 0.03 if larger. Close: the total within 10 percent.
// Only caps without added benefits are graded, because added benefits hide how much new pay is taxed.
export function gradePair(p) {
  const extra = pairIncome(p.rate, p.cap), ours = p.rate + p.cap + extra;
  const off = Math.abs(ours - p.together) / Math.abs(p.together), extraOff = Math.abs(extra - p.extra);
  const close = extraOff <= Math.max(0.03, 0.25 * Math.abs(p.extra)) + 1e-9 && off <= 0.05 + 1e-9;
  return { ...p, ourExtra: extra, ours, off: off * 100, grade: p.credit === "some" ? "not graded" : close ? "pass" : off <= 0.1 + 1e-9 ? "close" : "fail" };
}
export function resultOf(grades) {
  const counted = grades.filter((g) => g !== "not graded");
  return !counted.length ? "NOT TESTED" : counted.includes("fail") ? "FAIL" : counted.includes("close") ? "CLOSE" : "PASS";
}
