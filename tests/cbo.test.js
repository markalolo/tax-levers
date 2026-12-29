// The math must stay within 15 percent of every CBO 10-year estimate we can run,
// and CBO's number must stay inside our range.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { currentLaw, estimateWithRange } from "../engine/engine.js";
import { olderLaw } from "../engine/older-law.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const inputs = load("inputs.json");
const sets = [
  ["2026", load("cbo-tests.json").rows, currentLaw(inputs)],
  ["2024", load("cbo-tests-older.json").editions[0].rows, olderLaw(inputs, load("older-baseline-2024.json"))],
];
for (const [edition, rows, law] of sets)
  for (const row of rows)
    test(`${edition}, ${row.name}`, () => {
      const e = estimateWithRange(inputs, row.changes, { law });
      const miss = e.tenYear.total / row.tenYear - 1;
      assert.ok(Math.abs(miss) <= 0.15, `off by ${(miss * 100).toFixed(1)} percent`);
      assert.ok(e.range.from <= row.tenYear && row.tenYear <= e.range.to, "CBO is outside our range");
    });
