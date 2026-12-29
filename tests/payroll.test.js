import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HEALTH_RESPONSE, benefitShiftLoss, estimatePayroll, estimatePayrollWithRange, onEarnings, selfEmploymentLoss, wageCut } from "../engine/payroll.js";

const { editions } = JSON.parse(readFileSync(new URL("../data/payroll-baselines.json", import.meta.url)));
const near = (a, b, within) => assert.ok(Math.abs(a - b) <= within, `${a} is not near ${b}`);

// JCX-89-16, Table 1: $10,000 of wages, no benefits, 1 point split evenly, 10 percent income tax rate.
test("matches JCT's own worked example", () => {
  near(10000 * (1 - wageCut(0.005, 0)), 9954, 0.5);
  const r = onEarnings(10000, 1, 0.1, { cut: wageCut(0.005, 0), employeeShare: 1 });
  near(r.beforeOffset, 100, 1e-9);
  near(r.total, 88, 0.5);
});

test("self-employed people have no offset", () => {
  near(onEarnings(100, 1, 0.2, { employeeShare: 0 }).offset, 0, 0);
});

test("no change means no money, and a cut loses money", () => {
  const { Current } = editions;
  assert.equal(estimatePayroll(Current, 0).tenYear, 0);
  assert.ok(estimatePayroll(Current, -1).tenYear < 0);
  for (const points of [-1, 1, 2]) {
    const e = estimatePayrollWithRange(Current, points);
    assert.ok(e.range.from <= e.tenYear && e.tenYear <= e.range.to);
  }
});

test("a 1 point flat estimate by hand, first year counted as nine months", () => {
  const flat = { firstYear: 2030, lastYear: 2031, socialSecurityTax: { 2030: 124, 2031: 124 },
    incomeTaxRateOnLabor: { 2030: 20, 2031: 20 }, combinedRateOnLabor: { 2030: 28, 2031: 28 } };
  near(estimatePayroll(flat, 1, { selfEmployment: false, healthResponse: 0, flatOffset: 0 }).tenYear, 17.5, 1e-9);
  near(estimatePayroll(flat, 1, { selfEmployment: false, healthResponse: 0, flatOffset: 0.1 }).tenYear, 15.75, 1e-9);
});

test("bad input and missing years stop the math", () => {
  assert.throws(() => estimatePayroll(editions.Current, NaN));
  assert.throws(() => estimatePayroll({ ...editions.Current, lastYear: 2037 }, 1));
});

// Self-employed, $100,000 before the half-tax cut, 20 percent income tax rate.
// Now: 92,350 taxed at 15.3 percent. After: 91,850 taxed at 16.3 percent.
test("self-employment matches a tax return worked by hand", () => {
  const added = 91850 * 0.163 - 92350 * 0.153;
  const loss = selfEmploymentLoss(92350, 1, 0.2, 1);
  near(923.5 - loss.payrollTax, added, 1e-6);
  near(loss.incomeTax, (added / 2) * 0.2, 1e-6);
});

// JCX-89-16, Table 2: raising the Medicare rate 1 point costs Social Security 0.2 billion
// through the smaller base. On-budget loss from the Social Security increase: 0.3 billion.
test("self-employment is near JCT's 2016 figures", () => {
  const taxedEarnings = 353.027; // SSA, Table 4.B11, 2016
  const loss = selfEmploymentLoss(taxedEarnings, 1, 0.20646, 1);
  near((loss.payrollTax * 0.134) / 0.163, 0.2, 0.06);
  near(loss.incomeTax + (loss.payrollTax * 0.029) / 0.163, 0.3, 0.15);
});

test("no response means no shift toward benefits", () => {
  near(benefitShiftLoss(100, 1, 0.2, 0, 0.085), 0, 0);
  assert.ok(benefitShiftLoss(100, 1, 0.2, 0.7, 0.085) > 0);
});

test("the model uses the middle of the published range", () => {
  const { response } = JSON.parse(readFileSync(new URL("../data/payroll-benefit-shift.json", import.meta.url)));
  near(HEALTH_RESPONSE, (response.low + response.high) / 2, 1e-12);
  assert.equal(HEALTH_RESPONSE, response.middle);
});

// 1 point on 100 billion, 20 percent income tax rate, 8 cents of health insurance per wage dollar.
// After-tax price: 0.7235 / 1.0765 falls to 0.7185 / 1.0815, or 1.15 percent.
test("the shift toward benefits matches a case worked by hand", () => {
  const moreBenefits = 0.08 * 100 * (0.988498 ** -0.825 - 1);
  const lostWages = (moreBenefits * (1 - 44.2 / 850.6)) / 1.0815;
  near(benefitShiftLoss(100, 1, 0.2, 0.825, 0.08), lostWages * 0.363, 1e-5);
});

test("a projection without a health insurance figure stops the math", () => {
  const { healthPerWageDollar, ...rest } = editions.Current;
  assert.throws(() => estimatePayroll(rest, 1));
});
