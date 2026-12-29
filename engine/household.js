// Federal income tax for one sample household, in dollars.
// Wages only, standard deduction, children under 17. Income is held fixed.
import { RATES } from "./engine.js";
import { samePosition } from "./brackets.js";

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

const taxableIncome = (law, h) => Math.max(0, h.wages - law.standardDeduction[h.status]);

// brackets: a list of { rate, start } for single filers. Other filing statuses move to the
// same position in their own brackets, just as they do in the revenue math.
export const bracketsForStatus = (law, brackets, status) =>
  brackets.map((b) => ({ rate: b.rate, start: samePosition(b.start, law.bracketStarts.single, law.bracketStarts[status]) }));

// Tax after credits. Below zero means the household gets a payment.
export const householdTax = (law, h, changes = {}) =>
  afterCredits(law, h, taxFromBrackets(taxableIncome(law, h), law.bracketStarts[h.status], changes));

// The same, for any set of brackets.
export function householdTaxWithBrackets(law, h, brackets) {
  const own = bracketsForStatus(law, brackets, h.status), income = taxableIncome(law, h);
  const inside = (b, i) => Math.max(0, Math.min(income, own[i + 1]?.start ?? Infinity) - b.start);
  return afterCredits(law, h, own.reduce((tax, b, i) => tax + (inside(b, i) * b.rate) / 100, 0));
}

function afterCredits(law, h, beforeCredits) {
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
