// The checks listed in docs/bracket-editor.md. None of them uses another group's estimate.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RATES, RESPONSE, estimate, estimateWithRange, sameForAll } from "../engine/engine.js";
import { LOW_END, LOW_END_LARGE, STATUSES, checkBrackets, estimateBrackets, estimateByStatus, fitCurves, largePoints, samePosition, versionC, withLowEnd, withRange } from "../engine/brackets.js";
import { bracketRows, bracketsFor, startIn } from "../engine/bracket-rows.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const inputs = load("inputs.json");
const irs2027 = load("households-2027.json").bracketStarts;
const yearStarts = load("bracket-starts.json").starts;
const fit = fitCurves(inputs);
const near = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);

const today = RATES.map((rate, j) => ({ rate, start: irs2027.single[j] }));
const withRates = (changes) => today.map((b) => ({ ...b, rate: b.rate + (changes[b.rate] ?? 0) }));
const run = (brackets, response) => estimateBrackets(inputs, irs2027.single, brackets, { response, fit });
const none = () => 0;

const groups = [...RATES.map((r) => [r]), RATES, [24, 32, 35, 37], [35, 37]];
const rateOnly = groups.flatMap((g) => [-5, -2, 2, 5].map((points) => Object.fromEntries(g.map((r) => [r, points]))));

test("check 1: with only rates changed, it matches today's engine", () => {
  assert.equal(rateOnly.length, 40);
  for (const changes of rateOnly) {
    for (const end of ["less", "middle", "more"]) {
      const ours = run(withRates(changes), versionC(end));
      const old = estimate(inputs, changes, { response: RESPONSE[end] });
      for (const part of ["beforeBehavior", "behavior", "total"]) {
        near(ours.tenYear[part], old.tenYear[part], 0.1);
        for (const year of Object.keys(old.byYear)) near(ours.byYear[year][part], old.byYear[year][part], 0.1);
      }
    }
  }
});

test("check 1: the range matches too, and so does the path the comparison uses", () => {
  const changes = { 35: 2, 37: 2 };
  const old = estimateWithRange(inputs, changes);
  const ours = withRange((r) => run(withRates(changes), r), versionC);
  near(ours.range.from, old.range.from, 0.1);
  near(ours.range.to, old.range.to, 0.1);
  const yearly = (year) => Object.fromEntries(STATUSES.map((s) => [s, RATES.map((rate, j) => ({ rate: rate + (changes[rate] ?? 0), start: yearStarts[year][s][j] }))]));
  near(estimateByStatus(inputs, yearStarts, yearly, { response: versionC("middle") }).tenYear.total, old.tenYear.total, 0.1);
});

test("check 2: the curves match IRS returns and income in all 28 groups", () => {
  let checked = 0;
  for (const status of STATUSES) RATES.forEach((rate, j) => {
    const g = inputs.irs2023.byTopBracket[status][rate];
    const start = fit.starts[status][j], end = fit.starts[status][j + 1] ?? Infinity;
    const all = fit.curves[status][j](start, end);
    near(all.returns, g.returns, 0.5);
    // Income in the bracket of the people who top out there, leaving out people above it.
    near(all.group - (start * g.returns) / 1e9, g.incomeInTopBracket, 0.0001);
    checked++;
  });
  assert.equal(checked, 28);
});

test("check 2: cutting a bracket in pieces keeps its totals, and no piece is negative", () => {
  for (const status of STATUSES) RATES.forEach((rate, j) => {
    const curve = fit.curves[status][j], start = fit.starts[status][j];
    const end = fit.starts[status][j + 1] ?? Infinity;
    const cuts = [start, ...[0.1, 0.35, 0.8].map((t) => (end === Infinity ? start * (1 + 10 * t) : start + t * (end - start))), end];
    const whole = curve(start, end), sum = { returns: 0, inside: 0, group: 0 };
    for (let i = 0; i < cuts.length - 1; i++) {
      const piece = curve(cuts[i], cuts[i + 1]);
      for (const part of Object.keys(sum)) { assert.ok(piece[part] > 0); sum[part] += piece[part]; }
    }
    for (const part of Object.keys(sum)) near(sum[part] / whole[part], 1, 1e-9);
  });
});

