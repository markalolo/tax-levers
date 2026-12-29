import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { corporateYear, estimateCorporate, estimateCorporateWithRange, profitLeft } from "../engine/corporate.js";

const inputs = JSON.parse(readFileSync(new URL("../data/corporate-inputs.json", import.meta.url)));
const near = (a, b, within = 1e-9) => assert.ok(Math.abs(a - b) <= within, `${a} is not near ${b}`);
const flat = { 2027: 210, 2028: 210, 2029: 210 };

test("no rate change raises nothing", () => {
  near(corporateYear(210, 0.21, inputs), 0);
});

test("with no response, 210 in receipts gains 10 per point", () => {
  near(corporateYear(210, 0.22, inputs, { response: 0 }), 10);
  near(corporateYear(210, 0.23, inputs, { response: 0 }), 20);
});

test("for a tiny change, the response matches the study's formula", () => {
  const step = 1e-6;
  const kept = corporateYear(210, 0.21 + step, inputs) / corporateYear(210, 0.21 + step, inputs, { response: 0 });
  near(kept, 1 - 0.46 * (0.21 / 0.79), 1e-5);
});

test("a higher rate shrinks profit and a lower rate grows it", () => {
  assert.ok(profitLeft(0.21, 0.23, 0.46) < 1);
  assert.ok(profitLeft(0.21, 0.19, 0.46) > 1);
});

test("the first year counts three of four payments", () => {
  const { byYear, tenYear, afterFirstYear } = estimateCorporate(flat, 0.22, inputs);
  near(byYear[2027], byYear[2028] * 0.75);
  near(tenYear, byYear[2028] * 2.75);
  near(afterFirstYear, byYear[2028] * 2);
});

test("holding credits fixed raises the gain by before over after credits", () => {
  const b = estimateCorporate(flat, 0.22, inputs, { response: 0 }).tenYear;
  const a = estimateCorporate(flat, 0.22, inputs, { response: 0, creditsFixed: true }).tenYear;
  near(a / b, 681.7 / 476.8);
});

test("the range runs from 13 percent less to no response", () => {
  const e = estimateCorporateWithRange(flat, 0.22, inputs);
  near(e.range.from, e.tenYear * 0.87);
  near(e.range.to, 27.5);
  assert.ok(e.range.from < e.tenYear && e.tenYear < e.range.to);
});
