// Works out the whole budget for a plan from a link, on the pages other than the home page.
// It loads the same files and runs the same math as the home page, so both give the same answer.
import { fitCurves } from "../engine/brackets.js";
import { RESULT_YEARS, borrowingLeft, planEffect } from "../engine/plan.js";
import { wholeBillions } from "./format.js";
import { LEVERS, payrollPoints, todayBrackets } from "./state.js";

const load = async (name) => {
  const reply = await fetch(new URL(`../data/${name}`, import.meta.url));
  if (!reply.ok) throw new Error(`${name}: ${reply.status}`);
  return reply.json();
};

let waiting;
// Loads once. If it fails, the next call tries again.
export const loadBudget = () => (waiting ??= start().catch((error) => { waiting = undefined; throw error; }));

async function start() {
  const [inputs, payroll, corporate, interest, law, budget, spending] = await Promise.all(
    ["inputs.json", "payroll-baselines.json", "cbo-tests-corporate.json", "interest-inputs.json", "households-2027.json", "budget.json", "spending.json"].map(load));
  const starts = law.bracketStarts.single, fit = fitCurves(inputs);
  const deficits = Object.fromEntries(Object.entries(budget.years).map(([year, y]) => [year, y.deficit]));
  const data = {
    inputs, spending, singleStarts: starts, averageRate: interest.averageInterestRate,
    payroll: payroll.editions.Current, corporate: corporate.editions.find((e) => e.edition === "December 2026"),
  };
  // plan: as in link.js. A Social Security rate above what our budget math covers is left out, as on the home page.
  const workOut = (plan) => {
    const effect = planEffect(data, {
      brackets: plan.brackets ?? todayBrackets(starts), corporateRate: plan.corporateRate, spending: plan.spending,
      payrollPoints: plan.payrollRate > LEVERS.payrollRate.max ? 0 : payrollPoints(plan),
    }, { fit });
    return { effect, left: borrowingLeft(deficits, effect) };
  };
  return { budget, spending, starts, workOut };
}

// ---- Words both pages use ----

const [NOW, LATER] = RESULT_YEARS;
export function laterWords(left, changed) {
  const { middle, today } = left[LATER], about = `about ${wholeBillions(middle)}`;
  if (!changed) return `${LATER}: borrowing ${wholeBillions(today)}`;
  return `${LATER}: ${middle <= 0 ? `${about} left over` : `${middle > today ? "" : "still "}borrowing ${about}`}. Today’s law: ${wholeBillions(today)}.`;
}
const less = (v) => `${wholeBillions(v)} ${v >= 0 ? "less" : "more"} borrowing`;
// A line for each spending change, before interest. effect is from planEffect.
export const spendingLines = (effect, spending) => Object.entries(effect.spending.items).map(([id, item]) =>
  `${spending.changes.find((c) => c.id === id).name}: <b>${less(item.byYear[NOW])}</b> in ${NOW}, and ${less(item.byYear[LATER])} in ${LATER}.`);
export const ADDING = "CBO made each estimate by itself. Adding them is a rough guide. The true total could be higher or lower, and no one has published by how much.";
export { NOW, LATER };
