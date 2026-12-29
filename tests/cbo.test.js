// The plan's pass rule: both test rows within 15 percent of CBO over 10 years.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { estimate } from "../engine/engine.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const inputs = load("inputs.json");
for (const row of load("cbo-tests.json").rows.filter((r) => r.role === "test")) {
  test(`${row.name}: within 15 percent of CBO`, () => {
    const miss = estimate(inputs, row.changes).tenYear.total / row.tenYear - 1;
    assert.ok(Math.abs(miss) <= 0.15, `off by ${(miss * 100).toFixed(1)} percent`);
  });
}
