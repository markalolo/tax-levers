import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { householdTax, taxFromBrackets } from "../engine/household.js";
import { findCboMatch, fromHash, noChanges, toHash } from "../site/state.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const law = load("households-2027.json");
const near = (a, b, t = 0.01) => assert.ok(Math.abs(a - b) <= t, `${a} is not ${b}`);

test("bracket math matches the amounts printed in the IRS tables", () => {
  const printed = {
    joint: [2560, 11974, 37098, 84714, 120698, 213290.5],
    head: [1825, 7993, 16672, 40480, 58480, 197360],
    single: [1280, 5987, 18549, 42357, 60349, 199237.75],
  };
  for (const [status, amounts] of Object.entries(printed))
    amounts.forEach((tax, i) => near(taxFromBrackets(law.bracketStarts[status][i + 1], law.bracketStarts[status]), tax));
});

test("earned income credit ends where the IRS table says", () => {
  const e = law.earnedIncomeCredit;
  const ends = [[0, "joint", 27684], [0, "other", 20164], [1, "joint", 60787], [1, "other", 53277], [2, "joint", 68029], [2, "other", 60519]];
  for (const [kids, s, end] of ends) near(e[kids].phaseOutStart[s] + e[kids].max / e[kids].phaseOutRate, end, 2);
});

test("hand check: single, $40,000", () => {
  // Taxable 23,400: 1,280 + 12% of 10,600 = 2,552
  near(householdTax(law, law.households[0]), 2552);
  near(householdTax(law, law.households[0], { 10: 2, 12: 2 }), 2552 + 468);
});

test("hand check: single parent, $45,000, two children", () => {
  // Taxable 20,075: 1,825 + 12% of 1,825 = 2,044. Child credit 4,600: 2,044 used, 2,556 refunded.
  // Earned income credit: 7,552 - 21.06% of 20,340 = 3,268.40
  near(householdTax(law, law.households[1]), -2556 - 3268.396);
});

test("child credit is gone for the million-dollar household", () => {
  near(householdTax(law, law.households[5]), 213290.5 + 0.37 * (966800 - 793650));
});

test("share links come back unchanged and bad ones are ignored", () => {
  const c = { ...noChanges(), 10: -1.5, 24: 2, 37: 5 };
  assert.deepEqual(fromHash(toHash(c)), c);
  assert.equal(toHash(noChanges()), "");
  for (const bad of ["", "#x", "#rates-1-2", "#rates-a-0-0-0-0-0-0"]) assert.deepEqual(fromHash(bad), noChanges());
  assert.equal(fromHash("#rates-999-0-0-0-0-0-0")[10], 5);
});

test("CBO comparison appears only for an exact match", () => {
  const rows = load("cbo-tests.json").rows;
  assert.equal(findCboMatch(rows, { ...noChanges(), 35: 2, 37: 2 }).tenYear, 353.3);
  assert.equal(findCboMatch(rows, { ...noChanges(), 35: 2, 37: 2.5 }), undefined);
  assert.equal(findCboMatch(rows, { ...noChanges(), 35: -2, 37: -2 }), undefined);
  assert.equal(findCboMatch(rows, noChanges()), undefined);
});
