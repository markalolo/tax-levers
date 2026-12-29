// Prints our untuned numbers next to CBO's. Run with: npm run compare
import { readFileSync } from "node:fs";
import { estimate, estimateWithRange } from "../engine/engine.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const inputs = load("inputs.json");
const cbo = load("cbo-tests.json");
const pct = (ours, theirs) => `${ours >= theirs ? "+" : ""}${((ours / theirs - 1) * 100).toFixed(1)}%`;

for (const growth of ["byBracket", "uniform"]) {
  console.log(`\nGrowth: ${growth}${growth === "byBracket" ? " (what the site uses)" : " (the plan's first method, for comparison)"}`);
  for (const row of cbo.rows) {
    const e = estimateWithRange(inputs, row.changes, { growth });
    const early = [2027, 2028, 2029, 2030, 2031].reduce((t, y) => t + e.byYear[y].total, 0);
    console.log(`\n${row.name} [${row.role}]`);
    const show = (label, ours, theirs) =>
      console.log(`  ${label.padEnd(10)} ours ${ours.toFixed(1).padStart(7)}   CBO ${theirs.toFixed(1).padStart(7)}   ${pct(ours, theirs)}`);
    for (const y of ["2027", "2028", "2036"]) show(y, e.byYear[y].total, row[y]);
    show("2027-2031", early, row["2027-2031"]);
    show("10 years", e.tenYear.total, row.tenYear);
    console.log(`  range ${e.range.from.toFixed(1)} to ${e.range.to.toFixed(1)} (${pct(e.range.from, row.tenYear)} to ${pct(e.range.to, row.tenYear)})`);
    console.log(`  before behavior ${e.tenYear.beforeBehavior.toFixed(1)}, behavior ${e.tenYear.behavior.toFixed(1)}`);
  }
}
