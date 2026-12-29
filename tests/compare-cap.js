// Prints every version of the earnings cap math next to CBO's numbers.
// Run with: node tests/compare-cap.js
import { readFileSync } from "node:fs";
import { VERSION_E, estimateCap, estimateCapWithRange } from "../engine/cap.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const baselines = load("payroll-baselines.json").editions;
const { tests } = load("cap-inputs.json");
const { editions } = load("cbo-tests-cap.json");
const pct = (ours, theirs) => `${ours >= theirs ? "+" : ""}${((ours / theirs - 1) * 100).toFixed(1)}%`;

for (const [name, inputs] of Object.entries(tests)) {
  const edition = name.split(",")[0];
  const baseline = baselines[edition === "December 2026" ? "Current" : edition];
  const row = editions.find((e) => e.edition === edition).rows.find((r) => r.role === "test");
  const later = row.tenYear - row[baseline.firstYear];
  console.log(`\n${name}: CBO ${row.tenYear}, after the first year ${later.toFixed(1)}`);
  const versions = { "A. No offset": { offset: false }, "C. Offset": { healthResponse: 0 }, "D. C plus shift (first try)": {}, "E. Published response": VERSION_E };
  for (const [label, options] of Object.entries(versions)) {
    const e = estimateCap(baseline, inputs, options);
    console.log(`  ${label.padEnd(28)} ${e.tenYear.toFixed(1).padStart(7)} ${pct(e.tenYear, row.tenYear).padStart(7)}   after first year ${pct(e.afterFirstYear, later)}`);
    console.log(`      by year ${Object.keys(e.byYear).map((y) => pct(e.byYear[y], row[y])).join(" ")}`);
  }
  for (const [label, options] of [["D", {}], ["E", VERSION_E]]) {
    const { range } = estimateCapWithRange(baseline, inputs, options);
    console.log(`  range for ${label}: ${range.from.toFixed(1)} to ${range.to.toFixed(1)}, CBO ${range.from <= row.tenYear && row.tenYear <= range.to ? "inside" : "outside"}`);
  }
}
