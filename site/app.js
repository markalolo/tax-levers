// The home page. The top sections are in overview.js, the editing rules in state.js, and the math in ../engine.
import { estimateByStatus, fitCurves, versionC, withRange } from "../engine/brackets.js";
import { bracketRows, bracketsFor } from "../engine/bracket-rows.js";
import { budgetEffect } from "../engine/budget.js";
import { bracketsForStatus, householdTax, householdTaxWithBrackets } from "../engine/household.js";
import { bar, key, showGapYears, showOverview } from "./overview.js";
import {
  MAX_BRACKETS, MAX_START, WARN_ABOVE, addBracket, confidence, findCboMatch, fromHash, isSettingsHash, isToday, moveStart, rateAt,
  readDollars, removeBracket, setRate, shiftRates, startLimits, toHash, todayBrackets, withChanges,
} from "./state.js";
import { dollars, exact, percent, points, signedDollars, signedWhole, wholeBillions } from "./format.js";

const $ = (id) => document.getElementById(id);
const load = async (name) => {
  const reply = await fetch(new URL(`../data/${name}`, import.meta.url));
  if (!reply.ok) throw new Error(`${name}: ${reply.status}`);
  return reply.json();
};
const YEAR = 2028; // The balance year: the first full year after a January 2027 change.

let inputs, cbo, law, budget, interest, groups, yearStarts, older, fit, starts;
let brackets = [];
const view = { year: "2026", unit: "thousand" };
let speak;

const how = (part, words) => `<a href="how-it-works.html#${part}">How we got this: ${words}</a>`;
const spread = (r) => `${signedWhole(r.from)} to ${signedWhole(r.to)}`;

// ---- The bracket rows ----

function buildRows() {
  $("rows").innerHTML = brackets.map((_, i) => `
    <li>
      <div class="rate">
        <div class="rate-top"><label for="rate-${i}">Rate for bracket ${i + 1}</label>
          <span><input type="text" inputmode="decimal" autocomplete="off" id="exact-${i}" data-exact="${i}" aria-label="Type the rate for bracket ${i + 1}, in percent" aria-describedby="error-${i}"> %</span></div>
        <input type="range" id="rate-${i}" data-rate="${i}" min="0" max="70" step="0.5" aria-describedby="was-${i}">
        <small id="was-${i}"></small>
      </div>
      <div class="start">
        ${i === 0 ? `<span class="label">Starts at</span><span class="fixed">$0</span>`
          : `<label for="start-${i}">Starts at<span class="hidden"> for bracket ${i + 1}, single</span></label>
             <input type="text" inputmode="numeric" autocomplete="off" id="start-${i}" data-start="${i}" aria-describedby="couple-${i} error-${i}">
             <small id="couple-${i}"></small>`}
      </div>
      ${i === 0 ? "" : `<button type="button" data-remove="${i}">Remove<span class="hidden"> bracket ${i + 1}</span></button>`}
      <p class="error" id="error-${i}" role="alert"></p>
    </li>`).join("");
}

function showRows() {
  const today = todayBrackets(starts), joint = bracketsForStatus(law, brackets, "joint");
  brackets.forEach(({ rate, start }, i) => {
    const slider = $(`rate-${i}`), was = rateAt(today, start);
    slider.value = rate;
    slider.setAttribute("aria-valuetext", `${rate} percent on income over ${dollars(start)}`);
    slider.style.setProperty("--to", `${(rate / 70) * 100}%`);
    $(`exact-${i}`).value = rate;
    $(`was-${i}`).textContent = `Today’s rate at this income: ${was}%${rate === was ? "" : `. Yours is ${points(Math.round(Math.abs(rate - was) * 10) / 10)} ${rate > was ? "higher" : "lower"}.`}`;
    if (i > 0) {
      $(`start-${i}`).value = dollars(start);
      $(`couple-${i}`).innerHTML = `Married: ${dollars(joint[i].start)}${start > WARN_ABOVE ? '. <a href="#sure-title">Warning: our number runs high here</a>' : ""}`;
    }
    showError(i, "");
  });
}

