// The numbers on the home page: the budget file, and revenue and interest put together.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { budgetEffect } from "../engine/budget.js";
import { estimateBrackets, estimateByStatus, fitCurves, versionC, withLowEnd, withRange } from "../engine/brackets.js";
import { bracketRows, bracketsFor } from "../engine/bracket-rows.js";
import { interestSaved } from "../engine/interest.js";
import { removeBracket, shiftRates, todayBrackets, withChanges } from "../site/state.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const inputs = load("inputs.json"), budget = load("budget.json"), rates = load("interest-inputs.json").averageInterestRate;
const starts = load("households-2027.json").bracketStarts.single;
const today = todayBrackets(starts), fit = fitCurves(inputs);
const effect = (b) => budgetEffect(inputs, rates, starts, b, { fit });
const near = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t, `${a} is not within ${t} of ${b}`);
const sum = (o) => Object.values(o).reduce((t, v) => t + v, 0);

test("each year in the budget file adds up", () => {
  assert.deepEqual(Object.keys(budget.years).map(Number), Array.from({ length: 12 }, (_, i) => 2025 + i));
  for (const [year, y] of Object.entries(budget.years)) {
    near(sum(y.moneyIn), y.totalIn, 0.01);
    near(sum(y.moneyOut), y.totalOut, 0.01);
    near(sum(y.howDecided), y.totalOut, 0.01);
    near(y.totalOut - y.totalIn, y.deficit, 0.01);
    assert.equal(y.status, year === "2025" ? "actual" : "projected");
    if (inputs.cboFiscalYear.deficit[year] !== undefined) near(-inputs.cboFiscalYear.deficit[year], y.deficit, 0.01);
  }
});

test("revenue and its range are the engine's own", () => {
  for (const b of [shiftRates(today, 2), removeBracket(today, 1), withChanges(starts, { 12: -4, 37: 20 })]) {
    const direct = withRange((response) => estimateBrackets(inputs, starts, b, { response, fit }));
    const { revenue } = effect(b);
    near(revenue.tenYear.middle, direct.tenYear.total);
    near(revenue.tenYear.from, direct.range.from);
    near(revenue.tenYear.to, direct.range.to);
    near(revenue.byYear[2028].middle, direct.byYear[2028].total);
  }
});

test("interest is worked out separately for each end of the range", () => {
  const b = shiftRates(today, 5), e = effect(b);
  const ends = ["less", "middle", "more"].map((end) => {
    const { byYear } = estimateBrackets(inputs, starts, b, { response: withLowEnd(end), fit });
    return interestSaved(rates, Object.fromEntries(Object.entries(byYear).map(([y, v]) => [y, v.total])));
  });
  near(e.interest.tenYear.middle, ends[1].total);
  near(e.interest.tenYear.from, Math.min(...ends.map((x) => x.total)));
  near(e.interest.tenYear.to, Math.max(...ends.map((x) => x.total)));
  near(e.both.byYear[2028].middle, e.revenue.byYear[2028].middle + ends[1].byYear[2028]);
});

test("no change is zero everywhere, and a cut adds interest", () => {
  const e = effect(today);
  for (const part of Object.values(e)) assert.deepEqual(part.tenYear, { middle: 0, from: 0, to: 0 });
  assert.ok(effect(shiftRates(today, -1)).interest.tenYear.middle < 0);
});

test("the comparison in the warning is the recorded result: 103.5 billion", () => {
  const yearStarts = load("bracket-starts.json").starts;
  const row = bracketRows(load("older-baseline-2024.json")).overTwoAndAHalfMillion;
  const ours = withRange((response) => estimateByStatus(inputs, yearStarts, bracketsFor(yearStarts, row), { response, firstYear: 2026, lastYear: 2035 }), versionC);
  assert.equal(ours.tenYear.total.toFixed(1), "103.5");
  for (const group of load("bracket-tests.json").groups) assert.ok(group.rows[2].tenYear < ours.range.from);
});
