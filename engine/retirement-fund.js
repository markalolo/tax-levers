// The retirement fund alone, with a tax rate change, a cap change, and a benefit change.
// Runs in a browser or in Node. No page code and no file loading in here.
// Social Security's actuaries publish each change for both funds together, so the split between the funds is ours.
// The method, its assumptions, and its tests: docs/social-security-balance.md, "Part 5".
import { runFund } from "./trust-fund.js";

export const RATE_TODAY = 12.4; // percent of taxed pay, workers and employers together
export const RETIREMENT_RATE = 10.6; // the part of it that goes to the retirement fund
export const RATE_TABLE_POINTS = 4.6; // the official table we scale raises the rate from 12.4 to 17.0
const TAX_SHARE = RETIREMENT_RATE / RATE_TODAY;

// The retirement fund's share of a change in benefits, for both kinds of benefit change.
// "everyone" touches both funds' benefits, so it follows each fund's share of the year's cost.
// "retirees" touches retirement benefits. High is above 1 because people stay on disability longer.
export function benefitShare(kind, split, costShare) {
  const shares = { everyone: { low: TAX_SHARE, middle: costShare, high: 1 }, retirees: { low: 1, middle: 1, high: 1.2 } };
  const share = shares[kind]?.[split];
  if (!Number.isFinite(share)) throw new Error(`Unknown benefit share: ${kind}, ${split}`);
  return share;
}

// What a rate change adds for both funds together, scaled straight from the official table.
// points: one number for every year, or { year: points } for a rate that rises in steps.
export function scaleRate(table, points, firstYear, lastYear) {
  const scaled = { incomeRate: {}, costRate: {} };
  for (let year = firstYear; year <= lastYear; year++) {
    const p = typeof points === "number" ? points : points[year];
    for (const key of ["incomeRate", "costRate"]) {
      const value = (table[key][year] * p) / RATE_TABLE_POINTS;
      if (!Number.isFinite(value)) throw new Error(`Missing rate number for ${year}`);
      scaled[key][year] = value;
    }
  }
  return scaled;
}

// The extra income when a higher rate also applies to newly taxed pay, in percent of today's taxed pay.
// rateIncome: what the rate change raises alone. capIncome: what the cap change raises alone, at 12.4 percent.
// capIncome / 12.4 is the newly taxed pay as a share of today's. rateIncome already allows for lower pay.
export const pairIncome = (rateIncome, capIncome) => (rateIncome * capIncome) / RATE_TODAY;

// law: the retirement fund's { firstYear, lastYear, startingFund, taxedPay, incomeRate, costRate, interestFactor },
//      plus disabilityCostRate, which is used only for the split.
// picks: { points, rateTable, cap, benefit }, all optional.
//   cap: the official yearly change. benefit: { change, kind, scale }, with the official yearly change.
// split: "low", "middle", or "high". pair: must be true to allow a rate change with a cap change.
export function retirementFund(law, picks = {}, { split = "middle", pair = false } = {}) {
  const { points = 0, rateTable, cap, benefit } = picks, { firstYear, lastYear } = law;
  if (points && !rateTable) throw new Error("A rate change needs the official rate table");
  if (points && cap && !pair) throw new Error("A tax rate change and a cap change cannot be combined yet");
  const rate = points ? scaleRate(rateTable, points, firstYear, lastYear) : null;
  const scale = benefit?.scale ?? 1;
  const change = { incomeRate: {}, costRate: {} }, taxOnBenefits = {};
  for (let year = firstYear; year <= lastYear; year++) {
    const costShare = law.costRate[year] / (law.costRate[year] + law.disabilityCostRate[year]);
    const payCost = benefitShare("everyone", split, costShare); // added or lost benefits that follow pay
    const cut = benefit ? benefitShare(benefit.kind, split, costShare) * scale : 0;
    const rateIncome = rate?.incomeRate[year] ?? 0, capIncome = cap ? cap.incomeRate[year] : 0;
    const benefitIncome = benefit ? cut * benefit.change.incomeRate[year] : 0;
    change.incomeRate[year] = TAX_SHARE * (rateIncome + capIncome + pairIncome(rateIncome, capIncome)) + benefitIncome;
    change.costRate[year] = payCost * ((rate?.costRate[year] ?? 0) + (cap ? cap.costRate[year] : 0)) + (benefit ? cut * benefit.change.costRate[year] : 0);
    taxOnBenefits[year] = law.incomeRate[year] - RETIREMENT_RATE + benefitIncome;
  }
  const { byYear, runsOutIn } = runFund(law, change);
  const incomeIn = (year) => law.incomeRate[year] + change.incomeRate[year], costIn = (year) => law.costRate[year] + change.costRate[year];
  // Lower benefits also bring in less income tax on benefits, so that tax comes off both sides.
  const payable = (year) => ((incomeIn(year) - taxOnBenefits[year]) / (costIn(year) - taxOnBenefits[year])) * 100;
  return { change, byYear, runsOutIn, payable, gapIn: (year) => incomeIn(year) - costIn(year) };
}

// The three answers from the low, middle, and high splits, with the first and last run-out years.
// A year of null means the fund lasts through the last year.
export function runOutRange(law, picks, options) {
  const years = ["low", "middle", "high"].map((split) => retirementFund(law, picks, { ...options, split }).runsOutIn);
  const order = years.map((y) => y ?? law.lastYear + 1);
  const back = (y) => (y > law.lastYear ? null : y);
  return { middle: years[1], first: back(Math.min(...order)), last: back(Math.max(...order)), spread: Math.max(...order) - Math.min(...order) };
}
