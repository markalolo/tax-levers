// Prints our Social Security rate numbers next to CBO's.
// Run with: node tests/compare-payroll.js
import { readFileSync } from "node:fs";
import { estimatePayroll, estimatePayrollWithRange, withFlatOffset } from "../engine/payroll.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const baselines = load("payroll-baselines.json").editions;
const pct = (ours, theirs) => `${ours >= theirs ? "+" : ""}${((ours / theirs - 1) * 100).toFixed(1)}%`;

for (const { edition, role, rows } of load("cbo-tests-payroll.json").editions) {
  if (role !== "test") continue;
  const baseline = baselines[edition];
  for (const row of rows) {
    console.log(`\n${edition}, ${row.name}: CBO ${row.tenYear}`);
    const versions = {
      "A. No offset": withFlatOffset(baseline, row.points, 0),
      "B. Flat 14.3 percent": withFlatOffset(baseline, row.points, 0.143),
      "C. JCT's formula (tested)": estimatePayroll(baseline, row.points),
    };
    for (const [name, e] of Object.entries(versions)) {
      const years = Object.keys(e.byYear).map((y) => pct(e.byYear[y], row[y])).join(" ");
      console.log(`  ${name.padEnd(26)} ${e.tenYear.toFixed(1).padStart(7)} ${pct(e.tenYear, row.tenYear).padStart(7)}   by year ${years}`);
    }
    const { range } = estimatePayrollWithRange(baseline, row.points);
    console.log(`  Range for C: ${range.from.toFixed(1)} to ${range.to.toFixed(1)}, CBO inside: ${range.from <= row.tenYear && row.tenYear <= range.to}`);
  }
}
