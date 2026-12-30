// The home page. The top sections are in overview.js, the editing rules in state.js, and the math in ../engine.
import { estimateByStatus, fitCurves, versionC, withRange } from "../engine/brackets.js";
import { bracketRows, bracketsFor } from "../engine/bracket-rows.js";
import { borrowingLeft, planEffect, workersShare } from "../engine/plan.js";
import { bracketsForStatus, householdTax, householdTaxWithBrackets } from "../engine/household.js";
import { bar, key, showGapYears, showOverview } from "./overview.js";
import {
  LEVERS, MAX_BRACKETS, MAX_START, WARN_ABOVE, addBracket, changedLevers, confidence, findCboMatch, isSettingsHash, moveStart,
  pastInterestCheck, payrollPoints, planFromHash, planLevel, planToHash, rateAt, readDollars, readLever, removeBracket, setRate, shiftRates, startLimits,
  todayBrackets, todayPlan, withChanges,
} from "./state.js";
import { NO_CHANGE, carryPlan, droppedWords, isPlanLink, readLink, writeLink } from "./link.js";
import { ADDING, LATER, laterWords, spendingLines } from "./balance.js";
import { planBox } from "./plan-box.js";
import { dollars, exact, percent, points, signedDollars, signedWhole, wholeBillions } from "./format.js";

const $ = (id) => document.getElementById(id);
const load = async (name) => {
  const reply = await fetch(new URL(`../data/${name}`, import.meta.url));
  if (!reply.ok) throw new Error(`${name}: ${reply.status}`);
  return reply.json();
};
const YEAR = 2028; // The balance year: the first full year after a January 2027 change.

let inputs, cbo, law, budget, spending, deficits, showPlan, interest, groups, yearStarts, older, payroll, corporate, cap, fit, starts;
let brackets = [];
let rates = {}; // { payrollRate, corporateRate }
const plan = () => ({ brackets, ...rates });
// Choices made on the other pages. Spending is counted here. The other Social Security choices are only kept in the link,
// and so is a Social Security rate above what our budget math covers (highRate).
let kept = { spending: [], cap: "", benefits: "", highRate: null };
const setPlan = (p) => {
  ({ brackets, ...rates } = p);
  kept = { ...kept, highRate: null };
};
const view = { year: "2026", unit: "thousand" };
let speak;

const how = (part, words) => `<a href="how-it-works.html#${part}">How we got this: ${words}</a>`;
const spread = (r) => `${signedWhole(r.from)} to ${signedWhole(r.to)}`;
const exactSpread = (r) => `${exact(r.from)} to ${exact(r.to)}`;
const cboSource = (e) => `<a href="${e.url}">CBO, ${e.edition}</a>`;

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

// ---- The two rate sliders and the cap ----

const SLIDERS = { payroll: "payrollRate", corporate: "corporateRate" };

function showSliders(effect) {
  for (const [id, name] of Object.entries(SLIDERS)) {
    const { today, max } = LEVERS[name], rate = rates[name], up = Math.round((rate - today) * 10) / 10, slider = $(id);
    slider.min = today;
    slider.max = max;
    slider.value = rate;
    slider.style.setProperty("--to", `${((rate - today) / (max - today)) * 100}%`);
    slider.setAttribute("aria-valuetext", `${rate} percent`);
    $(`${id}-exact`).value = rate;
    $(`${id}-was`).textContent = `Today’s rate: ${today}%. ${up ? `Yours is ${points(up)} higher.` : `You can raise it to ${max}%.`}`;
    showLeverError(id, "");
    const r = effect[id].byYear[YEAR];
    $(`${id}-effect`).innerHTML = !up ? "" : id === "payroll"
      ? `Added revenue in ${YEAR}: <b>${wholeBillions(r.middle)}</b> (range ${wholeBillions(r.from)} to ${wholeBillions(r.to)}). Our own estimate.`
      : `Added revenue in ${YEAR}: <b>${wholeBillions(r.middle)}</b>. ${rate === max ? "CBO’s own number." : "Scaled from CBO’s number."} CBO gives no range.`;
  }
}

