// The math for Stage 1: the seven ordinary income tax rates.
// Runs in a browser or in Node. No page code and no file loading in here.
// Money is in billions of dollars. Rate changes are in percentage points.

export const RATES = [10, 12, 22, 24, 32, 35, 37];
export const FIRST_YEAR = 2027;
export const LAST_YEAR = 2036;

// Share of a calendar year's tax that arrives before October 1 of that year.
// Federal fiscal years run October to September, so nine of twelve months.
export const SAME_FISCAL_YEAR_SHARE = 9 / 12;

export const RESPONSE = { low: 0.12, middle: 0.25, high: 0.4 };

// How much bigger income is in `year` than in 2023, from CBO's projections.
// "byBracket" (default): each bracket grows with CBO's projection for that bracket.
// "uniform": every bracket grows with total ordinary taxable income. Kept for comparison.
export function growthFactor(inputs, year, rate, growth = "byBracket") {
  const cbo = inputs.cboCalendarYear;
  let series;
  if (growth === "uniform") series = cbo.ordinaryTaxableIncome;
  else if (growth === "byBracket") series = cbo.incomeInBracket[rate];
  else throw new Error(`Unknown growth method: ${growth}`);
  if (!(year in series)) throw new Error(`No CBO projection for ${year}`);
  return series[year] / series[2023];
}

// 2023 ordinary income, from the first dollar up, of taxpayers whose top bracket is `rate`.
// Each one filled every lower bracket, so: returns x where the bracket starts,
// plus the income inside the bracket. This leaves capital gains out.
export function ordinaryIncomeOfTopBracketGroup(inputs, rate) {
  let total = 0;
  for (const status of Object.values(inputs.irs2023.byTopBracket)) {
    const g = status[rate];
    total += (g.returns * g.bracketStart2023) / 1e9 + g.incomeInTopBracket;
  }
  return total;
}

function calendarYear(inputs, changes, year, response, growth) {
  let beforeBehavior = 0;
  let behavior = 0;
  for (const rate of RATES) {
    const points = changes[rate] ?? 0;
    if (points === 0) continue;
    const grow = growthFactor(inputs, year, rate, growth);
    const oldRate = rate / 100;
    const newRate = oldRate + points / 100;

    beforeBehavior += (points / 100) * inputs.irs2023.incomeAtRate[rate] * grow;

    // Percent change in what is kept of an extra dollar, times the response,
    // gives the percent change in reported income. That income is taxed at the new rate.
    const keptChange = Math.log((1 - newRate) / (1 - oldRate));
    const incomeChange = response * keptChange * ordinaryIncomeOfTopBracketGroup(inputs, rate) * grow;
    behavior += incomeChange * newRate;
  }
  return { beforeBehavior, behavior, total: beforeBehavior + behavior };
}

function checkChanges(changes) {
  for (const [rate, points] of Object.entries(changes)) {
    if (!RATES.includes(Number(rate))) throw new Error(`No ${rate} percent bracket`);
    if (!Number.isFinite(points)) throw new Error(`Bad change for the ${rate} percent bracket`);
  }
}

// changes: points added to each rate, for example { 35: 2, 37: 2 }.
// Returns added revenue for each fiscal year, plus the 10-year total.
export function estimate(inputs, changes, { response = RESPONSE.middle, growth = "byBracket" } = {}) {
  checkChanges(changes);
  const nothing = { beforeBehavior: 0, behavior: 0, total: 0 };
  const byYear = {};
  const tenYear = { ...nothing };
  let previous = nothing; // The change starts January 1, 2027.
  for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
    const current = calendarYear(inputs, changes, year, response, growth);
    byYear[year] = {};
    for (const part of Object.keys(nothing)) {
      const value = SAME_FISCAL_YEAR_SHARE * current[part] + (1 - SAME_FISCAL_YEAR_SHARE) * previous[part];
      byYear[year][part] = value;
      tenYear[part] += value;
    }
    previous = current;
  }
  return { byYear, tenYear };
}

// Middle estimate with the ends of the range, sorted from smaller to larger.
export function estimateWithRange(inputs, changes, options = {}) {
  const run = (response) => estimate(inputs, changes, { ...options, response });
  const ends = [run(RESPONSE.low).tenYear.total, run(RESPONSE.high).tenYear.total].sort((a, b) => a - b);
  return { ...run(RESPONSE.middle), range: { from: ends[0], to: ends[1] } };
}