function showError(i, words, input) {
  $(`error-${i}`).textContent = words;
  for (const id of [`exact-${i}`, `start-${i}`]) $(id)?.removeAttribute("aria-invalid");
  if (words) input.setAttribute("aria-invalid", "true");
}

// The brackets as steps, on a scale where each mark is 10 times the last.
function showSteps() {
  const right = Math.max(...brackets.map((b) => b.start)) > 8e6 ? 1e9 : 1e7;
  const most = Math.max(40, ...brackets.map((b) => Math.ceil(b.rate / 10) * 10));
  const x = (v) => (Math.max(0, Math.log10(Math.max(v, 1e4) / 1e4)) / Math.log10(right / 1e4)) * 1000;
  const y = (r) => 198 - (r / most) * 194;
  const path = (list) => list.map((b, i) => (i ? `H${x(b.start).toFixed(1)}V` : "M0 ") + y(b.rate).toFixed(1)).join("") + "H1000";
  const marks = ["$10K", "$100K", "$1M", "$10M", "$100M", "$1B"].slice(0, Math.log10(right / 1e4) + 1);
  $("steps").innerHTML = `<div class="steps" aria-hidden="true">
      <div class="y"><span>${most}%</span><span>${most / 2}%</span><span>0%</span></div>
      <svg viewBox="0 0 1000 200" preserveAspectRatio="none"><path class="fill" d="${path(brackets)}V200H0Z"/><path class="old" d="${path(todayBrackets(starts))}"/><path class="new" d="${path(brackets)}"/></svg>
      <div class="x">${marks.map((m) => `<span>${m}</span>`).join("")}</div>
    </div>
    <p class="lines" aria-hidden="true"><span class="new">Your brackets</span><span class="old">Today’s law</span></p>`;
}

// ---- Results ----

const gapWords = (v) => (v > 0 ? `borrowing ${wholeBillions(v)}` : `${wholeBillions(v)} left over`);

function showBalance(effect, changed) {
  const y = budget.years[YEAR];
  const added = effect.revenue.byYear[YEAR], saved = effect.interest.byYear[YEAR], both = effect.both.byYear[YEAR];
  const left = y.deficit - both.middle, low = y.deficit - both.to, high = y.deficit - both.from;
  const headline = !changed ? `${YEAR}: borrowing ${wholeBillions(left)}`
    : left <= 0 ? `${YEAR}: balanced, with ${wholeBillions(left)} left over`
    : `${YEAR}: ${left > y.deficit ? "borrowing" : "still borrowing"} ${wholeBillions(left)}`;
  const range = !changed ? `That is ${dollars((left / y.totalOut) * 1000)} of every $1,000 spent. Change a bracket to start.`
    : low > 0 ? `Range: ${wholeBillions(low)} to ${wholeBillions(high)}. Now: ${wholeBillions(y.deficit)}.`
    : `Range: ${gapWords(low)} to ${gapWords(high)}. Now: borrowing ${wholeBillions(y.deficit)}.`;
  $("headline").textContent = headline;
  $("range").textContent = range;

  const out = y.totalOut - saved.middle, income = y.totalIn + added.middle, scale = Math.max(out, income, y.totalOut);
  const more = added.middle >= 0, less = saved.middle >= 0;
  const inParts = [{ kind: "in", v: Math.min(y.totalIn, income) }, { kind: "add", v: added.middle }, { kind: "gap", v: left }];
  $("balance").innerHTML = `
    <p class="bar-title"><b>Money out in ${YEAR}</b> <span>${wholeBillions(out)}</span></p>${bar([{ kind: "out", v: out }], scale)}
    <p class="bar-title"><b>Money in</b> <span>${wholeBillions(income)}</span></p>${bar(inParts, scale)}
    ${key([
      { kind: "in", name: "Collected under today’s law", text: wholeBillions(y.totalIn) },
      { kind: "add", name: more ? "Added revenue" : "Lost revenue", text: changed ? `${wholeBillions(added.middle)}</b> <b class="light">(range ${spread(added)})` : "$0" },
      { kind: "out", name: less ? "Interest saved, already taken off money out" : "Added interest, already in money out", text: changed ? `${wholeBillions(saved.middle)}</b> <b class="light">(range ${spread(saved)})` : "$0" },
      left > 0 ? { kind: "gap", name: "Borrowed", text: wholeBillions(left) } : { kind: "none", name: "Left over", text: wholeBillions(left) },
    ])}
    <p class="note">Money out and money in under today’s law are CBO’s February 2026 projections. CBO’s ${YEAR} spending includes about ${wholeBillions(y.paymentsMovedByCalendar)} of payments that move into that year because of the calendar.</p>
    <p class="note">${how("brackets", "added revenue")}<br>${how("interest", "interest saved")}</p>`;
  return `${headline}. ${range}`;
}

