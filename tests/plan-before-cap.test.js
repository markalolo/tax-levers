// With no cap change and a rate of 0 to 2 points, every result is what it was before the cap was added.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { results } from "./plan-before-cap.js";

test("with no cap change, every result is the one saved before the cap was added", () => {
  const saved = JSON.parse(readFileSync(new URL("plan-before-cap.json", import.meta.url)));
  assert.equal(Object.keys(saved).length, 80);
  assert.deepEqual(results(), saved);
});
