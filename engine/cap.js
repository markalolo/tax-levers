// NOT USED ON THE SITE. This failed its test against CBO twice, so the site shows CBO's numbers only.
// The math for taxing pay above the Social Security earnings cap.
// Runs in a browser or in Node. No page code and no file loading in here.
// Money is in billions of dollars. Sources for every number: docs/social-security-cap.md
import { HEALTH_RESPONSE, MEDICARE_RATE, SOCIAL_SECURITY_RATE } from "./payroll.js";

const HALF = SOCIAL_SECURITY_RATE / 2;
const EMPLOYER_RATE = MEDICARE_RATE / 2; // all that employers pay above the cap now
const UNTAXED_BENEFITS = 0.17; // for each dollar of wages
const RANGE_RESPONSE = 0.15;
const FLAT_OFFSET = 0.1; // JCT's older figure, for the high end of the range

// Second try, version E. Percent drop in taxed pay for each point added to the gap between
// the tax on earnings and the tax on other income. From the Tax Policy Center, July 2026.
export const SHIFT_RESPONSE = 0.4;
export const VERSION_E = { healthResponse: 0, shiftResponse: SHIFT_RESPONSE };

// Share of newly taxed pay that employees lose when employers keep total pay the same.
export const WAGE_CUT = HALF / (1 + EMPLOYER_RATE + UNTAXED_BENEFITS + HALF);

const forYear = (value, year) => (typeof value === "object" ? value[year] : value);

function ratesFor(rates, year) {
  const found = rates["all years"] ?? (year <= 2025 ? rates["2018 to 2025 law"] : rates["law after 2025, as the older editions had it"]);
  return { incomeTax: found.used / 100, medicare: MEDICARE_RATE + found.extraMedicare / 100, extraMedicare: found.extraMedicare / 100 };
}

// One full year. taxedPay is pay below the cap today.
export function capYear(taxedPay, inputs, year, { offset = true, healthResponse = HEALTH_RESPONSE, response = 0, shiftResponse = 0, shiftedPayIsIncomeTaxed = true } = {}) {
  const above = taxedPay * inputs.abovePerTaxedDollar;
  const newlyTaxed = above * forYear(inputs.shareOfAboveTaxed, year);
  const beforeOffset = newlyTaxed * SOCIAL_SECURITY_RATE;
  if (!offset) return beforeOffset;

  const { incomeTax, medicare, extraMedicare } = ratesFor(inputs.rates, year);
  const employees = 1 - inputs.selfEmployedShareOfAbove;
  const fullRate = SOCIAL_SECURITY_RATE + medicare + incomeTax; // on the last dollar, once it is taxed

  // People above a new, higher cap do not lose Social Security tax on their wage cut.
  const stillUntaxed = inputs.shareOfNewTaxFromPeopleAboveNewCap ?? 0;
  const wageCut = newlyTaxed * employees * WAGE_CUT * (fullRate - stillUntaxed * SOCIAL_SECURITY_RATE);

  const deduction = beforeOffset * inputs.selfEmployedShareOfAbove * 0.5 * incomeTax;

  const price = (added) => (1 - incomeTax - EMPLOYER_RATE - extraMedicare - added) / (1 + EMPLOYER_RATE + added);
  const health = above * employees * forYear(inputs.healthPerAboveDollar, year);
  const moreHealth = health * ((price(HALF) / price(0)) ** -healthResponse - 1);
  const shift = (moreHealth / (1 + EMPLOYER_RATE + HALF)) * fullRate;

  // Version E: pay moves to business profits, which still owe income tax, or to untaxed benefits.
  const payOfAffected = above * forYear(inputs.affectedPayPerAboveDollar, year);
  const moved = payOfAffected * (shiftResponse / 100) * (SOCIAL_SECURITY_RATE * 100);
  const movedLoss = moved * (fullRate - (shiftedPayIsIncomeTaxed ? incomeTax : 0));

  // Low end of the range only: people also report less when they keep less of an extra dollar.
  const keptChange = Math.log((1 - fullRate) / (1 - fullRate + SOCIAL_SECURITY_RATE));
  const lessReported = response * keptChange * payOfAffected * fullRate;

  return beforeOffset - wageCut - deduction - shift - movedLoss + lessReported;
}

export function estimateCap(baseline, inputs, options = {}) {
  const byYear = {};
  let tenYear = 0;
  for (let year = baseline.firstYear; year <= baseline.lastYear; year++) {
    const tax = baseline.socialSecurityTax[year];
    if (!Number.isFinite(tax)) throw new Error(`No CBO projection for ${year}`);
    const timing = year === baseline.firstYear ? inputs.firstYearShare : 1;
    byYear[year] = timing * capYear(tax / SOCIAL_SECURITY_RATE, inputs, year, options);
    if (!Number.isFinite(byYear[year])) throw new Error(`Missing an input for ${year}`);
    tenYear += byYear[year];
  }
  return { byYear, tenYear, afterFirstYear: tenYear - byYear[baseline.firstYear] };
}

// Version E's low end is the same shift with none of the moved pay owing income tax.
export function estimateCapWithRange(baseline, inputs, options = {}) {
  const high = estimateCap(baseline, inputs, { offset: false }).tenYear * (1 - FLAT_OFFSET);
  const low = estimateCap(baseline, inputs, options.shiftResponse ? { ...options, shiftedPayIsIncomeTaxed: false } : { ...options, response: RANGE_RESPONSE }).tenYear;
  return { ...estimateCap(baseline, inputs, options), range: { from: Math.min(low, high), to: Math.max(low, high) } };
}
