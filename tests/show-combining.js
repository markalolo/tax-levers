// Shows how much the two choices in docs/combining.md matter. There is no published number to compare with.
// Run with: node tests/show-combining.js
import { readFileSync } from "node:fs";
import { fitCurves } from "../engine/brackets.js";
import { estimatePayroll } from "../engine/payroll.js";
import { averageNextDollarRate, payrollBaselineFor } from "../engine/plan.js";
import { shiftRates, todayBrackets, withChanges } from "../site/state.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const inputs = load("inputs.json"), fit = fitCurves(inputs), base = load("payroll-baselines.json").editions.Current;
const starts = load("households-2027.json").bracketStarts.single, today = todayBrackets(starts);
const alone = estimatePayroll(base, 1).tenYear;
const settings = { "All rates up 2": shiftRates(today, 2), "Top two up 10": withChanges(starts, { 35: 10, 37: 10 }), "All rates up 10": shiftRates(today, 10), "One 22% rate": [{ rate: 22, start: 0 }], "All rates 0": today.map((b) => ({ ...b, rate: 0 })) };

console.log(`Social Security rate up 1 point, 10 years, billions. Alone: ${alone.toFixed(1)}`);
console.log("Setting              by income (used)   by person   by income, adding points");
for (const [name, brackets] of Object.entries(settings)) {
  const run = (weight) => estimatePayroll(payrollBaselineFor(inputs, fit, base, starts, brackets, weight), 1).tenYear;
  const added = { ...base, incomeTaxRateOnLabor: {}, combinedRateOnLabor: {} };
  for (let y = 2027; y <= 2036; y++) {
    const r = averageNextDollarRate(inputs, fit, starts, brackets, y), d = r.after - r.before;
    added.incomeTaxRateOnLabor[y] = base.incomeTaxRateOnLabor[y] + d;
    added.combinedRateOnLabor[y] = base.combinedRateOnLabor[y] + d;
  }
  console.log(name.padEnd(20), ...[run("income"), run("returns"), estimatePayroll(added, 1).tenYear].map((v) => v.toFixed(1).padStart(15)));
}
for (const w of ["income", "returns"]) console.log(`Average rate on a next dollar in 2027, counted by ${w}: ${averageNextDollarRate(inputs, fit, starts, today, 2027, w).before.toFixed(1)}. CBO: ${base.incomeTaxRateOnLabor[2027]}`);
