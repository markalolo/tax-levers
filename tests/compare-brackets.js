// Compares the bracket engine with Penn Wharton and the Tax Foundation.
// Run once, after the engine is committed: node tests/compare-brackets.js
// The rule is in docs/bracket-editor.md. Do not adjust the math after running this.
import { readFileSync } from "node:fs";
import { estimateByStatus, versionC, withRange } from "../engine/brackets.js";
import { bracketRows, bracketsFor } from "../engine/bracket-rows.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const inputs = load("inputs.json");
const yearStarts = load("bracket-starts.json").starts;
const [penn, taxFoundation] = load("bracket-tests.json").groups;
const rows = bracketRows(load("older-baseline-2024.json"));

// The ranges Mark approved, in billions. They are 20 percent either side of Penn Wharton's totals.
const APPROVED = { first: [321, 482], second: [178, 267] };
const years = Array.from({ length: 10 }, (_, i) => 2026 + i);
const off = (ours, theirs) => `${ours >= theirs ? "+" : ""}${((ours / theirs - 1) * 100).toFixed(1)}%`;

function compare(name, row, group, i) {
  const theirs = group.rows[i];
  const ours = withRange((response) => estimateByStatus(inputs, yearStarts, bracketsFor(yearStarts, row),
    { response, firstYear: 2026, lastYear: 2035 }), versionC);
  const total = ours.tenYear.total;
  const text = [
    `\n${name}, against ${group.group}`,
    `  Ours ${total.toFixed(1)}, range ${ours.range.from.toFixed(1)} to ${ours.range.to.toFixed(1)}. Before behavior ${ours.tenYear.beforeBehavior.toFixed(1)}`,
    `  Theirs ${theirs.tenYear}. Difference ${off(total, theirs.tenYear)}`,
    ...years.map((y) => `    ${y}  ${ours.byYear[y].total.toFixed(1).padStart(6)}  ${theirs[y].toFixed(1).padStart(6)}`),
  ].join("\n");
  return { total, text };
}

// Work out every row before printing any, so a crash can't leave some answers on screen.
const first = compare("Old top bracket at 39.6%", rows.oldTopBracket, penn, 0);
const second = compare("39.6% over $1 million", rows.overOneMillion, penn, 1);
const ungraded = [
  compare("39.6% over $2.5 million", rows.overTwoAndAHalfMillion, penn, 2),
  compare("Old top bracket at 39.6%", rows.oldTopBracket, taxFoundation, 0),
  compare("40% over $1 million", rows.overOneMillionAt40, taxFoundation, 1),
  compare("39.6% over $2.5 million", rows.overTwoAndAHalfMillion, taxFoundation, 2),
];
const within = ({ total }, [low, high]) => total >= low && total <= high;
const passed = [within(first, APPROVED.first), within(second, APPROVED.second)];
for (const [i, r] of [first, second].entries()) console.log(`${r.text}\n  In the approved range: ${passed[i] ? "yes" : "NO"}`);
console.log(`\nResult: ${passed.every(Boolean) ? "PASS" : "MISS. Report it and stop."}`);
console.log(`\nReported, not graded:${ungraded.map((r) => r.text).join("\n")}`);
