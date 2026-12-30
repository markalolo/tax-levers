// Unit tests for adding changes together and for the test 3 checks. All letter numbers here are made up.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { addEffects, combineChanges, runFund } from "../engine/trust-fund.js";
import { EFFECTS_HEADER, LETTERS, LETTERS_HEADER, gradeLetters, gradeSum, readLetters } from "./ssa-letters.js";
import { readChange } from "./ssa-tables.js";

const same = (n) => ({ 2026: n, 2027: n });
const law = {
  firstYear: 2026, lastYear: 2027, startingFund: 100, taxedPay: same(1000), incomeRate: same(10), costRate: same(14),
  interestFactor: { 2026: 1.05, 2027: 1.21 },
};
const pick = (group, effect75, income, cost) => ({ code: group, group, effect75, change: { incomeRate: same(income), costRate: same(cost) } });

test("changes are added, then the fund is run", () => {
  const both = combineChanges(law, [pick("rate", 2.96, 3, 0), pick("raise", 0.99, 0, -1)]);
  assert.equal(both.effect75, 3.95);
  assert.deepEqual(both.change, { incomeRate: same(3), costRate: same(-1) });
  assert.ok(Math.abs(both.byYear[2027].fund - 132) < 1e-9); // no gap, so only interest: 100, 110, 132
  assert.equal(both.runsOutIn, null);
});

test("no change is today's law, and one change is that change alone", () => {
  const none = combineChanges(law, []), one = pick("age", 0.57, 0, -0.5), alone = runFund(law, one.change);
  assert.equal(none.effect75, 0);
  assert.deepEqual(none.byYear, runFund(law).byYear);
  assert.deepEqual(combineChanges(law, [one]).byYear, alone.byYear);
  assert.equal(combineChanges(law, [one]).effect75, 0.57);
});

test("pairs that must not be added are refused, and missing numbers stop the math", () => {
  assert.throws(() => combineChanges(law, [pick("age", 1, 0, -1), pick("age", 1, 0, -1)]), /one change from each/);
  assert.throws(() => combineChanges(law, [pick("rate", 1, 1, 0), pick("cap", 1, 1, 0)]), /cannot be combined/);
  assert.throws(() => combineChanges(law, [pick("other", 1, 1, 0)]), /Unknown group/);
  assert.throws(() => combineChanges(law, [pick("age", undefined, 0, -1)]), /75-year/);
  assert.throws(() => combineChanges(law, [{ ...pick("age", 1, 0, -1), change: { incomeRate: same(0), costRate: { 2026: 0 } } }]), /Missing number/);
});

test("effects add in hundredths", () => {
  assert.equal(addEffects([0.1, 0.2]), 0.3);
  assert.equal(addEffects([0.65, -0.84]), -0.19);
});

test("the official tables can be combined, one from each group that may go together", () => {
  const read = (path) => readFileSync(new URL(`../data/${path}`, import.meta.url), "utf8");
  const real = JSON.parse(read("social-security-inputs.json"));
  const from = (run, group, effect75) => ({ code: run, group, effect75, change: readChange(read(`raw/ssa/provisions/run${run}.csv`), real).change });
  const picks = [from("201", "rate", 0.89), from("099", "age", 0.57), from("209", "formula", 0.65), from("115", "raise", 0.65)];
  const result = combineChanges(real, picks);
  assert.equal(result.effect75, 2.76);
  assert.equal(Object.keys(result.change.costRate).length, 75);
  assert.deepEqual(result.byYear, combineChanges(real, [...picks].reverse()).byYear);
});

// Six made-up letters: 1.00 and 0.50 alone, 1.40 together.
const urlOf = (id) => LETTERS[id].url ?? "https://www.ssa.gov/OACT/solvency/made-up.pdf";
const dateOf = (id) => LETTERS[id].date + "-10-20".slice((LETTERS[id].date.length - 4));
const letterRow = (id, usable = "yes", reason = "-") => [id, dateOf(id), "2016", urlOf(id), "2026-12-30", usable, reason].join();
const effectRows = (id, total = "1.40", interaction = "-0.10") => [
  `${id},1,provision,rate,Higher rate,1.00,-,5`, `${id},1,provision,age,Higher age,.50,-,5`, `${id},1,provision,other,Small one,negligible,-,5`,
  `${id},1,interaction,-,Interaction,${interaction},-,5`, `${id},1,total,-,Total,${total},never,5`];