test("check 2: the curve formulas match adding up people one slice at a time", () => {
  for (const j of [2, 6]) {
    const start = fit.starts.single[j], curve = fit.curves.single[j];
    const lo = j === 6 ? start * 1.5 : start + 10000, hi = j === 6 ? start * 3 : start + 30000;
    const steps = 20000, step = (hi - lo) / steps;
    const above = fit.curves.single.slice(j + 1).reduce((t, c, i) => t + c(fit.starts.single[j + 1 + i], fit.starts.single[j + 2 + i] ?? Infinity).returns, 0)
      + curve(hi, fit.starts.single[j + 1] ?? Infinity).returns;
    let inside = (above * (hi - lo)) / 1e9, group = 0;
    for (let i = 0; i < steps; i++) {
      const x = lo + i * step, people = curve(x, x + step).returns, income = x + step / 2;
      inside += (people * (income - lo)) / 1e9;
      group += (people * income) / 1e9;
    }
    const slice = curve(lo, hi);
    near(slice.inside / inside, 1, 1e-6);
    near(slice.group / group, 1, 1e-6);
  }
});

test("check 3: splitting a bracket at the same rate changes nothing", () => {
  for (const start of [5000, 40000, 150000, 600000, 1000000, 5000000]) {
    const rate = today.findLast((b) => b.start <= start).rate;
    const split = [...today, { rate, start }].sort((a, b) => a.start - b.start);
    assert.equal(run(split).tenYear.total, 0);
  }
  // The same is true on top of a rate change.
  const raised = withRates({ 37: 3 });
  near(run([...raised, { rate: 40, start: 2000000 }]).tenYear.total, run(raised).tenYear.total, 1e-6);
});

test("check 4: removing a bracket equals setting its rate to the one below", () => {
  for (let j = 1; j < RATES.length; j++) {
    const removed = run(today.filter((_, i) => i !== j)).tenYear.total;
    near(removed, run(withRates({ [RATES[j]]: RATES[j - 1] - RATES[j] })).tenYear.total, 1e-6);
    assert.ok(removed < 0);
  }
});

test("check 5: a new bracket at twice today's top start, worked by hand", () => {
  // Income above twice the start is (1/2) ^ (returns x start / income) of the bracket's income.
  const byHand = [
    917.153948 * 0.5 ** (870941 * 693750 / 917.153948e9),
    50.852031 * 0.5 ** (49342 * 346875 / 50.852031e9),
    31.298997 * 0.5 ** (33327 * 578100 / 31.298997e9),
    160.402605 * 0.5 ** (144240 * 578125 / 160.402605e9),
  ].reduce((t, x) => t + x, 0) / 1159.70758;
  const ours = run([...today, { rate: 47, start: 661375 * 2 }], none);
  // Ten points on that share of CBO's 1,646.1 billion for 2027, for nine months.
  near(ours.byYear[2027].total, 0.1 * byHand * 1646.1 * 0.75, 0.001);
});

test("check 6: the low-end rule has the right ends and no jumps", () => {
  const large = { 10: 18, 12: 17.6, 22: 15.6 };
  for (const rate of LOW_END) {
    near(largePoints(rate), large[rate], 1e-9);
    for (const end of ["less", "middle", "more"]) {
      const at = (points) => withLowEnd(end)(rate, rate + points);
      for (const p of [0.5, 2, -2]) assert.equal(at(p), RESPONSE[end][rate]);
      for (const p of [large[rate], 40]) near(at(p), LOW_END_LARGE[end], 1e-9);
      near(at(5), at(-5), 1e-12);
      for (let p = 0; p < 30; p += 0.1) assert.ok(at(p + 0.1) >= at(p) && at(p + 0.1) - at(p) < 0.002);
    }
  }
  for (const rate of [24, 32, 35, 37]) assert.equal(withLowEnd("middle")(rate, 70), RESPONSE.middle[rate]);
});

