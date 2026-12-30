// The bracket editor's settings: the rules for editing, the share link, and what our estimate
// rests on. No page code in here. Brackets are a list of { rate, start } for single filers.
// `starts` is always today's seven starts for single filers.
import { RATES } from "../engine/engine.js";
import { MAX_RATE } from "../engine/brackets.js";
import { REMOVE_CAP } from "../engine/cap-cbo.js";
import { CURRENT_RATE } from "../engine/corporate-cbo.js";
import { CHECKED_PAYROLL_POINTS, MAX_PAYROLL_POINTS, TODAY_PAYROLL } from "../engine/plan.js";

export const MAX_START = 100_000_000;
export const MAX_BRACKETS = 15;
export const WARN_ABOVE = 1_000_000;

export const todayBrackets = (starts) => RATES.map((rate, i) => ({ rate, start: starts[i] }));
export const rateAt = (brackets, income) => brackets.findLast((b) => b.start <= income).rate;
const cleanRate = (rate) => Math.round(Math.max(0, Math.min(MAX_RATE, rate)) * 10) / 10;

// ---- Editing. Each of these returns a new list. ----

export const setRate = (brackets, i, rate) =>
  Number.isFinite(rate) ? brackets.map((b, j) => (j === i ? { ...b, rate: cleanRate(rate) } : b)) : brackets;

export const shiftRates = (brackets, points) => brackets.map((b) => ({ ...b, rate: cleanRate(b.rate + points) }));

// The lowest and highest start a bracket can have without passing its neighbors.
export const startLimits = (brackets, i) => ({ low: brackets[i - 1].start + 1, high: (brackets[i + 1]?.start ?? MAX_START + 1) - 1 });

export function moveStart(brackets, i, start) {
  if (i < 1 || !Number.isInteger(start)) return null;
  const { low, high } = startLimits(brackets, i);
  return start >= low && start <= high ? brackets.map((b, j) => (j === i ? { ...b, start } : b)) : null;
}

export const removeBracket = (brackets, i) => (i < 1 ? brackets : brackets.filter((_, j) => j !== i));

// A new bracket begins at the rate that income pays now, so nothing changes until its rate moves.
export function addBracket(brackets, start) {
  if (!Number.isInteger(start) || start < 1 || start > MAX_START || brackets.length >= MAX_BRACKETS) return null;
  if (brackets.some((b) => b.start === start)) return null;
  return [...brackets, { rate: rateAt(brackets, start), start }].sort((a, b) => a.start - b.start);
}

// Reads "$1,250,000" or "1250000" as a whole number of dollars. Anything else is NaN.
export const readDollars = (text) => (/^\s*\$?\s*\d[\d,]*(\.\d*)?\s*$/.test(text) ? Math.round(Number(text.replace(/[$,\s]/g, ""))) : NaN);

// ---- Comparing sets of brackets ----

// Two brackets in a row at the same rate are really one.
const merged = (brackets) => brackets.filter((b, i) => i === 0 || b.rate !== brackets[i - 1].rate);
const same = (a, b) => a.length === b.length && a.every((x, i) => x.rate === b[i].rate && x.start === b[i].start);
export const sameTax = (a, b) => same(merged(a), merged(b));
export const isToday = (brackets, starts) => sameTax(brackets, todayBrackets(starts));

export const withChanges = (starts, changes) =>
  todayBrackets(starts).map((b) => ({ ...b, rate: b.rate + (changes[b.rate] ?? 0) }));

export const findCboMatch = (rows, brackets, starts) => rows.find((row) => sameTax(withChanges(starts, row.changes), brackets));

