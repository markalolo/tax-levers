// Rebuilds the law and projections behind CBO's December 2024 options, so the
// engine can be tested on them. Under that law, brackets and rates changed in 2026.
import { RATES } from "../engine/engine.js";

// Taxpayers in one filing status, spread out inside each IRS bracket group so that
// the number of returns and the income in each group match IRS Table 3.4.
function spread(groups, points = 4000) {
  const people = [];
  RATES.forEach((rate, i) => {
    const { returns, incomeInTopBracket, bracketStart2023: start } = groups[rate];
    const mean = (incomeInTopBracket * 1e9) / returns;
    const end = groups[RATES[i + 1]]?.bracketStart2023;
    let amount;
    if (end === undefined) {
      const a = 1 + start / mean; // Pareto tail
      amount = (q) => start * ((1 - q) ** (-1 / a) - 1);
    } else {
      const w = end - start;
      const at = (k, q) => (Math.abs(k) < 1e-6 ? q * w : (w / k) * Math.log(1 + q * (Math.exp(k) - 1)));
      const meanAt = (k) => (Math.abs(k) < 1e-6 ? w / 2 : w * (1 / (1 - Math.exp(-k)) - 1 / k));
      let lo = -40, hi = 40;
      for (let n = 0; n < 80; n++) { const k = (lo + hi) / 2; if (meanAt(k) < mean) lo = k; else hi = k; }
      amount = (q) => at((lo + hi) / 2, q);
    }
    const inside = Array.from({ length: points }, (_, n) => amount((n + 0.5) / points));
    if (end === undefined) inside[points - 1] += mean * points - inside.reduce((t, x) => t + x, 0);
    for (const x of inside) people.push({ income: start + x, weight: returns / points });
  });
  return people;
}

export function olderLaw(inputs, older) {
  const people = Object.fromEntries(Object.entries(inputs.irs2023.byTopBracket).map(([s, g]) => [s, spread(g)]));
  const perReturn = (y) => RATES.reduce((t, r) => t + older.brackets[r][y].income, 0) / older.returnsMillions[y];
  const ratios = {};
  for (let year = 2025; year <= 2034; year++) {
    const growth = perReturn(year) / perReturn(2023);
    ratios[year] = {};
    RATES.forEach((rate, i) => {
      let group = 0, inside = 0;
      for (const [status, list] of Object.entries(people)) {
        const start = older.brackets[rate][year].starts[status];
        const end = older.brackets[RATES[i + 1]]?.[year].starts[status] ?? Infinity;
        for (const p of list) {
          const income = p.income * growth;
          if (income <= start) continue;
          inside += (Math.min(income, end) - start) * p.weight;
          if (income <= end) group += income * p.weight;
        }
      }
      ratios[year][rate] = group / inside;
    });
  }
  return {
    firstYear: 2025,
    lastYear: 2034,
    incomeInBracket: (rate, year) => older.brackets[rate][year].income,
    groupRatio: (rate, year) => ratios[year][rate],
    statutoryRate: (rate, year) => older.brackets[rate][year].rate,
  };
}

// The Stage 1 version: 2023 IRS income, grown at CBO's rate for each bracket.
export const startFromIrs = (inputs, law, cboIncome2023) => ({
  ...law,
  incomeInBracket: (rate, year) => (inputs.irs2023.incomeAtRate[rate] * law.incomeInBracket(rate, year)) / cboIncome2023(rate),
});