function veryHighWarning() {
  const row = bracketRows(older).overTwoAndAHalfMillion;
  const ours = withRange((response) => estimateByStatus(inputs, yearStarts, bracketsFor(yearStarts, row), { response, fit, firstYear: 2026, lastYear: 2035 }), versionC);
  const theirs = groups.map((g) => `<tr><th scope="row"><a href="${g.url}">${g.group}</a></th><td>${exact(g.rows[2].tenYear)}</td></tr>`).join("");
  return `<div class="warning"><p><b>Warning: a bracket here starts above $1 million. Our number runs high there.</b> The further up the bracket starts, the higher we run.</p>
    <table><caption>One example: a new 39.6% bracket over $2.5 million single, $5 million married. Added revenue, 2026 to 2035, billions of dollars.</caption>
    <tbody>${theirs}<tr><th scope="row">This site</th><td>${exact(ours.tenYear.total)}</td></tr></tbody></table>
    <p>These figures are for that one change, not for the brackets you have set. Both groups’ numbers fall below our range for it, which is ${exact(ours.range.from)} to ${exact(ours.range.to)}. So our range does not cover the doubt here.</p></div>`;
}
let warning; // worked out once, when it is first needed

function showSure(sure, effect) {
  const title = {
    none: "Nothing to check yet", checked: "Checked against CBO", near: "Near what CBO has tested",
    beyond: "Beyond the CBO estimates we use", noEstimate: "No CBO estimate for this",
  }[sure.level];
  const text = {
    none: "This box changes as you edit the brackets. It tells you what our number has been checked against.",
    checked: "CBO has published an estimate for this exact change. See it next to ours under “Over 10 years.”",
    near: "CBO has not published this exact change. It has published others about this size.",
    beyond: "The CBO estimates we check against are all increases of 1 or 2 points. Treat this as a rough picture. The real result could fall outside our range.",
    noEstimate: "The CBO estimates we use only raise rates. They do not move, add, or remove brackets. We did compare two changes at high incomes with the Penn Wharton Budget Model. Both set a 39.6% rate, one starting near $550,000 and one at $1 million. We came within 20 percent on each. It was not a blind test, because we had seen their totals first. Other changes have not been checked.",
  }[sure.level];
  const extra = [];
  if (sure.cut) extra.push("<b>Part of this change lowers a rate.</b> We have not checked any rate cut against a published estimate.");
  if (sure.low) extra.push("<b>This is a big change to the lower brackets.</b> We have found no published estimate to test it against. A narrow range here does not mean we are sure.");
  const tested = Math.max(...Object.values(interest.scenarios).map((s) => Math.abs(Object.values(s.debtService).reduce((t, v) => t + v, 0))));
  if (Math.abs(effect.interest.tenYear.middle) > tested) extra.push(`<b>The ${effect.interest.tenYear.middle < 0 ? "added interest" : "interest saved"} here is bigger than any we tested.</b> It is less certain than smaller amounts.`);
  $("sure").innerHTML = `<p><b class="level">${title}</b><br>${text}</p>${extra.map((e) => `<p>${e}</p>`).join("")}${sure.veryHigh ? (warning ??= veryHighWarning()) : ""}`;
  return title;
}

