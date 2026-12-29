import test from "node:test";
import assert from "node:assert/strict";
import { interestSaved } from "../engine/interest.js";

const near = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);

test("two years of interest saved, worked by hand", () => {
  const s = interestSaved({ 2027: 4, 2028: 5 }, { 2027: 100, 2028: 200 });
  near(s.byYear[2027], 2); // 4 percent of half of 100
  near(s.byYear[2028], 10.1); // 5 percent of 102 plus half of 200
  near(s.total, 12.1);
  near(s.avoidedByEnd[2028], 312.1);
});

test("no change saves nothing, and more borrowing costs the same amount", () => {
  const rates = { 2027: 4, 2028: 5 };
  assert.equal(interestSaved(rates, { 2027: 0, 2028: 0 }).total, 0);
  near(interestSaved(rates, { 2027: -100, 2028: -200 }).total, -12.1);
});

test("missing years, rates, and amounts stop the math", () => {
  assert.throws(() => interestSaved({ 2027: 4 }, { 2027: 1, 2028: 1 }));
  assert.throws(() => interestSaved({ 2027: 4, 2029: 4 }, { 2027: 1, 2029: 1 }));
  assert.throws(() => interestSaved({ 2027: 4 }, { 2027: NaN }));
});