function showKept() {
  const { cap: capChoice, benefits, highRate } = kept, others = [capChoice && "cap", benefits && "benefit"].filter(Boolean), lines = [];
  if (highRate) lines.push(`You raised the Social Security rate by ${points(Math.round((highRate - LEVERS.payrollRate.today) * 10) / 10)}. Our budget math stops at 2, the most CBO’s estimates cover, so it is not in this balance. <button type="button" id="count-two">Count 2 points</button>`);
  if (others.length) lines.push(`Your ${others.join(" and ")} ${others.length === 1 ? "choice" : "choices"} from the Social Security page ${others.length === 1 ? "is kept, but it is" : "are kept, but they are"} not in this balance.`);
  $("kept").innerHTML = lines.map((line) => `<p>${line}</p>`).join("");
  return $("kept").textContent.replace("Count 2 points", "").trim();
}

function showLeverError(id, words) {
  $(`${id}-error`).textContent = words;
  if (words) $(`${id}-exact`).setAttribute("aria-invalid", "true");
  else $(`${id}-exact`).removeAttribute("aria-invalid");
}

function showCap() {
  const [plain, withBenefits] = cap.rows;
  document.querySelector("[data-cap]").textContent = dollars(law.socialSecurityCap);
  $("cap").innerHTML = `<p>Pay above ${dollars(law.socialSecurityCap)} a year owes no Social Security tax. CBO has estimated what taxing all pay would raise, starting in 2027:</p>
    <table><caption>Billions of dollars</caption>
      <thead><tr><td></td><th scope="col">${YEAR}</th><th scope="col">2027 to 2036</th></tr></thead>
      <tbody><tr><th scope="row">If the newly taxed pay adds no benefits</th><td>${exact(plain[YEAR])}</td><td>${exact(plain.tenYear)}</td></tr>
        <tr><th scope="row">If it does, after paying the added benefits</th><td>${exact(withBenefits[YEAR])}</td><td>${exact(withBenefits.tenYear)}</td></tr></tbody></table>
    <p><b>This is not in the balance above.</b> CBO’s numbers assume today’s Social Security rate and income tax brackets. We have no tested way to combine them with your changes.</p>
    <p class="note">Source: ${cboSource(cap)}. CBO gives no range. ${how("cap", "why there is no slider")}</p>`;
}

// ---- Results ----

// The taxes. Spending is kept apart, because it is CBO's own numbers and is not revenue.
const NAMES = { brackets: "income tax brackets", payroll: "Social Security rate", corporate: "corporate rate" };
const changedNames = (on) => Object.entries(NAMES).filter(([id]) => on[id]);
const upper = (words) => words[0].toUpperCase() + words.slice(1);
const gapWords = (v) => (v > 0 ? `borrowing ${wholeBillions(v)}` : `${wholeBillions(v)} left over`);

// The corporate rate and spending have no range. Without another change, there is no range to show.
const noRange = (on) => (on.corporate || on.spending) && !on.brackets && !on.payroll;
const rangeName = (on) => (on.spending ? `Range (taxes only${on.corporate ? ", not corporate" : ""})` : on.corporate ? "Range (corporate has none)" : "Range");
// Tax effects CBO lists with a spending change, such as a little less tax from the Medicaid change.
const taxSide = (ids, year) => ids.reduce((t, id) => t + (spending.changes.find((c) => c.id === id).rows.revenues?.byYear[year] ?? 0), 0);

