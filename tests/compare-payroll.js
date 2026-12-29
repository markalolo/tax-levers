// Prints every version of the Social Security rate math next to CBO's numbers.
// Run with: node tests/compare-payroll.js
import { readFileSync } from "node:fs";
import { estimatePayroll, estimatePayrollWithRange } from "../engine/payroll.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const baselines = load("payroll-baselines.json").editions;
const { response, healthAndWages } = load("payroll-benefit-shift.json");
const pct = (ours, theirs) => `${ours >= theirs ? "+" : ""}${((ours / theirs - 1) * 100).toFixed(1)}%`;
const first = { selfEmployment: false };

for (const { edition, role, rows } of load("cbo-tests-payroll.json").editions) {
  if (role !== "test") continue;
  const baseline = baselines[edition];
  const healthPerWageDollar = healthAndWages[edition].health / healthAndWages[edition].wages;
  const versions = {
    "A. No offset": { ...first, flatOffset: 0 },
    "B. Flat 14.3 percent": { ...first, flatOffset: 0.143 },
    "C. JCT's formula": first,
    "D. C plus self-employment": {},
    "E. D plus shift, low": { shift: { response: response.low, healthPerWageDollar } },
    "E. D plus shift, high": { shift: { response: response.high, healthPerWageDollar } },
  };
  for (const row of rows) {
    console.log(`\n${edition}, ${row.name}: CBO ${row.tenYear}`);
    for (const [name, options] of Object.entries(versions)) {
      const e = estimatePayrollWithRange(baseline, row.points, options);
      const years = Object.keys(e.byYear).map((y) => pct(e.byYear[y], row[y])).join(" ");
      const range = name[0] < "C" ? "" : `   range ${e.range.from.toFixed(1)} to ${e.range.to.toFixed(1)}`;
      console.log(`  ${name.padEnd(26)} ${e.tenYear.toFixed(1).padStart(7)} ${pct(e.tenYear, row.tenYear).padStart(7)}${range}\n      by year ${years}`);
    }
  }
}
