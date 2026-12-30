// Fills in the test tables and source list from the same data and math the home page uses.
import { estimateByStatus, fitCurves, versionC, withRange } from "../engine/brackets.js";
import { bracketRows, bracketsFor } from "../engine/bracket-rows.js";
import { estimateWithRange } from "../engine/engine.js";
import { scaleCap } from "../engine/cap-cbo.js";
import { interestSaved } from "../engine/interest.js";
import { olderLaw } from "../engine/older-law.js";
import { estimatePayroll, estimatePayrollWithRange } from "../engine/payroll.js";
import { exact, percent, wholeBillions } from "./format.js";

import { planBox } from "./plan-box.js";
import { GROUPS } from "./social-security-words.js";
import { NO_CHANGE, carryPlan, isPlanLink, readLink, writeLink } from "./link.js";

// The plan passes through this page. Links to a section keep working, and the plan goes back in the address bar.
let plan = null;
const showPlan = planBox(document.getElementById("my-plan-box"), { change: usePlan, after: "how-title", level: 2, link: () => new URL(`index.html${writeLink(plan, "levers")}`, location.href).href });
function usePlan(next, at = "") {
  carryPlan(plan = next);
  showPlan(plan);
  try { history.replaceState(null, "", location.href.split("#")[0] + writeLink(plan, at)); } catch { /* the links on the page still carry it */ }
}
function openLink() {
  const shared = isPlanLink(location.hash), { plan: found, at } = shared ? readLink(location.hash) : { at: location.hash.slice(1) };
  if (shared) usePlan(found, at);
  else if (plan) try { history.replaceState(null, "", writeLink(plan, at)); } catch { /* the links on the page still carry it */ }
  if (at) document.getElementById(at)?.scrollIntoView();
}
openLink();
addEventListener("hashchange", openLink);

const $ = (id) => document.getElementById(id);
const load = async (name) => (await fetch(new URL(`../data/${name}`, import.meta.url))).json();
const [inputs, cbo, law, older, baseline, budget, interest, brackets, yearly, payroll, payrollTests, assumptions, benefits, corporate, cap, spending, capChanges] = await Promise.all(
  ["inputs.json", "cbo-tests.json", "households-2027.json", "cbo-tests-older.json", "older-baseline-2024.json",
    "budget.json", "interest-inputs.json", "bracket-tests.json", "bracket-starts.json",
    "payroll-baselines.json", "cbo-tests-payroll.json", "payroll-assumptions.json", "payroll-benefit-shift.json", "cbo-tests-corporate.json", "cbo-tests-cap.json", "spending.json", "social-security-page.json"].map(load));

$("moved").textContent = wholeBillions(budget.years[2028].paymentsMovedByCalendar);

// Rates, against CBO
const groups = [
  ["2024 estimates, 2025 to 2034 (the test)", older.editions[0].rows, { law: olderLaw(inputs, baseline) }],
  ["2026 estimates, 2027 to 2036 (used to set the responses)", cbo.rows, {}],
];
$("cbo-tests").innerHTML = `<table>
  <caption>Added revenue over 10 years, billions of dollars</caption>
  <thead><tr><th scope="col">Change</th><th scope="col">Ours</th><th scope="col">CBO</th><th scope="col">Difference</th></tr></thead>
  ${groups.map(([title, rows, options]) => `<tbody><tr><th scope="rowgroup" colspan="4"><b>${title}</b></th></tr>${rows.map((row) => {
    const e = estimateWithRange(inputs, row.changes, options);
    return `<tr><th scope="row">${row.name}<small>Our range: ${exact(e.range.from)} to ${exact(e.range.to)}</small></th>
      <td>${exact(e.tenYear.total)}</td><td>${exact(row.tenYear)}</td><td>${percent(e.tenYear.total / row.tenYear - 1)}</td></tr>`;
  }).join("")}</tbody>`).join("")}</table>`;

// Brackets, against Penn Wharton and the Tax Foundation
const [penn, taxFoundation] = brackets.groups, rows = bracketRows(baseline), fit = fitCurves(inputs);
const run = (row) => withRange((response) => estimateByStatus(inputs, yearly.starts, bracketsFor(yearly.starts, row),
  { response, fit, firstYear: 2026, lastYear: 2035 }), versionC);
$("bracket-tests").innerHTML = `<table>
  <caption>Added revenue over 10 years, 2026 to 2035, billions of dollars</caption>
  <thead><tr><th scope="col">Change</th><th scope="col">Ours</th><th scope="col">Theirs</th><th scope="col">Difference</th></tr></thead>
  ${[[penn, ["oldTopBracket", "overOneMillion", "overTwoAndAHalfMillion"]], [taxFoundation, ["oldTopBracket", "overOneMillionAt40", "overTwoAndAHalfMillion"]]].map(([group, ids]) =>
    `<tbody><tr><th scope="rowgroup" colspan="4"><b>${group.group}</b>${group === penn ? "" : " (not graded)"}</th></tr>${ids.map((id, i) => {
      const ours = run(rows[id]), theirs = group.rows[i];
      return `<tr><th scope="row">${theirs.name}<small>Our range: ${exact(ours.range.from)} to ${exact(ours.range.to)}${group === penn ? (i < 2 ? ". Graded: pass" : ". Not graded") : ""}</small></th>
        <td>${exact(ours.tenYear.total)}</td><td>${exact(theirs.tenYear)}</td><td>${percent(ours.tenYear.total / theirs.tenYear - 1)}</td></tr>`;
    }).join("")}</tbody>`).join("")}</table>`;

