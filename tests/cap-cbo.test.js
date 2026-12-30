// The Social Security cap, scaled from CBO's number. Made-up numbers check the scaling by hand.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAP_CHOICES, scaleCap } from "../engine/cap-cbo.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const cbo = load("cbo-tests-cap.json").editions.find((e) => e.edition === "December 2026"), official = load("social-security-page.json");
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const years = Array.from({ length: 10 }, (_, i) => 2027 + i), row = (v, tenYear) => ({ ...Object.fromEntries(years.map((y) => [y, v])), tenYear });
const madeUp = { rows: [row(100, 1001), row(90, 900)], url: "x" };
const list = (v) => [0, ...years.map(() => v)], shares = { firstYear: 2026, changes: [["E2.1", 2], ["E2.5", 1.5], ["E3.1", 0.5]].map(([code, v]) => ({ code, incomeRate: list(v) })) };

test("removing the cap is CBO's own row", () => {
  const { tax, benefits, isCbosOwnNumber } = scaleCap(cbo, official, "E2.1");
  for (const y of years) assert.equal(tax.byYear[y], cbo.rows[0][y]);
  assert.deepEqual([tax.tenYear, benefits.tenYear, isCbosOwnNumber], [1893.3, 0, true]);
});

test("the other choices take a share, by hand", () => {
  const pay = scaleCap(madeUp, shares, "E2.5"), steps = scaleCap(madeUp, shares, "E3.1");
  near(pay.tax.byYear[2030], 75); near(pay.tax.tenYear, 750); near(pay.benefits.tenYear, 0);
  near(steps.tax.byYear[2030], 25); near(steps.benefits.byYear[2030], 2.5); near(steps.benefits.tenYear, 25);
  assert.ok(!pay.isCbosOwnNumber && !steps.isCbosOwnNumber);
});

test("newly taxed pay owes a higher rate too, and added benefits do not change", () => {
  near(scaleCap(madeUp, shares, "E2.1", 12.4).tax.byYear[2030], 200);
  near(scaleCap(madeUp, shares, "E2.1", 3.1).tax.tenYear, 1251.25);
  near(scaleCap(madeUp, shares, "E3.1", 3.1).tax.byYear[2030], 31.25);
  near(scaleCap(madeUp, shares, "E3.1", 3.1).benefits.byYear[2030], 2.5);
  assert.equal(scaleCap(cbo, official, "E2.1", 1).isCbosOwnNumber, false);
});

test("unknown choices, more than one choice, and missing numbers are refused", () => {
  for (const bad of ["", "E1.1", "toString", undefined, ["E2.1"], ["E2.1", "E2.5"], "E2.1,E2.5"]) assert.throws(() => scaleCap(cbo, official, bad), RangeError);
  for (const bad of [-1, NaN]) assert.throws(() => scaleCap(cbo, official, "E2.1", bad), RangeError);
  assert.throws(() => scaleCap(madeUp, { firstYear: 2026, changes: shares.changes.map((c) => ({ ...c, incomeRate: [0, 1] })) }, "E2.5"), /Missing/);
});

test("from 2035 on, taxing pay above $250,000 raises the same as removing the cap, as the pages say", () => {
  const over250 = scaleCap(cbo, official, "E2.5").tax.byYear, all = scaleCap(cbo, official, "E2.1").tax.byYear;
  for (const y of [2035, 2036]) near(over250[y], all[y]);
  assert.ok(over250[2034] < all[2034]);
});

test("which choices add benefits matches the official descriptions", () => {
  for (const [code, adds] of Object.entries(CAP_CHOICES)) assert.equal(/\. Provide benefit credit/.test(official.changes.find((c) => c.code === code).official), adds, code);
});
