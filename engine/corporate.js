// NOT USED ON THE SITE. This failed its test against CBO. See docs/corporate-rate.md.
// The math for changing the corporate income tax rate.
// Runs in a browser or in Node. No page code and no file loading in here.
// Money is in billions of dollars. Sources for every number: data/corporate-inputs.json

// Taxable profit after the change, as a share of what it was.
export function profitLeft(oldRate, newRate, response) {
  return ((1 - newRate) / (1 - oldRate)) ** response;
}

// Added revenue in one full year. Receipts are after credits, so scaling them
// assumes credits grow in step with the tax.
export function corporateYear(receipts, newRate, inputs, { response = inputs.incomeResponse.value } = {}) {
  const oldRate = inputs.currentRate.value;
  return receipts * ((newRate / oldRate) * profitLeft(oldRate, newRate, response) - 1);
}

// receipts: { year: billions }. The change starts in January of the first year.
export function estimateCorporate(receipts, newRate, inputs, { creditsFixed = false, ...options } = {}) {
  const years = Object.keys(receipts).sort();
  const { beforeCredits, afterCredits } = inputs.credits2023;
  const scale = creditsFixed ? beforeCredits / afterCredits : 1; // version A only, with no response
  const byYear = {};
  for (const year of years) {
    const share = year === years[0] ? inputs.firstYearShare.value : 1;
    byYear[year] = corporateYear(receipts[year], newRate, inputs, options) * scale * share;
  }
  const tenYear = Object.values(byYear).reduce((a, b) => a + b, 0);
  return { byYear, tenYear, afterFirstYear: tenYear - byYear[years[0]] };
}

// High end: no response. Low end: lower dividends and stock gains cut other taxes.
export function estimateCorporateWithRange(receipts, newRate, inputs) {
  const estimate = estimateCorporate(receipts, newRate, inputs);
  const high = estimateCorporate(receipts, newRate, inputs, { response: 0 }).tenYear;
  return { ...estimate, range: { from: estimate.tenYear * (1 - inputs.otherTaxOffset.value), to: high } };
}
