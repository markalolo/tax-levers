// The levers put together. The method is in docs/combining.md.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { budgetEffect } from "../engine/budget.js";
import { fitCurves } from "../engine/brackets.js";
import { interestSaved } from "../engine/interest.js";
import { estimatePayroll, estimatePayrollWithRange } from "../engine/payroll.js";
import { averageNextDollarRate, payrollBaselineFor, planEffect, workersShare } from "../engine/plan.js";
import { addBracket, removeBracket, setRate, shiftRates, todayBrackets, withChanges } from "../site/state.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const law = load("households-2027.json"), starts = law.bracketStarts.single, inputs = load("inputs.json");
const data = {
  inputs, singleStarts: starts,
  payroll: load("payroll-baselines.json").editions.Current,
  corporate: load("cbo-tests-corporate.json").editions[0],
  averageRate: load("interest-inputs.json").averageInterestRate,
};
const today = todayBrackets(starts), fit = fitCurves(inputs);
const effect = (plan) => planEffect(data, { brackets: today, ...plan }, { fit });
const near = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t, `${a} is not within ${t} of ${b}`);
const same = (a, b) => ["middle", "from", "to"].forEach((k) => near(a[k], b[k]));
const sets = [shiftRates(today, 2), shiftRates(today, -3), removeBracket(today, 1), withChanges(starts, { 12: -4, 37: 20 }), [{ rate: 22, start: 0 }], setRate(addBracket(today, 1000000), 7, 50)];

test("with today's brackets, Social Security is the payroll engine alone", () => {
  for (const points of [0.1, 1, 2]) {
    const e = effect({ payrollPoints: points }), alone = estimatePayrollWithRange(data.payroll, points);
    for (const part of [e.payroll, e.revenue]) {
      same(part.tenYear, { middle: alone.tenYear, ...alone.range });
      for (const y of Object.keys(alone.byYear)) near(part.byYear[y].middle, alone.byYear[y]);
    }
    near(e.interest.tenYear.middle, interestSaved(data.averageRate, alone.byYear).total);
  }
});

test("a new bracket that changes no rate leaves Social Security alone", () => {
  const split = planEffect(data, { brackets: addBracket(today, 30000), payrollPoints: 1 }, { fit });
  near(split.revenue.tenYear.middle, estimatePayroll(data.payroll, 1).tenYear);
});

test("with today's Social Security rate, the result is the bracket math alone", () => {
  for (const brackets of sets) {
    const e = effect({ brackets }), alone = budgetEffect(inputs, data.averageRate, starts, brackets, { fit });
    for (const part of ["revenue", "interest", "both"]) {
      same(e[part].tenYear, alone[part].tenYear);
      for (const y of Object.keys(alone[part].byYear)) same(e[part].byYear[y], alone[part].byYear[y]);
    }
  }
});

test("no change is zero everywhere", () => {
  for (const part of Object.values(effect({}))) same(part.tenYear, { middle: 0, from: 0, to: 0 });
});

test("higher brackets make a Social Security increase raise less, and lower ones more", () => {
  const alone = effect({ payrollPoints: 1 }).payroll.tenYear.middle;
  const line = (brackets) => effect({ brackets, payrollPoints: 1 }).payroll.tenYear.middle;
  assert.ok(line(shiftRates(today, 5)) < alone && line(shiftRates(today, -5)) > alone);
});

test("the average rate on a next dollar, checked by hand", () => {
  // The average is over whole brackets, so 2 points on every rate adds exactly 2 points,
  // and one rate for everyone averages to that rate.
  const r = averageNextDollarRate(inputs, fit, starts, shiftRates(today, 2), 2028);
  near(r.after - r.before, 2);
  near(averageNextDollarRate(inputs, fit, starts, [{ rate: 22, start: 0 }], 2028).after, 22);
  // Every rate at zero takes CBO's rate to zero, and the combined rate to the payroll part.
  const none = payrollBaselineFor(inputs, fit, data.payroll, starts, today.map((b) => ({ ...b, rate: 0 })));
  near(none.incomeTaxRateOnLabor[2028], 0);
  near(none.combinedRateOnLabor[2028], data.payroll.combinedRateOnLabor[2028] - data.payroll.incomeTaxRateOnLabor[2028]);
});

test("lines add up to the total, and the ends are the lows and highs added", () => {
  const e = effect({ brackets: sets[3], payrollPoints: 1.5, corporateRate: 22.5 });
  for (const at of [(p) => p.tenYear, (p) => p.byYear[2028]])
    for (const k of ["middle", "from", "to"]) {
      near(at(e.brackets)[k] + at(e.payroll)[k] + at(e.corporate)[k], at(e.revenue)[k]);
    }
  near(e.revenue.tenYear.middle + e.interest.tenYear.middle, e.both.tenYear.middle);
});

test("the corporate rate is CBO's number, with no range of its own", () => {
  const e = effect({ corporateRate: 23 });
  same(e.corporate.tenYear, { middle: 309.8, from: 309.8, to: 309.8 });
  same(e.revenue.byYear[2028], { middle: 30.6, from: 30.6, to: 30.6 });
  near(effect({ corporateRate: 22 }).revenue.tenYear.middle, 154.9);
  // It does not change the other lines.
  same(effect({ brackets: sets[0], payrollPoints: 1, corporateRate: 23 }).payroll.tenYear, effect({ brackets: sets[0], payrollPoints: 1 }).payroll.tenYear);
});

test("the largest settings still give real numbers, in order", () => {
  for (const rate of [0, 70]) for (const payrollPoints of [0, 2]) {
    const e = effect({ brackets: today.map((b) => ({ ...b, rate })), payrollPoints, corporateRate: 23 });
    for (const part of Object.values(e)) for (const r of [part.tenYear, ...Object.values(part.byYear)])
      assert.ok([r.from, r.middle, r.to].every(Number.isFinite) && r.from <= r.middle + 1e-9 && r.middle <= r.to + 1e-9);
  }
});

test("settings outside what was tested are refused", () => {
  for (const payrollPoints of [-0.1, 2.1, NaN]) assert.throws(() => effect({ payrollPoints }));
  for (const corporateRate of [20.9, 23.1, NaN]) assert.throws(() => effect({ corporateRate }));
});

test("workers' half of a Social Security increase, by hand", () => {
  const at = (i, points) => workersShare(law.households[i], points, law.socialSecurityCap);
  assert.deepEqual(at(0, 1), { from: 200, to: 200 }); // half a percent of $40,000
  assert.deepEqual(at(4, 2), { from: 1923, to: 1923 }); // single, above the cap of $192,300
  assert.deepEqual(at(3, 1), { from: 961.5, to: 1500 }); // couple, $300,000: one earner, or an even split
  assert.deepEqual(at(5, 1), { from: 961.5, to: 1923 }); // couple, $1 million
});
