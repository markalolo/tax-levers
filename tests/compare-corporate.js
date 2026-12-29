// Prints every version of the corporate rate math next to CBO's numbers.
// Run with: node tests/compare-corporate.js
import { readFileSync } from "node:fs";
import { estimateCorporate, estimateCorporateWithRange } from "../engine/corporate.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const inputs = load("corporate-inputs.json");
const pct = (ours, theirs) => `${ours >= theirs ? "+" : ""}${((ours / theirs - 1) * 100).toFixed(1)}%`;

for (const e of load("cbo-tests-corporate.json").editions.filter((x) => x.role === "test")) {
  const receipts = inputs.receipts[e.edition.slice(-4)].values;
  const years = Object.keys(e.years).sort();
  if (years.join() !== Object.keys(receipts).sort().join()) throw new Error(`years do not match for ${e.edition}`);
  const later = e.tenYear - e.years[years[0]];
  console.log(`\n${e.edition}, 21 to ${e.newRate} percent: CBO ${e.tenYear}, after the first year ${later.toFixed(1)}`);
  const versions = { "A. Credits held fixed": { response: 0, creditsFixed: true }, "B. Credits in step": { response: 0 }, "C. B plus response (tested)": {} };
  for (const [label, options] of Object.entries(versions)) {
    const r = estimateCorporate(receipts, e.newRate / 100, inputs, options);
    console.log(`  ${label.padEnd(28)} ${r.tenYear.toFixed(1).padStart(6)} ${pct(r.tenYear, e.tenYear).padStart(7)}   after first year ${pct(r.afterFirstYear, later)}`);
    console.log(`      by year ${years.map((y) => pct(r.byYear[y], e.years[y])).join(" ")}`);
  }
  const { range } = estimateCorporateWithRange(receipts, e.newRate / 100, inputs);
  console.log(`  range for C: ${range.from.toFixed(1)} to ${range.to.toFixed(1)}, CBO ${range.from <= e.tenYear && e.tenYear <= range.to ? "inside" : "outside"}`);
}
