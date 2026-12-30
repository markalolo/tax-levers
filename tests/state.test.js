// The bracket editor's rules, the share links, and the "How sure are we" levels.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  MAX_BRACKETS, MAX_START, addBracket, confidence, findCboMatch, fromHash, isSettingsHash, isToday, moveStart, rateAt,
  PAYROLL_RATES, changedLevers, nearestPayrollRate, payrollPoints, planFromHash, planLevel, planToHash, readLever, todayPlan,
  readDollars, removeBracket, setRate, shiftRates, startLimits, toHash, todayBrackets, withChanges,
} from "../site/state.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const starts = load("households-2027.json").bracketStarts.single;
const rows = load("cbo-tests.json").rows;
const today = todayBrackets(starts);
const with50 = [...today, { rate: 50, start: 1000000 }];

test("editing: rates stay between 0 and 70, in tenths", () => {
  assert.equal(setRate(today, 6, 39.6)[6].rate, 39.6);
  assert.equal(setRate(today, 6, 39.64)[6].rate, 39.6);
  assert.equal(setRate(today, 0, -5)[0].rate, 0);
  assert.equal(setRate(today, 0, 900)[0].rate, 70);
  assert.equal(setRate(today, 0, NaN), today);
  assert.deepEqual(shiftRates(today, 1).map((b) => b.rate), [11, 13, 23, 25, 33, 36, 38]);
  assert.equal(today[0].rate, 10); // the original is untouched
});

test("editing: a start can move up to its neighbors but not past them", () => {
  assert.deepEqual(startLimits(today, 1), { low: 1, high: starts[2] - 1 });
  assert.equal(moveStart(today, 1, 20000)[1].start, 20000);
  assert.equal(moveStart(today, 1, starts[2]), null);
  assert.equal(moveStart(today, 1, 0), null);
  assert.equal(moveStart(today, 0, 500), null);
  assert.equal(moveStart(today, 6, MAX_START)[6].start, MAX_START);
  assert.equal(moveStart(today, 6, MAX_START + 1), null);
  assert.equal(moveStart(today, 6, NaN), null);
});

test("editing: removing a bracket taxes its income at the rate just below", () => {
  const b = removeBracket(today, 1);
  assert.equal(b.length, 6);
  assert.equal(rateAt(b, 20000), 10);
  assert.equal(removeBracket(today, 0), today); // the first one stays
});

test("editing: a new bracket starts at the rate its income pays now", () => {
  const b = addBracket(today, 1000000);
  assert.deepEqual(b.at(-1), { rate: 37, start: 1000000 });
  assert.ok(isToday(b, starts));
  assert.deepEqual(addBracket(today, 30000)[2], { rate: 12, start: 30000 });
  for (const bad of [0, -5, 1.5, NaN, starts[3], MAX_START + 1]) assert.equal(addBracket(today, bad), null);
  let full = today;
  for (let x = 1; full.length < MAX_BRACKETS; x++) full = addBracket(full, 700000 + x);
  assert.equal(addBracket(full, 900000), null);
});

test("typed amounts", () => {
  assert.equal(readDollars("$1,250,000"), 1250000);
  assert.equal(readDollars(" 52025 "), 52025);
  for (const bad of ["", "abc", "-5", "1e6", "12k", "$"]) assert.ok(Number.isNaN(readDollars(bad)), bad);
});