// The Social Security rate, against CBO. The first try had neither the self-employment nor the benefit step.
const firstTry = { selfEmployment: false, healthResponse: 0 };
$("payroll-tests").innerHTML = `<table>
  <caption>Added revenue over 10 years, billions of dollars</caption>
  <thead><tr><th scope="col">Change</th><th scope="col">CBO</th><th scope="col">First try</th><th scope="col">Second try, used here</th></tr></thead>
  ${payrollTests.editions.filter((e) => e.role === "test").map((e) => `<tbody><tr><th scope="rowgroup" colspan="4"><b><a href="${e.url}">CBO, ${e.edition}</a></b></th></tr>${e.rows.map((row) => {
    const base = payroll.editions[e.edition], first = estimatePayroll(base, row.points, firstTry).tenYear, ours = estimatePayrollWithRange(base, row.points);
    const cell = (v) => `<td>${exact(v)} (${percent(v / row.tenYear - 1)})</td>`;
    return `<tr><th scope="row">${row.name}<small>Our range: ${exact(ours.range.from)} to ${exact(ours.range.to)}</small></th><td>${exact(row.tenYear)}</td>${cell(first)}${cell(ours.tenYear)}</tr>`;
  }).join("")}</tbody>`).join("")}</table>`;

// Interest, against CBO's spending scenarios. The totals cover 2027 to 2036.
const total = (by) => Object.entries(by).reduce((t, [year, v]) => t + (year >= 2027 ? v : 0), 0);
$("interest-tests").innerHTML = `<table>
  <caption>Interest saved, 2027 to 2036, billions of dollars. Minus means added interest.</caption>
  <thead><tr><th scope="col">CBO scenario</th><th scope="col">Ours</th><th scope="col">CBO</th><th scope="col">Difference</th></tr></thead>
  <tbody>${Object.entries(interest.scenarios).map(([id, s]) => {
    const less = Object.fromEntries(Object.entries(s.changeInPrimaryDeficit).map(([y, v]) => [y, -v]));
    const ours = total(interestSaved(interest.averageInterestRate, less).byYear), theirs = -total(s.debtService);
    return `<tr><th scope="row">${s.name}<small>${id === "freeze" ? "Seen before, not blind" : "Blind test"}</small></th><td>${exact(ours)}</td><td>${exact(theirs)}</td><td>${percent(ours / theirs - 1)}</td></tr>`;
  }).join("")}</tbody></table>`;

const newest = (file) => file.editions.find((e) => e.edition === "December 2026");

// The Social Security cap choices, at today's rate, and the one check on the scaling
const capNames = GROUPS.find((g) => g.id === "cap").choices;
$("cap-amounts").innerHTML = `<table>
  <caption>At today’s Social Security rate, before interest. Billions of dollars.</caption>
  <thead><tr><th scope="col">Choice</th><th scope="col">2028</th><th scope="col">2036</th><th scope="col">2027 to 2036</th></tr></thead>
  <tbody>${capNames.map(({ code, name }) => {
    const { tax, benefits } = scaleCap(newest(cap), capChanges, code), net = (pick) => exact(pick(tax) - pick(benefits));
    return `<tr><th scope="row">${name}<small>${benefits.tenYear ? "After paying the added benefits. Scaled from CBO’s number" : code === "E2.1" ? "CBO’s own number" : "Scaled from CBO’s number"}</small></th><td>${net((p) => p.byYear[2028])}</td><td>${net((p) => p.byYear[2036])}</td><td>${net((p) => p.tenYear)}</td></tr>`;
  }).join("")}</tbody></table>`;
const older250 = cap.editions.find((e) => e.edition === "December 2024"), theirs250 = older250.rows.find((r) => r.name === "Tax earnings over $250,000");
const ours250 = scaleCap(newest(cap), capChanges, "E2.5").tax.byYear, checkYears = [2028, 2029, 2030, 2031, 2032, 2033, 2034];
const checkRow = (name, ours, theirs) => `<tr><th scope="row">${name}</th><td>${exact(ours)}</td><td>${exact(theirs)}</td><td>${percent(ours / theirs - 1)}</td></tr>`;
const checkSum = (row) => checkYears.reduce((t, y) => t + row[y], 0);
$("cap-check-table").innerHTML = `<table>
  <caption>Added revenue from also taxing pay above $250,000, billions of dollars</caption>
  <thead><tr><th scope="col">Year</th><th scope="col">Ours</th><th scope="col"><a href="${older250.url}">CBO, December 2024</a></th><th scope="col">Difference</th></tr></thead>
  <tbody>${checkYears.map((y) => checkRow(y, ours250[y], theirs250[y])).join("")}${checkRow("<b>All seven years</b>", checkSum(ours250), checkSum(theirs250))}</tbody></table>`;

