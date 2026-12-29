// The math for the bracket editor: any rates, and brackets that are moved, added, or removed.
// The method is in docs/bracket-editor.md. No page code and no file loading in here.
// Money is in billions of dollars, except bracket starts, which are in dollars.
import { RATES, RESPONSE, SAME_FISCAL_YEAR_SHARE } from "./engine.js";

export const STATUSES = ["joint", "separate", "head", "single"];
export const MAX_RATE = 70;
const TOP = RATES.length - 1;

// ---- How much people respond ----
// A response rule takes today's rate and the new one, and returns the response.

export const versionC = (end) => (oldRate) => RESPONSE[end][oldRate];

// The bottom three brackets respond more to a big change than to a small one.
export const LOW_END = [10, 12, 22];
export const LOW_END_LARGE = { less: 0, middle: 0.11, more: 0.25 };
const SMALL_POINTS = 2;
// Points that change the share people keep of an extra dollar by 20 percent.
export const largePoints = (oldRate) => 0.2 * (100 - oldRate);

export const withLowEnd = (end) => (oldRate, newRate) => {
  const small = RESPONSE[end][oldRate];
  if (!LOW_END.includes(oldRate)) return small;
  const along = (Math.abs(newRate - oldRate) - SMALL_POINTS) / (largePoints(oldRate) - SMALL_POINTS);
  return small + (LOW_END_LARGE[end] - small) * Math.min(1, Math.max(0, along));
};

// ---- How income is spread inside a bracket ----
// Each curve returns, for the slice of a bracket from `lo` to `hi` in 2023 dollars:
//   returns: people whose income tops out in the slice
//   inside:  income taxed in the slice, including from people above it
//   group:   all ordinary income, from the first dollar, of people who top out in it

// Below the top: an exponential curve. `k` is set so the average matches the IRS.
function exponentialCurve(start, end, returns, income, returnsAbove) {
  const width = end - start;
  const target = (income * 1e9) / returns / width;
  const flat = (k) => Math.abs(k) < 1e-6;
  const average = (k) => (flat(k) ? 0.5 + k / 12 : -1 / Math.expm1(-k) - 1 / k);
  let low = -200, high = 200;
  if (!(target > average(low) && target < average(high))) throw new Error(`No curve fits the bracket at ${start}`);
  for (let n = 0; n < 200; n++) {
    const middle = (low + high) / 2;
    if (average(middle) < target) low = middle; else high = middle;
  }
  const k = (low + high) / 2;
  // Share of the bracket's people below t, and the sum of their positions. t runs from 0 to 1.
  const share = (t) => (flat(k) ? t : Math.expm1(k * t) / Math.expm1(k));
  const sum = (t) => (flat(k) ? (t * t) / 2 : (t * Math.exp(k * t) - Math.expm1(k * t) / k) / Math.expm1(k));
  return (lo, hi) => {
    const a = (lo - start) / width, b = (hi - start) / width;
    const people = returns * (share(b) - share(a));
    const positions = returns * (sum(b) - sum(a));
    const above = returnsAbove + returns * (1 - share(b));
    return {
      returns: people,
      inside: (width * (above * (b - a) + positions - a * people)) / 1e9,
      group: (start * people + width * positions) / 1e9,
    };
  };
}

// The top bracket: a Pareto curve, matched to the same two IRS numbers.
function paretoCurve(start, returns, income) {
  const a = 1 + (returns * start) / 1e9 / income;
  const above = (x) => (x === Infinity ? 0 : (start / x) ** a);
  const beyond = (x) => (x === Infinity ? 0 : (start / x) ** (a - 1));
  return (lo, hi) => {
    const inside = income * (beyond(lo) - beyond(hi));
    return { returns: returns * (above(lo) - above(hi)), inside, group: a * inside };
  };
}

export function fitCurves(inputs) {
  const byTopBracket = inputs.irs2023.byTopBracket;
  const starts = {}, curves = {};
  const bracketTotal = RATES.map(() => 0);
  for (const status of STATUSES) {
    const groups = RATES.map((rate) => byTopBracket[status][rate]);
    starts[status] = groups.map((g) => g.bracketStart2023);
    curves[status] = groups.map((g, j) => {
      if (j === TOP) return paretoCurve(g.bracketStart2023, g.returns, g.incomeInTopBracket);
      const returnsAbove = groups.slice(j + 1).reduce((t, x) => t + x.returns, 0);
      return exponentialCurve(g.bracketStart2023, starts[status][j + 1], g.returns, g.incomeInTopBracket, returnsAbove);
    });
    curves[status].forEach((curve, j) => {
      bracketTotal[j] += curve(starts[status][j], starts[status][j + 1] ?? Infinity).inside;
    });
  }
  return { starts, curves, bracketTotal };
}

// ---- Matching dollars from different years ----

const bracketAt = (starts, x) => starts.findLastIndex((s) => s <= x);

// Moves an income from one set of brackets to the same position in another.
export function samePosition(x, from, to) {
  const j = bracketAt(from, x);
  if (j === TOP) return (x / from[TOP]) * to[TOP];
  return to[j] + ((x - from[j]) / (from[j + 1] - from[j])) * (to[j + 1] - to[j]);
}

