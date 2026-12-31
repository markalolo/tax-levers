// The home page. The top sections are in overview.js, the editing rules in state.js, and the math in ../engine.
import { estimateByStatus, fitCurves, versionC, withRange } from "../engine/brackets.js";
import { bracketRows, bracketsFor } from "../engine/bracket-rows.js";
import { CAP_CHOICES, REMOVE_CAP, scaleCap } from "../engine/cap-cbo.js";
import { CHECKED_PAYROLL_POINTS, TODAY_PAYROLL, borrowingLeft, planEffect, workersShare } from "../engine/plan.js";
import { bracketsForStatus, householdTax, householdTaxWithBrackets } from "../engine/household.js";
import { bar, key, showGapYears, showOverview } from "./overview.js";
import {
  LEVERS, MAX_BRACKETS, MAX_START, PAYROLL_RATES, WARN_ABOVE, addBracket, changedLevers, confidence, findCboMatch, isSettingsHash, moveStart, nearestPayrollRate,
  pastInterestCheck, payrollPoints, planFromHash, planLevel, planToHash, rateAt, readDollars, readLever, removeBracket, setRate, shiftRates, startLimits,
  todayBrackets, todayPlan, withChanges,
} from "./state.js";
import { NO_CHANGE, carryPlan, droppedWords, isPlanLink, readLink, writeLink } from "./link.js";
import { ADDING, balanceAmounts, laterNote, noRange, resultWords, spendingLines, unranged } from "./balance.js";
import { planBox, steady } from "./plan-box.js";
import { GROUPS } from "./social-security-words.js";
import { bigDollars, dollars, exact, inBillions, list, percent, points, signedDollars, signedWhole } from "./format.js";

const $ = (id) => document.getElementById(id);
const load = async (name) => {
  const reply = await fetch(new URL(`../data/${name}`, import.meta.url));
  if (!reply.ok) throw new Error(`${name}: ${reply.status}`);
  return reply.json();
};
const YEAR = 2028; // The balance year: the first full year after a January 2027 change.

