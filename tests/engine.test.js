import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RATES, estimate, estimateWithRange, growthFactor, ordinaryIncomeOfTopBracketGroup } from "../engine/engine.js";

const inputs = JSON.parse(readFileSync(new URL("../data/inputs.json", import.meta.url)));
const near = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);

test("IRS tax at each rate equals the rate times the income", () => {
  for (const r of RATES) near(inputs.irs2023.taxAtRate[r], (inputs.irs2023.incomeAtRate[r] * r) / 100, 0.01);
});

test("the two IRS tables agree on income taxed at 37 percent", () => {
  const sum = Object.values(inputs.irs2023.byTopBracket).reduce((t, s) => t + s[37].incomeInTopBracket, 0);
  near(sum, inputs.irs2023.incomeAtRate[37], 0.01);
});

test("IRS and CBO 2023 ordinary income are within 1 percent", () => {
  const irs = RATES.reduce((t, r) => t + inputs.irs2023.incomeAtRate[r], 0);
  const cbo = inputs.cboCalendarYear.ordinaryTaxableIncome[2023];
  near(irs / cbo, 1, 0.01);
});

test("a group's ordinary income is never more than its total taxable income", () => {
  for (const r of RATES) {
    const all = Object.values(inputs.irs2023.byTopBracket).reduce((t, s) => t + s[r].allTaxableIncome, 0);
    const ordinary = ordinaryIncomeOfTopBracketGroup(inputs, r);
    assert.ok(ordinary > 0 && ordinary <= all * 1.001, `${r}: ${ordinary} against ${all}`);
  }
});

test("no change gives zero", () => assert.equal(estimate(inputs, {}).tenYear.total, 0));

test("hand check: 1 point on the 37 percent rate, no behavior, fiscal 2027 is nine months", () => {
  const grow = inputs.cboCalendarYear.ordinaryTaxableIncome[2027] / inputs.cboCalendarYear.ordinaryTaxableIncome[2023];
  near(estimate(inputs, { 37: 1 }, { response: 0 }).byYear[2027].total, 0.01 * 1159.70758 * grow * 0.75, 1e-6);
});

test("behavior shrinks a rate increase and the losses from a cut", () => {
  assert.ok(estimate(inputs, { 37: 2 }).tenYear.behavior < 0);
  assert.ok(estimate(inputs, { 37: -2 }).tenYear.behavior > 0);
});

test("the range surrounds the middle for increases and cuts", () => {
  for (const points of [2, -2]) {
    const e = estimateWithRange(inputs, { 35: points, 37: points });
    assert.ok(e.range.from < e.tenYear.total && e.tenYear.total < e.range.to);
  }
});

test("bad inputs are refused", () => {
  assert.throws(() => estimate(inputs, { 15: 2 }));
  assert.throws(() => estimate(inputs, { 37: NaN }));
  assert.throws(() => growthFactor(inputs, 2040, 37));
});
