import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bracketsForStatus, householdTax, householdTaxWithBrackets, taxFromBrackets } from "../engine/household.js";
import { todayBrackets, withChanges } from "../site/state.js";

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

test("any set of brackets gives the same tax as the older rate-only function", () => {
  const { single } = law.bracketStarts;
  for (const changes of [{}, { 10: 2, 12: 2, 22: 2, 24: 2, 32: 2, 35: 2, 37: 2 }, { 12: -3, 35: 4.5 }])
    for (const h of law.households)
      near(householdTaxWithBrackets(law, h, withChanges(single, changes)), householdTax(law, h, changes), 1e-6);
});

test("hand check: a moved bracket reaches couples in tandem", () => {
  // Married, $1,000,000: taxable 966,800. A 50% bracket from 1.1 times the single top start
  // begins at 1.1 times the joint one, 873,015. That adds 13% of the 93,785 above it.
  const b = [...todayBrackets(law.bracketStarts.single), { rate: 50, start: law.bracketStarts.single[6] * 1.1 }];
  near(bracketsForStatus(law, b, "joint").at(-1).start, 873015);
  near(householdTaxWithBrackets(law, law.households[5], b) - householdTax(law, law.households[5]), 0.13 * 93785);
});