test("share links hold any set of brackets and come back unchanged", () => {
  const flat = [{ rate: 22, start: 0 }];
  const odd = addBracket(setRate(removeBracket(today, 1), 5, 39.6), 2500000);
  let full = today;
  for (let x = 1; full.length < MAX_BRACKETS; x++) full = addBracket(full, MAX_START - x);
  for (const b of [with50, flat, odd, full, shiftRates(today, -20), addBracket(today, 1000000)])
    assert.deepEqual(fromHash(toHash(b, starts, 2027), starts), b);
  assert.equal(toHash(today, starts, 2027), "");
  assert.equal(toHash(flat, starts, 2027), "#brackets-2027-22_0");
  assert.match(toHash(odd, starts, 2027), /^#[\w.-]+$/); // nothing that email or chat would break
});

test("links that make no sense are refused", () => {
  for (const bad of ["", "#x", "#gap", "#brackets-", "#brackets-2027", "#brackets-2027-22_5", "#brackets-2027-71_0", "#brackets-2027-10_0-20_0",
    "#brackets-2027-10_0-20_500-30_400", "#brackets-2027-10_0-20_999999999", "#brackets-2027-10_0-x_5", "#brackets-2027-10_0-",
    `#brackets-2027-${Array.from({ length: MAX_BRACKETS + 1 }, (_, i) => `10_${i}`).join("-")}`,
    "#rates-1-2", "#rates-a-0-0-0-0-0-0"]) assert.equal(fromHash(bad, starts), null, bad);
  assert.ok(isSettingsHash("#rates-1-2") && isSettingsHash("#brackets-9") && !isSettingsHash("#gap") && !isSettingsHash(""));
});

test("links from the first version still open", () => {
  // Copied from the old toHash: 10% down 1.5, 24% up 2, 37% up 5.
  assert.deepEqual(fromHash("#rates-m15-0-0-20-0-0-50", starts), withChanges(starts, { 10: -1.5, 24: 2, 37: 5 }));
  assert.equal(findCboMatch(rows, fromHash("#rates-20-20-20-20-20-20-20", starts), starts).tenYear, 2933.1);
  assert.equal(fromHash("#rates-999-0-0-0-0-0-0", starts)[0].rate, 15); // the old limit of 5 points
  assert.deepEqual(fromHash("#rates-0-0-0-0-0-0-0", starts), today);
});

test("the CBO comparison appears only for an exact match", () => {
  assert.equal(findCboMatch(rows, withChanges(starts, { 35: 2, 37: 2 }), starts).tenYear, 353.3);
  assert.equal(findCboMatch(rows, withChanges(starts, { 35: 2, 37: 2.5 }), starts), undefined);
  assert.equal(findCboMatch(rows, withChanges(starts, { 35: -2, 37: -2 }), starts), undefined);
  assert.equal(findCboMatch(rows, today, starts), undefined);
  assert.equal(findCboMatch(rows, moveStart(withChanges(starts, { 35: 2, 37: 2 }), 6, 700000), starts), undefined);
});

test("how sure are we", () => {
  const of = (b) => confidence(b, starts, rows);
  const plain = { cut: false, low: false, veryHigh: false };
  assert.deepEqual(of(today), { level: "none", ...plain });
  assert.deepEqual(of(withChanges(starts, { 35: 2, 37: 2 })), { level: "checked", ...plain });
  assert.deepEqual(of(withChanges(starts, { 12: 2 })), { level: "near", ...plain });
  assert.deepEqual(of(withChanges(starts, { 37: 3 })), { level: "beyond", ...plain });
  assert.deepEqual(of(withChanges(starts, { 12: 3 })), { level: "beyond", ...plain, low: true });
  assert.deepEqual(of(withChanges(starts, { 37: -1 })), { level: "beyond", ...plain, cut: true });
  assert.deepEqual(of(with50), { level: "noEstimate", ...plain }); // at 1 million exactly, no warning
  assert.deepEqual(of(removeBracket(today, 1)), { level: "noEstimate", ...plain, cut: true, low: true });
  assert.deepEqual(of(moveStart(today, 3, 100000)), { level: "noEstimate", ...plain, low: true });
  assert.deepEqual(of(moveStart(today, 6, 700000)), { level: "noEstimate", ...plain, cut: true });
  const over = [...today, { rate: 39.6, start: 1000001 }];
  assert.deepEqual(of(over), { level: "noEstimate", ...plain, veryHigh: true });
  assert.equal(of(addBracket(today, 2500000)).veryHigh, true);
});

const plan = (changes) => ({ ...todayPlan(starts), ...changes });

test("links hold every lever, and links with only brackets keep their old form", () => {
  assert.equal(planToHash(plan({}), starts, 2027), "");
  assert.equal(planToHash(plan({ brackets: with50 }), starts, 2027), toHash(with50, starts, 2027));
  assert.equal(planToHash(plan({ payrollRate: 13.4 }), starts, 2027), "#plan-2027-ss_13.4");
  assert.equal(planToHash(plan({ corporateRate: 23, brackets: [{ rate: 22, start: 0 }] }), starts, 2027), "#plan-2027-corp_23-22_0");
  let full = with50;
  for (let x = 1; full.length < MAX_BRACKETS; x++) full = addBracket(full, MAX_START - x);
  for (const brackets of [today, with50, full])
    for (const payrollRate of [12.4, 12.5, 14.4, 16.4])
      for (const corporateRate of [21, 21.1, 22, 23]) {
        const p = { brackets, payrollRate, corporateRate, cap: "" };
        assert.deepEqual(planFromHash(planToHash(p, starts, 2027) || "#rates-0-0-0-0-0-0-0", starts), p);
      }
});

test("old links open with the other levers at today's law", () => {
  assert.deepEqual(planFromHash("#brackets-2027-22_0", starts), plan({ brackets: [{ rate: 22, start: 0 }] }));
  assert.deepEqual(planFromHash("#rates-0-0-0-0-0-20-20", starts), plan({ brackets: withChanges(starts, { 35: 2, 37: 2 }) }));
});

test("links outside the limits are refused, not trimmed", () => {
  for (const bad of ["#plan-2027", "#plan-", "#plan-2027-", "#plan-2027-ss_16.5", "#plan-2027-ss_12.3", "#plan-2027-corp_25", "#plan-2027-corp_20",
    "#plan-2027-corp_23-ss_13", "#plan-2027-ss_13-22_5", "#plan-2027-ss_13-71_0", "#plan-2027-22_0", "#plan-2027-ss_13.4-x", "#plan-2027-ss_1e1"])
    assert.equal(planFromHash(bad, starts), null, bad);
  assert.ok(isSettingsHash("#plan-2027-ss_16.5"));
  assert.equal(planFromHash("#plan-2027-ss_15", starts).payrollRate, 15);
});

test("typed rates stay inside the limits, in tenths", () => {
  assert.equal(readLever("payrollRate", 13.44), 13.4);
  assert.equal(readLever("corporateRate", 23), 23);
  for (const bad of [12.3, 16.5, NaN]) assert.equal(readLever("payrollRate", bad), null);
  for (const bad of [20.9, 23.1]) assert.equal(readLever("corporateRate", bad), null);
  assert.equal(payrollPoints(plan({ payrollRate: 14.4 })), 2);
  assert.equal(payrollPoints(plan({ payrollRate: 12.7 })), 0.3);
  assert.equal(payrollPoints(plan({ payrollRate: 16.4 })), 4);
});

test("the Social Security rate moves in whole points, the ones the Social Security page has", () => {
  assert.deepEqual(PAYROLL_RATES, [12.4, 13.4, 14.4, 15.4, 16.4]);
  assert.deepEqual([12.4, 12.8, 13.8, 13.9, 14, 16.4, 20].map(nearestPayrollRate), [12.4, 12.4, 13.4, 14.4, 14.4, 16.4, 16.4]);
});

test("how sure are we, with every lever", () => {
  const of = (changes) => planLevel(plan(changes), starts, rows), top = withChanges(starts, { 35: 2, 37: 2 });
  assert.equal(of({}), "none");
  assert.equal(of({ brackets: top }), "checked");
  assert.equal(of({ payrollRate: 13 }), "payroll");
  assert.equal(of({ payrollRate: 14.4 }), "payroll");
  assert.equal(of({ payrollRate: 14.5 }), "payrollBeyond"); // past what CBO's estimates cover
  assert.deepEqual(["E2.1", "E2.5", "E3.1"].map((cap) => of({ cap })), ["capCbo", "capHighPay", "capSteps"]);
  assert.equal(of({ cap: "E2.1", payrollRate: 13 }), "together");
  assert.equal(of({ corporateRate: 23 }), "corporateCbo");
  assert.equal(of({ corporateRate: 22.9 }), "corporateScaled");
  assert.equal(of({ brackets: top, corporateRate: 23 }), "together");
  assert.equal(of({ payrollRate: 13, corporateRate: 22 }), "together");
  assert.deepEqual(changedLevers(plan({ brackets: addBracket(today, 30000) }), starts), { brackets: false, payroll: false, corporate: false, cap: false });
  assert.equal(changedLevers(plan({ cap: "E2.5" }), starts).cap, true);
});