const ids = Object.keys(LETTERS);
const files = ({ unusable = [], edit = (l) => l, totals = {} } = {}) => [
  [LETTERS_HEADER, ...ids.map((id) => letterRow(id, ...(unusable.includes(id) ? ["no", "stacked"] : [])))].map(edit).join("\n"),
  [EFFECTS_HEADER, ...ids.filter((id) => !unusable.includes(id)).flatMap((id) => effectRows(id, ...(totals[id] ?? [])))].map(edit).join("\n")];
const run = (options) => gradeLetters(readLetters(...files(options)));

test("test 3 adds each letter's changes and never uses the printed interaction", () => {
  const { graded, result } = run();
  assert.equal(result, "PASS");
  assert.equal(graded.length, 6);
  assert.deepEqual([graded[0].ours, graded[0].total, graded[0].miss, graded[0].rateAndCap], [1.5, 1.4, 0.1, false]);
});

test("test 3's rules, at their edges", () => {
  const grade = (ours, total) => gradeSum(ours, total).grade;
  assert.equal(grade(1.1, 1), "pass");
  assert.equal(grade(0.9, 1), "pass");
  assert.equal(grade(1.11, 1), "close");
  assert.equal(grade(1.2, 1), "close");
  assert.equal(grade(1.21, 1), "fail");
  assert.equal(grade(-1.1, -1), "pass");
  assert.equal(grade(0.1, -0.1), "fail");
});

test("one bad letter decides the result, and too few letters is not a pass", () => {
  assert.equal(run({ totals: { "larson-2023": ["1.30", "-0.20"] } }).result, "CLOSE");
  assert.equal(run({ totals: { "larson-2023": ["1.00", "-0.50"] } }).result, "FAIL");
  assert.equal(run({ unusable: ["larson-2023", "bpc-2016"] }).result, "PASS");
  assert.equal(run({ unusable: ["johnson-2016", "bpc-2016"] }).result, "NOT ENOUGH LETTERS");
  assert.equal(run({ unusable: ["larson-2023", "moore-2025", "bpc-2016"] }).result, "NOT ENOUGH LETTERS");
  assert.equal(run({ unusable: ["johnson-2016", "bpc-2016"], totals: { "larson-2023": ["1.00", "-0.50"] } }).result, "FAIL");
});

test("a bad copy is refused before any result", () => {
  const refuse = (from, to, message) => assert.throws(() => run({ edit: (l) => l.replace(from, to) }), message);
  refuse("larson-2023,2023-07-12", "larson-2023,2023-07-13", /date/);
  refuse("JLarson_20230712", "JLarson_20230713", /link/);
  refuse("ribble-2016,2016-10-20", "other-2016,2016-10-20", /six letters/);
  refuse("effect_75", "effect", /columns/);
  refuse("moore-2025,1,provision,age", "moore-2025,1,provision,retirement", /group/);
  refuse("moore-2025,1,total", "moore-2025,1,sum", /kind/);
  refuse("moore-2025,1,interaction,-,Interaction,-0.10", "moore-2025,1,interaction,-,Interaction,-0.20", /Check the copy/);
  refuse("moore-2025,1,provision,age,Higher age,.50", "moore-2025,1,provision,age,Higher age,.505", /decimals/);
  refuse("moore-2025,1,provision,age,Higher age,.50", "moore-2025,1,provision,age,Higher age,", /Not a number/);
  refuse(/Total,1.40,never,5/, "Total,0.00,never,5", /zero|Check the copy/);
  assert.throws(() => run({ edit: (l) => (l.startsWith("moore-2025,2025") ? l.replace("yes,-", "no,stacked") : l) }), /usable letters only/);
  assert.throws(() => run({ edit: (l) => (l.startsWith("moore-2025,2025") ? l.replace("yes,-", "no,too far off") : l) }), /reason/);
});

test("saved letter files, once they exist, pass every check", () => {
  const path = (name) => new URL(`../data/raw/ssa/letters/${name}`, import.meta.url);
  if (existsSync(path("letters.csv"))) readLetters(readFileSync(path("letters.csv"), "utf8"), readFileSync(path("effects.csv"), "utf8"));
});
