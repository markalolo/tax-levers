// Unit tests on made-up numbers. The comparisons with Social Security are in tests/compare-retirement.js.
import test from "node:test";
import assert from "node:assert/strict";
import { benefitShare, pairIncome, retirementFund, runOutRange, scaleRate } from "../engine/retirement-fund.js";
import { FUND_HEADER, PAIRS_HEADER, RUNS_HEADER, STEPS_HEADER, gradePair, gradeRate, gradeRetirementToday, readPairs, readRetirementLaw, readRuns, readSteps, resultOf } from "./retirement-tables.js";

const near = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);
const same = (n) => ({ 2026: n, 2027: n });
const effect = (income, cost) => ({ incomeRate: same(income), costRate: same(cost) });
const law = {
  firstYear: 2026, lastYear: 2027, startingFund: 100, taxedPay: same(1000), incomeRate: same(11.6), costRate: same(18), disabilityCostRate: same(2),
  interestFactor: same(1),
};
const share = 10.6 / 12.4;

test("with no change, the retirement fund is today's law", () => {
  const { byYear, runsOutIn, payable, gapIn } = retirementFund(law);
  near(byYear[2026].fund, 36);
  assert.equal(runsOutIn, 2027);
  near(gapIn(2027), -6.4);
  near(payable(2027), (10.6 / 17) * 100); // 1.0 of the income is tax on benefits, which comes off both sides
});

test("a rate is scaled straight from the official table", () => {
  const flat = scaleRate(effect(4.6, -0.23), 2, 2026, 2027);
  near(flat.incomeRate[2026], 2);
  near(flat.costRate[2027], -0.1);
  const rising = scaleRate(effect(4.6, 0), { 2026: 0, 2027: 1 }, 2026, 2027);
  near(rising.incomeRate[2026], 0);
  near(rising.incomeRate[2027], 1);
  assert.throws(() => scaleRate(effect(4.6, 0), { 2026: 1 }, 2026, 2027), /Missing/);
});

test("rate and cap income follow the scheduled shares, and lower benefits follow cost", () => {
  const { change } = retirementFund(law, { points: 1, rateTable: effect(4.6, -0.46) });
  near(change.incomeRate[2026], share);
  near(change.costRate[2026], -0.09); // 18 of the 20 in cost
  const cap = retirementFund(law, { cap: effect(2.48, 0.5) }).change;
  near(cap.incomeRate[2026], 2.48 * share);
  near(cap.costRate[2026], 0.45);
});

test("a rate change and a cap change need the pair switched on, and then the extra is added", () => {
  const picks = { points: 1, rateTable: effect(4.6, 0), cap: effect(2.48, 0) };
  assert.throws(() => retirementFund(law, picks), /cannot be combined/);
  near(pairIncome(1, 2.48), 0.2);
  near(retirementFund(law, picks, { pair: true }).change.incomeRate[2026], (1 + 2.48 + 0.2) * share);
});

test("benefit changes: shares, scaling, and adding to the rest", () => {
  near(benefitShare("everyone", "middle", 0.9), 0.9);
  near(benefitShare("everyone", "low", 0.9), share);
  near(benefitShare("retirees", "high", 0.9), 1.2);
  assert.throws(() => benefitShare("other", "middle", 0.9), /Unknown/);
  const cut = retirementFund(law, { benefit: { change: effect(0.1, 1), kind: "everyone", scale: -2 } });
  near(cut.change.costRate[2026], -1.8);
  near(cut.change.incomeRate[2026], -0.18);
  near(cut.payable(2026), (10.6 / (16.2 - 0.82)) * 100);
  const all = retirementFund(law, { points: 1, rateTable: effect(4.6, 0), benefit: { change: effect(0, -1), kind: "retirees" } });
  near(all.gapIn(2026), 11.6 + share - 17);
});

test("missing numbers stop the math", () => {
  assert.throws(() => retirementFund(law, { points: 1 }), /rate table/);
  assert.throws(() => retirementFund({ ...law, disabilityCostRate: { 2026: 2 } }, { cap: effect(1, 1) }));
  assert.throws(() => retirementFund(law, { cap: { incomeRate: { 2026: 1 }, costRate: same(0) } }));
});

test("the range of run-out years", () => {
  const r = runOutRange(law, { benefit: { change: effect(0, -1), kind: "retirees" } });
  assert.deepEqual(r, { middle: 2027, first: 2027, last: 2027, spread: 0 });
  // Low and middle run out in 2027. High, 1.2 times the cut, lasts.
  assert.deepEqual(runOutRange(law, { benefit: { change: effect(0, -1.3), kind: "retirees" } }), { middle: 2027, first: 2027, last: null, spread: 1 });
});

const combined = { firstYear: 2026, lastYear: 2100, taxedPay: {}, interestFactor: {} };
const rates = ["year,oasi_income_rate,oasi_cost_rate,di_cost_rate,oasdi_cost_rate", ...Array.from({ length: 75 }, (_, i) => `${2026 + i},11,14,1.5,15.5`)].join("\n");
const fund = [FUND_HEADER, ...Array.from({ length: 7 }, (_, i) => `${2025 + i},80,10,10,100,150,${1000 - 50 * i}`)].join("\n");

