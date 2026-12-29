import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VERSION_E, WAGE_CUT, capYear, estimateCap, estimateCapWithRange } from "../engine/cap.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const { tests } = load("cap-inputs.json");
const { editions } = load("payroll-baselines.json");
const near = (a, b, within) => assert.ok(Math.abs(a - b) <= within, `${a} is not near ${b}`);

// 1,000 taxed, 200 above the cap, all employees, 30 percent income tax rate.
const simple = {
  abovePerTaxedDollar: 0.2, shareOfAboveTaxed: 1, selfEmployedShareOfAbove: 0, healthPerAboveDollar: 0,
  affectedPayPerAboveDollar: 2, firstYearShare: 0.6, rates: { "all years": { used: 30, extraMedicare: 0 } },
};

test("before the offset, it is 12.4 percent of the newly taxed pay", () => {
  near(capYear(1000, simple, 2027, { offset: false }), 24.8, 1e-9);
});

test("the wage cut keeps the employer's total cost the same", () => {
  // $100 newly taxed: pay falls by the cut, and so does everything that rides on it.
  const cost = (pay, rate) => pay * (1 + 0.0145 + 0.17 + rate);
  near(cost(100 * (1 - WAGE_CUT), 0.062), cost(100, 0), 1e-9);
});

test("the offset is the wage cut times all the taxes on it", () => {
  near(capYear(1000, simple, 2027), 24.8 - 200 * WAGE_CUT * (0.124 + 0.029 + 0.3), 1e-9);
});

test("self-employed people have no wage cut, only the deduction", () => {
  near(capYear(1000, { ...simple, selfEmployedShareOfAbove: 1 }, 2027), 24.8 * (1 - 0.15), 1e-9);
});

test("people above a new cap do not lose Social Security tax on the wage cut", () => {
  const gain = capYear(1000, { ...simple, shareOfNewTaxFromPeopleAboveNewCap: 1 }, 2027) - capYear(1000, simple, 2027);
  near(gain, 200 * WAGE_CUT * 0.124, 1e-9);
});

test("the shift and the lower reporting both reduce the total", () => {
  const withHealth = { ...simple, healthPerAboveDollar: 0.03 };
  assert.ok(capYear(1000, withHealth, 2027) < capYear(1000, simple, 2027));
  assert.ok(capYear(1000, simple, 2027, { response: 0.15 }) < capYear(1000, simple, 2027));
});

test("version E moves 0.4 percent of pay for each of 12.4 points", () => {
  const C = capYear(1000, simple, 2027, { healthResponse: 0 });
  const moved = 400 * 0.004 * 12.4; // 400 is all the pay of the people affected
  near(C - capYear(1000, simple, 2027, VERSION_E), moved * (0.124 + 0.029), 1e-9);
  near(C - capYear(1000, simple, 2027, { ...VERSION_E, shiftedPayIsIncomeTaxed: false }), moved * (0.124 + 0.029 + 0.3), 1e-9);
});

test("the first year uses its own share, and the estimate sits in its range", () => {
  const e = estimateCap({ firstYear: 2027, lastYear: 2028, socialSecurityTax: { 2027: 100, 2028: 100 } }, simple);
  near(e.byYear[2027], 0.6 * e.byYear[2028], 1e-9);
  const r = estimateCapWithRange(editions.Current, tests["December 2026, no cap"]);
  assert.ok(r.range.from <= r.tenYear && r.tenYear <= r.range.to);
});

test("a missing year stops the estimate", () => {
  assert.throws(() => estimateCap({ firstYear: 2027, lastYear: 2027, socialSecurityTax: {} }, simple));
});
