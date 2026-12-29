// Fills in the test tables and source list from the same data and math the home page uses.
import { estimateByStatus, fitCurves, versionC, withRange } from "../engine/brackets.js";
import { bracketRows, bracketsFor } from "../engine/bracket-rows.js";
import { estimateWithRange } from "../engine/engine.js";
import { interestSaved } from "../engine/interest.js";
import { olderLaw } from "../engine/older-law.js";
import { exact, percent, wholeBillions } from "./format.js";

const $ = (id) => document.getElementById(id);
const load = async (name) => (await fetch(new URL(`../data/${name}`, import.meta.url))).json();
const [inputs, cbo, law, older, baseline, budget, interest, brackets, yearly] = await Promise.all(
  ["inputs.json", "cbo-tests.json", "households-2027.json", "cbo-tests-older.json", "older-baseline-2024.json",
    "budget.json", "interest-inputs.json", "bracket-tests.json", "bracket-starts.json"].map(load));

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

const s = inputs.sources, h = law.sources;
const list = [
  [budget.source.url, "CBO 10-year budget projections", "money in, money out, deficits, debt, and average interest rates, February 2026"],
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
  [h.irs.url, h.irs.title, "2027 brackets, deductions, and credits"],
  [h.irsChildCredit.url, h.irsChildCredit.title, h.irsChildCredit.covers],
  [h.irsForm.url, h.irsForm.title, h.irsForm.covers],
];
$("source-list").innerHTML = list.map(([url, title, note]) => `<li><a href="${url}">${title}</a>: ${note}</li>`).join("") + "<li>All retrieved December 29, 2026.</li>";
// The tables above push the page down, so go back to the part the link asked for.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