function showHomes() {
  $("homes").innerHTML = law.households.map((h) => {
    const before = householdTax(law, h), after = householdTaxWithBrackets(law, h, brackets);
    return `<li><p><b>${h.name}</b>, ${dollars(h.wages)} in wages</p>
      <dl><div><dt>Now</dt><dd>${dollars(before)}</dd></div><div><dt>After</dt><dd>${dollars(after)}</dd></div><div><dt>Difference</dt><dd><b>${signedDollars(after - before)}</b></dd></div></dl></li>`;
  }).join("");
}

const REASON = "Small gaps are expected. The official estimate uses detailed tax returns, and we use published totals. We also looked at this CBO estimate when we set how strongly people respond, so a close match here is not independent proof.";

function showTenYears(effect, match, changed) {
  const years = Object.keys(effect.revenue.byYear), { revenue, interest: saved, both } = effect;
  const base = years.reduce((t, y) => t + budget.years[y].deficit, 0);
  const row = (name, r, strong) => `<tr${strong ? ' class="change"' : ""}><th scope="row">${name}</th><td>${signedWhole(r.middle)}</td><td>${spread(r)}</td></tr>`;
  $("ten").innerHTML = changed ? `<div class="scroll"><table>
      <thead><tr><th scope="col">Compared with today’s law</th><th scope="col">Our estimate</th><th scope="col">Range</th></tr></thead>
      <tbody>${row(revenue.tenYear.middle < 0 ? "Lost revenue" : "Added revenue", revenue.tenYear)}${row(saved.tenYear.middle < 0 ? "Interest saved (minus means added interest)" : "Interest saved", saved.tenYear)}${row("Together: how much less is borrowed", both.tenYear, true)}</tbody></table></div>
      <p>CBO projects deficits adding up to ${wholeBillions(base)} over these years. With your brackets, they would add up to about <b>${wholeBillions(base - both.tenYear.middle)}</b>${base - both.tenYear.middle < 0 ? " in surplus" : ""}.</p>
      <p class="note">We have not tested the interest math on changes as big as balancing the budget. The ranges cover how people respond to taxes. They do not cover interest rates changing. ${how("interest", "interest saved")}</p>`
    : `<p>CBO projects deficits adding up to <b>${wholeBillions(base)}</b> over these years. Change a bracket to see how that moves.</p>`;

  $("cbo").innerHTML = !changed ? "" : match ? `<h4>Compared with CBO</h4>
    <table><caption>Added revenue, billions of dollars. Interest is not included.</caption>
      <thead><tr><td></td><th scope="col">${YEAR}</th><th scope="col">2027 to 2036</th></tr></thead>
      <tbody><tr><th scope="row">This site</th><td>${exact(revenue.byYear[YEAR].middle)}</td><td>${exact(revenue.tenYear.middle)}</td></tr>
        <tr><th scope="row">CBO</th><td>${exact(match[YEAR])}</td><td>${exact(match.tenYear)}</td></tr>
        <tr class="change"><th scope="row">Difference</th><td>${percent(revenue.byYear[YEAR].middle / match[YEAR] - 1)}</td><td>${percent(revenue.tenYear.middle / match.tenYear - 1)}</td></tr></tbody></table>
    <p class="note">${REASON}</p>
    <p><a href="${cbo.source.url}">See CBO’s page</a>. Published by CBO, December 2026. Estimated by the staff of the Joint Committee on Taxation.</p>`
    : "<h4>Compared with CBO</h4><p>The CBO estimates we use do not include these exact settings.</p>";

  $("year-table").innerHTML = `<table><caption>Billions of dollars. Fiscal years run October to September, so 2027 has nine months of the change.</caption>
    <thead><tr><th scope="col">Year</th><th scope="col">Added revenue</th><th scope="col">Range</th><th scope="col">Interest saved</th><th scope="col">Range</th>${match ? '<th scope="col">CBO, added revenue</th>' : ""}</tr></thead>
    <tbody>${years.map((y) => { const a = revenue.byYear[y], b = saved.byYear[y]; return `<tr><th scope="row">${y}</th><td>${exact(a.middle)}</td><td>${exact(a.from)} to ${exact(a.to)}</td><td>${exact(b.middle)}</td><td>${exact(b.from)} to ${exact(b.to)}</td>${match ? `<td>${exact(match[y])}</td>` : ""}</tr>`; }).join("")}</tbody></table>`;
}

