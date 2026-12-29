// The math for the seven ordinary income tax rates.
// Runs in a browser or in Node. No page code and no file loading in here.
// Money is in billions of dollars. Rate changes are in percentage points.

export const RATES = [10, 12, 22, 24, 32, 35, 37];

// Share of a calendar year's tax that arrives before October 1 of that year.
// Federal fiscal years run October to September, so nine of twelve months.
export const SAME_FISCAL_YEAR_SHARE = 9 / 12;

// How much reported income changes when people keep more or less of an extra dollar.
// Higher earners respond more. "less" and "more" are the ends of the range.
// They sit about as far from the middle as 0.12 and 0.40 sit from 0.25 in the
// published research, and never go below zero.
const byBracket = (low, middle, top) => ({ 10: low, 12: low, 22: low, 24: middle, 32: middle, 35: top, 37: top });
export const RESPONSE = {
  less: byBracket(0, 0.02, 0.22),
  middle: byBracket(0, 0.15, 0.35),
  more: byBracket(0.15, 0.3, 0.5),
};
export const sameForAll = (e) => byBracket(e, e, e);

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

// The law and projections a change is measured against. This is today's law.
export function currentLaw(inputs) {
  const ratio = {};
  for (const r of RATES) ratio[r] = ordinaryIncomeOfTopBracketGroup(inputs, r) / inputs.irs2023.incomeAtRate[r];
  return {
    firstYear: 2027,
    lastYear: 2036,
    // CBO's projection of income taxed in each bracket. It already reflects current law.
    incomeInBracket: (rate, year) => {
      const value = inputs.cboCalendarYear.incomeInBracket[rate][year];
      if (value === undefined) throw new Error(`No CBO projection for ${year}`);
      return value;
    },
    // All ordinary income of the people topping out in a bracket, for each dollar inside it.
    groupRatio: (rate) => ratio[rate],
    statutoryRate: (rate) => rate,
  };
}

function calendarYear(law, changes, year, response) {
  let beforeBehavior = 0;
  let behavior = 0;
  for (const rate of RATES) {
    const points = changes[rate] ?? 0;
    if (points === 0) continue;
    const income = law.incomeInBracket(rate, year);
    const oldRate = law.statutoryRate(rate, year) / 100;
    const newRate = oldRate + points / 100;

    beforeBehavior += (points / 100) * income;

    // Percent change in what is kept of an extra dollar, times the response,
    // gives the percent change in reported income. That income is taxed at the new rate.
    const keptChange = Math.log((1 - newRate) / (1 - oldRate));
    behavior += response[rate] * keptChange * income * law.groupRatio(rate, year) * newRate;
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
export function estimate(inputs, changes, { response = RESPONSE.middle, law = currentLaw(inputs) } = {}) {
  checkChanges(changes);
  const nothing = { beforeBehavior: 0, behavior: 0, total: 0 };
  const byYear = {};
  const tenYear = { ...nothing };
  let previous = nothing; // The change starts January 1 of the first year.
  for (let year = law.firstYear; year <= law.lastYear; year++) {
    const current = calendarYear(law, changes, year, response);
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
  const ends = [run(RESPONSE.less).tenYear.total, run(RESPONSE.more).tenYear.total].sort((a, b) => a - b);
  return { ...run(RESPONSE.middle), range: { from: ends[0], to: ends[1] } };
}
