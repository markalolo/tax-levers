// Compares our starting amount, before the offset, with JCT's figure for 2016.
// Run with: node tests/check-start-2016.js
import { readFileSync } from "node:fs";
import { onEarnings } from "../engine/payroll.js";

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
