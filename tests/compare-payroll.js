// Prints every version of the Social Security rate math next to CBO's numbers.
// Run with: node tests/compare-payroll.js
import { readFileSync } from "node:fs";
import { estimatePayroll, estimatePayrollWithRange } from "../engine/payroll.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const baselines = load("payroll-baselines.json").editions;
const { response } = load("payroll-benefit-shift.json");
const pct = (ours, theirs) => `${ours >= theirs ? "+" : ""}${((ours / theirs - 1) * 100).toFixed(1)}%`;
const D = { healthResponse: 0 };
const first = { ...D, selfEmployment: false };

for (const { edition, role, rows } of load("cbo-tests-payroll.json").editions) {
  if (role !== "test") continue;
  const baseline = baselines[edition];
  const versions = {
    "A. No offset": { ...first, flatOffset: 0 },
    "B. Flat 14.3 percent": { ...first, flatOffset: 0.143 },
    "C. JCT's formula": first,
    "D. C plus self-employment": D,
    "E. D plus shift (model)": {},
    "E. D plus shift, low": { healthResponse: response.low },
    "E. D plus shift, high": { healthResponse: response.high },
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
