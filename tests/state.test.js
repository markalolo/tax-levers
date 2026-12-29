// The bracket editor's rules, the share links, and the "How sure are we" levels.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  MAX_BRACKETS, MAX_START, addBracket, confidence, findCboMatch, fromHash, isSettingsHash, isToday, moveStart, rateAt,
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
