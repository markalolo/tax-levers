// Federal income tax for one sample household, in dollars.
// Wages only, standard deduction, children under 17. Income is held fixed.
import { RATES } from "./engine.js";

export function taxFromBrackets(taxableIncome, starts, changes = {}) {
  let tax = 0;
  RATES.forEach((rate, i) => {
    const top = starts[i + 1] ?? Infinity;
    const inBracket = Math.max(0, Math.min(taxableIncome, top) - starts[i]);
    tax += (inBracket * (rate + (changes[rate] ?? 0))) / 100;
  });
  return tax;
}

function earnedIncomeCredit(law, h) {
  const p = law.earnedIncomeCredit[h.children];
  if (!p) throw new Error(`No earned income credit data for ${h.children} children`);
  const start = p.phaseOutStart[h.status === "joint" ? "joint" : "other"];
  const full = Math.min(p.max, h.wages * p.phaseInRate);
  return Math.max(0, full - Math.max(0, h.wages - start) * p.phaseOutRate);
}

// Tax after credits. Below zero means the household gets a payment.
export function householdTax(law, h, changes = {}) {
  const taxable = Math.max(0, h.wages - law.standardDeduction[h.status]);
  const beforeCredits = taxFromBrackets(taxable, law.bracketStarts[h.status], changes);

  const c = law.childTaxCredit;
  const over = Math.max(0, h.wages - c.shrinksAbove[h.status]);
  const childCredit = Math.max(0, h.children * c.perChild - Math.ceil(over / 1000) * c.shrinkPer1000);
  const usedAgainstTax = Math.min(childCredit, beforeCredits);
  const refunded = Math.min(
    childCredit - usedAgainstTax,
    h.children * c.maxRefundable,
    Math.max(0, h.wages - c.refundStartsAt) * c.refundRate,
  );
  return beforeCredits - usedAgainstTax - refunded - earnedIncomeCredit(law, h);
}