const examples = () => [
  ...cbo.rows.map((row) => [row.name, withChanges(starts, row.changes)]),
  ["All seven rates down 2 points", shiftRates(todayBrackets(starts), -2)],
  ["New 39.6% bracket over $1 million", [...todayBrackets(starts), { rate: 39.6, start: 1000000 }]],
  ["Remove the 12% bracket", removeBracket(todayBrackets(starts), 1)],
  ["One 22% rate for everyone", [{ rate: 22, start: 0 }]],
];

function update({ rebuild = false } = {}) {
  if (rebuild || $("rows").children.length !== brackets.length) buildRows();
  const changed = !isToday(brackets, starts);
  const effect = budgetEffect(inputs, interest.averageInterestRate, starts, brackets, { fit });
  const match = findCboMatch(cbo.rows, brackets, starts);
  showRows();
  showSteps();
  const words = showBalance(effect, changed);
  const title = showSure(confidence(brackets, starts, cbo.rows), effect);
  showHomes();
  showTenYears(effect, match, changed);
  const settings = toHash(brackets, starts, law.taxYear);
  examples().forEach(([, b], i) => $("examples").children[i].setAttribute("aria-pressed", toHash(b, starts, law.taxYear) === settings));
  $("problem").hidden = true;
  $("done").textContent = $("add-error").textContent = "";
  $("add-start").removeAttribute("aria-invalid");
  clearTimeout(speak);
  speak = setTimeout(() => ($("live").textContent = `${words} How sure are we? ${title}.`), 700);
  keepLink();
}

// ---- The link in the address bar ----

const settingsLink = () => location.href.split("#")[0] + toHash(brackets, starts, law.taxYear);
function keepLink() {
  if (settingsLink() === location.href) return;
  try { history.replaceState(null, "", settingsLink()); } catch { /* the link button still works */ }
}
function openLink() {
  if (!isSettingsHash(location.hash)) return false;
  const found = fromHash(location.hash, starts);
  brackets = found ?? todayBrackets(starts);
  update({ rebuild: true });
  $("problem").textContent = found ? "" : "We could not read the brackets in that link, so this page shows today’s law.";
  $("problem").hidden = Boolean(found);
  $(found ? "levers" : "problem").scrollIntoView();
  return true;
}

// ---- What people do ----

