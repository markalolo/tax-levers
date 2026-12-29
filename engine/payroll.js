// The math for the Social Security payroll tax rate.
// Runs in a browser or in Node. No page code and no file loading in here.
// Money is in billions of dollars. Rate changes are in percentage points.
// Sources for every number: docs/social-security-rate.md
import { SAME_FISCAL_YEAR_SHARE } from "./engine.js";

export const SOCIAL_SECURITY_RATE = 0.124; // employers and employees together
export const MEDICARE_RATE = 0.029;
const EMPLOYER_RATE = 0.0765; // what employers pay now for both programs
const UNTAXED_BENEFITS = 0.17; // for each dollar of wages
export const EMPLOYEE_SHARE_OF_EARNINGS = 1 - 44.2 / 850.6; // the rest is self-employment
const RANGE_RESPONSE = 0.15;
export const HEALTH_RESPONSE = 0.825; // middle of 0.66 to 0.99, from Gruber and Lettau

// Employers keep total pay the same, so their extra tax comes out of wages.
// Returns the share of wages lost. employerIncrease is a decimal, such as 0.005.
export function wageCut(employerIncrease, untaxedBenefits = UNTAXED_BENEFITS) {
  return employerIncrease / (1 + EMPLOYER_RATE + untaxedBenefits + employerIncrease);
}

// Added revenue on `earnings`, before and after the wage cut.
export function onEarnings(earnings, points, incomeTaxRate, { cut = wageCut(points / 200), employeeShare = EMPLOYEE_SHARE_OF_EARNINGS } = {}) {
  const added = points / 100;
  const lostWages = earnings * employeeShare * cut;
  const beforeOffset = earnings * added;
  const offset = -lostWages * (SOCIAL_SECURITY_RATE + added + MEDICARE_RATE + incomeTaxRate);
  return { beforeOffset, offset, total: beforeOffset + offset };
}

// Self-employed people pay the whole increase themselves. By law their taxed earnings
// are cut by half the combined rate, and half their payroll tax comes off taxable income.
// So a higher rate also trims what it applies to, and lowers their income tax.
export function selfEmploymentLoss(earnings, points, incomeTaxRate, share = 1 - EMPLOYEE_SHARE_OF_EARNINGS) {
  const added = points / 100;
  const oldRate = SOCIAL_SECURITY_RATE + MEDICARE_RATE;
  const smallerBase = added / 2 / (1 - oldRate / 2); // share of taxed earnings that drops out
  const payrollTax = earnings * share * smallerBase * (oldRate + added);
  const addedTax = earnings * share * added - payrollTax;
  return { payrollTax, incomeTax: (addedTax / 2) * incomeTaxRate };
}

// Health benefits are not taxed, so a higher rate makes them a better deal than wages.
// Returns the added revenue lost when employers and workers shift pay toward them.
// response: percent change in health benefits for each 1 percent change in their after-tax price.
export function benefitShiftLoss(earnings, points, incomeTaxRate, response, healthPerWageDollar) {
  const half = points / 200;
  const price = (added) => (1 - incomeTaxRate - EMPLOYER_RATE - added) / (1 + EMPLOYER_RATE + added);
  const moreBenefits = healthPerWageDollar * ((price(half) / price(0)) ** -response - 1);
  const lostWages = (earnings * EMPLOYEE_SHARE_OF_EARNINGS * moreBenefits) / (1 + EMPLOYER_RATE + half);
  return lostWages * (SOCIAL_SECURITY_RATE + points / 100 + MEDICARE_RATE + incomeTaxRate);
}

function sumYears(baseline, points, yearTotal) {
  if (!Number.isFinite(points)) throw new Error("Bad change for the Social Security rate");
  const byYear = {};
  let tenYear = 0;
  for (let year = baseline.firstYear; year <= baseline.lastYear; year++) {
    const tax = baseline.socialSecurityTax[year];
    const incomeTaxRate = baseline.incomeTaxRateOnLabor[year] / 100;
    const combinedRate = baseline.combinedRateOnLabor[year] / 100;
    if (![tax, incomeTaxRate, combinedRate].every(Number.isFinite)) throw new Error(`No CBO projection for ${year}`);
    // The change starts January 1. The projections are already in fiscal years.
    const timing = year === baseline.firstYear ? SAME_FISCAL_YEAR_SHARE : 1;
    byYear[year] = timing * yearTotal(tax / SOCIAL_SECURITY_RATE, incomeTaxRate, combinedRate);
    tenYear += byYear[year];
  }
  return { byYear, tenYear };
}

// Version E. healthResponse: 0 gives version D. Adding selfEmployment: false gives version C.
export function estimatePayroll(baseline, points, { selfEmployment = true, flatOffset, response = 0, healthResponse = HEALTH_RESPONSE } = {}) {
  const { healthPerWageDollar } = baseline;
  if (healthResponse && !Number.isFinite(healthPerWageDollar)) throw new Error("No health insurance figure for this projection");
  return sumYears(baseline, points, (earnings, incomeTaxRate, combinedRate) => {
    const added = points / 100;
    let total = flatOffset === undefined ? onEarnings(earnings, points, incomeTaxRate).total : earnings * added * (1 - flatOffset);
    if (selfEmployment) {
      const loss = selfEmploymentLoss(earnings, points, incomeTaxRate);
      total -= loss.payrollTax + loss.incomeTax;
    }
    if (healthResponse) total -= benefitShiftLoss(earnings, points, incomeTaxRate, healthResponse, healthPerWageDollar);
    // People also report less when they keep less of an extra dollar.
    const keptChange = Math.log((1 - combinedRate - added) / (1 - combinedRate));
    return total + response * keptChange * earnings * (SOCIAL_SECURITY_RATE + added + MEDICARE_RATE + incomeTaxRate);
  });
}

export function estimatePayrollWithRange(baseline, points, options = {}) {
  const run = (extra) => estimatePayroll(baseline, points, { ...options, ...extra });
  const ends = [run({ flatOffset: 0.1 }).tenYear, run({ response: RANGE_RESPONSE }).tenYear].sort((a, b) => a - b);
  return { ...run({}), range: { from: ends[0], to: ends[1] } };
}
