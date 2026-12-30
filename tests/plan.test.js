// The levers put together. The method is in docs/combining.md.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { budgetEffect } from "../engine/budget.js";
import { fitCurves } from "../engine/brackets.js";
import { scaleCap } from "../engine/cap-cbo.js";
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
  cap: load("cbo-tests-cap.json").editions[0], capChanges: load("social-security-page.json"),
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
  for (const rate of [0, 70]) for (const payrollPoints of [0, 2, 4]) for (const cap of ["", "E3.1", "E2.5", "E2.1"]) {
    const e = effect({ brackets: today.map((b) => ({ ...b, rate })), payrollPoints, corporateRate: 23, cap });
    for (const part of Object.values(e)) for (const r of [part.tenYear, ...Object.values(part.byYear)])
      assert.ok([r.from, r.middle, r.to].every(Number.isFinite) && r.from <= r.middle + 1e-9 && r.middle <= r.to + 1e-9);
  }
});

test("settings outside what was tested are refused", () => {
  for (const payrollPoints of [-0.1, 4.1, NaN]) assert.throws(() => effect({ payrollPoints }));
  for (const corporateRate of [20.9, 23.1, NaN]) assert.throws(() => effect({ corporateRate }));
  // One cap choice at a time, and only the three we have.
  for (const cap of ["E1.1", "E9", "E2.1,E2.5", ["E2.1", "E2.5"], ["E2.1"], [], null]) assert.throws(() => effect({ cap }), RangeError, String(cap));
});

test("removing the cap alone is CBO's row plus our interest, with no range", () => {
  const e = effect({ cap: "E2.1" }), row = data.cap.rows[0], years = Object.keys(e.both.byYear);
  assert.equal(row.name, "No cap, no added benefits");
  const saved = interestSaved(data.averageRate, Object.fromEntries(years.map((y) => [y, row[y]])));
  for (const y of years) {
    for (const part of [e.cap, e.revenue]) same(part.byYear[y], { middle: row[y], from: row[y], to: row[y] });
    same(e.both.byYear[y], { middle: row[y] + saved.byYear[y], from: row[y] + saved.byYear[y], to: row[y] + saved.byYear[y] });
  }
  same(e.revenue.tenYear, { middle: 1893.3, from: 1893.3, to: 1893.3 });
  near(e.both.tenYear.middle, 1893.3 + saved.total);
  same(e.capBenefits.tenYear, { middle: 0, from: 0, to: 0 });
});

test("raising the cap in steps pays for added benefits, and interest runs on what is left", () => {
  const e = effect({ cap: "E3.1" }), { tax, benefits } = scaleCap(data.cap, data.capChanges, "E3.1"), years = Object.keys(e.both.byYear);
  near(e.revenue.tenYear.middle, tax.tenYear);
  near(e.capBenefits.tenYear.middle, -benefits.tenYear);
  assert.ok(benefits.tenYear > 0 && benefits.tenYear < tax.tenYear / 5);
  near(e.interest.tenYear.middle, interestSaved(data.averageRate, Object.fromEntries(years.map((y) => [y, tax.byYear[y] - benefits.byYear[y]]))).total);
  near(e.both.tenYear.middle, tax.tenYear - benefits.tenYear + e.interest.tenYear.middle);
});

test("a cap change leaves the other lines alone, and newly taxed pay owes a higher rate", () => {
  const plan = { brackets: sets[0], payrollPoints: 3, corporateRate: 23 }, without = effect(plan), e = effect({ ...plan, cap: "E2.1" });
  for (const part of ["brackets", "payroll", "corporate"]) assert.deepEqual(e[part], without[part]);
  near(e.cap.byYear[2028].middle, data.cap.rows[0][2028] * (1 + 3 / 12.4));
  for (const k of ["middle", "from", "to"]) near(e.revenue.tenYear[k] - without.revenue.tenYear[k], 1893.3 * (1 + 3 / 12.4));
});

test("workers' half of a Social Security increase, by hand", () => {
  const at = (i, points) => workersShare(law.households[i], points, law.socialSecurityCap);
  assert.deepEqual(at(0, 1), { from: 200, to: 200 }); // half a percent of $40,000
  assert.deepEqual(at(4, 2), { from: 1923, to: 1923 }); // single, above the cap of $192,300
  assert.deepEqual(at(3, 1), { from: 961.5, to: 1500 }); // couple, $300,000: one earner, or an even split
  assert.deepEqual(at(5, 1), { from: 961.5, to: 1923 }); // couple, $1 million
});

test("workers' half of a cap change, by hand", () => {
  const at = (i, points, choice) => workersShare(law.households[i], points, law.socialSecurityCap, choice);
  const is = (found, from, to) => { near(found.from, from); near(found.to, to); };
  for (const choice of ["E3.1", "E2.5", "E2.1"]) assert.deepEqual(at(0, 1, choice), { from: 200, to: 200 }); // pay under the cap: only the rate
  is(at(4, 0, "E2.1"), 8227.4, 8227.4); // $325,000: 6.2% of the $132,700 above the cap
  is(at(4, 0, "E2.5"), 4650, 4650); // 6.2% of the $75,000 above $250,000
  is(at(4, 2, "E2.1"), 8227.4 + 3250, 8227.4 + 3250); // and 1% of all $325,000
  is(at(3, 0, "E2.1"), 0, 6677.4); // couple, $300,000: an even split, or one earner
  is(at(3, 0, "E2.5"), 0, 3100);
  is(at(5, 0, "E2.1"), 38154.8, 50077.4); // couple, $1 million
  is(at(5, 0, "E2.5"), 31000, 46500);
  // Every split of the couple's pay, a dollar step at a time, stays inside.
  const [couple] = [law.households[5]], most = law.socialSecurityCap, owes = (p) => Math.min(p, most) + Math.max(0, p - 250000);
  const { from, to } = at(5, 1.5, "E2.5");
  for (let x = 0; x <= couple.wages; x += 500) {
    const tax = [x, couple.wages - x].reduce((t, p) => t + owes(p) * 0.0695 - Math.min(p, most) * 0.062, 0);
    assert.ok(tax >= from - 1e-6 && tax <= to + 1e-6, String(x));
  }
  // We do not have the 2027 cap when it rises in steps.
  assert.deepEqual(at(4, 1, "E3.1"), { from: 961.5, to: 961.5, capLeftOut: true });
  assert.equal(at(2, 1, "E3.1").capLeftOut, undefined);
});
