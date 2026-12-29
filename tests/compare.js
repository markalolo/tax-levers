// Prints our numbers next to CBO's, for the old and new versions of the math.
// Run with: npm run compare
import { readFileSync } from "node:fs";
import { RESPONSE, currentLaw, estimate, estimateWithRange, sameForAll } from "../engine/engine.js";
import { olderLaw, startFromIrs } from "../engine/older-law.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const inputs = load("inputs.json");
const older = load("older-baseline-2024.json");
const pct = (ours, theirs) => `${ours >= theirs ? "+" : ""}${((ours / theirs - 1) * 100).toFixed(1)}%`;

const now = currentLaw(inputs), then = olderLaw(inputs, older);
const sets = [
  ["December 2026 options (used to choose the responses)", load("cbo-tests.json").rows, now, (r) => inputs.cboCalendarYear.incomeInBracket[r][2023]],
  ["December 2024 options (the test)", load("cbo-tests-older.json").editions[0].rows, then, (r) => older.brackets[r][2023].income],
];
const versions = [
  ["A. Stage 1: IRS start, 0.25 for all", sameForAll(0.25), true],
  ["B. CBO start, 0.25 for all", sameForAll(0.25), false],
  ["C. CBO start, higher earners respond more", RESPONSE.middle, false],
];
for (const [title, rows, law, cbo2023] of sets) {
  console.log(`\n${title}`);
  for (const row of rows) {
    console.log(`\n  ${row.name}: CBO ${row.tenYear}`);
    for (const [name, response, irs] of versions) {
      const e = estimate(inputs, row.changes, { response, law: irs ? startFromIrs(inputs, law, cbo2023) : law });
      const years = Object.keys(e.byYear).map((y) => pct(e.byYear[y].total, row[y])).join(" ");
      console.log(`    ${name.padEnd(44)} ${e.tenYear.total.toFixed(1).padStart(7)} ${pct(e.tenYear.total, row.tenYear).padStart(7)}   by year ${years}`);
    }
    const { range } = estimateWithRange(inputs, row.changes, { law });
    console.log(`    Range for C: ${range.from.toFixed(1)} to ${range.to.toFixed(1)}`);
  }
}