export function checkBrackets(brackets) {
  if (!Array.isArray(brackets) || brackets.length === 0) throw new Error("No brackets");
  brackets.forEach(({ rate, start }, i) => {
    if (!Number.isFinite(rate) || rate < 0 || rate > MAX_RATE) throw new Error(`Rates run from 0 to ${MAX_RATE} percent`);
    if (!Number.isFinite(start)) throw new Error("A bracket has no starting income");
    if (i === 0 ? start !== 0 : start <= brackets[i - 1].start) throw new Error("Brackets must start at zero and go up");
  });
}

// ---- Added revenue ----

// brackets: for each filing status, a list of { rate, start }, with starts in 2023 dollars.
// Returns how each piece whose rate changes compares with today, before any year's projection.
function changedPieces(fit, brackets) {
  const pieces = [];
  for (const status of STATUSES) {
    const today = fit.starts[status], after = brackets[status];
    const cuts = [...new Set([...today, ...after.map((b) => b.start)])].sort((p, q) => p - q);
    cuts.forEach((lo, i) => {
      const j = bracketAt(today, lo);
      const newRate = after.findLast((b) => b.start <= lo).rate;
      if (newRate === RATES[j]) return;
      const { inside, group } = fit.curves[status][j](lo, cuts[i + 1] ?? Infinity);
      pieces.push({ j, newRate, share: inside / fit.bracketTotal[j], group });
    });
  }
  return pieces;
}

function calendarYear(inputs, pieces, year, response) {
  let beforeBehavior = 0, behavior = 0;
  for (const { j, newRate, share, group } of pieces) {
    const rate = RATES[j];
    const projected = inputs.cboCalendarYear.incomeInBracket[rate][year];
    if (projected === undefined) throw new Error(`No CBO projection for ${year}`);
    beforeBehavior += ((newRate - rate) / 100) * share * projected;
    const keptChange = Math.log((100 - newRate) / (100 - rate));
    const groupIncome = (group * projected) / inputs.irs2023.incomeAtRate[rate];
    behavior += response(rate, newRate) * keptChange * groupIncome * (newRate / 100);
  }
  return { beforeBehavior, behavior, total: beforeBehavior + behavior };
}

// bracketsFor(year) gives brackets for each filing status, with starts in that year's dollars.
// yearStarts[year] gives today's bracket starts for that year, for each filing status.
export function estimateByStatus(inputs, yearStarts, bracketsFor, options = {}) {
  const { response = withLowEnd("middle"), firstYear = 2027, lastYear = 2036, fit = fitCurves(inputs) } = options;
  const nothing = { beforeBehavior: 0, behavior: 0, total: 0 };
  const byYear = {}, tenYear = { ...nothing };
  let previous = nothing; // The change starts January 1 of the first year.
  for (let year = firstYear; year <= lastYear; year++) {
    const brackets = bracketsFor(year), in2023 = {};
    for (const status of STATUSES) {
      checkBrackets(brackets[status]);
      const today = yearStarts[year]?.[status];
      if (!today) throw new Error(`No bracket starts for ${year}`);
      in2023[status] = brackets[status].map((b) => ({ rate: b.rate, start: samePosition(b.start, today, fit.starts[status]) }));
    }
    const current = calendarYear(inputs, changedPieces(fit, in2023), year, response);
    byYear[year] = {};
    for (const part of Object.keys(nothing)) {
      byYear[year][part] = SAME_FISCAL_YEAR_SHARE * current[part] + (1 - SAME_FISCAL_YEAR_SHARE) * previous[part];
      tenYear[part] += byYear[year][part];
    }
    previous = current;
  }
  return { byYear, tenYear };
}

// What the page uses. brackets: a list of { rate, start } for single filers, with starts
// measured against `singleStarts`, today's seven starts for single filers. Other filing
// statuses move to the same position in their own brackets. Above the top bracket that
// makes joint starts 1.2 times the single amount.
export function estimateBrackets(inputs, singleStarts, brackets, options = {}) {
  checkBrackets(brackets);
  const fit = options.fit ?? fitCurves(inputs);
  const { firstYear = 2027, lastYear = 2036 } = options;
  // The position is the same every year, so 2023 starts can stand in for every year.
  const yearStarts = {}, in2023 = {};
  for (let year = firstYear; year <= lastYear; year++) yearStarts[year] = fit.starts;
  for (const status of STATUSES) {
    in2023[status] = brackets.map((b) => ({ rate: b.rate, start: samePosition(b.start, singleStarts, fit.starts[status]) }));
  }
  return estimateByStatus(inputs, yearStarts, () => in2023, { ...options, fit });
}

// Middle estimate with the ends of the range. `run` takes a response rule.
// The middle is included because raises and cuts together can put it outside the other two.
export function withRange(run, rule = withLowEnd) {
  const middle = run(rule("middle"));
  const totals = [run(rule("less")).tenYear.total, middle.tenYear.total, run(rule("more")).tenYear.total];
  return { ...middle, range: { from: Math.min(...totals), to: Math.max(...totals) } };
}
