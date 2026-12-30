// The plans saved in tests/plan-before-cap.json, and how they are written down.
// The file was made on December 29, 2026, before the Social Security cap was added to engine/plan.js. Do not remake it.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fitCurves } from "../engine/brackets.js";
import { planEffect } from "../engine/plan.js";
import { shiftRates, todayBrackets, withChanges } from "../site/state.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const newest = (name) => load(name).editions.find((e) => e.edition === "December 2026");
const starts = load("households-2027.json").bracketStarts.single, inputs = load("inputs.json"), fit = fitCurves(inputs), today = todayBrackets(starts);
export const data = {
  inputs, singleStarts: starts, spending: load("spending.json"), averageRate: load("interest-inputs.json").averageInterestRate,
  payroll: load("payroll-baselines.json").editions.Current, corporate: newest("cbo-tests-corporate.json"),
};
const BRACKETS = { today, "all up 2": shiftRates(today, 2), "12% down 4, 37% up 20": withChanges(starts, { 12: -4, 37: 20 }), "one 22% rate": [{ rate: 22, start: 0 }] };
const PARTS = ["brackets", "payroll", "corporate", "revenue", "spending", "interest", "both"];

export function results() {
  const found = {};
  for (const [name, brackets] of Object.entries(BRACKETS)) for (const payrollPoints of [0, 0.1, 1, 1.7, 2]) for (const corporateRate of [21, 22.3]) for (const spending of [[], ["premiums", "freeze"]]) {
    const effect = planEffect(data, { brackets, payrollPoints, corporateRate, spending }, { fit });
    const numbers = PARTS.flatMap((part) => [effect[part].tenYear, ...Object.values(effect[part].byYear)].flatMap((r) => [r.middle, r.from, r.to]));
    // Every number, to a millionth of a billion dollars.
    const all = createHash("sha256").update(numbers.map((n) => (Math.round(n * 1e6) + 0) / 1e6).join()).digest("hex").slice(0, 20);
    found[`${name}, ${payrollPoints} points, ${corporateRate}%, ${spending.join("+") || "no spending"}`] = { in2028: effect.both.byYear[2028].middle.toFixed(6), tenYear: effect.both.tenYear.middle.toFixed(6), all };
  }
  return found;
}
