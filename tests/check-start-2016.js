// Compares our starting amount, before the offset, with JCT's figure for 2016.
// Run with: node tests/check-start-2016.js
import { readFileSync } from "node:fs";
import { HEALTH_RESPONSE, benefitShiftLoss, onEarnings, selfEmploymentLoss } from "../engine/payroll.js";

const d = JSON.parse(readFileSync(new URL("../data/payroll-start-2016.json", import.meta.url)));
const start = (tax) => onEarnings(tax / 0.124, 1, 0).beforeOffset;
const all = d.netPayrollTaxCalendar2016.value;
const rows = {
  "Our step 1, on CBO's definition": start(all - d.federalEmployerShareFiscal2016.value),
  "All payroll tax, federal agencies included": start(all),
  "1 percent of Social Security's taxable earnings": d.taxableEarningsCalendar2016.value / 100,
};
const pct = (a, b) => `${a >= b ? "+" : ""}${((a / b - 1) * 100).toFixed(1)}%`;
for (const [name, v] of Object.entries(rows))
  console.log(`${name.padEnd(48)} ${v.toFixed(1)}  against ${d.jct.beforeOffset}: ${pct(v, d.jct.beforeOffset)}  against ${d.jct.socialSecurityPart}: ${pct(v, d.jct.socialSecurityPart)}`);
// With no income tax or Medicare, what is left of the offset is the Social Security part.
const ss = onEarnings(100, 1, -0.029);
console.log(`Social Security part of the offset: ours ${((-ss.offset / ss.beforeOffset) * 100).toFixed(1)}%, JCT ${d.jct.socialSecurityOffsetShare * 100}%`);
console.log(`Prior-year adjustments as a share of the tax: ${((d.priorYearAdjustmentsFiscal2016.value / all) * 100).toFixed(1)}%`);
const f = d.definitionCheckFiscal2017;
console.log(`Fiscal 2017, trustees minus CBO: ${(f.trustees - f.cbo).toFixed(1)} billion`);

// The offset itself, against JCT's 5.2 (Social Security) and 9.0 (income tax and Medicare).
// The income tax rate is CBO's for 2018 under the law before the 2017 tax act.
const [taxRate, employees] = [0.29419 - 0.08773, 1 - 44.2 / 850.6];
const atCap = (11050e3 * 118500) / 1e9 / d.taxableEarningsCalendar2016.value; // SSA, Table 4.B1
const below = 0.005 / (1.0765 + 0.21 + 0.005), above = 0.005 / (1.0145 + 0.1), simple = 0.005 / (1.0765 + 0.17 + 0.005);
const show = (name, ssCut, allCut) =>
  console.log(`${name.padEnd(24)} Social Security ${(employees * ssCut * 1340).toFixed(1)}%, the rest ${(employees * allCut * (2.9 + taxRate * 100) * 100).toFixed(1)}%`);
show("Offset as we have it:", simple, simple);
show("With the cap fix:", (1 - atCap) * below, (1 - atCap) * below + atCap * above);

// The whole 2016 estimate with and without the shift toward benefits. JCT: 55.4 after the offset.
const { health, wages } = JSON.parse(readFileSync(new URL("../data/payroll-benefit-shift.json", import.meta.url))).healthAndWages["2016 check"];
const earnings = (all - d.federalEmployerShareFiscal2016.value) / 0.124;
const base = onEarnings(earnings, 1, taxRate), self = selfEmploymentLoss(earnings, 1, taxRate);
for (const [name, r] of [["D, no shift", 0], ["E, with the shift", HEALTH_RESPONSE]]) {
  const shift = benefitShiftLoss(earnings, 1, taxRate, r, health / wages);
  const total = base.total - self.payrollTax - self.incomeTax - shift;
  console.log(`${name.padEnd(24)} offset ${(((shift - base.offset) / base.beforeOffset) * 100).toFixed(1)}%, JCT 14.3%   after offset ${total.toFixed(1)}, JCT 55.4: ${pct(total, 55.4)}`);
}

// Three starting points for 2016, after the self-employment rules, against JCT's 64.7 before the offset.
console.log("\n2016, version D:");
const federal = d.federalEmployerShareFiscal2016.value;
const bases = {
  "Tax collected / 12.4%": (all - federal) / 0.124,
  "Same, less prior-year corrections": (all - federal - d.priorYearAdjustmentsFiscal2016.value) / 0.124,
  "Taxed earnings, less half the federal share": d.taxableEarningsCalendar2016.value - (0.5 * federal) / 0.062, // agencies' half is not revenue
};
for (const [name, base] of Object.entries(bases)) {
  const o = onEarnings(base, 1, taxRate), s = selfEmploymentLoss(base, 1, taxRate);
  const before = o.beforeOffset - s.payrollTax - s.incomeTax, after = before + o.offset;
  console.log(`${name.padEnd(44)} before ${before.toFixed(1)}: ${pct(before, 64.7)}   after ${after.toFixed(1)}, JCT 55.4: ${pct(after, 55.4)}`);
}

const history = JSON.parse(readFileSync(new URL("../data/payroll-start-years.json", import.meta.url)));
for (const [name, years] of [["Past", history.past.years], ["Trustees' 2018 projections", history.projected.years]]) {
  const tax = (y) => y.tax + (y.reimbursed ?? 0);
  console.log(`\n${name}: tax collected / 12.4%, against taxed earnings`);
  console.log(Object.entries(years).map(([y, v]) => `${y} ${pct(tax(v) / 0.124, v.earnings)}`).join("  "));
  const sum = (f) => Object.values(years).reduce((a, v) => a + f(v), 0);
  console.log(`All years together: ${pct(sum(tax) / 0.124, sum((v) => v.earnings))}`);
}

// CBO's Social Security tax, and CBO's answers, for each $100 of CBO's projected wages. First year left out: it is a partial year.
const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const baselines = load("payroll-baselines.json").editions, answers = load("cbo-tests-payroll.json").editions;
console.log("\nFor each $100 of CBO's projected wages:");
for (const [edition, b] of Object.entries(baselines)) {
  const wages = history.cboWages[edition], years = Object.keys(wages).filter((y) => y > b.firstYear);
  const total = (row) => years.reduce((a, y) => a + row[y], 0);
  const per100 = (row) => ((total(row) / total(wages)) * 100).toFixed(2);
  const rows = answers.find((a) => a.edition === edition && a.role === "test")?.rows ?? [];
  console.log(`${edition}: Social Security tax ${per100(b.socialSecurityTax)}  ${rows.map((r) => `CBO's answer for ${r.points} point: ${per100(r)}`).join("  ")}`);
  console.log(`   tax by year ${Object.keys(wages).map((y) => ((b.socialSecurityTax[y] / wages[y]) * 100).toFixed(2)).join(" ")}`);
}