test("the retirement fund's tables are read, and a bad copy is refused", () => {
  const { law: read, published } = readRetirementLaw(combined, rates, fund);
  assert.deepEqual([read.startingFund, read.costRate[2100], published.length, published[0].year], [1000, 14, 6, 2026]);
  assert.throws(() => readRetirementLaw(combined, rates.replace("2030,11,14", "2030,11,15"), fund), /2030/);
  assert.throws(() => readRetirementLaw(combined, rates, fund.replace("2028,80", "2028,90")), /2028/);
  assert.throws(() => readRetirementLaw(combined, rates, fund.replace(",850", ",840")), /follow/);
});

test("extra tables and rate steps are read, and a bad copy is refused", () => {
  const row = (code, run) => `${code},${run},2035,1.00,https://example.test/table_run${run}.html,2026-12-30,yes,-`;
  const text = [RUNS_HEADER, row("E1.8", "111"), row("E1.9", "222")].join("\n");
  assert.equal(readRuns(text, ["E1.8", "E1.9"])[0].runsOut, 2035);
  assert.throws(() => readRuns(text, ["E2.5"]), /E2\.5/);
  assert.equal(readRuns(text.replace("222,2035,1.00", "222,-,-").replace(/yes,-$/, "no,not_only_rate"), ["E1.8", "E1.9"])[1].usable, "no");
  assert.throws(() => readRuns(text.replace(/yes,-$/, "no,not_only_rate"), ["E1.8", "E1.9"]), /unusable/);
  assert.throws(() => readRuns(text.replace("run111.html", "run112.html"), ["E1.8", "E1.9"]), /E1\.8/);
  const steps = [STEPS_HEADER, "X,2028,2030,0.1,0.3", "X,2031,2100,0.3,0.3"].join("\n");
  const points = readSteps(steps, "X", 2026, 2100);
  assert.equal(points[2027], 0);
  near(points[2029], 0.2);
  near(points[2100], 0.3);
  assert.throws(() => readSteps(steps.replace("2031,2100", "2031,2099"), "X", 2026, 2100), /reach/);
  assert.throws(() => readSteps(steps.replace("2031,2100", "2030,2100"), "X", 2026, 2100), /years/);
});

test("the pass rules, at their edges", () => {
  const ran = (end, runsOutIn, pays) => ({ byYear: { 2026: { fund: end } }, runsOutIn, payable: () => pays });
  const published = [{ year: 2026, reserves: 500, cost: 1000 }], facts = { runsOutIn: 2032, pays: 78, pays2100: 78 };
  assert.equal(gradeRetirementToday(ran(509, 2032, 79), published, facts).pass, true);
  assert.equal(gradeRetirementToday(ran(511, 2032, 79), published, facts).pass, false);
  assert.equal(gradeRetirementToday(ran(509, 2033, 79), published, facts).pass, false);
  assert.equal(gradeRetirementToday(ran(509, 2032, 79.1), published, facts).pass, false);

  const rate = (a, b, x, y) => gradeRate(effect(a, 0), effect(b, 0), x, y, 2026, 2027).grade;
  assert.equal(rate(0.5, 0.55, 2035, 2035), "pass");
  assert.equal(rate(2.1, 2, 2035, 2035), "pass");
  assert.equal(rate(2.11, 2, 2035, 2035), "fail");
  assert.equal(rate(2, 2, 2034, 2035), "close");
  assert.equal(rate(2, 2, 2033, 2035), "fail");
  assert.equal(rate(2, 2, null, 2035), "fail");
  assert.equal(resultOf(["pass", "not graded"]), "PASS");
  assert.equal(resultOf(["not graded"]), "NOT TESTED");
  assert.equal(resultOf(["pass", "close"]), "CLOSE");
  assert.equal(resultOf(["close", "fail"]), "FAIL");
});

test("a rate and cap pair is read and graded", () => {
  const row = (credit, together, overlap) => [PAIRS_HEADER, `made-up,2020-01-01,2019,https://www.ssa.gov/OACT/solvency/x.pdf,2026-12-30,3,1,1.00,2.48,${credit},${together},${overlap}`].join("\n");
  const grade = (...args) => gradePair(readPairs(row(...args))[0]);
  near(grade("none", "3.68", "-").ourExtra, 0.2);
  assert.equal(grade("none", "3.68", "-").grade, "pass");
  assert.equal(grade("none", "-", "0.20").grade, "pass");
  assert.equal(grade("none", "3.48", "-").grade, "close"); // straight adding would have been right
  assert.equal(grade("none", "3.00", "-").grade, "fail");
  assert.equal(grade("some", "3.00", "-").grade, "not graded");
  assert.throws(() => grade("none", "3.68", "0.20"), /together or overlap/);
});