function listen() {
  $("units").addEventListener("click", (e) => pick("units", "unit", e.target.dataset.unit));
  $("years").addEventListener("click", (e) => pick("years", "year", e.target.dataset.year));
  $("examples").addEventListener("click", (e) => {
    const example = examples()[e.target.dataset.i];
    if (example) { brackets = example[1]; update({ rebuild: true }); }
  });
  $("rows").addEventListener("input", (e) => {
    const i = e.target.dataset.rate;
    if (i !== undefined) { brackets = setRate(brackets, Number(i), Number(e.target.value)); update(); }
  });
  $("rows").addEventListener("change", (e) => {
    const { exact: typed, start } = e.target.dataset;
    if (typed !== undefined) {
      const i = Number(typed), text = e.target.value.replace("%", "").trim(), rate = text === "" ? NaN : Number(text);
      if (!(rate >= 0 && rate <= 70)) return showError(i, "Type a rate from 0 to 70.", e.target);
      brackets = setRate(brackets, i, rate);
      update();
    } else if (start !== undefined) {
      const i = Number(start), moved = moveStart(brackets, i, readDollars(e.target.value));
      if (!moved) {
        const { low, high } = startLimits(brackets, i);
        return showError(i, `Type an amount from ${dollars(low)} to ${dollars(high)}, so it stays between its neighbors.`, e.target);
      }
      brackets = moved;
      update();
    }
  });
  $("rows").addEventListener("click", (e) => {
    const i = Number(e.target.closest("[data-remove]")?.dataset.remove);
    if (!i) return;
    const gone = brackets[i];
    brackets = removeBracket(brackets, i);
    update({ rebuild: true });
    $("done").textContent = `Removed the ${gone.rate}% bracket that started at ${dollars(gone.start)}. That income now pays ${brackets[i - 1].rate}%.`;
    ($("rows").querySelector(`[data-remove="${Math.min(i, brackets.length - 1)}"]`) ?? $("rate-0")).focus();
  });
  $("add").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("add-start"), start = readDollars(input.value), added = addBracket(brackets, start);
    $("add-error").textContent = added ? ""
      : brackets.length >= MAX_BRACKETS ? `You can have up to ${MAX_BRACKETS} brackets.`
      : brackets.some((b) => b.start === start) ? "A bracket already starts there. Pick another amount."
      : `Type an amount from $1 to ${dollars(MAX_START)}.`;
    if (!added) { input.setAttribute("aria-invalid", "true"); input.focus(); return; }
    input.removeAttribute("aria-invalid");
    brackets = added;
    update({ rebuild: true });
    const i = brackets.findIndex((b) => b.start === start);
    $("done").textContent = `Added bracket ${i + 1}, starting at ${dollars(start)}. Now set its rate.`;
    $(`rate-${i}`).focus();
  });
  $("all-up").addEventListener("click", () => { brackets = shiftRates(brackets, 1); update(); });
  $("all-down").addEventListener("click", () => { brackets = shiftRates(brackets, -1); update(); });
  $("reset").addEventListener("click", () => { brackets = todayBrackets(starts); update({ rebuild: true }); $("done").textContent = "Back to today’s law."; });
  $("share").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(settingsLink()); $("done").textContent = "Link copied."; }
    catch { $("done").textContent = `Copy this link: ${settingsLink()}`; }
  });
  // Links to a part of the page keep working, and the settings go back in the address bar.
  addEventListener("hashchange", () => { if (!openLink()) keepLink(); });
}

function pick(group, name, value) {
  if (!value) return;
  view[name] = value;
  for (const b of $(group).children) b.setAttribute("aria-pressed", b.dataset[name] === value);
  showOverview(budget, view);
}

try {
  [inputs, cbo, law, budget, interest, { groups }, { starts: yearStarts }, older] = await Promise.all(
    ["inputs.json", "cbo-tests.json", "households-2027.json", "budget.json", "interest-inputs.json", "bracket-tests.json", "bracket-starts.json", "older-baseline-2024.json"].map(load));
  starts = law.bracketStarts.single;
  fit = fitCurves(inputs);
  $("years").innerHTML = ["2026", "2025"].map((y) => `<button type="button" data-year="${y}" aria-pressed="${y === view.year}">${y}, ${budget.years[y].status}</button>`).join("");
  $("examples").innerHTML = examples().map(([name], i) => `<button type="button" data-i="${i}">${name}</button>`).join("");
  showOverview(budget, view);
  showGapYears(budget);
  listen();
  if (!openLink()) {
    const part = location.hash.slice(1);
    brackets = todayBrackets(starts);
    update({ rebuild: true });
    if (part) document.getElementById(part)?.scrollIntoView();
  }
} catch (error) {
  console.error(error);
  $("problem").textContent = "This page could not load its data. Try reloading it.";
  $("problem").hidden = false;
}
