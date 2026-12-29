// Unit tests on made-up numbers. The comparison with Social Security is tests/compare-social-security.js.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { interestRates, runFund } from "../engine/trust-fund.js";
import { HEADER, RUNS, gradeChange, gradeToday, number, readChange, readCsv } from "./ssa-tables.js";

const near = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);
// Interest of 10 percent, then 20 percent. Factors: 1 + 5%, then 1.1 times 1 + 10%.
const law = {
  firstYear: 2026, lastYear: 2027, startingFund: 100,
  taxedPay: { 2026: 1000, 2027: 1000 }, incomeRate: { 2026: 10, 2027: 10 }, costRate: { 2026: 14, 2027: 14 },
  interestFactor: { 2026: 1.05, 2027: 1.21 },
};

test("interest rates come back out of the factors", () => {
  const rates = interestRates(law.interestFactor, 2026, 2027);
  near(rates[2026], 0.1);
  near(rates[2027], 0.2);
  assert.throws(() => interestRates({ 2026: 1.05 }, 2026, 2027));
});

test("two years of the fund, worked by hand", () => {
  const { byYear, runsOutIn } = runFund(law);
  near(byYear[2026].januaryLevel, (100 / 140) * 100);
  near(byYear[2026].interest, 8); // 10 percent of 100 less half of the 40 gap
  near(byYear[2026].fund, 68); // 100 - 40 + 8
  near(byYear[2027].interest, 9.6); // 20 percent of 68 - 20
  near(byYear[2027].fund, 37.6);
  assert.equal(runsOutIn, null);
});

test("a change adds to both sides, and a zero change does nothing", () => {
  const same = (n) => ({ 2026: n, 2027: n });
  assert.deepEqual(runFund(law, { incomeRate: same(0), costRate: same(0) }), runFund(law));
  const closed = runFund(law, { incomeRate: same(3), costRate: same(-1) });
  near(closed.byYear[2026].cost, 130);
  near(closed.byYear[2027].fund, 132); // no gap, so only interest: 100, 110, 132
});

test("the fund stops in the year it runs out", () => {
  const { byYear, runsOutIn } = runFund({ ...law, startingFund: 30 });
  assert.equal(runsOutIn, 2026);
  assert.deepEqual(Object.keys(byYear), ["2026"]);
});

test("missing numbers stop the math", () => {
  assert.throws(() => runFund({ ...law, taxedPay: { 2026: 1000 } }));
  assert.throws(() => runFund({ ...law, startingFund: undefined }));
  assert.throws(() => runFund(law, { incomeRate: { 2026: 1 }, costRate: { 2026: 0, 2027: 0 } }));
});

const flat = (value, last) => Object.fromEntries(Array.from({ length: last - 2025 }, (_, i) => [2026 + i, value]));
const longLaw = { lastYear: 2100, incomeRate: flat(13, 2100), costRate: flat(15, 2100) };
const table = (edit = (line) => line) => [HEADER, ...Array.from({ length: 76 }, (_, i) => edit(`${2026 + i},14.90,14.00,-.90,${i < 10 ? 150 - i : "---"},-0.10,1.00,1.10`, i))].join("\r\n");

test("a change's table is read, and a bad copy is refused", () => {
  const { change, levels } = readChange(table(), longLaw);
  assert.equal(change.incomeRate[2100], 1);
  assert.equal(change.costRate[2026], -0.1);
  assert.equal(levels[2035], 141);
  assert.equal(levels[2036], undefined); // printed as a mark, not a number
  assert.throws(() => readChange(table((l, i) => (i === 5 ? l.replace("14.00", "14.50") : l)), longLaw), /2031/);
  assert.throws(() => readChange(table((l, i) => (i === 5 ? l.replace("2031", "2032") : l)), longLaw));
  assert.throws(() => readChange(table((l, i) => (i === 5 ? l.replace(",1.00,", ",,") : l)), longLaw));
  assert.throws(() => readChange(table().replace("fund_level", "ratio"), longLaw));
  assert.throws(() => readCsv("a,b\n1"));
  assert.throws(() => number("e"));
  assert.equal(number("-.90"), -0.9);
  assert.equal(Object.keys(RUNS).length, 14);
});

test("the pass rules, at their edges", () => {
  const ran = (fund, runsOutIn) => ({ byYear: { 2026: { fund } }, runsOutIn });
  const published = [{ year: 2026, reserves: 500, cost: 1000 }];
  assert.equal(gradeToday(ran(509, 2034), published, 2034).pass, true);
  assert.equal(gradeToday(ran(511, 2034), published, 2034).pass, false);
  assert.equal(gradeToday(ran(500, 2035), published, 2034).pass, false);
  assert.equal(gradeToday({ byYear: {}, runsOutIn: 2034 }, published, 2034).pass, false);

  const level = (a, b, runsOutIn) => ({ byYear: { 2026: { januaryLevel: a }, 2027: { januaryLevel: b } }, runsOutIn });
  const grade = (result, levels, out) => gradeChange(result, levels, out, 2027).grade;
  assert.equal(grade(level(104, 209, null), { 2026: 100, 2027: 200 }, null), "pass"); // 5 percent of 200 is 10
  assert.equal(grade(level(106, 200, null), { 2026: 100, 2027: 200 }, null), "fail");
  assert.equal(grade(level(100, 4, 2027), { 2026: 100, 2027: 3 }, 2027), "pass");
  assert.equal(grade(level(100, 4, 2027), { 2026: 100, 2027: 3 }, 2026), "close");
  assert.equal(grade(level(100, 4, 2027), { 2026: 100, 2027: 3 }, null), "fail");
});

test("the saved numbers cover every year", () => {
  const inputs = JSON.parse(readFileSync(new URL("../data/social-security-inputs.json", import.meta.url)));
  for (const key of ["taxedPay", "incomeRate", "costRate", "interestFactor"]) {
    assert.equal(Object.keys(inputs[key]).length, 75, key);
    assert.ok(Object.values(inputs[key]).every(Number.isFinite), key);
  }
  assert.deepEqual([inputs.firstYear, inputs.lastYear, inputs.startingFund], [2026, 2100, 2561.3]);
  assert.deepEqual([inputs.taxedPay[2026], inputs.interestFactor[2026], inputs.costRate[2100]], [11043, 1.0136, 20.02]);
});
