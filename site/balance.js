// Works out the whole budget for a plan from a link, on the pages other than the home page.
// It loads the same files and runs the same math as the home page, so both give the same answer.
import { fitCurves } from "../engine/brackets.js";
import { RESULT_YEARS, borrowingLeft, planEffect } from "../engine/plan.js";
import { bigDollars, dollars, wholeBillions } from "./format.js";
import { changedLevers, payrollPoints, todayBrackets } from "./state.js";

const load = async (name) => {
  const reply = await fetch(new URL(`../data/${name}`, import.meta.url));
  if (!reply.ok) throw new Error(`${name}: ${reply.status}`);
  return reply.json();
};

let waiting;
// Loads once. If it fails, the next call tries again.
export const loadBudget = () => (waiting ??= start().catch((error) => { waiting = undefined; throw error; }));

async function start() {
  const [inputs, payroll, corporate, interest, law, budget, spending, cap, capChanges] = await Promise.all(
    ["inputs.json", "payroll-baselines.json", "cbo-tests-corporate.json", "interest-inputs.json", "households-2027.json", "budget.json", "spending.json", "cbo-tests-cap.json", "social-security-page.json"].map(load));
  const starts = law.bracketStarts.single, fit = fitCurves(inputs);
  const newest = (file) => file.editions.find((e) => e.edition === "December 2026");
  const deficits = Object.fromEntries(Object.entries(budget.years).map(([year, y]) => [year, y.deficit]));
  const data = {
    inputs, spending, capChanges, singleStarts: starts, averageRate: interest.averageInterestRate,
    payroll: payroll.editions.Current, corporate: newest(corporate), cap: newest(cap),
  };
  // plan: as in link.js. Its benefits choice is the one part that is not counted.
  const workOut = (plan) => {
    const counted = { ...plan, brackets: plan.brackets ?? todayBrackets(starts) };
    const effect = planEffect(data, { ...counted, payrollPoints: payrollPoints(counted) }, { fit });
    return { effect, left: borrowingLeft(deficits, effect), on: { ...changedLevers(counted, starts), spending: plan.spending.length > 0 } };
  };
  return { budget, spending, starts, workOut };
}

const [NOW, LATER] = RESULT_YEARS;

// ---- Words both pages use. on: what has changed, as { brackets, payroll, corporate, cap, spending } ----

// The corporate rate, the cap, and spending have no range. Without another change, there is no range to show.
export const noRange = (on) => (on.corporate || on.cap || on.spending) && !on.brackets && !on.payroll;
// A range that leaves some of the changes out is called partial. "How sure are we?" on the home page says what it leaves out.
export const unranged = (on) => [on.corporate && "the corporate rate", on.cap && "the Social Security cap", on.spending && "spending changes"].filter(Boolean);
export const rangeName = (on) => (unranged(on).length ? "Partial range" : "Range");
const gapWords = (v) => (v > 0 ? `borrowing ${bigDollars(v)}` : `${bigDollars(v)} left over`);
// Two ends that read the same after rounding are said once.
const ends = ({ low, high }) => (gapWords(low) === gapWords(high) ? `${low > 0 ? bigDollars(low) : gapWords(low)} at both ends, after rounding`
  : low > 0 ? `${bigDollars(low)} to ${bigDollars(high)}` : `${gapWords(low)} to ${gapWords(high)}`);

// How much of the balance year's gap a plan closes: what is no longer borrowed, as a share of what today's law would borrow.
// It uses the same low, middle, and high amounts as the result, so it is not a new estimate. Below zero, the gap grows.
export const gapClosed = ({ today, low, middle, high }) => ({ least: (today - high) / today, middle: (today - middle) / today, most: (today - low) / today });
// Never rounds up to 100% while something is still borrowed.
const percentOf = (share) => `${Math.min(Math.abs(share) * 100, 99.9).toFixed(1)}%`;
const grows = (share) => share < 0 && percentOf(share) !== "0.0%";
export function closedWords(share) {
  return share >= 1 ? "the whole gap closed" : grows(share) ? `the gap is ${percentOf(share)} bigger` : `${percentOf(share)} of the gap closed`;
}
export function closedRange({ least, most }) {
  const one = (share) => (share >= 1 ? "all of it" : percentOf(share));
  if (grows(least) && !grows(most) && percentOf(most) !== "0.0%") return `Gap: ${percentOf(least)} bigger to ${one(most)} closed.`;
  const [from, to] = grows(least) ? [most, least] : [least, most];
  return `Gap ${grows(least) ? "added" : "closed"}: ${one(from) === one(to) ? one(from) : `${one(from)} to ${one(to)}`}.`;
}

