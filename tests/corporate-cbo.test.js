import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scaleCbo } from "../engine/corporate-cbo.js";

const { editions } = JSON.parse(readFileSync(new URL("../data/cbo-tests-corporate.json", import.meta.url)));
const cbo = editions.find((e) => e.edition === "December 2026");
const near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-9, `${a} is not near ${b}`);

test("at 23 percent it is exactly CBO's number, every year", () => {
  const r = scaleCbo(cbo, 23);
  assert.equal(r.tenYear, 309.8);
  assert.deepEqual(r.byYear, cbo.years);
  assert.equal(r.isCbosOwnNumber, true);
});

test("at today's rate nothing changes", () => {
  const r = scaleCbo(cbo, 21);
  assert.equal(r.tenYear, 0);
  assert.ok(Object.values(r.byYear).every((v) => v === 0));
});

test("at 22 percent it is half, and marked as scaled", () => {
  const r = scaleCbo(cbo, 22);
  near(r.tenYear, 154.9);
  near(r.byYear[2027], 9.05);
  assert.equal(r.isCbosOwnNumber, false);
});

test("rates CBO's option does not cover are refused", () => {
  for (const rate of [20.9, 23.1, 28, NaN, "22", undefined]) assert.throws(() => scaleCbo(cbo, rate), RangeError);
});