// What stands behind our number.
//   level: "none" (no change), "checked", "near", "beyond", or "noEstimate"
//   cut: a rate goes down. low: a big change below today's 24 percent bracket.
//   veryHigh: a bracket starts above $1 million.
const TESTED_POINTS = 2;
export function confidence(brackets, starts, cboRows) {
  const today = todayBrackets(starts), lowEnds = starts[RATES.indexOf(24)];
  const cuts = [...new Set([...starts, ...brackets.map((b) => b.start)])];
  const differences = cuts.map((start) => ({ start, points: Math.round((rateAt(brackets, start) - rateAt(today, start)) * 10) / 10 }));
  const has = (list, start) => list.some((b) => b.start === start);
  const movedStarts = cuts.filter((s) => has(brackets, s) !== has(today, s));
  const veryHigh = brackets.some((b) => b.start > WARN_ABOVE);
  if (isToday(brackets, starts)) return { level: "none", cut: false, low: false, veryHigh };
  const most = Math.max(...differences.map((d) => Math.abs(d.points)));
  const cut = differences.some((d) => d.points < 0);
  const low = movedStarts.some((s) => s < lowEnds) || differences.some((d) => d.start < lowEnds && Math.abs(d.points) > TESTED_POINTS);
  const level = findCboMatch(cboRows, brackets, starts) ? "checked"
    : movedStarts.length ? "noEstimate"
    : cut || most > TESTED_POINTS ? "beyond" : "near";
  return { level, cut, low, veryHigh };
}

// ---- The other levers ----
// A plan is { brackets, payrollRate, corporateRate, cap }. Both rates are in percent.
// The Social Security rate is for employers and employees together. cap is a code from engine/cap-cbo.js, or "" for no change.

const tenth = (n) => Math.round(n * 10) / 10;
export const LEVERS = {
  payrollRate: { today: TODAY_PAYROLL, max: tenth(TODAY_PAYROLL + MAX_PAYROLL_POINTS) },
  corporateRate: { today: CURRENT_RATE, max: 23 },
};
export const todayPlan = (starts) => ({ brackets: todayBrackets(starts), payrollRate: TODAY_PAYROLL, corporateRate: CURRENT_RATE, cap: "" });

// The rate, in tenths of a percent, or null if it is outside the limits.
export function readLever(name, rate) {
  const { today, max } = LEVERS[name];
  return Number.isFinite(rate) && tenth(rate) >= today && tenth(rate) <= max ? tenth(rate) : null;
}
// The Social Security rate moves in whole points, the rates the Social Security page has dates for.
// Older links can hold a rate in between. This gives the nearest whole one.
export const PAYROLL_RATES = Array.from({ length: MAX_PAYROLL_POINTS + 1 }, (_, i) => tenth(TODAY_PAYROLL + i));
export const nearestPayrollRate = (rate) => PAYROLL_RATES[Math.max(0, Math.min(MAX_PAYROLL_POINTS, Math.round(tenth(rate - TODAY_PAYROLL))))];
export const payrollPoints = (plan) => tenth(plan.payrollRate - TODAY_PAYROLL);

// Which levers differ from today's law.
export const changedLevers = (plan, starts) => ({
  brackets: !isToday(plan.brackets, starts),
  payroll: plan.payrollRate !== TODAY_PAYROLL,
  corporate: plan.corporateRate !== CURRENT_RATE,
  cap: Boolean(plan.cap),
});

// The heading for "How sure are we" when anything but the brackets has changed.
//   "payroll", "payrollBeyond" (past what CBO's estimates cover), "corporateCbo", "corporateScaled",
//   "capCbo", "capHighPay", "capSteps", or "together". Otherwise the brackets' own level.
export function planLevel(plan, starts, cboRows) {
  const on = changedLevers(plan, starts), count = Object.values(on).filter(Boolean).length;
  if (count > 1) return "together";
  if (on.payroll) return payrollPoints(plan) > CHECKED_PAYROLL_POINTS ? "payrollBeyond" : "payroll";
  if (on.cap) return { [REMOVE_CAP]: "capCbo", "E2.5": "capHighPay", "E3.1": "capSteps" }[plan.cap];
  if (on.corporate) return plan.corporateRate === LEVERS.corporateRate.max ? "corporateCbo" : "corporateScaled";
  return confidence(plan.brackets, starts, cboRows).level;
}