// year: the balance year in data/budget.json. start: what to say before anything has changed.
export function resultWords(left, on, year, start) {
  const share = gapClosed(left[NOW]);
  const { middle, today, low } = left[NOW], changed = Object.values(on).some(Boolean);
  const headline = !changed ? `${NOW}: borrowing ${bigDollars(middle)}`
    : middle <= 0 ? `${NOW}: balanced, with ${bigDollars(middle)} left over`
    : `${NOW}: ${middle > today ? "borrowing" : "still borrowing"} ${bigDollars(middle)}`;
  const range = !changed ? `That is ${dollars((middle / year.totalOut) * 1000)} of every $1,000 spent. ${start}`
    : noRange(on) ? `No range, because CBO gives none. Today’s law: ${bigDollars(today)}.`
    : `${rangeName(on)}: ${ends(left[NOW])}. ${closedRange(share)} Today’s law: ${low > 0 ? "" : "borrowing "}${bigDollars(today)}.`;
  const later = laterWords(left, changed), closed = changed ? closedWords(share.middle) : "";
  return { headline, closed, range, later, spoken: `${headline}${closed && `, ${closed}`}. ${range} ${later.replace(/([^.])$/, "$1.")}` };
}
export function laterNote(left, on) {
  const changed = Object.values(on).some(Boolean);
  return `${LATER} is less certain than ${NOW}. It rests on projections CBO made in February 2026${changed ? ", and on every change staying in place until then" : ""}.${!changed || noRange(on) ? "" : ` ${rangeName(on)} for ${LATER}: ${ends(left[LATER])}.`}${changed ? " Our interest math ran 3 to 4 percent high by then when we checked it." : ""}`;
}

function laterWords(left, changed) {
  const { middle, today } = left[LATER], about = `about ${bigDollars(middle)}`;
  if (!changed) return `${LATER}: borrowing ${bigDollars(today)}`;
  return `${LATER}: ${middle <= 0 ? `${about} left over` : `${middle > today ? "" : "still "}borrowing ${about}`}. Today’s law: ${middle <= 0 ? "borrowing " : ""}${bigDollars(today)}.`;
}

// The two bars for the balance year, with a plan's changes in them. year: that year in data/budget.json.
// sideTax: tax effects CBO lists with a spending change. Money out less money in is what is borrowed.
export function balanceAmounts(effect, year, sideTax = 0) {
  const at = (part) => effect[part].byYear[NOW].middle, spendingCut = at("spending") - sideTax, benefits = 0 - at("capBenefits");
  return { spendingCut, benefits, out: year.totalOut - at("interest") - spendingCut + benefits, income: year.totalIn + at("revenue") + sideTax };
}

// CBO prints some rows in whole billions. Those get no decimal, so they do not look more exact than they are.
export const cboAmount = (change, v) => (Object.values(change.rows[change.use].byYear).every(Number.isInteger) ? `$${Math.abs(v)} billion` : wholeBillions(v));
// A line for each spending change, before interest. effect is from planEffect.
export const spendingLines = (effect, spending) => Object.entries(effect.spending.items).map(([id, item]) => {
  const change = spending.changes.find((c) => c.id === id), [now, later] = [NOW, LATER].map((y) => item.byYear[y]);
  const moves = (v) => `${v >= 0 ? "lowers" : "raises"} borrowing by `;
  return `${change.name}: ${moves(now)}<b>${cboAmount(change, now)}</b> in ${NOW} and ${now >= 0 === later >= 0 ? "" : moves(later)}${cboAmount(change, later)} in ${LATER}.`;
});
export const ADDING = "CBO made each estimate by itself. Adding them is a rough guide. The true total could be higher or lower, and no one has published by how much.";
export { NOW, LATER };
