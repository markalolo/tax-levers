// Compares the bracket engine with Penn Wharton and the Tax Foundation.
// Run once, after the engine is committed: node tests/compare-brackets.js
// The rule is in docs/bracket-editor.md. Do not adjust the math after running this.
import { readFileSync } from "node:fs";
import { estimateByStatus, versionC, withRange } from "../engine/brackets.js";
import { bracketRows, bracketsFor } from "./bracket-rows.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const inputs = load("inputs.json");
const yearStarts = load("bracket-starts.json").starts;
const [penn, taxFoundation] = load("bracket-tests.json").groups;
const rows = bracketRows(load("older-baseline-2024.json"));

const PASS = 0.2;
const years = Array.from({ length: 10 }, (_, i) => 2026 + i);
const off = (ours, theirs) => `${ours >= theirs ? "+" : ""}${((ours / theirs - 1) * 100).toFixed(1)}%`;

function report(name, row, source, graded) {
  const ours = withRange((response) => estimateByStatus(inputs, yearStarts, bracketsFor(yearStarts, row),
    { response, firstYear: 2026, lastYear: 2035 }), versionC);
  const total = ours.tenYear.total;
  console.log(`\n${name}, against ${source.group}`);
  console.log(`  Ours ${total.toFixed(1)}, range ${ours.range.from.toFixed(1)} to ${ours.range.to.toFixed(1)}. Before behavior ${ours.tenYear.beforeBehavior.toFixed(1)}`);
  console.log(`  Theirs ${source.row.tenYear}. Difference ${off(total, source.row.tenYear)}`);
  for (const y of years) console.log(`    ${y}  ${ours.byYear[y].total.toFixed(1).padStart(6)}  ${String(source.row[y]).padStart(6)}`);
  if (!graded) return true;
  const within = Math.abs(total / source.row.tenYear - 1) <= PASS;
  console.log(`  Within 20 percent: ${within ? "yes" : "NO"}`);
  return within;
}

const from = (group, i) => ({ group: group.group, row: group.rows[i] });
const first = report("Old top bracket at 39.6%", rows.oldTopBracket, from(penn, 0), true);
const second = report("39.6% over $1 million", rows.overOneMillion, from(penn, 1), true);
console.log(`\nResult: ${first && second ? "PASS" : "MISS. Report it and stop."}`);
console.log("\nReported, not graded:");
report("39.6% over $2.5 million", rows.overTwoAndAHalfMillion, from(penn, 2));
report("Old top bracket at 39.6%", rows.oldTopBracket, from(taxFoundation, 0));
report("40% over $1 million", rows.overOneMillionAt40, from(taxFoundation, 1));
report("39.6% over $2.5 million", rows.overTwoAndAHalfMillion, from(taxFoundation, 2));