// The largest changes we compared with CBO's own interest math, in billions of dollars. See "How this works".
// saved and added are interest over 10 years, as our math gives it for the changes we compared, rounded up.
// inOneYear is less borrowing before interest. A test checks these.
export const INTEREST_CHECKED = { saved: 1611, added: 207, inOneYear: 900 };
// less: how much less is borrowed each year before interest. interest: what it saves over 10 years.
export const pastInterestCheck = (less, interest) =>
  interest > INTEREST_CHECKED.saved || interest < -INTEREST_CHECKED.added || Math.max(...less) > INTEREST_CHECKED.inOneYear;

// ---- Share links ----

// Link format: #brackets-2027-10_0-12_12800-39.6_1000000
// The year says whose dollars the starts are in. Then each bracket is rate_start.
export function toHash(brackets, starts, year) {
  if (same(brackets, todayBrackets(starts))) return "";
  return `#brackets-${year}-` + brackets.map((b) => `${b.rate}_${b.start}`).join("-");
}

export const isSettingsHash = (hash) => /^#(brackets|rates|plan)-/.test(hash);

// With only the brackets changed, a link looks as it does above. With another lever changed:
// #plan-2027-ss_13.4-corp_23-10_0-12_12800. Anything left out is at today's law. A cap choice needs the longer form in link.js.
export function planToHash(plan, starts, year) {
  const on = changedLevers(plan, starts), brackets = toHash(plan.brackets, starts, year);
  if (!on.payroll && !on.corporate) return brackets;
  return `#plan-${year}` + (on.payroll ? `-ss_${plan.payrollRate}` : "") + (on.corporate ? `-corp_${plan.corporateRate}` : "")
    + brackets.replace(/^#brackets-\d+/, "");
}

// Returns a plan, or null if the link has something we can't read.
export function planFromHash(hash, starts) {
  const today = todayPlan(starts);
  const found = /^#plan-(\d{4})(?:-ss_(\d{2}(?:\.\d)?))?(?:-corp_(\d{2}(?:\.\d)?))?((?:-[\d.]+_\d+)*)$/.exec(hash);
  if (!found) {
    const brackets = fromHash(hash, starts);
    return brackets && { ...today, brackets };
  }
  const [, year, payroll, corporate, list] = found;
  if (!payroll && !corporate) return null;
  const plan = {
    brackets: list ? fromHash(`#brackets-${year}${list}`, starts) : today.brackets,
    payrollRate: payroll ? readLever("payrollRate", Number(payroll)) : today.payrollRate,
    corporateRate: corporate ? readLever("corporateRate", Number(corporate)) : today.corporateRate,
    cap: today.cap,
  };
  return Object.values(plan).includes(null) ? null : plan;
}

// Returns brackets, or null if the link has none we can read.
export function fromHash(hash, starts) {
  const list = /^#brackets-\d{4}((?:-\d{1,2}(?:\.\d)?_\d{1,9})+)$/.exec(hash)?.[1];
  if (list) {
    const brackets = list.slice(1).split("-").map((pair) => pair.split("_").map(Number)).map(([rate, start]) => ({ rate, start }));
    const good = brackets.length <= MAX_BRACKETS && brackets[0].start === 0
      && brackets.every((b, i) => b.rate <= MAX_RATE && b.start <= MAX_START && (i === 0 || b.start > brackets[i - 1].start));
    return good ? brackets : null;
  }
  return fromOldHash(hash, starts);
}

// Links from the first version of the site: #rates-0-0-0-20-20-20-20, in tenths of a point,
// for the seven rates in order. "m" means minus. That version stopped at 5 points, in half-point steps.
const OLD_LIMIT = 5, OLD_STEP = 0.5;
function fromOldHash(hash, starts) {
  const parts = /^#rates((?:-m?\d{1,3}){7})$/.exec(hash)?.[1].slice(1).split("-");
  if (!parts) return null;
  const points = parts.map((p) => Number(p.replace("m", "-")) / 10)
    .map((p) => Math.round(Math.max(-OLD_LIMIT, Math.min(OLD_LIMIT, p)) / OLD_STEP) * OLD_STEP);
  return withChanges(starts, Object.fromEntries(RATES.map((r, i) => [r, points[i]])));
}
