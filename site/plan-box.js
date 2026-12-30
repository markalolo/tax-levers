// "Your plan so far": the choices from every page, with a Remove button for each. The same box is on every page.
import { CHECKED_PAYROLL_POINTS, TODAY_PAYROLL } from "../engine/plan.js";
import { CURRENT_RATE } from "../engine/corporate-cbo.js";
import { NOW, loadBudget } from "./balance.js";
import { NO_CHANGE } from "./link.js";
import { pickedNames } from "./social-security-words.js";
import { isToday, payrollPoints } from "./state.js";
import { wholeBillions } from "./format.js";

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// The choices in a plan. part: "tax", "spending", or "fund" (a benefit choice from the Social Security page).
export function planItems(plan, starts, spending) {
  const items = [];
  if (plan.brackets && !isToday(plan.brackets, starts)) items.push({ id: "brackets", part: "tax", name: "Income tax brackets" });
  if (plan.payrollRate !== TODAY_PAYROLL) items.push({ id: "payrollRate", part: "tax", name: `Social Security tax rate: ${plan.payrollRate}%`, note: payrollPoints(plan) > CHECKED_PAYROLL_POINTS ? `A rough number. CBO’s estimates stop at ${CHECKED_PAYROLL_POINTS} points higher.` : "" });
  if (plan.cap) items.push({ id: "cap", part: "tax", name: pickedNames({ cap: plan.cap })[0] });
  if (plan.corporateRate !== CURRENT_RATE) items.push({ id: "corporateRate", part: "tax", name: `Corporate tax rate: ${plan.corporateRate}%` });
  for (const id of plan.spending) items.push({ id, part: "spending", name: spending.changes.find((c) => c.id === id).name });
  if (plan.benefits) items.push({ id: "benefits", part: "fund", name: pickedNames({ benefits: plan.benefits })[0], note: "Not counted in this total." });
  return items;
}
export const without = (plan, { id, part }) => (part === "spending" ? { ...plan, spending: plan.spending.filter((s) => s !== id) } : { ...plan, [id]: NO_CHANGE[id] });

export function planSummary(items, left) {
  const number = (part) => items.filter((i) => i.part === part).length;
  const parts = [["tax", "Taxes", "change"], ["spending", "Spending", "change"], ["fund", "Social Security benefits", "choice"]].filter(([part]) => number(part));
  const { middle } = left[NOW];
  return `${parts.map(([part, name, one]) => `${name}: ${count(number(part), one)}.`).join(" ")} ${NOW}${middle <= 0 ? `: about ${wholeBillions(middle)} left over.` : ` borrowing: about ${wholeBillions(middle)}.`}`;
}

// element: an empty <div>. change(plan): puts a new plan on the page, which then calls show again.
// after: the id of what gets the keyboard focus when the box goes away.
// Returns show(plan). With null, or with no change, the box is hidden.
export function planBox(element, { change, after, level = 3, open = true }) {
  let items = [], plan = null, turn = 0, known;
  element.innerHTML = `<section class="plan" aria-labelledby="your-plan"><h${level} id="your-plan" tabindex="-1">Your plan so far</h${level}>
    <p id="my-plan-summary"></p>
    <details${open ? " open" : ""}><summary>See or remove your choices</summary><ul id="my-plan-items"></ul></details>
    <p id="my-plan-notes" class="note"></p>
    <div class="buttons"><button type="button" id="my-plan-no-spending">Remove the spending changes</button><button type="button" id="my-plan-over">Start over</button></div>
    <p class="note">“Start over” clears your choices on the home page, the spending page, and the Social Security page.</p></section>`;
  element.hidden = true;
  const $ = (id) => document.getElementById(id), focus = (next) => (next ?? $(element.hidden ? after : "your-plan"))?.focus();

  $("my-plan-items").addEventListener("click", (e) => {
    const i = Number(e.target.closest("[data-remove-choice]")?.dataset.removeChoice ?? NaN);
    if (!items[i]) return;
    change(without(plan, items[i]));
    const buttons = $("my-plan-items").querySelectorAll("button");
    focus(element.hidden ? null : buttons[Math.min(i, buttons.length - 1)]);
  });
  $("my-plan-no-spending").addEventListener("click", () => { change({ ...plan, spending: [] }); focus(); });
  $("my-plan-over").addEventListener("click", () => { change({ ...NO_CHANGE }); focus(); });

  // Works at once when the budget is already loaded and passed in. Otherwise it waits for it.
  return async function show(next, budget) {
    const mine = ++turn;
    plan = next;
    if (!next) { element.hidden = true; return; }
    budget ??= known;
    if (!budget) {
      try { budget = known = await loadBudget(); } catch (error) { console.error(error); element.hidden = true; return; }
      if (mine !== turn) return; // a newer plan is on the way
    }
    items = planItems(next, budget.starts, budget.spending);
    element.hidden = !items.length;
    if (!items.length) return;
    $("my-plan-summary").textContent = planSummary(items, budget.left ?? budget.workOut(next).left);
    $("my-plan-items").innerHTML = items.map((item, i) => `<li><span>${item.name}${item.note ? `<small>${item.note}</small>` : ""}</span><button type="button" data-remove-choice="${i}">Remove<span class="hidden"> ${item.name}</span></button></li>`).join("");
    $("my-plan-no-spending").hidden = next.spending.length < 2;
    $("my-plan-notes").textContent = next.benefits === "A1" && next.spending.includes("raises")
      ? "You picked two ways to make yearly raises smaller. They are different changes. Only the one from the spending page is counted here." : "";
    $("my-plan-notes").hidden = !$("my-plan-notes").textContent;
  };
}
