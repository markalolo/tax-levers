// Fills in the test table and source list from the same data the simulator uses.
import { estimateWithRange } from "../engine/engine.js";
import { olderLaw } from "../engine/older-law.js";
import { exact, percent } from "./format.js";

const load = async (name) => (await fetch(new URL(`../data/${name}`, import.meta.url))).json();
const [inputs, cbo, law, older, baseline] = await Promise.all(["inputs.json", "cbo-tests.json", "households-2027.json", "cbo-tests-older.json", "older-baseline-2024.json"].map(load));

const groups = [
  ["2024 estimates, 2025 to 2034 (the test)", older.editions[0].rows, { law: olderLaw(inputs, baseline) }],
  ["2026 estimates, 2027 to 2036 (used to set the responses)", cbo.rows, {}],
];
document.getElementById("tests").innerHTML = `<table>
  <caption>Added revenue over 10 years, billions of dollars</caption>
  <thead><tr><th scope="col">Change</th><th scope="col">Ours</th><th scope="col">CBO</th><th scope="col">Difference</th></tr></thead>
  ${groups.map(([title, rows, options]) => `<tbody><tr><th scope="rowgroup" colspan="4"><b>${title}</b></th></tr>${rows.map((row) => {
    const e = estimateWithRange(inputs, row.changes, options);
    return `<tr><th scope="row">${row.name}<small>Our range: ${exact(e.range.from)} to ${exact(e.range.to)}</small></th>
      <td>${exact(e.tenYear.total)}</td><td>${exact(row.tenYear)}</td><td>${percent(e.tenYear.total / row.tenYear - 1)}</td></tr>`;
  }).join("")}</tbody>`).join("")}</table>`;

const s = inputs.sources, h = law.sources;
const list = [
  [s.irsTable36.url, "IRS Table 3.6", "income taxed at each rate, 2023, used to describe each bracket group"],
  [s.irsTable34.url, "IRS Table 3.4", "taxpayers by their top rate, 2023"],
  [s.cboIncomeTax.url, "CBO income tax projections", "February 2026"],
  [s.cboTaxParameters.url, "CBO tax parameters", "2023 bracket starts and credit percentages, February 2026"],
  [s.cboBudget.url, "CBO budget projections", "deficits, February 2026"],
  [cbo.source.url, "CBO, Increase Individual Income Tax Rates on Ordinary Income", "December 2026"],
  [older.editions[0].url, "CBO, Increase Individual Income Tax Rates on Ordinary Income", "December 2024"],
  [baseline.sources.incomeTax.url, "CBO income tax projections", "June 2024, for the test"],
  ["https://eml.berkeley.edu/~saez/saez-slemrod-giertzJEL12.pdf", "Saez, Slemrod, and Giertz, Journal of Economic Literature, 2012", "how people respond to tax rates, pages 39 and 42"],
  [h.irs.url, h.irs.title, "2027 brackets, deductions, and credits"],
  [h.irsChildCredit.url, h.irsChildCredit.title, h.irsChildCredit.covers],
  [h.irsForm.url, h.irsForm.title, h.irsForm.covers],
];
document.getElementById("sources").innerHTML = list.map(([url, title, note]) => `<li><a href="${url}">${title}</a>: ${note}</li>`).join("");