const s = inputs.sources, h = law.sources, current = payroll.editions.Current.sources;
const spendingPages = { "https://www.cbo.gov/publication/62105": "The Budget and Economic Outlook, Table 3-8", "https://www.cbo.gov/publication/62546": "An Analysis of Spending Proposals in the President’s 2027 Budget" };
const list = [
  [budget.source.url, "CBO 10-year budget projections", "money in, money out, deficits, debt, and average interest rates, February 2026"],
  [budget.actuals.source.url, "CBO, Monthly Budget Review: Summary for Fiscal Year 2026", "actual results for 2025 and 2026, November 2026"],
  [budget.actuals.debtSource.url, "U.S. Treasury, Debt to the Penny", "the debt at the end of 2025 and 2026"],
  [s.irsTable36.url, "IRS Table 3.6", "income taxed at each rate, 2023, used to describe each bracket group"],
  [s.irsTable34.url, "IRS Table 3.4", "taxpayers by their top rate, 2023"],
  [s.cboIncomeTax.url, "CBO income tax projections", "February 2026"],
  [s.cboTaxParameters.url, "CBO tax parameters", "bracket starts and credit percentages, February 2026"],
  [cbo.source.url, "CBO, Increase Individual Income Tax Rates on Ordinary Income", "December 2026"],
  [older.editions[0].url, "CBO, Increase Individual Income Tax Rates on Ordinary Income", "December 2024"],
  [baseline.sources.incomeTax.url, "CBO income tax projections", "June 2024, for the test"],
  [penn.url, "Penn Wharton Budget Model, Raising Top Ordinary Rates", "May 2025"],
  [taxFoundation.url, "Tax Foundation, Raising the Top Income Tax Rate", "April 2025"],
  ["https://eml.berkeley.edu/~saez/saez-slemrod-giertzJEL12.pdf", "Saez, Slemrod, and Giertz, Journal of Economic Literature, 2012", "how people respond to tax rates, pages 39 and 42"],
  ["https://researchonline.lse.ac.uk/id/eprint/66122/1/Kleven_Estimating%20taxable%20income_2016.pdf", "Kleven and Schultz, 2014", "large changes in Denmark, page 294"],
  ["https://eml.berkeley.edu/~saez/w7512.pdf", "Gruber and Saez, 2000", "lower and middle incomes in the United States, Table 8"],
  [current.socialSecurityTax.url, "CBO payroll tax projections", "Social Security tax, February 2026"],
  ...payrollTests.editions.filter((e) => e.role === "test").map((e) => [e.url, "CBO, Increase the Payroll Tax Rate for Social Security", e.edition]),
  [assumptions.sources.jct.url, "Joint Committee on Taxation, JCX-89-16", "how a higher payroll tax lowers wages, 2016"],
  [benefits.response.url, "Gruber and Lettau, NBER Working Paper 8021", "how health benefits respond to taxes, page 23, 2000"],
  ...benefits.healthAndWages.urls.map((url, i) => [url, `Bureau of Economic Analysis, on FRED: ${["private health insurance", "wages and salaries"][i]}`, "2025"]),
  [newest(corporate).url, "CBO, the corporate rate", "December 2026"],
  [corporate.largerChange.url, "CBO, a 28% corporate rate", "2024, estimated by the staff of the Joint Committee on Taxation"],
  [corporate.editions.find((e) => e.edition === "December 2024").url, "CBO, the corporate rate", "December 2024"],
  [newest(cap).url, "CBO, the Social Security cap", "December 2026"],
  [older250.url, "CBO, the Social Security cap", "December 2024, for the check"],
  ...capNames.map(({ code, name }) => [capChanges.changes.find((c) => c.code === code).url, `Social Security actuaries, ${code}`, `${name.toLowerCase()}, yearly table, 2026`]),
  // Items from the same page are listed once.
  ...[...new Map(spending.changes.map((c) => [c.url, c])).values()].map((c) => [c.url, `CBO, ${c.table ? spendingPages[c.url] : c.cboName}`, `spending changes, ${c.edition}`]),
  ["https://www.cbo.gov/publication/61912", "CBO, interest calculator", "the second interest check, February 2026 projections"],
  ["https://www.kff.org/medicaid/eliminating-the-medicaid-expansion-federal-match-rate-state-by-state-estimates/", "KFF, on the Medicaid match rate", "why the savings depend on what states do, February 2025"],
  [h.socialSecurityCap.url, h.socialSecurityCap.title, "the 2027 cap"],
  [h.irs.url, h.irs.title, "2027 brackets, deductions, and credits"],
  [h.irsChildCredit.url, h.irsChildCredit.title, h.irsChildCredit.covers],
  [h.irsForm.url, h.irsForm.title, h.irsForm.covers],
];
$("source-list").innerHTML = list.map(([url, title, note]) => `<li><a href="${url}">${title}</a>: ${note}</li>`).join("") + "<li>All retrieved December 29, 2026.</li>";
// The tables above push the page down, so go back to the part the link asked for.
carryPlan(plan ?? NO_CHANGE);
if (plan) await showPlan(plan);
openLink();
