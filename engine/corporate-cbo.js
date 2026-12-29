// The corporate rate slider. This is CBO's own estimate, scaled. It is not our own math.
// Runs in a browser or in Node. No page code and no file loading in here.
// Pass in the December 2026 edition from data/cbo-tests-corporate.json. Money is in billions of dollars.
// Why we do it this way: docs/corporate-rate.md

export const CURRENT_RATE = 21; // percent

// Half of CBO's rate change gives half of CBO's revenue. Works only from today's rate up to CBO's.
export function scaleCbo(edition, newRate) {
  if (!Number.isFinite(newRate) || newRate < CURRENT_RATE || newRate > edition.newRate) {
    throw new RangeError(`The corporate rate must be from ${CURRENT_RATE} to ${edition.newRate} percent`);
  }
  const share = (newRate - CURRENT_RATE) / edition.pointsAdded;
  const byYear = Object.fromEntries(Object.entries(edition.years).map(([year, value]) => [year, value * share]));
  return {
    byYear,
    tenYear: edition.tenYear * share, // CBO's printed total, which can differ from the sum by rounding
    isCbosOwnNumber: newRate === edition.newRate, // anything between is scaled
    source: edition.url,
  };
}