function showBalance(effect, on) {
  const changed = Object.values(on).some(Boolean), bare = noRange(on);
  const y = budget.years[YEAR];
  const ids = kept.spending, sideTax = taxSide(ids, YEAR), spendingCut = effect.spending.byYear[YEAR].middle - sideTax;
  const added = effect.revenue.byYear[YEAR], saved = effect.interest.byYear[YEAR], both = effect.both.byYear[YEAR];
  const left = y.deficit - both.middle, low = y.deficit - both.to, high = y.deficit - both.from;
  const headline = !changed ? `${YEAR}: borrowing ${wholeBillions(left)}`
    : left <= 0 ? `${YEAR}: balanced, with ${wholeBillions(left)} left over`
    : `${YEAR}: ${left > y.deficit ? "borrowing" : "still borrowing"} ${wholeBillions(left)}`;
  const rangeOf = (r) => (bare ? "" : `</b> <b class="light">(range ${spread(r)})`);
  const range = !changed ? `That is ${dollars((left / y.totalOut) * 1000)} of every $1,000 spent. Change a tax to start.`
    : bare ? `No range, because CBO gives none. Now: ${wholeBillions(y.deficit)}.`
    : low > 0 ? `${rangeName(on)}: ${wholeBillions(low)} to ${wholeBillions(high)}. Now: ${wholeBillions(y.deficit)}.`
    : `${rangeName(on)}: ${gapWords(low)} to ${gapWords(high)}. Now: borrowing ${wholeBillions(y.deficit)}.`;
  $("headline").textContent = headline;
  $("range").textContent = range;
  const years = borrowingLeft(deficits, effect), later = laterWords(years, changed), far = years[LATER];
  $("later").textContent = later;
  $("later-more").textContent = `${LATER} is less certain than ${YEAR}. It rests on projections CBO made in February 2026${changed ? ", and on every change staying in place until then" : ""}.${!changed || bare ? "" : ` ${rangeName(on)} for ${LATER}: ${far.low > 0 ? `${wholeBillions(far.low)} to ${wholeBillions(far.high)}` : `${gapWords(far.low)} to ${gapWords(far.high)}`}.`}${changed ? " Our interest math ran 3 to 4 percent high by then when we checked it." : ""}`;

  const out = y.totalOut - saved.middle - spendingCut, income = y.totalIn + added.middle + sideTax, scale = Math.max(out, income, y.totalOut);
  const more = added.middle >= 0, less = saved.middle >= 0;
  const inParts = [{ kind: "in", v: Math.min(y.totalIn, income) }, { kind: "add", v: added.middle + sideTax }, { kind: "gap", v: left }];
  $("balance").innerHTML = `
    <p class="bar-title"><b>Money out in ${YEAR}</b> <span>${wholeBillions(out)}</span></p>${bar([{ kind: "out", v: out }], scale)}
    <p class="bar-title"><b>Money in</b> <span>${wholeBillions(income)}</span></p>${bar(inParts, scale)}
    ${key([
      { kind: "in", name: "Collected under today’s law", text: wholeBillions(y.totalIn) },
      { kind: "add", name: more ? "Added revenue" : "Lost revenue", text: changedNames(on).length ? `${wholeBillions(added.middle)}${rangeOf(added)}` : "$0" },
      { kind: "out", name: less ? "Interest saved, already taken off money out" : "Added interest, already in money out", text: changed ? `${wholeBillions(saved.middle)}${rangeOf(saved)}` : "$0" },
      ...(on.spending ? [{ kind: "none", name: spendingCut >= 0 ? "Less spending, already taken off money out" : "More spending, already in money out", text: wholeBillions(spendingCut) }] : []),
      ...(sideTax ? [{ kind: "none", name: `${sideTax < 0 ? "Less" : "More"} tax that CBO expects from the spending changes, already in money in`, text: wholeBillions(sideTax) }] : []),
      left > 0 ? { kind: "gap", name: "Borrowed", text: wholeBillions(left) } : { kind: "none", name: "Left over", text: wholeBillions(left) },
    ])}
    ${changedNames(on).length > 1 ? `<p>Added revenue is made up of: ${changedNames(on).map(([id, name]) => `${name} <b>${signedWhole(effect[id].byYear[YEAR].middle)}</b>`).join(", ")}.${on.corporate ? " The corporate amount is added, not calculated together with the others." : ""}</p>` : ""}
    ${on.spending ? `<div class="counted"><h3>Spending changes in this balance</h3><ul class="bullets">${spendingLines(effect, spending).map((line) => `<li>${line}</li>`).join("")}</ul>
      <p class="note">These are CBO’s own numbers, before interest. CBO gives no range for them, so any range here covers taxes only. ${ADDING} <a href="#your-plan">See or remove your choices</a></p></div>` : ""}
    <p class="note">Money out and money in under today’s law are CBO’s February 2026 projections. CBO’s ${YEAR} spending includes about ${wholeBillions(y.paymentsMovedByCalendar)} of payments that move into that year because of the calendar.</p>
    <p class="note">${[...(changedNames(on).length || on.spending ? changedNames(on) : [["brackets", NAMES.brackets]]), ...(on.spending ? [["spending", "spending changes"]] : [])].map(([id, name]) => `${how(id, name)}<br>`).join("")}${changedNames(on).length > 1 ? `${how("combining", "putting the changes together")}<br>` : ""}${how("interest", "interest saved")}</p>`;
  return `${headline}. ${range} ${later.replace(/([^.])$/, "$1.")}`;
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

const SURE = {
  none: ["Nothing to check yet", "This box changes as you make changes. It tells you what our number has been checked against."],
  checked: ["Checked against CBO", "CBO has published an estimate for this exact change to the brackets."],
  near: ["Near what CBO has tested", "CBO has not published this exact change to the brackets. It has published others about this size."],
  beyond: ["Beyond the CBO estimates we use", "The CBO estimates we check the brackets against are all increases of 1 or 2 points. Treat this as a rough picture. The real result could fall outside our range."],
  noEstimate: ["No CBO estimate for this", "The CBO estimates we use for the brackets only raise rates. They do not move, add, or remove brackets. We did compare two changes at high incomes with the Penn Wharton Budget Model. Both set a 39.6% rate, one starting near $550,000 and one at $1 million. We came within 20 percent on each. It was not a blind test, because we had seen their totals first. Other changes have not been checked."],
  payroll: ["Our own number, with no current CBO estimate", "CBO has no current estimate for raising the Social Security rate. Against its 2018 and 2020 estimates, our first try came out 3.6 to 7.1 percent too high. A second try, made after seeing CBO’s answers, came within 2.4 percent."],
  corporateCbo: ["CBO’s own number", "This is CBO’s estimate for a 23% corporate rate. CBO gives no range, so we have none to show."],
  corporateScaled: ["Scaled from CBO’s number", "We scaled CBO’s estimate for a 23% corporate rate. The scaling has not passed a test of our own. CBO gives no range, so we have none to show."],
  spending: ["CBO’s own numbers", "These are CBO’s estimates. We add interest. CBO gives no range, so we have none to show."],
  together: ["No estimate to check this combination", "We have found no published estimate for these changes made together."],
};

function showSure(on, effect) {
  const sure = confidence(brackets, starts, cbo.rows), taxLevel = planLevel(plan(), starts, cbo.rows);
  const level = !on.spending ? taxLevel : taxLevel === "none" && kept.spending.length === 1 ? "spending" : "together", [title, text] = SURE[level];
  const lines = [];
  if (level === "together") {
    if (on.brackets && on.payroll) lines.push("The brackets and the Social Security rate are calculated together. A higher Social Security rate lowers wages, and your brackets set how much income tax that costs.");
    if (on.corporate) lines.push("<b>The corporate number is added, not calculated together with the rest.</b> The range leaves out any doubt about it.");
    const levels = { brackets: sure.level, payroll: "payroll", corporate: planLevel({ ...todayPlan(starts), corporateRate: rates.corporateRate }, starts, cbo.rows) };
    if (on.spending) lines.push(`<b>Spending changes are added, not calculated together with ${changedNames(on).length ? "the taxes or with " : ""}each other.</b> The true total could be higher or lower.`);
    lines.push("What each part rests on by itself:");
    for (const [id, name] of changedNames(on)) lines.push(`<b>${upper(name)}: ${SURE[levels[id]][0]}.</b> ${SURE[levels[id]][1]}`);
    if (on.spending) lines.push(`<b>Spending changes: ${SURE.spending[0]}.</b> ${SURE.spending[1]}`);
  }
  const extra = [];
  if (sure.cut) extra.push("<b>Part of this change lowers an income tax rate.</b> We have not checked any rate cut against a published estimate.");
  if (sure.low) extra.push("<b>This is a big change to the lower brackets.</b> We have found no published estimate to test it against. A narrow range here does not mean we are sure.");
  const less = Object.keys(effect.both.byYear).map((year) => effect.revenue.byYear[year].middle + effect.spending.byYear[year].middle);
  if (pastInterestCheck(less, effect.interest.tenYear.middle)) extra.push(`<b>The ${effect.interest.tenYear.middle < 0 ? "added interest" : "interest saved"} here comes from bigger changes than any we checked.</b> It is less certain than smaller amounts.`);
  $("sure").innerHTML = `<p><b class="level">${title}</b><br>${text}</p>${[...lines, ...extra].map((e) => `<p>${e}</p>`).join("")}${sure.veryHigh ? (warning ??= veryHighWarning()) : ""}`;
  return title;
}

function showWorkersShare(h, incomeTax) {
  const up = payrollPoints(rates);
  if (!up) return "";
  const { from, to } = workersShare(h, up, law.socialSecurityCap), split = Math.round(from) !== Math.round(to);
  const amounts = (plus) => (split ? `${signedDollars(from + plus)} to ${signedDollars(to + plus)}` : signedDollars(from + plus));
  return `<p class="extra">Workers’ half of Social Security: <b>${amounts(0)}</b>${split ? ", depending on how the couple’s pay is split" : ""}.${Math.round(incomeTax) ? ` With the income tax: <b>${amounts(incomeTax)}</b>.` : ""}</p>`;
}

function showHomes() {
  $("homes").innerHTML = law.households.map((h) => {
    const before = householdTax(law, h), after = householdTaxWithBrackets(law, h, brackets);
    return `<li><p><b>${h.name}</b>, ${dollars(h.wages)} in wages</p>
      <dl><div><dt>Now</dt><dd>${dollars(before)}</dd></div><div><dt>After</dt><dd>${dollars(after)}</dd></div><div><dt>Difference</dt><dd><b>${signedDollars(after - before)}</b></dd></div></dl>${showWorkersShare(h, after - before)}</li>`;
  }).join("");
}

const REASON = "Small gaps are expected. The official estimate uses detailed tax returns, and we use published totals. We also looked at this CBO estimate when we set how strongly people respond, so a close match here is not independent proof.";

function showTenYears(effect, match, on) {
  const changed = Object.values(on).some(Boolean), bare = noRange(on), taxes = changedNames(on).length, several = taxes > 1, onlyBrackets = on.brackets && !several;
  const corporateIs = rates.corporateRate === LEVERS.corporateRate.max ? " (CBO’s number)" : " (scaled from CBO’s number)";
  const years = Object.keys(effect.revenue.byYear), { revenue, interest: saved, both } = effect;
  const base = years.reduce((t, y) => t + budget.years[y].deficit, 0);
  const row = (name, r, strong, none = bare) => `<tr${strong ? ' class="change"' : ""}><th scope="row">${name}</th><td>${signedWhole(r.middle)}</td><td>${none ? "None" : spread(r)}</td></tr>`;
  $("ten").innerHTML = changed ? `<div class="scroll"><table>
      <thead><tr><th scope="col">Compared with today’s law</th><th scope="col">Estimate</th><th scope="col">Range</th></tr></thead>
      <tbody>${several ? changedNames(on).map(([id, name]) => row(upper(name) + (id === "corporate" ? corporateIs : ""), effect[id].tenYear, false, id === "corporate")).join("") : ""}${taxes ? row((revenue.tenYear.middle < 0 ? "Lost revenue" : "Added revenue") + (several ? ", all changes" : on.corporate ? corporateIs : ""), revenue.tenYear) : ""}${on.spending ? row("Spending changes, CBO’s numbers (plus means less borrowing)", effect.spending.tenYear, false, true) : ""}${row(saved.tenYear.middle < 0 ? "Interest saved (minus means added interest)" : "Interest saved", saved.tenYear)}${row("Together: how much less is borrowed", both.tenYear, true)}</tbody></table></div>
      <p>CBO projects deficits adding up to ${wholeBillions(base)} over these years. With your changes, they would add up to about <b>${wholeBillions(base - both.tenYear.middle)}</b>${base - both.tenYear.middle < 0 ? " in surplus" : ""}.</p>
      ${on.spending ? `<p>CBO gives no range for spending changes, so ${bare ? "there is none here" : "the ranges for the totals cover taxes only"}.</p>` : ""}
      ${on.corporate ? `<p>${bare ? "CBO gives no range for the corporate rate, so there is none here." : "The ranges for the totals cover the other changes only. CBO gives no range for the corporate rate, so it goes in as one fixed amount."}</p>` : ""}
      <p class="note">We compared our interest math with CBO’s calculator on changes of up to $900 billion a year. The 10-year totals came within 2 percent. Ending all borrowing would take bigger changes, and we have not checked those. The ranges cover how people and employers respond to taxes. They do not cover interest rates changing. ${how("interest", "interest saved")}</p>`
    : `<p>CBO projects deficits adding up to <b>${wholeBillions(base)}</b> over these years. Make a change to see how that moves.</p>`;

  $("cbo").innerHTML = !taxes ? "" : match ? `<h4>Compared with CBO</h4>
    <table><caption>Added revenue, billions of dollars. Interest is not included.</caption>
      <thead><tr><td></td><th scope="col">${YEAR}</th><th scope="col">2027 to 2036</th></tr></thead>
      <tbody><tr><th scope="row">This site</th><td>${exact(revenue.byYear[YEAR].middle)}</td><td>${exact(revenue.tenYear.middle)}</td></tr>
        <tr><th scope="row">CBO</th><td>${exact(match[YEAR])}</td><td>${exact(match.tenYear)}</td></tr>
        <tr class="change"><th scope="row">Difference</th><td>${percent(revenue.byYear[YEAR].middle / match[YEAR] - 1)}</td><td>${percent(revenue.tenYear.middle / match.tenYear - 1)}</td></tr></tbody></table>
    <p class="note">${REASON}</p>
    <p><a href="${cbo.source.url}">See CBO’s page</a>. Published by CBO, December 2026. Estimated by the staff of the Joint Committee on Taxation.</p>`
    : onlyBrackets ? "<h4>Compared with CBO</h4><p>The CBO estimates we use do not include these exact settings.</p>"
    : several ? "<h4>Compared with CBO</h4><p>We compare our numbers with CBO’s only when the brackets are the one tax changed.</p>"
    : on.payroll ? "<h4>Compared with CBO</h4><p>CBO has no current estimate for raising the Social Security rate.</p>"
    : `<h4>Compared with CBO</h4><p>The corporate number ${rates.corporateRate === LEVERS.corporateRate.max ? "is CBO’s own" : "is scaled from CBO’s own"}, so there is nothing to compare. Source: ${cboSource(corporate)}. Estimated by the staff of the Joint Committee on Taxation.</p>`;

  const parts = several ? changedNames(on) : [], withSpread = (r, y) => [exact(r.byYear[y].middle), ...(bare ? [] : [exactSpread(r.byYear[y])])];
  $("year-table").innerHTML = `<table><caption>Billions of dollars. Fiscal years run October to September, so 2027 is not a full year of the change.${on.corporate ? " CBO’s yearly corporate numbers add up to slightly less than its printed 10-year total, because of rounding." : ""}${on.spending ? " For spending changes, plus means less borrowing." : ""}</caption>
    <thead><tr><th scope="col">Year</th>${parts.map(([, name]) => `<th scope="col">${upper(name)}</th>`).join("")}${taxes || !on.spending ? `<th scope="col">Added revenue${several ? ", all" : ""}</th>${bare ? "" : '<th scope="col">Range</th>'}` : ""}${on.spending ? '<th scope="col">Spending changes</th>' : ""}<th scope="col">Interest saved</th>${bare ? "" : '<th scope="col">Range</th>'}${match ? '<th scope="col">CBO, added revenue</th>' : ""}</tr></thead>
    <tbody>${years.map((y) => {
      const cells = [...parts.map(([id]) => exact(effect[id].byYear[y].middle)), ...(taxes || !on.spending ? withSpread(revenue, y) : []), ...(on.spending ? [exact(effect.spending.byYear[y].middle)] : []), ...withSpread(saved, y), ...(match ? [exact(match[y])] : [])];
      return `<tr><th scope="row">${y}</th>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
    }).join("")}</tbody></table>`;
}

const examples = () => [
  ...cbo.rows.map((row) => [row.name, { brackets: withChanges(starts, row.changes) }]),
  ["All seven rates down 2 points", { brackets: shiftRates(todayBrackets(starts), -2) }],
  ["New 39.6% bracket over $1 million", { brackets: [...todayBrackets(starts), { rate: 39.6, start: 1000000 }] }],
  ["Remove the 12% bracket", { brackets: removeBracket(todayBrackets(starts), 1) }],
  ["One 22% rate for everyone", { brackets: [{ rate: 22, start: 0 }] }],
  ["Social Security rate up 1 point", { payrollRate: readLever("payrollRate", LEVERS.payrollRate.today + 1) }],
  ["Corporate rate at 23%", { corporateRate: LEVERS.corporateRate.max }],
].map(([name, changes]) => [name, { ...todayPlan(starts), ...changes }]);
const linkFor = (p) => planToHash(p, starts, law.taxYear);

function update({ rebuild = false } = {}) {
  if (rebuild || $("rows").children.length !== brackets.length) buildRows();
  const on = { ...changedLevers(plan(), starts), spending: kept.spending.length > 0 };
  const effect = planEffect({ inputs, payroll, corporate, averageRate: interest.averageInterestRate, singleStarts: starts, spending },
    { brackets, payrollPoints: payrollPoints(rates), corporateRate: rates.corporateRate, spending: kept.spending }, { fit });
  const match = on.payroll || on.corporate ? undefined : findCboMatch(cbo.rows, brackets, starts);
  showRows();
  showSteps();
  showSliders(effect);
  const words = [showBalance(effect, on), showKept()].filter(Boolean).join(" ");
  const title = showSure(on, effect);
  showHomes();
  showTenYears(effect, match, on);
  const settings = linkFor(plan());
  examples().forEach(([, p], i) => $("examples").children[i].setAttribute("aria-pressed", !kept.highRate && linkFor(p) === settings));
  $("problem").hidden = true;
  $("done").textContent = $("brackets-done").textContent = $("add-error").textContent = "";
  $("add-start").removeAttribute("aria-invalid");
  clearTimeout(speak);
  speak = setTimeout(() => ($("live").textContent = `${words} How sure are we? ${title}.`), 700);
  showPlan(wholePlan(), { starts, spending, left: borrowingLeft(deficits, effect) });
  carryPlan(wholePlan());
  keepLink();
}

// ---- The link in the address bar ----

const wholePlan = () => ({
  ...NO_CHANGE, ...kept, brackets: linkFor({ ...todayPlan(starts), brackets }) ? brackets : null,
  payrollRate: kept.highRate ?? rates.payrollRate, corporateRate: rates.corporateRate,
});
// With only taxes that this page can count, the link keeps its short form.
const settingsLink = () => location.href.split("#")[0] + (Object.values(kept).some((v) => v?.length || v > 0) ? writeLink(wholePlan()) : linkFor(plan()));
function keepLink() {
  if (settingsLink() === location.href) return;
  try { history.replaceState(null, "", settingsLink()); } catch { /* the link button still works */ }
}
function openLink() {
  if (isPlanLink(location.hash)) return openSharedLink();
  if (!isSettingsHash(location.hash)) return false;
  const found = planFromHash(location.hash, starts);
  kept = { spending: [], cap: "", benefits: "", highRate: null };
  setPlan(found ?? todayPlan(starts));
  update({ rebuild: true });
  $("problem").textContent = found ? "" : "We could not read the settings in that link, so this page shows today’s law.";
  $("problem").hidden = Boolean(found);
  $(found ? "levers" : "problem").scrollIntoView();
  return true;
}

// Puts a plan in the shared form on this page.
function usePlan(found) {
  const high = found.payrollRate > LEVERS.payrollRate.max;
  setPlan({ brackets: found.brackets ?? todayBrackets(starts), corporateRate: found.corporateRate, payrollRate: high ? LEVERS.payrollRate.today : found.payrollRate });
  kept = { spending: found.spending, cap: found.cap, benefits: found.benefits, highRate: high ? found.payrollRate : null };
  update({ rebuild: true });
}
// A link in the form all the pages share.
function openSharedLink() {
  const { plan: found, at, dropped } = readLink(location.hash);
  usePlan(found);
  $("problem").textContent = droppedWords(dropped);
  $("problem").hidden = !dropped.length;
  (dropped.length ? $("problem") : document.getElementById(at) ?? $("levers")).scrollIntoView();
  return true;
}

// ---- What people do ----

function listen() {
  $("units").addEventListener("click", (e) => pick("units", "unit", e.target.dataset.unit));
  $("years").addEventListener("click", (e) => pick("years", "year", e.target.dataset.year));
  $("examples").addEventListener("click", (e) => {
    const example = examples()[e.target.dataset.i];
    if (example) { setPlan(example[1]); update({ rebuild: true }); }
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
    $("brackets-done").textContent = `Removed the ${gone.rate}% bracket that started at ${dollars(gone.start)}. That income now pays ${brackets[i - 1].rate}%.`;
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
    $("brackets-done").textContent = `Added bracket ${i + 1}, starting at ${dollars(start)}. Now set its rate.`;
    $(`rate-${i}`).focus();
  });
  $("all-up").addEventListener("click", () => { brackets = shiftRates(brackets, 1); update(); });
  $("all-down").addEventListener("click", () => { brackets = shiftRates(brackets, -1); update(); });
  for (const [id, name] of Object.entries(SLIDERS)) {
    $(id).addEventListener("input", (e) => { setRateOf(name, readLever(name, Number(e.target.value)) ?? rates[name]); });
    $(`${id}-exact`).addEventListener("change", (e) => {
      const text = e.target.value.replace("%", "").trim(), rate = readLever(name, text === "" ? NaN : Number(text));
      if (rate === null) return showLeverError(id, `Type a rate from ${LEVERS[name].today} to ${LEVERS[name].max}.`);
      setRateOf(name, rate);
    });
  }
  $("reset").addEventListener("click", () => { setPlan(todayPlan(starts)); update({ rebuild: true }); $("done").textContent = kept.spending.length || kept.cap || kept.benefits ? "The taxes are back to today’s law. Your other choices are kept." : "Back to today’s law."; });
  $("kept").addEventListener("click", (e) => {
    if (e.target.id !== "count-two") return;
    setRateOf("payrollRate", LEVERS.payrollRate.max);
    $("levers").focus({ preventScroll: true }); // the button is gone now
  });
  $("share").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(settingsLink()); $("done").textContent = "Link copied."; }
    catch { $("done").textContent = `Copy this link: ${settingsLink()}`; }
  });
  // Links to a part of the page keep working, and the settings go back in the address bar.
  addEventListener("hashchange", () => { if (!openLink()) keepLink(); });
}

// Setting the Social Security rate here replaces a higher one from the Social Security page.
function setRateOf(name, rate) {
  rates = { ...rates, [name]: rate };
  if (name === "payrollRate") kept = { ...kept, highRate: null };
  update();
}

function pick(group, name, value) {
  if (!value) return;
  view[name] = value;
  for (const b of $(group).children) b.setAttribute("aria-pressed", b.dataset[name] === value);
  showOverview(budget, view);
}

try {
  [inputs, cbo, law, budget, interest, { groups }, { starts: yearStarts }, older, payroll, corporate, cap, spending] = await Promise.all(
    ["inputs.json", "cbo-tests.json", "households-2027.json", "budget.json", "interest-inputs.json", "bracket-tests.json", "bracket-starts.json", "older-baseline-2024.json", "payroll-baselines.json", "cbo-tests-corporate.json", "cbo-tests-cap.json", "spending.json"].map(load));
  payroll = payroll.editions.Current;
  [corporate, cap] = [corporate, cap].map((file) => file.editions.find((e) => e.edition === "December 2026"));
  starts = law.bracketStarts.single;
  fit = fitCurves(inputs);
  deficits = Object.fromEntries(Object.entries(budget.years).map(([year, y]) => [year, y.deficit]));
  showPlan = planBox($("plan-box"), { change: usePlan, after: "levers" });
  setPlan(todayPlan(starts));
  showCap();
  $("years").innerHTML = Object.keys(budget.actuals.years).reverse().map((y) => `<button type="button" data-year="${y}" aria-pressed="${y === view.year}">${y}, actual</button>`).join("");
  $("examples").innerHTML = examples().map(([name], i) => `<button type="button" data-i="${i}">${name}</button>`).join("");
  showOverview(budget, view);
  showGapYears(budget);
  listen();
  if (!openLink()) {
    const part = location.hash.slice(1);
    update({ rebuild: true });
    if (part) document.getElementById(part)?.scrollIntoView();
  }
} catch (error) {
  console.error(error);
  $("problem").textContent = "This page could not load its data. Try reloading it.";
  $("problem").hidden = false;
}
