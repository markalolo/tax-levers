// Puts added revenue and interest savings together for one set of brackets.
// No new estimates here: it runs engine/brackets.js and engine/interest.js and collects the ranges.
import { estimateBrackets, fitCurves, withLowEnd } from "./brackets.js";
import { interestSaved } from "./interest.js";

// The middle comes from the middle run. The ends are the lowest and highest of the three runs,
// as in withRange, because raises and cuts together can put the middle outside the other two.
const spread = (three) => ({ middle: three[0], from: Math.min(...three), to: Math.max(...three) });

// Returns revenue, interest, and both. Each one has byYear[year] and tenYear, as { middle, from, to }
// in billions of dollars. Interest is worked out separately for the middle, low, and high revenue.
export function budgetEffect(inputs, averageRate, singleStarts, brackets, options = {}) {
  const fit = options.fit ?? fitCurves(inputs);
  const runs = ["middle", "less", "more"].map((end) => {
    const { byYear } = estimateBrackets(inputs, singleStarts, brackets, { ...options, fit, response: withLowEnd(end) });
    const revenue = Object.fromEntries(Object.entries(byYear).map(([year, part]) => [year, part.total]));
    const interest = interestSaved(averageRate, revenue).byYear;
    const both = Object.fromEntries(Object.keys(revenue).map((year) => [year, revenue[year] + interest[year]]));
    return { revenue, interest, both };
  });
  const collect = (part) => ({
    byYear: Object.fromEntries(Object.keys(runs[0][part]).map((year) => [year, spread(runs.map((r) => r[part][year]))])),
    tenYear: spread(runs.map((r) => Object.values(r[part]).reduce((t, v) => t + v, 0))),
  });
  return { revenue: collect("revenue"), interest: collect("interest"), both: collect("both") };
}
