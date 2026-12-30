// Spending changes added to the plan. The method is in docs/spending.md, parts 2 and 3.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fitCurves } from "../engine/brackets.js";
import { interestSaved } from "../engine/interest.js";
import { RESULT_YEARS, borrowingLeft, planEffect, spendingEffect } from "../engine/plan.js";
import { shiftRates, todayBrackets } from "../site/state.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const starts = load("households-2027.json").bracketStarts.single, inputs = load("inputs.json"), spending = load("spending.json"), budget = load("budget.json");
const data = {
  inputs, singleStarts: starts, spending,
  payroll: load("payroll-baselines.json").editions.Current,
  corporate: load("cbo-tests-corporate.json").editions[0],
  averageRate: load("interest-inputs.json").averageInterestRate,
};
const today = todayBrackets(starts), fit = fitCurves(inputs), years = Array.from({ length: 10 }, (_, i) => 2027 + i);
const effect = (plan) => planEffect(data, { brackets: today, ...plan }, { fit });
const near = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t, `${a} is not within ${t} of ${b}`);
const cbo = (id) => { const c = spending.changes.find((x) => x.id === id); return c.rows[c.use]; };
const deficits = Object.fromEntries(Object.entries(budget.years).map(([y, v]) => [y, v.deficit]));
const taxes = { brackets: shiftRates(today, 2), payrollPoints: 1.5, corporateRate: 22.5 };
// One from each group, or none.
const everyMix = spending.groups.reduce((mixes, g) => mixes.flatMap((mix) => [mix, ...spending.changes.filter((c) => c.group === g.id).map((c) => [...mix, c.id])]), [[]]);

test("with no spending change, nothing moves, with or without the spending file", () => {
  for (const plan of [{}, taxes]) {
    const { spending: none, ...rest } = effect({ ...plan, spending: [] });
    const { spending: _, ...before } = planEffect({ ...data, spending: undefined }, { brackets: today, ...plan }, { fit });
    assert.deepEqual(rest, before);
    assert.deepEqual([none.tenYear.middle, none.byYear[2028].middle, none.items], [0, 0, {}]);
    for (const y of years) assert.equal(rest.both.byYear[y].middle, rest.revenue.byYear[y].middle + rest.interest.byYear[y].middle);
  }
});

test("with only spending, the result is CBO's numbers plus the interest math, with no range", () => {
  assert.equal(everyMix.length, 3 * 2 * 2 * 2 * 5);
  for (const ids of everyMix) {
    const e = effect({ spending: ids });
    const less = Object.fromEntries(years.map((y) => [y, ids.reduce((t, id) => t - cbo(id).byYear[y], 0)]));
    const alone = interestSaved(data.averageRate, less);
    for (const y of years) {
      near(e.spending.byYear[y].middle, less[y]);
      near(e.interest.byYear[y].middle, alone.byYear[y]);
      near(e.both.byYear[y].middle, less[y] + alone.byYear[y]);
    }
    const printed = ids.reduce((t, id) => t - (cbo(id).tenYear ?? years.reduce((s, y) => s + cbo(id).byYear[y], 0)), 0);
    near(e.both.tenYear.middle, printed + alone.total);
    for (const part of [e.spending, e.interest, e.both]) for (const r of [part.tenYear, ...Object.values(part.byYear)]) assert.ok(r.from === r.middle && r.to === r.middle);
    assert.equal(e.revenue.tenYear.middle, 0);
  }
});

test("interest runs once, on taxes and spending together", () => {
  const ids = ["premiums", "defensecut"], both = effect({ ...taxes, spending: ids }), tax = effect(taxes);
  const together = Object.fromEntries(years.map((y) => [y, tax.revenue.byYear[y].middle + both.spending.byYear[y].middle]));
  near(both.interest.tenYear.middle, interestSaved(data.averageRate, together).total);
  assert.deepEqual(both.revenue, tax.revenue); // taxes do not change
  for (const at of [(p) => p.tenYear, (p) => p.byYear[2028], (p) => p.byYear[2036]])
    near(at(both.revenue).middle + at(both.spending).middle + at(both.interest).middle, at(both.both).middle);
});

test("the range covers the taxes only", () => {
  const ids = ["base", "freeze"], both = effect({ ...taxes, spending: ids }), tax = effect(taxes);
  for (const y of years) {
    const r = both.spending.byYear[y];
    assert.ok(r.from === r.middle && r.to === r.middle);
    const wide = (p) => p.both.byYear[y].to - p.both.byYear[y].from;
    near(wide(both), wide(tax));
  }
});

test("minus signs: a cut lowers borrowing and an increase raises it", () => {
  const cut = effect({ spending: ["defensecut"] }), more = effect({ spending: ["defenserequest"] });
  assert.equal(cut.spending.byYear[2028].middle, 29);
  assert.equal(more.spending.byYear[2028].middle, -189);
  assert.ok(cut.interest.byYear[2036].middle > 0 && more.interest.byYear[2036].middle < 0);
});

test("the plan's totals for the largest cut in every group", () => {
  const most = (year) => spending.groups.reduce((t, g) => t + Math.max(...spending.changes.filter((c) => c.group === g.id).map((c) => -cbo(c.id).byYear[year])), 0);
  assert.deepEqual([Math.round(most(2028)), Math.round(most(2036))], [197, 873]);
  near(spendingEffect(spending, ["base", "premiums", "medicaid", "veterans", "freeze"]).total(2036), most(2036));
});

test("2028 and 2036 come back, against today's deficits", () => {
  assert.deepEqual(RESULT_YEARS, [2028, 2036]);
  const none = borrowingLeft(deficits, effect({}));
  for (const y of RESULT_YEARS) assert.ok(none[y].today === deficits[y] && none[y].middle === deficits[y] && none[y].low === deficits[y] && none[y].high === deficits[y]);
  const e = effect({ ...taxes, spending: ["freeze"] }), left = borrowingLeft(deficits, e);
  for (const y of RESULT_YEARS) {
    near(left[y].middle, deficits[y] - e.both.byYear[y].middle);
    assert.ok(left[y].low < left[y].middle && left[y].middle < left[y].high);
  }
});

test("changes that overlap are refused, and so are ones we do not have", () => {
  for (const g of spending.groups) {
    const ids = spending.changes.filter((c) => c.group === g.id).map((c) => c.id);
    for (const a of ids) for (const b of ids) assert.throws(() => effect({ spending: [a, b] }), /Pick only one/, `${a} ${b}`);
  }
  for (const bad of [["nope"], ["premiums", "grants"], [""], ["toString"]]) assert.throws(() => effect({ spending: bad }), RangeError);
  assert.throws(() => planEffect({ ...data, spending: undefined }, { brackets: today, spending: ["premiums"] }, { fit }));
});

test("a missing year stops the math", () => {
  const broken = structuredClone(spending);
  broken.changes.find((c) => c.id === "premiums").rows.outlays.byYear[2030] = null;
  assert.throws(() => spendingEffect(broken, ["premiums"]), /No CBO number/);
});
