// The spending page. The choices come from data/spending.json, the words from spending-words.js, and the math from ../engine.
import { CAP_CHOICES } from "../engine/cap-cbo.js";
import { NOW, laterNote, loadBudget, resultWords } from "./balance.js";
import { wholeBillions } from "./format.js";
import { NO_CHANGE, SPENDING, carryPlan, droppedWords, isPlanLink, readLink, writeLink } from "./link.js";
import { planBox, steady } from "./plan-box.js";
import { GROUP_NOTES, WORDS, amountWords, amountIn, labelWords, mixNotes, moreWords } from "./spending-words.js";

const $ = (id) => document.getElementById(id);
let budget, showPlan, speak, plan = NO_CHANGE; // the whole plan, with the parts from the other pages

function buildPicks() {
  const { spending: { groups, changes }, budget: { years } } = budget, y = years[NOW];
  const cost = (id) => (id === "yearly" ? y.howDecided.yearlyVote : y.moneyOut[id]);
  $("picks").innerHTML = groups.map((g) => {
    const mine = changes.filter((c) => c.group === g.id), kind = mine.length > 1 ? "radio" : "checkbox", note = GROUP_NOTES[g.id];
    return `<fieldset aria-describedby="about-${g.id}"><legend>${g.name}</legend>
      <p class="note" id="about-${g.id}">${wholeBillions(cost(g.id))} in ${NOW} under today’s law.${note ? ` ${note}` : ""}</p>
      ${kind === "radio" ? `<label><input type="radio" name="${g.id}" value="" checked> <span>No change</span></label>` : ""}
      ${mine.map((c) => {
        const label = labelWords(c);
        return `<label><input type="${kind}" name="${g.id}" value="${c.id}"> <span>${c.name}<small>${amountIn(c, NOW) > 0 ? '<span class="tag">More borrowing</span> ' : ""}${amountWords(c)}</small><small>Who it affects: ${WORDS[c.id].who}</small>${label ? `<small><b>${label}</b></small>` : ""}</span></label>${WORDS[c.id].counts ? `<p class="note">${WORDS[c.id].counts}</p>` : ""}
        <details><summary>More<span class="hidden"> about: ${c.name}</span></summary><ul class="bullets">${moreWords(c).map((m) => `<li>${m}</li>`).join("")}</ul></details>`;
      }).join("")}</fieldset>`;
  }).join("");
}

function update() {
  let words;
  steady(() => { words = show(); });
  return words;
}
function show() {
  const { effect, left, on } = budget.workOut(plan), words = resultWords(left, on, budget.budget.years[NOW], "Pick a change to start.");
  $("headline").textContent = words.headline;
  $("closed").textContent = words.closed;
  $("range").textContent = words.range;
  $("later").textContent = words.later;
  $("later-more").innerHTML = laterNote(left, on).replace(/^.*?\./, "<b>$&</b>");
  for (const input of $("picks").querySelectorAll("input")) input.checked = input.value ? plan.spending.includes(input.value) : !plan.spending.some((id) => SPENDING[id] === input.name);
  const notes = mixNotes(plan.spending, { bracketsChanged: on.brackets, capAddsBenefits: Boolean(CAP_CHOICES[plan.cap]) });
  $("mix-notes").innerHTML = notes.map((n) => `<li>${n}</li>`).join("");
  $("mix").hidden = !notes.length;
  $("done").textContent = "";
  showPlan(plan, { ...budget, left });
  carryPlan(plan);
  return [words.spoken, ...notes].join(" ");
}

const link = (at) => location.href.split("#")[0] + writeLink(plan, at);
function keepLink() {
  try { history.replaceState(null, "", link()); } catch { /* the link button still works */ }
}
function change(next) {
  plan = next;
  const words = update();
  $("problem").hidden = true;
  clearTimeout(speak);
  speak = setTimeout(() => ($("live").textContent = words), 700);
  keepLink();
}
function pick({ name, value, type, checked }) {
  const mine = type === "checkbox" && !checked ? "" : value;
  change({ ...plan, spending: Object.keys(SPENDING).filter((id) => (SPENDING[id] === name ? id === mine : plan.spending.includes(id))) });
}

function openLink() {
  if (!isPlanLink(location.hash)) return false;
  const { plan: found, at, dropped } = readLink(location.hash);
  plan = found;
  update();
  $("problem").textContent = droppedWords(dropped);
  $("problem").hidden = !dropped.length;
  // A menu link carries the plan but names no section, so the page opens at the top.
  (dropped.length ? $("problem") : document.getElementById(at))?.scrollIntoView();
  if (dropped.length) keepLink();
  return true;
}

try {
  budget = await loadBudget();
  buildPicks();
  showPlan = planBox($("my-plan-box"), { change, after: "changes", level: 2, link: () => link("changes") });
  update();
  $("picks").addEventListener("change", (e) => pick(e.target));
  $("picks").addEventListener("submit", (e) => e.preventDefault());
  // Links to a part of the page keep working, and the plan goes back in the address bar.
  addEventListener("hashchange", () => { if (!openLink() && writeLink(plan)) keepLink(); });
  if (!openLink() && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
} catch (error) {
  console.error(error);
  $("problem").textContent = "This page could not load its data. Try reloading it.";
  $("problem").hidden = false;
}
