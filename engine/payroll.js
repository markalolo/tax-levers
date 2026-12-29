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

export const withFlatOffset = (baseline, points, offset) =>
  sumYears(baseline, points, (earnings) => earnings * (points / 100) * (1 - offset));

export const estimatePayroll = (baseline, points) =>
  sumYears(baseline, points, (earnings, incomeTaxRate) => onEarnings(earnings, points, incomeTaxRate).total);

// People also report less when they keep less of an extra dollar.
const withResponse = (baseline, points) =>
  sumYears(baseline, points, (earnings, incomeTaxRate, combinedRate) => {
    const added = points / 100;
    const keptChange = Math.log((1 - combinedRate - added) / (1 - combinedRate));
    const behavior = RANGE_RESPONSE * keptChange * earnings * (SOCIAL_SECURITY_RATE + added + MEDICARE_RATE + incomeTaxRate);
    return onEarnings(earnings, points, incomeTaxRate).total + behavior;
  });

export function estimatePayrollWithRange(baseline, points) {
  const ends = [withFlatOffset(baseline, points, 0.1).tenYear, withResponse(baseline, points).tenYear].sort((a, b) => a - b);
  return { ...estimatePayroll(baseline, points), range: { from: ends[0], to: ends[1] } };
}
