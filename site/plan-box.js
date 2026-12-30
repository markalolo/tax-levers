// "Your plan so far": the choices from every page, with a Remove button for each. The same box is on every page.
import { CHECKED_PAYROLL_POINTS, TODAY_PAYROLL } from "../engine/plan.js";
import { CURRENT_RATE } from "../engine/corporate-cbo.js";
import { NOW, loadBudget } from "./balance.js";
import { NO_CHANGE } from "./link.js";
import { pickedNames } from "./social-security-words.js";
import { isToday, payrollPoints } from "./state.js";
import { bigDollars } from "./format.js";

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

export function planSummary(items, left, result = false) {
  const number = (part) => items.filter((i) => i.part === part).length;
  const parts = [["tax", "Taxes", "change"], ["spending", "Spending", "change"], ["fund", "Social Security benefits", "choice"]].filter(([part]) => number(part));
  const { middle } = left[NOW], counts = parts.map(([part, name, one]) => `${name}: ${count(number(part), one)}.`).join(" ");
  return result ? counts : `${counts} ${NOW}${middle <= 0 ? `: about ${bigDollars(middle)} left over.` : ` borrowing: about ${bigDollars(middle)}.`}`;
}

// Keeps what the visitor just used in the same place on the screen when something above it grows or shrinks.
let used = null;
for (const kind of ["pointerdown", "keydown"]) globalThis.document?.addEventListener?.(kind, (e) => { used = e.target; }, true);
const spotOf = (item) => { const box = item?.isConnected && item.getBoundingClientRect?.(); return box && box.height ? box.top : null; };
export function steady(run) {
  const item = used, before = spotOf(item);
  run();
  const after = before === null ? null : spotOf(item);
  if (after !== null && Math.abs(after - before) >= 1) scrollBy(0, after - before);
}

// element: an empty <div>, just under the result. change(plan): puts a new plan on the page, which then calls show again.
// after: the id of what gets the keyboard focus when the box goes away. link(): the address "Copy link" copies.
// taxes: true on the home page, for a "Reset the taxes" button and a line that says when there are no spending changes.
// result: true where the page already shows what is still borrowed, so the box does not repeat it.
// The page also needs a line with the id "done," outside the box, for short messages.
// Returns show(plan). With no change, the box is hidden.
export function planBox(element, { change, after, link, level = 3, taxes = false, result = false }) {
  let items = [], plan = null, turn = 0, known;
  element.innerHTML = `<section class="plan" aria-labelledby="my-plan"><h${level} id="my-plan" tabindex="-1">Your plan so far</h${level}>
    <p><span id="my-plan-summary"></span>${taxes ? ' <span id="my-plan-no-spending">Spending: none yet. <a href="spending.html">Change the spending</a></span>' : ""}</p>
    <details><summary>See or remove your choices</summary><ul id="my-plan-items"></ul><p class="note">“Start over” clears your choices on the home page, the spending page, and the Social Security page.</p></details>
    <p id="my-plan-notes" class="note"></p>
    <div class="buttons"><button type="button" id="share">Copy link<span class="long"> to your plan</span></button>${taxes ? '<button type="button" id="reset">Reset the taxes</button>' : ""}<button type="button" id="my-plan-over">Start over</button></div></section>`;
  element.hidden = true;
  const $ = (id) => document.getElementById(id), focus = (next) => (next ?? $(element.hidden ? after : "my-plan"))?.focus();

  $("my-plan-items").addEventListener("click", (e) => {
    const i = Number(e.target.closest("[data-remove-choice]")?.dataset.removeChoice ?? NaN);
    if (!items[i]) return;
    change(without(plan, items[i]));
    const buttons = $("my-plan-items").querySelectorAll("button");
    focus(element.hidden ? null : buttons[Math.min(i, buttons.length - 1)]);
  });
  $("my-plan-over").addEventListener("click", () => { change({ ...NO_CHANGE }); focus(); $("done").textContent = "Back to today’s law."; });
  if (taxes) $("reset").addEventListener("click", () => {
    const { spending, benefits } = plan;
    change({ ...NO_CHANGE, spending, benefits });
    focus();
    $("done").textContent = spending.length || benefits ? "The taxes are back to today’s law. Your other choices are kept." : "Back to today’s law.";
  });
  $("share").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(link()); $("done").textContent = "Link copied."; }
    catch { $("done").textContent = `Copy this link: ${link()}`; }
  });

  // Works at once when the budget is already loaded and passed in. Otherwise it waits for it.
  return async function show(next, budget) {
    const mine = ++turn;
    plan = next;
    budget ??= known;
    if (!budget) {
      try { budget = known = await loadBudget(); } catch (error) { console.error(error); element.hidden = true; return; }
      if (mine !== turn) return; // a newer plan is on the way
    }
    steady(() => {
      items = planItems(next, budget.starts, budget.spending);
      element.hidden = !items.length;
      if (!items.length) return;
      $("my-plan-summary").textContent = planSummary(items, budget.left ?? budget.workOut(next).left, result);
      $("my-plan-items").innerHTML = items.map((item, i) => `<li><span>${item.name}${item.note ? `<small>${item.note}</small>` : ""}</span><button type="button" data-remove-choice="${i}">Remove<span class="hidden"> ${item.name}</span></button></li>`).join("");
      if (taxes) {
        $("my-plan-no-spending").hidden = next.spending.length > 0;
        $("reset").hidden = !items.some((item) => item.part === "tax");
      }
      $("my-plan-notes").textContent = next.benefits === "A1" && next.spending.includes("raises")
        ? "You picked two ways to make yearly raises smaller. They are different changes. Only the one from the spending page is counted here." : "";
      $("my-plan-notes").hidden = !$("my-plan-notes").textContent;
    });
  };
}