let inputs, cbo, law, budget, spending, pastRates, deficits, showPlan, interest, groups, yearStarts, older, payroll, corporate, cap, capChanges, fit, starts;
let brackets = [];
let rates = {}; // { payrollRate, corporateRate, cap }
const plan = () => ({ brackets, ...rates });
// Choices made on the other pages. Spending is counted here. The Social Security benefit choice is only kept in the link.
let kept = { spending: [], benefits: "" };
const setPlan = (p) => { ({ brackets, ...rates } = p); };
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
        <div class="rate-top"><label for="rate-${i}" id="name-${i}"></label>
          <span><input type="text" inputmode="decimal" autocomplete="off" id="exact-${i}" data-exact="${i}" aria-describedby="error-${i}"> %</span></div>
        <input type="range" id="rate-${i}" data-rate="${i}" min="0" max="70" step="0.5" aria-describedby="was-${i}">
        <small id="was-${i}"></small>
      </div>
      <div class="start">
        ${i === 0 ? `<span class="label">Starts at</span><span class="fixed">$0</span>`
          : `<label for="start-${i}">Starts at<span class="hidden" id="start-name-${i}"></span></label>
             <input type="text" inputmode="numeric" autocomplete="off" id="start-${i}" data-start="${i}" aria-describedby="couple-${i} error-${i}">
             <small id="couple-${i}"></small>`}
      </div>
      ${i === 0 ? "" : `<button type="button" data-remove="${i}">Remove<span class="hidden" id="remove-name-${i}"></span></button>`}
      <p class="error" id="error-${i}" role="alert"></p>
    </li>`).join("");
}

// The income a bracket covers. The words change when a start moves.
function incomeWords(i) {
  const from = brackets[i].start, to = brackets[i + 1]?.start;
  if (i === 0) return to ? `Income up to ${dollars(to)}` : "All taxable income";
  return to ? `Income from ${dollars(from)} to ${dollars(to)}` : `Income over ${dollars(from)}`;
}
const inside = (i) => incomeWords(i).replace(/^./, (first) => first.toLowerCase());

function showRows() {
  const today = todayBrackets(starts), joint = bracketsForStatus(law, brackets, "joint");
  brackets.forEach(({ rate, start }, i) => {
    const slider = $(`rate-${i}`), was = rateAt(today, start);
    slider.value = rate;
    slider.setAttribute("aria-valuetext", `${rate} percent`);
    $(`name-${i}`).innerHTML = `<span class="hidden">Rate on: </span>${incomeWords(i)}`;
    $(`exact-${i}`).setAttribute("aria-label", `Type the rate on ${inside(i)}, in percent`);
    if (i > 0) {
      $(`start-name-${i}`).textContent = `, for a single person, for the rate on ${inside(i)}`;
      $(`remove-name-${i}`).textContent = ` the rate on ${inside(i)}`;
    }
    slider.style.setProperty("--to", `${(rate / 70) * 100}%`);
    $(`exact-${i}`).value = rate;
    $(`was-${i}`).textContent = `Today’s rate at this income: ${was}%${rate === was ? "" : `. Yours is ${points(Math.round(Math.abs(rate - was) * 10) / 10)} ${rate > was ? "higher" : "lower"}.`}`;
    if (i > 0) {
      $(`start-${i}`).value = dollars(start);
      $(`couple-${i}`).innerHTML = `Married: ${dollars(joint[i].start)}${start > WARN_ABOVE ? '. <a href="#sure-more">Warning: our number runs high here</a>' : ""}`;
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

// ---- The two rate sliders and the Social Security cap ----

// One household from data/households-2027.json, worked out from its wages and its standard deduction.
function showTaxableExample() {
  const h = law.households[0], deduction = law.standardDeduction[h.status];
  $("taxable-example").textContent = `For example, take someone who is single and earns ${dollars(h.wages)} in wages. After a standard deduction of ${dollars(deduction)}, the taxable income is ${dollars(h.wages - deduction)}.`;
}

const SLIDERS = { payroll: "payrollRate", corporate: "corporateRate" };

function showSliders(effect) {
  for (const [id, name] of Object.entries(SLIDERS)) {
    const { today, max } = LEVERS[name], rate = rates[name], up = Math.round((rate - today) * 10) / 10, slider = $(id);
    slider.min = today;
    slider.max = max;
    // A rate between whole points, from an older link, still shows where it is.
    if (id === "payroll") slider.step = PAYROLL_RATES.includes(rate) ? 1 : 0.1;
    slider.value = rate;
    slider.style.setProperty("--to", `${((rate - today) / (max - today)) * 100}%`);
    slider.setAttribute("aria-valuetext", `${rate} percent`);
    $(`${id}-exact`).value = rate;
    $(`${id}-was`).textContent = `Today’s rate: ${today}%. ${up ? `Yours is ${points(up)} higher.` : `You can raise it to ${max}%${id === "payroll" ? ", in whole points" : ""}.`}`;
    showLeverError(id, "");
    const r = effect[id].byYear[YEAR];
    $(`${id}-effect`).innerHTML = !up ? "" : id === "payroll"
      ? `Lowers borrowing by <b>${bigDollars(r.middle)}</b> in ${YEAR}, before interest (range ${bigDollars(r.from)} to ${bigDollars(r.to)}). Our own estimate.${up > CHECKED_PAYROLL_POINTS ? ` <b>This is a rough picture.</b> It goes past the ${CHECKED_PAYROLL_POINTS} points we could check.` : ""}`
      : `Lowers borrowing by <b>${bigDollars(r.middle)}</b> in ${YEAR}, before interest. ${rate === max ? "CBO’s own number." : "Scaled from CBO’s number."} CBO gives no range.`;
  }
}

function showKept() {
  $("kept").innerHTML = kept.benefits ? "<p>Your benefit choice from the Social Security page is kept, but it is not in this balance.</p>" : "";
  return $("kept").textContent;
}

function showLeverError(id, words) {
  $(`${id}-error`).textContent = words;
  if (words) $(`${id}-exact`).setAttribute("aria-invalid", "true");
  else $(`${id}-exact`).removeAttribute("aria-invalid");
}

// The choices, with the names the Social Security page uses. Built once. The amounts beside them are at today's Social Security rate.
function buildCap() {
  document.querySelector("[data-cap]").textContent = $("cap-now").textContent = dollars(law.socialSecurityCap);
  const amounts = (code) => {
    const { tax, benefits } = scaleCap(cap, capChanges, code), [now, later] = [YEAR, 2036].map((y) => bigDollars(tax.byYear[y] - benefits.byYear[y]));
    return `Lowers borrowing by <b>${now}</b> in ${YEAR} and <b>${later}</b> in 2036${CAP_CHOICES[code] ? ", after paying the added benefits" : ""}.`;
  };
  const choice = (code, name, small = "") => `<label><input type="radio" name="cap" value="${code}"${code ? "" : " checked"}> <span>${name}${small}</span></label>`;
  $("cap").innerHTML = choice("", "No change") + GROUPS.find((g) => g.id === "cap").choices.map((c) => choice(c.code, c.name, `<small>${c.short ?? c.small}</small><small>${amounts(c.code)}</small>`)).join("");
}

// Whose number the cap amount is. A higher rate on the newly taxed pay is our own addition.
const capIsCbos = () => rates.cap === REMOVE_CAP && rates.payrollRate === TODAY_PAYROLL;
function showCap(effect) {
  for (const input of $("cap").querySelectorAll("input")) input.checked = input.value === rates.cap;
  const added = effect.cap.byYear[YEAR].middle, cost = -effect.capBenefits.byYear[YEAR].middle, up = payrollPoints(rates);
  const extra = added - added / (1 + up / TODAY_PAYROLL);
  $("cap-effect").innerHTML = !rates.cap ? "" : `Lowers borrowing by <b>${bigDollars(added - cost)}</b> in ${YEAR}, before interest.${cost ? ` That is ${bigDollars(added)} of added revenue, less ${bigDollars(cost)} for added benefits.` : ""} ${capIsCbos() ? "CBO’s own number." : "Scaled from CBO’s number."} CBO gives no range.${
    up ? ` This includes ${bigDollars(extra)} because the newly taxed pay owes your higher rate too.` : ""}`;
}

// ---- Results ----

// The taxes. Spending is kept apart, because it is CBO's own numbers and is not revenue.
const NAMES = { brackets: "income tax brackets", payroll: "Social Security rate", cap: "Social Security cap", corporate: "corporate rate" };
// The parts that are CBO's own numbers, added in with no range.
const addedParts = (on) => [on.corporate && "corporate", on.cap && "cap"].filter(Boolean);
const addedNames = (on) => `${addedParts(on).join(" and ")} ${addedParts(on).length > 1 ? "amounts are" : "amount is"}`;
const changedNames = (on) => Object.entries(NAMES).filter(([id]) => on[id]);
const upper = (words) => words[0].toUpperCase() + words.slice(1);

// Tax effects CBO lists with a spending change, such as a little less tax from the Medicaid change.
const taxSide = (ids, year) => ids.reduce((t, id) => t + (spending.changes.find((c) => c.id === id).rows.revenues?.byYear[year] ?? 0), 0);

function showBalance(effect, on) {
  const changed = Object.values(on).some(Boolean), bare = noRange(on);
  const y = budget.years[YEAR];
  const ids = kept.spending, sideTax = taxSide(ids, YEAR);
  const added = effect.revenue.byYear[YEAR], saved = effect.interest.byYear[YEAR];
  const years = borrowingLeft(deficits, effect), left = years[YEAR].middle, words = resultWords(years, on, y, "Change a tax to start.");
  $("headline").textContent = words.headline;
  $("closed").textContent = words.closed;
  $("range").textContent = words.range;
  $("later").textContent = words.later;
  $("later-more").textContent = laterNote(years, on);

  const { out, income, benefits } = balanceAmounts(effect, y, sideTax), scale = Math.max(out, income, y.totalOut);
  // Money out, less what is collected and what the plan changes, is what is borrowed. A change that raises borrowing is added.
  const billions = inBillions, changes = effect.spending.byYear[YEAR].middle;
  // The sign in front covers the whole row, so a range is plain sizes, small to large. A range that crosses zero keeps its own signs.
  const ends = ({ from, to }) => (from * to < 0 ? spread({ from, to }) : [from, to].sort((a, b) => Math.abs(a) - Math.abs(b)).map(billions).join(" to "));
  const row = (kind, sign, name, v, r) => `<tr${sign === "=" ? ' class="change"' : ""}><th scope="row"><span class="sign">${{ "": "", "−": '<span class="hidden">minus </span><span aria-hidden="true">−</span>', "+": '<span class="hidden">plus </span><span aria-hidden="true">+</span>', "=": '<span class="hidden">equals </span><span aria-hidden="true">=</span>' }[sign]}</span><i class="${kind}" aria-hidden="true"></i>${name}${r && !bare ? `<small>Range: ${ends(r)}</small>` : ""}</th><td>${billions(v)}</td></tr>`;
  const less = (kind, name, v, r) => row(kind, v < 0 ? "+" : "−", name, v, r);
  const sum = `<table class="sum"><caption>What is ${left > 0 ? "borrowed" : "left over"} in ${YEAR}, in billions of dollars</caption><tbody>
      ${row("out", "", "Money out under today’s law", y.totalOut)}
      ${less("in", "Collected under today’s law", y.totalIn)}
      ${changedNames(on).length ? less(added.middle < 0 ? "none" : "add", "Your tax changes", added.middle, added) : ""}
      ${on.spending ? less("none", "Your spending changes", changes) : ""}
      ${benefits ? less("none", "Added Social Security benefits", -benefits) : ""}
      ${changed ? less("none", saved.middle < 0 ? "Added interest" : "Interest saved", saved.middle, saved) : ""}
      ${row(left > 0 ? "gap" : "none", "=", left > 0 ? "Borrowed" : "Left over", left)}</tbody></table>`;
  const links = [...changedNames(on), ...(on.spending ? [["spending", "spending changes"]] : []), ...(changedNames(on).length > 1 ? [["combining", "putting the changes together"]] : []), ...(changed ? [["interest", "interest saved"]] : [["budget", "the budget numbers"]])];
  const inParts = [{ kind: "in", v: Math.min(y.totalIn, income) }, { kind: "add", v: added.middle + sideTax }, { kind: "gap", v: left }];
  $("balance").innerHTML = `
    <p class="bar-title"><b>Money out in ${YEAR}</b> <span>${bigDollars(out)}</span></p>${bar([{ kind: "out", v: out }], scale)}
    <p class="bar-title"><b>Money in</b> <span>${bigDollars(income)}</span></p>${bar(inParts, scale)}`;
  $("sum").innerHTML = sum;
  $("balance-how").innerHTML = `How we got this: ${links.map(([id, name]) => `<a href="how-it-works.html#${id}">${name}</a>`).join(", ")}`;
  $("balance-parts").innerHTML = `
    ${changed ? `<p class="note">The parts may not add up exactly because of rounding.${sideTax ? ` CBO expects ${bigDollars(sideTax)} ${sideTax < 0 ? "less" : "more"} tax from the spending changes, and that is counted in them here.` : ""}</p>` : ""}
    ${changedNames(on).length > 1 ? `<p>Your tax changes are made up of: ${changedNames(on).map(([id, name]) => `${name} <b>${signedWhole(effect[id].byYear[YEAR].middle)}</b>`).join(", ")}. <a href="#sure-more">How far to trust the total</a></p>` : ""}
    ${on.spending ? `<div class="counted"><h3>Spending changes in this balance</h3><ul class="bullets">${spendingLines(effect, spending).map((line) => `<li>${line}</li>`).join("")}</ul>
      <p class="note">These are CBO’s own numbers, before interest. ${kept.spending.length > 1 || changedNames(on).length ? 'Adding them is a rough guide. <a href="#sure-more">See why</a>. ' : ""}<a href="spending.html">Change these on the spending page</a></p></div>` : ""}`;
  $("balance-about").textContent = `Money out and money in under today’s law are CBO’s February 2026 projections. CBO’s ${YEAR} spending includes about ${bigDollars(y.paymentsMovedByCalendar)} of payments that move into that year because of the calendar.`;
  return words.spoken;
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

// One verdict for each case: a title, one line that is always shown, and what goes under "Details."
// The cautions on one tax are kept in one place, its "How far to trust" part. trust(id) links there.
const trust = (id) => `<a href="#${id}-trust">How far to trust this number</a>`;
const SPENDING_TRUST = "These are CBO’s estimates. We add interest. CBO gives no range, so we have none to show.";
const SURE = {
  none: ["Nothing to check yet", "This line will say what our number has been checked against."],
  checked: ["Checked against CBO", "CBO has published an estimate for this exact change.", "The comparison is under “Over 10 years.”"],
  near: ["Near what CBO has tested", "CBO has not published this exact change. It has published others about this size."],
  beyond: ["Beyond the CBO estimates we use", "We have no official estimate for this change, so treat it as a rough picture.", "The CBO estimates we check the brackets against are all increases of 1 or 2 points. The real result could fall outside our range."],
  noEstimate: ["No CBO estimate for this", "We have no official estimate for this change.", "The CBO estimates we use for the brackets only raise rates. They do not move, add, or remove brackets. We did compare two changes at high incomes with the Penn Wharton Budget Model. Both set a 39.6% rate, one starting near $550,000 and one at $1 million. We came within 20 percent on each. It was not a blind test, because we had seen their totals first. Other changes have not been checked."],
  payroll: ["Our own number, with no current CBO estimate", "We checked our math against older ones.", trust("payroll")],
  payrollBeyond: ["Past what we could check", "CBO has no current estimate for this, and its older ones stop at 2 points. Treat our number as a rough picture.", trust("payroll")],
  capCbo: ["CBO’s own number", "CBO gives no range, so we have none to show.", trust("cap")],
  capHigherRate: ["CBO’s number, plus your higher rate", "We found no official estimate for the two together.", trust("cap")],
  capHighPay: ["Scaled from CBO’s number", "Ours is 12 percent higher than an older CBO estimate for this change. CBO gives no range.", trust("cap")],
  capSteps: ["Scaled from CBO’s number, and not checked", "We found no official estimate for this change.", trust("cap")],
  corporateCbo: ["CBO’s own number", "CBO gives no range, so we have none to show.", trust("corporate")],
  corporateScaled: ["Scaled from CBO’s number", "We have no official estimate for this exact rate. The scaling has not passed a test of our own.", trust("corporate")],
  spending: ["CBO’s own numbers", "CBO gives no range, so we have none to show.", SPENDING_TRUST],
  together: ["No estimate to check this combination", "We have found no official estimate for these changes made together."],
};

function showSure(on, effect) {
  const sure = confidence(brackets, starts, cbo.rows), taxLevel = planLevel(plan(), starts, cbo.rows);
  const level = !on.spending ? taxLevel : taxLevel === "none" && kept.spending.length === 1 ? "spending" : "together", [title, text, detail] = SURE[level];
  const lines = [];
  if (level === "together") {
    if (on.brackets && on.payroll) lines.push("The brackets and the Social Security rate are calculated together. A higher Social Security rate lowers wages, and your brackets set how much income tax that costs.");
    if (addedParts(on).length) lines.push(`<b>The ${addedNames(on)} added, not calculated together with the rest.</b>${noRange(on) ? "" : " The range leaves out any doubt about that."}`);
    if (on.cap && on.payroll) lines.push("Newly taxed pay owes your higher Social Security rate too, so we add that to the cap amount. We found no published budget estimate that tests this.");
    if (on.cap && on.brackets) lines.push("Taxing more pay lowers wages at the top. CBO counted the income tax lost at today’s rates, not at yours.");
    if (on.spending) lines.push(`<b>Spending changes are added, not calculated together with ${changedNames(on).length ? "the taxes or with " : ""}each other.</b> ${ADDING}`);
    const alone = (changes) => planLevel({ ...todayPlan(starts), ...changes }, starts, cbo.rows);
    const levels = { brackets: sure.level, payroll: alone({ payrollRate: rates.payrollRate }), cap: on.payroll && rates.cap === REMOVE_CAP ? "capHigherRate" : alone({ cap: rates.cap }), corporate: alone({ corporateRate: rates.corporateRate }) };
    const rests = changedNames(on).map(([id, name]) => {
      const [title, line, more = ""] = SURE[levels[id]];
      return `<b>${upper(name)}: ${title}.</b> ${id === "brackets" ? `${line} ${more}` : more}`;
    });
    if (on.spending) rests.push(`<b>Spending changes: ${SURE.spending[0]}.</b> ${SPENDING_TRUST}`);
    lines.push("What each part rests on by itself:", `<ul class="bullets">${rests.map((r) => `<li>${r}</li>`).join("")}</ul>`);
  } else if (detail) lines.push(detail);
  const extra = [];
  if (unranged(on).length && !noRange(on)) extra.push(`<b>The range is partial.</b> It covers the income tax brackets and the Social Security rate. It leaves out ${list(unranged(on))}, because CBO gives no range for ${unranged(on).length > 1 ? "those" : unranged(on)[0] === "spending changes" ? "them" : "it"}. We add fixed amounts for ${unranged(on).length > 1 || on.spending ? "them" : "it"}.`);
  if (sure.cut) extra.push("<b>Part of this change lowers an income tax rate.</b> We have not checked any rate cut against a published estimate.");
  if (sure.low) extra.push("<b>This is a big change to the lower brackets.</b> We have found no published estimate to test it against. A narrow range here does not mean we are sure.");
  const less = Object.keys(effect.both.byYear).map((year) => effect.revenue.byYear[year].middle + effect.capBenefits.byYear[year].middle + effect.spending.byYear[year].middle);
  if (pastInterestCheck(less, effect.interest.tenYear.middle)) extra.push(`<b>The ${effect.interest.tenYear.middle < 0 ? "added interest" : "interest saved"} here comes from bigger changes than any we checked.</b> It is less certain than smaller amounts.`);
  const high = "Warning: our number runs high for a bracket that starts above $1 million.";
  $("verdict").innerHTML = `<b>${title}.</b> ${text}${sure.veryHigh ? ` <b>${high}</b>` : ""}`;
  $("sure").innerHTML = `${[...lines, ...extra].map((e) => (e.startsWith("<ul") ? e : `<p>${e}</p>`)).join("")}${sure.veryHigh ? (warning ??= veryHighWarning()) : ""}`;
  $("to-plan").hidden = $("sure-box").hidden = $("sure-more").hidden = !Object.values(on).some(Boolean); // with no change there is nothing to check
  return `${title}.${sure.veryHigh ? ` ${high}` : ""}`;
}

// The workers' half of a Social Security change, as a line under a household. The words that fit every household are in the note below the table.
function workersLine(h, incomeTax) {
  const up = payrollPoints(rates);
  if (!up && !rates.cap) return "";
  const { from, to, capLeftOut } = workersShare(h, up, law.socialSecurityCap, rates.cap), split = Math.round(from) !== Math.round(to);
  const amounts = (plus) => (split ? `${signedDollars(from + plus)} to ${signedDollars(to + plus)}` : signedDollars(from + plus));
  return `<tr class="extra"><td colspan="4">Social Security, workers’ half: <b>${amounts(0)}</b>${capLeftOut ? ", and maybe more from the cap" : ""}.${Math.round(incomeTax) ? ` Both: <b>${amounts(incomeTax)}</b>.` : ""}</td></tr>`;
}

function showHomes() {
  $("homes").innerHTML = law.households.map((h) => {
    const before = householdTax(law, h), after = householdTaxWithBrackets(law, h, brackets);
    return `<tr><th scope="row">${h.name}<small>${dollars(h.wages)} in wages</small></th><td>${dollars(before)}</td><td>${dollars(after)}</td><td><b>${signedDollars(after - before)}</b></td></tr>${workersLine(h, after - before)}`;
  }).join("");
  $("homes-more").textContent = [
    payrollPoints(rates) || rates.cap ? "“Both” is the income tax and the workers’ half together. Two amounts mean it depends on how a couple’s pay is split." : "",
    rates.cap && CAP_CHOICES[rates.cap] ? "Raising the cap partway could add more for pay above today’s cap. We don’t have the new cap for 2027, so that part is not shown." : "",
  ].filter(Boolean).join(" ");
}

const REASON = "Small gaps are expected. The official estimate uses detailed tax returns, and we use published totals. We also looked at this CBO estimate when we set how strongly people respond, so a close match here is not independent proof.";

function showTenYears(effect, match, on) {
  const changed = Object.values(on).some(Boolean), bare = noRange(on), taxes = changedNames(on).length, several = taxes > 1, onlyBrackets = on.brackets && !several;
  const whose = (cbos) => (cbos ? " (CBO’s number)" : " (scaled from CBO’s number)"), alone = addedParts(on).length === 1 && !several;
  const sources = { corporate: whose(rates.corporateRate === LEVERS.corporateRate.max), cap: whose(capIsCbos()) };
  const years = Object.keys(effect.revenue.byYear), { revenue, interest: saved, both } = effect;
  const base = years.reduce((t, y) => t + budget.years[y].deficit, 0);
  const row = (name, r, strong, none = bare) => `<tr${strong ? ' class="change"' : ""}><th scope="row">${name}</th><td>${signedWhole(r.middle)}</td><td>${none ? "None" : spread(r)}</td></tr>`;
  $("ten").innerHTML = changed ? `<div class="scroll"><table>
      <thead><tr><th scope="col">Compared with today’s law</th><th scope="col">Estimate</th><th scope="col">Range</th></tr></thead>
      <tbody>${several ? changedNames(on).map(([id, name]) => row(upper(name) + (sources[id] ?? ""), effect[id].tenYear, false, id in sources)).join("") : ""}${taxes ? row((revenue.tenYear.middle < 0 ? "Lost revenue" : "Added revenue") + (several ? ", all changes" : alone ? sources[addedParts(on)[0]] : ""), revenue.tenYear) : ""}${effect.capBenefits.tenYear.middle ? row("Added Social Security benefits (minus means more borrowing)", effect.capBenefits.tenYear, false, true) : ""}${on.spending ? row("Spending changes, CBO’s numbers (plus means less borrowing)", effect.spending.tenYear, false, true) : ""}${row(saved.tenYear.middle < 0 ? "Interest saved (minus means added interest)" : "Interest saved", saved.tenYear)}${row("Together: how much less is borrowed", both.tenYear, true)}</tbody></table></div>
      <p>CBO projects deficits adding up to ${bigDollars(base)} over these years. With your changes, they would add up to about <b>${bigDollars(base - both.tenYear.middle)}</b>${base - both.tenYear.middle < 0 ? " in surplus" : ""}.</p>
      ${unranged(on).length ? `<p>${bare ? `CBO gives no range for ${list(unranged(on))}, so there is none here.` : `The ranges for the totals are partial. <a href="#sure-more">What they leave out</a>`}</p>` : ""}
      <p class="note">We compared our interest math with CBO’s calculator on changes of up to $900 billion a year. The 10-year totals came within 2 percent. Ending all borrowing would take bigger changes, and we have not checked those. The ranges cover how people and employers respond to taxes. They do not cover interest rates changing. ${how("interest", "interest saved")}</p>`
    : `<p>CBO projects deficits adding up to <b>${bigDollars(base)}</b> over these years. Make a change to see how that moves.</p>`;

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
    : on.cap ? `<h4>Compared with CBO</h4><p>The cap number ${capIsCbos() ? "is CBO’s own" : "is scaled from CBO’s estimate for removing the cap"}, so there is nothing here to compare. Source: ${cboSource(cap)}.${rates.cap === "E2.5" ? ` ${how("cap-check", "our check against an older CBO estimate")}` : ""}</p>`
    : `<h4>Compared with CBO</h4><p>The corporate number ${rates.corporateRate === LEVERS.corporateRate.max ? "is CBO’s own" : "is scaled from CBO’s own"}, so there is nothing to compare. Source: ${cboSource(corporate)}. Estimated by the staff of the Joint Committee on Taxation.</p>`;

  const addsBenefits = CAP_CHOICES[rates.cap], parts = several ? changedNames(on) : [], withSpread = (r, y) => [exact(r.byYear[y].middle), ...(bare ? [] : [exactSpread(r.byYear[y])])];
  $("year-table").innerHTML = `<table><caption>Billions of dollars. Fiscal years run October to September, so 2027 is not a full year of the change.${on.corporate || rates.cap === REMOVE_CAP ? " CBO’s yearly numbers do not add up exactly to its printed 10-year totals, because of rounding." : ""}${addsBenefits ? " For added benefits, minus means more borrowing." : ""}${on.spending ? " For spending changes, plus means less borrowing." : ""}</caption>
    <thead><tr><th scope="col">Year</th>${parts.map(([, name]) => `<th scope="col">${upper(name)}</th>`).join("")}${taxes || !on.spending ? `<th scope="col">Added revenue${several ? ", all" : ""}</th>${bare ? "" : '<th scope="col">Range</th>'}` : ""}${addsBenefits ? '<th scope="col">Added benefits</th>' : ""}${on.spending ? '<th scope="col">Spending changes</th>' : ""}<th scope="col">Interest saved</th>${bare ? "" : '<th scope="col">Range</th>'}${match ? '<th scope="col">CBO, added revenue</th>' : ""}</tr></thead>
    <tbody>${years.map((y) => {
      const cells = [...parts.map(([id]) => exact(effect[id].byYear[y].middle)), ...(taxes || !on.spending ? withSpread(revenue, y) : []), ...(addsBenefits ? [exact(effect.capBenefits.byYear[y].middle)] : []), ...(on.spending ? [exact(effect.spending.byYear[y].middle)] : []), ...withSpread(saved, y), ...(match ? [exact(match[y])] : [])];
      return `<tr><th scope="row">${y}</th>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;
    }).join("")}</tbody></table>`;
}

// The smallest equal rise in all seven rates, in whole points, that balances 2028 in our math. A test checks that it is.
const POINTS_TO_BALANCE = 18;
const cboExample = (name) => [name, { brackets: withChanges(starts, cbo.rows.find((row) => row.name === name).changes) }];
// Each example: a name, what it changes, and a note when it needs one.
const examples = () => [
  cboExample("Top two rates up 2 points"),
  cboExample("All seven rates up 2 points"),
  ["Social Security rate up 1 point", { payrollRate: readLever("payrollRate", LEVERS.payrollRate.today + 1) }],
  ["Remove the Social Security cap", { cap: REMOVE_CAP }],
  ["One way to reach balance with income tax rates alone", { brackets: shiftRates(todayBrackets(starts), POINTS_TO_BALANCE) }, `All seven rates up ${POINTS_TO_BALANCE} points. This goes beyond what we could check.`],
].map(([name, changes, note = ""]) => [name, { ...todayPlan(starts), ...changes }, note]);
// Old rates in 2027 dollars, for comparison only. The method is in docs/historical-examples.md.
const pastExamples = () => Object.values(pastRates.years).map(({ name, in2027 }) => [name, { ...todayPlan(starts), brackets: in2027 }, ""]);
const EXAMPLES = { examples, "past-examples": pastExamples };
const linkFor = (p) => planToHash(p, starts, law.taxYear); // the short form, which has no room for the cap

// Once there is a plan, the parts above the controls fold, so the controls come sooner. A visitor can open them again.
// The examples stay open while they are being used. The sum folds only on a phone. With no change, both are open.
let planned = null;
function fold(changed, example) {
  if (!changed) $("examples-box").open = $("sum-box").open = true;
  else {
    if (!example) $("examples-box").open = false;
    if (!planned && globalThis.matchMedia?.("(max-width: 560px)").matches) $("sum-box").open = false;
  }
  planned = changed;
}

const update = (options) => steady(() => show(options));
function show({ rebuild = false, example = false } = {}) {
  if (rebuild || $("rows").children.length !== brackets.length) buildRows();
  const on = { ...changedLevers(plan(), starts), spending: kept.spending.length > 0 };
  const effect = planEffect({ inputs, payroll, corporate, averageRate: interest.averageInterestRate, singleStarts: starts, spending, cap, capChanges },
    { brackets, payrollPoints: payrollPoints(rates), corporateRate: rates.corporateRate, spending: kept.spending, cap: rates.cap }, { fit });
  const match = on.payroll || on.corporate || on.cap ? undefined : findCboMatch(cbo.rows, brackets, starts);
  showRows();
  showSteps();
  showSliders(effect);
  showCap(effect);
  fold(Object.values(on).some(Boolean), example);
  const words = [showBalance(effect, on), showKept()].filter(Boolean).join(" ");
  const title = showSure(on, effect);
  showHomes();
  showTenYears(effect, match, on);
  const settings = linkFor(plan());
  for (const [id, list] of Object.entries(EXAMPLES)) list().forEach(([, p], i) => $(id).children[i].setAttribute("aria-pressed", p.cap === rates.cap && linkFor(p) === settings));
  $("problem").hidden = true;
  $("done").textContent = $("editor-done").textContent = $("add-error").textContent = "";
  $("add-start").removeAttribute("aria-invalid");
  clearTimeout(speak);
  speak = setTimeout(() => ($("live").textContent = `${words} How sure are we? ${title}`), 700);
  showPlan(wholePlan(), { starts, spending, left: borrowingLeft(deficits, effect) });
  carryPlan(wholePlan());
  keepLink();
}

// ---- The link in the address bar ----

const wholePlan = () => ({
  ...NO_CHANGE, ...kept, ...rates, brackets: linkFor({ ...todayPlan(starts), brackets }) ? brackets : null,
});
// With only the brackets and the two rates changed, the link keeps its short form.
const settingsLink = () => location.href.split("#")[0] + (rates.cap || kept.benefits || kept.spending.length ? writeLink(wholePlan()) : linkFor(plan()));
// "Copy link" opens on the choices. The short form always does.
const linkToCopy = () => {
  const short = !(rates.cap || kept.benefits || kept.spending.length) && linkFor(plan());
  return location.href.split("#")[0] + (short || writeLink(wholePlan(), "levers"));
};
function keepLink() {
  if (settingsLink() === location.href) return;
  try { history.replaceState(null, "", settingsLink()); } catch { /* the link button still works */ }
}
function openLink() {
  if (isPlanLink(location.hash)) return openSharedLink();
  if (!isSettingsHash(location.hash)) return false;
  const found = planFromHash(location.hash, starts);
  kept = { spending: [], benefits: "" };
  setPlan(found ?? todayPlan(starts));
  update({ rebuild: true });
  $("problem").textContent = found ? "" : "We could not read the settings in that link, so this page shows today’s law.";
  $("problem").hidden = Boolean(found);
  $(found ? "levers" : "problem").scrollIntoView();
  return true;
}

// Puts a plan in the shared form on this page.
function usePlan(found) {
  setPlan({ brackets: found.brackets ?? todayBrackets(starts), corporateRate: found.corporateRate, payrollRate: found.payrollRate, cap: found.cap });
  kept = { spending: found.spending, benefits: found.benefits };
  update({ rebuild: true });
}
// A link in the form all the pages share.
function openSharedLink() {
  const { plan: found, at, dropped } = readLink(location.hash);
  usePlan(found);
  $("problem").textContent = droppedWords(dropped);
  $("problem").hidden = !dropped.length;
  // A menu link carries the plan but names no section, so the page opens at the top.
  (dropped.length ? $("problem") : document.getElementById(at))?.scrollIntoView();
  return true;
}

// ---- What people do ----

function listen() {
  $("units").addEventListener("click", (e) => pick("units", "unit", e.target.dataset.unit));
  $("years").addEventListener("click", (e) => pick("years", "year", e.target.dataset.year));
  for (const [id, list] of Object.entries(EXAMPLES)) $(id).addEventListener("click", (e) => {
    const example = list()[(e.target.closest?.("[data-i]") ?? e.target).dataset.i];
    if (example) { setPlan(example[1]); update({ rebuild: true, example: true }); }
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
        return showError(i, `Type an amount from ${dollars(low)} to ${dollars(high)}, so it stays between the brackets on each side.`, e.target);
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
    $("editor-done").textContent = `Removed the ${gone.rate}% bracket that started at ${dollars(gone.start)}. That income now pays ${brackets[i - 1].rate}%.`;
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
    $("editor-done").textContent = `Added a bracket. It covers ${inside(i)}. Now set its rate.`;
    $(`rate-${i}`).focus();
  });
  $("all-up").addEventListener("click", () => { brackets = shiftRates(brackets, 1); update(); });
  $("all-down").addEventListener("click", () => { brackets = shiftRates(brackets, -1); update(); });
  for (const [id, name] of Object.entries(SLIDERS)) {
    $(id).addEventListener("input", (e) => { 
      const rate = readLever(name, Number(e.target.value)) ?? rates[name];
      setRateOf(name, id === "payroll" ? nearestPayrollRate(rate) : rate);
     });
    $(`${id}-exact`).addEventListener("change", (e) => {
      const text = e.target.value.replace("%", "").trim(), rate = readLever(name, text === "" ? NaN : Number(text));
      if (rate === null) return showLeverError(id, `Type a rate from ${LEVERS[name].today} to ${LEVERS[name].max}.`);
      if (id === "payroll" && !PAYROLL_RATES.includes(rate)) return showLeverError(id, `Type ${PAYROLL_RATES.slice(0, -1).join(", ")}, or ${PAYROLL_RATES.at(-1)}.`);
      setRateOf(name, rate);
    });
  }
  $("cap").addEventListener("change", (e) => setRateOf("cap", e.target.value));
  // Links to a part of the page keep working, and the settings go back in the address bar.
  addEventListener("click", (e) => {
    // A link to a part that opens also opens it.
    const to = document.getElementById(e.target.closest?.('a[href^="#"]')?.getAttribute("href").slice(1));
    if (to?.tagName === "DETAILS") to.open = true;
  });
  addEventListener("hashchange", () => { if (!openLink()) keepLink(); });
}

function setRateOf(name, value) {
  rates = { ...rates, [name]: value };
  update();
}

function pick(group, name, value) {
  if (!value) return;
  view[name] = value;
  for (const b of $(group).children) b.setAttribute("aria-pressed", b.dataset[name] === value);
  showOverview(budget, view);
}

try {
  [inputs, cbo, law, budget, interest, { groups }, { starts: yearStarts }, older, payroll, corporate, cap, spending, capChanges, pastRates] = await Promise.all(
    ["inputs.json", "cbo-tests.json", "households-2027.json", "budget.json", "interest-inputs.json", "bracket-tests.json", "bracket-starts.json", "older-baseline-2024.json", "payroll-baselines.json", "cbo-tests-corporate.json", "cbo-tests-cap.json", "spending.json", "social-security-page.json", "past-rates.json"].map(load));
  payroll = payroll.editions.Current;
  [corporate, cap] = [corporate, cap].map((file) => file.editions.find((e) => e.edition === "December 2026"));
  starts = law.bracketStarts.single;
  fit = fitCurves(inputs);
  deficits = Object.fromEntries(Object.entries(budget.years).map(([year, y]) => [year, y.deficit]));
  showPlan = planBox($("my-plan-box"), { change: usePlan, after: "levers", link: linkToCopy, taxes: true, result: true });
  setPlan(todayPlan(starts));
  buildCap();
  showTaxableExample();
  $("years").innerHTML = Object.keys(budget.actuals.years).reverse().map((y) => `<button type="button" data-year="${y}" aria-pressed="${y === view.year}">${y}, actual</button>`).join("");
  for (const [id, list] of Object.entries(EXAMPLES)) $(id).innerHTML = list().map(([name, , note], i) => `<button type="button" data-i="${i}">${name}${note ? `<small>${note}</small>` : ""}</button>`).join("");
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
