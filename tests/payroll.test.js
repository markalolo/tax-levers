import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { estimatePayroll, estimatePayrollWithRange, onEarnings, wageCut, withFlatOffset } from "../engine/payroll.js";

const { editions } = JSON.parse(readFileSync(new URL("../data/payroll-baselines.json", import.meta.url)));
const near = (a, b, within) => assert.ok(Math.abs(a - b) <= within, `${a} is not near ${b}`);

// JCX-89-16, Table 1: $10,000 of wages, no benefits, 1 point split evenly, 10 percent income tax rate.
test("matches JCT's own worked example", () => {
  near(10000 * (1 - wageCut(0.005, 0)), 9954, 0.5);
  const r = onEarnings(10000, 1, 0.1, { cut: wageCut(0.005, 0), employeeShare: 1 });
  near(r.beforeOffset, 100, 1e-9);
  near(r.total, 88, 0.5);
});

test("self-employed people have no offset", () => {
  near(onEarnings(100, 1, 0.2, { employeeShare: 0 }).offset, 0, 0);
});

test("no change means no money, and a cut loses money", () => {
  const { Current } = editions;
  assert.equal(estimatePayroll(Current, 0).tenYear, 0);
  assert.ok(estimatePayroll(Current, -1).tenYear < 0);
  for (const points of [-1, 1, 2]) {
    const e = estimatePayrollWithRange(Current, points);
    assert.ok(e.range.from <= e.tenYear && e.tenYear <= e.range.to);
  }
});

test("a 1 point flat estimate by hand, first year counted as nine months", () => {
  const flat = { firstYear: 2030, lastYear: 2031, socialSecurityTax: { 2030: 124, 2031: 124 },
    incomeTaxRateOnLabor: { 2030: 20, 2031: 20 }, combinedRateOnLabor: { 2030: 28, 2031: 28 } };
  near(withFlatOffset(flat, 1, 0).tenYear, 17.5, 1e-9);
  near(withFlatOffset(flat, 1, 0.1).tenYear, 15.75, 1e-9);
});

test("bad input and missing years stop the math", () => {
  assert.throws(() => estimatePayroll(editions.Current, NaN));
  assert.throws(() => estimatePayroll({ ...editions.Current, lastYear: 2037 }, 1));
});