test("check 7: bad input is refused", () => {
  const bad = [
    [], [{ rate: 22, start: 100 }], [{ rate: 71, start: 0 }], [{ rate: -1, start: 0 }], [{ rate: NaN, start: 0 }],
    [{ rate: 10, start: 0 }, { rate: 20, start: 0 }],
    [{ rate: 10, start: 0 }, { rate: 20, start: 50000 }, { rate: 30, start: 40000 }],
    [{ rate: 10, start: 0 }, { rate: 20, start: Infinity }],
  ];
  for (const brackets of bad) assert.throws(() => run(brackets));
  assert.throws(() => estimateBrackets(inputs, irs2027.single, withRates({ 37: 1 }), { fit, lastYear: 2040 }));
});

test("rates of 0 and 70 percent and a single bracket all work", () => {
  assert.ok(Number.isFinite(run([{ rate: 70, start: 0 }]).tenYear.total));
  const gone = run([{ rate: 0, start: 0 }], none).byYear[2028].total;
  const all = RATES.reduce((t, r) => t + (r / 100) * (0.75 * inputs.cboCalendarYear.incomeInBracket[r][2028] + 0.25 * inputs.cboCalendarYear.incomeInBracket[r][2027]), 0);
  near(gone, -all, 1e-6);
});

test("moving a start up lowers revenue and moving it down raises it", () => {
  const moved = (start) => run(today.map((b) => (b.rate === 35 ? { ...b, start } : b)), none).tenYear.total;
  assert.ok(moved(350000) < 0 && moved(230000) > 0);
});

test("other filing statuses move in tandem with single", () => {
  const position = (x, status) => samePosition(x, irs2027.single, irs2027[status]);
  near(position(1000000, "joint"), 1200000, 0.01);
  near(position(1000000, "head"), 1000000, 100);
  near(samePosition(1000000, irs2027.single, fit.starts.separate) * 2, samePosition(1000000, irs2027.single, fit.starts.joint), 0.01);
  RATES.forEach((_, j) => assert.equal(position(irs2027.single[j], "joint"), irs2027.joint[j]));
  assert.equal(samePosition(150, [0, 100, 200, 300, 400, 500, 600], [0, 10, 30, 40, 50, 60, 70]), 20);
});

test("every comparison row builds good brackets, in the right place, for every year", () => {
  const rows = bracketRows(load("older-baseline-2024.json"));
  const groups = load("bracket-tests.json").groups;
  assert.equal(Object.keys(rows).length, 4);
  for (let year = 2026; year <= 2035; year++) {
    for (const g of groups) for (const r of g.rows) assert.ok(Number.isFinite(r[year]));
    for (const [name, row] of Object.entries(rows)) for (const status of STATUSES) {
      const brackets = bracketsFor(yearStarts, row)(year)[status];
      const today = yearStarts[year][status], start = brackets.at(-1).start;
      checkBrackets(brackets);
      // The old top bracket starts inside today's 35 percent bracket. The rest start above today's top.
      if (name === "oldTopBracket") assert.ok(start > today[5] && start < today[6]);
      else assert.ok(start > today[6]);
    }
  }
  assert.equal(rows.overOneMillionAt40.starts.separate, 1000000);
});

test("the starts for the comparison match the method page", () => {
  const rows = bracketRows(load("older-baseline-2024.json"));
  assert.deepEqual(rows.oldTopBracket.starts, { joint: 615100, separate: 307550, head: 580950, single: 546750 });
  assert.equal(startIn(yearStarts, rows.oldTopBracket, "single", 2026), 546750);
  assert.equal(startIn(yearStarts, rows.overOneMillion, "single", 2026), Math.round(1000000 * 640600 / 626350));
  assert.equal(startIn(yearStarts, rows.overTwoAndAHalfMillion, "joint", 2035), Math.round(5000000 * 772100 / 626350));
  assert.equal(bracketsFor(yearStarts, rows.oldTopBracket)(2026).joint.length, 7);
  assert.equal(bracketsFor(yearStarts, rows.overOneMillion)(2026).joint.length, 8);
});
