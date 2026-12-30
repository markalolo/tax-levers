// How long Social Security's trust funds last, both funds combined.
// Runs in a browser or in Node. No page code and no file loading in here.
// Money is in billions of dollars, by calendar year. Rates are percent of taxed pay under today's law.
// The method and its tests: docs/social-security-balance.md

// Turns the Trustees' interest factors into one interest rate for each year, as a decimal.
// Each factor builds up interest from January 1 of the first year, plus half of its own year's interest.
export function interestRates(factors, firstYear, lastYear) {
  const rates = {};
  let builtUp = 1; // on January 1
  for (let year = firstYear; year <= lastYear; year++) {
    if (!Number.isFinite(factors[year])) throw new Error(`No interest factor for ${year}`);
    rates[year] = 2 * (factors[year] / builtUp - 1);
    builtUp *= 1 + rates[year];
  }
  return rates;
}

// law: { firstYear, lastYear, startingFund, taxedPay, incomeRate, costRate, interestFactor }
// change: added percentage points, { incomeRate, costRate }, for every year. Leave it out for today's law.
// Stops at the first year the fund ends below zero. Under today's law, full benefits could not be paid after that.
export function runFund(law, change) {
  const { firstYear, lastYear } = law;
  const interest = interestRates(law.interestFactor, firstYear, lastYear);
  const byYear = {};
  let fund = law.startingFund;
  for (let year = firstYear; year <= lastYear; year++) {
    const added = change ? [change.incomeRate[year], change.costRate[year]] : [0, 0];
    const income = (law.taxedPay[year] * (law.incomeRate[year] + added[0])) / 100;
    const cost = (law.taxedPay[year] * (law.costRate[year] + added[1])) / 100;
    if (![fund, income, cost].every(Number.isFinite)) throw new Error(`Missing number for ${year}`);
    const januaryLevel = (fund / cost) * 100; // percent of the year's cost
    const gap = income - cost;
    // Money comes in and goes out through the year, so on average it counts for half the year.
    const interestEarned = interest[year] * (fund + gap / 2);
    fund += gap + interestEarned;
    byYear[year] = { januaryLevel, income, cost, interest: interestEarned, fund };
    if (fund < 0) return { byYear, runsOutIn: year };
  }
  return { byYear, runsOutIn: null };
}

export const GROUPS = ["rate", "cap", "age", "formula", "raise"];

// Adds 75-year effects, in percent of taxed pay. Works in hundredths, the way they are printed.
// There is no correction for overlap, because no source gives one.
export function addEffects(effects) {
  if (!effects.every(Number.isFinite)) throw new Error("Missing 75-year effect");
  return effects.reduce((sum, effect) => sum + Math.round(effect * 100), 0) / 100;
}

// Combines official changes, at most one from each group, and runs the fund.
// picks: [{ code, group, effect75, change: { incomeRate, costRate } }]. An empty list is today's law.
// A tax rate change and a cap change are refused together, because adding leaves out the higher rate on newly taxed pay.
export function combineChanges(law, picks) {
  const groups = picks.map((p) => p.group);
  for (const p of picks) if (!GROUPS.includes(p.group)) throw new Error(`Unknown group for ${p.code}: ${p.group}`);
  if (new Set(groups).size !== groups.length) throw new Error("Pick at most one change from each group");
  if (groups.includes("rate") && groups.includes("cap")) throw new Error("A tax rate change and a cap change cannot be combined");
  const change = { incomeRate: {}, costRate: {} };
  for (let year = law.firstYear; year <= law.lastYear; year++) {
    for (const key of ["incomeRate", "costRate"]) change[key][year] = picks.reduce((sum, p) => sum + p.change[key][year], 0);
  }
  return { effect75: addEffects(picks.map((p) => p.effect75)), change, ...runFund(law, change) };
}
