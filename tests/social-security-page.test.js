// The Social Security page: its data against the saved official tables, its links, and its words.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { retirementFund } from "../engine/retirement-fund.js";
import { readRetirementLaw } from "./retirement-tables.js";
import { number, readChange, readCsv } from "./ssa-tables.js";
import { GROUPS, NONE, describe, gapText, isPlanHash, pickedNames, planLink, prepare, readPlan, workOut } from "../site/social-security-words.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const data = JSON.parse(read("data/social-security-page.json")), html = read("site/social-security.html"), script = read("site/social-security.js");
const raw = (name) => read(`data/raw/ssa/${name}`);
const combined = JSON.parse(read("data/social-security-inputs.json"));
const { law: saved } = readRetirementLaw(combined, raw("lr4b1-2026-intermediate.csv"), raw("retirement/iv-a1-2026-intermediate.csv"));
const model = prepare(data), RUNS = { "E1.1": "provisions/run202", "E3.1": "provisions/run180", "E2.1": "provisions/run137", A1: "provisions/run113", "B7.5": "provisions/run210", "E2.5": "retirement/run214" };
const plan = (rate = "", cap = "", benefits = "") => ({ rate, cap, benefits });
const say = (picks) => describe(data, picks, workOut(model, picks));
const everyPlan = ["", ...GROUPS[0].choices.map((c) => c.code)].flatMap((r) => ["", ...GROUPS[1].choices.map((c) => c.code)].flatMap((c) => ["", ...GROUPS[2].choices.map((b) => b.code)].map((b) => plan(r, c, b))));

test("the page's numbers are the saved official ones, every year", () => {
  assert.deepEqual(model.law, saved);
  assert.deepEqual([data.rateTable, ...data.changes].map((c) => c.code).sort(), Object.keys(RUNS).sort());
  for (const c of [data.rateTable, ...data.changes]) {
    const { change } = readChange(raw(`${RUNS[c.code]}.csv`), combined), ours = c.code === "E1.1" ? model.rateTable : model.changes[c.code];
    for (let year = 2026; year <= 2100; year++) for (const key of ["incomeRate", "costRate"]) assert.equal(ours[key][year], change[key][year], `${c.code} ${year}`);
    assert.ok(c.url.endsWith(`table_${RUNS[c.code].split("/")[1]}.html`));
    assert.ok((raw("provisions/descriptions.csv") + raw("retirement/descriptions.csv")).includes(c.official));
  }
  const dollars = readCsv(raw("retirement/iv-a1-2026-intermediate.csv"));
  data.dollars.forEach((d, i) => {
    const r = dollars[i];
    assert.deepEqual([d.year, d.interest, d.out, d.left], [r.year, r.interest, r.total_cost, r.reserves_end_of_year].map(number));
    assert.ok(Math.abs(d.in + d.interest - number(r.total_income)) < 1e-9);
  });
});

test("today's law gives the Trustees' date, and each choice gives the dates recorded in the tests", () => {
  assert.equal(workOut(model, NONE).runsOutIn, data.facts.trustees.retirementRunsOut);
  // Results of test R5, December 29, 2026.
  const recorded = { 1: 2034, 2: 2039, 3: 2049, 4: 2068, "E3.1": 2033, "E2.5": 2043, "E2.1": 2044, A1: 2033, "B7.5": 2031 };
  for (const g of GROUPS) for (const c of g.choices) assert.equal(workOut(model, { ...NONE, [g.id]: c.code }).range.middle, recorded[c.code], c.code);
  assert.equal(Object.keys(recorded).length, GROUPS.flatMap((g) => g.choices).length);
  const { middle, first, last } = workOut(model, plan("", "E2.1", "A1")).range;
  assert.deepEqual([middle, first, last], [2080, 2077, 2087]);
});

test("each choice is passed to the math as its name says", () => {
  const all = workOut(model, plan("3", "E2.5", "A1"));
  const same = retirementFund(model.law, { points: 3, rateTable: model.rateTable, cap: model.changes["E2.5"], benefit: { change: model.changes.A1, kind: "everyone" } }, { pair: true });
  assert.deepEqual(all.change, same.change);
  for (const c of GROUPS[0].choices) assert.ok(c.name.includes(`Up ${c.code} `) && c.name.includes(`${(12.4 + Number(c.code)).toFixed(1)}%`), c.name);
});

test("each cap choice says if the newly taxed pay earns benefits, as the official text does", () => {
  for (const c of GROUPS[1].choices) {
    const { official } = data.changes.find((x) => x.code === c.code);
    assert.equal(c.small.includes("earns no added benefits"), /Do not provide benefit credit/.test(official), c.code);
    assert.equal(c.small.includes("earns added benefits"), /\. Provide benefit credit/.test(official), c.code);
  }
});

test("the choice to raise the cap partway matches its sources", () => {
  const { small } = GROUPS[1].choices.find((c) => c.code === "E3.1"), { official } = data.changes.find((c) => c.code === "E3.1"), { year, percentUnderCap } = data.facts.cboCovered;
  assert.ok(small.includes(`In ${year}, about ${percentUnderCap}% of all workers’ pay`));
  assert.ok(official.includes("90 percent of earnings") && official.includes("phased in 2027-2036"));
  assert.ok(small.includes("from 2027 to 2036, until 90% is"));
});

test("the words are true for every mix", () => {
  assert.equal(everyPlan.length, 60);
  for (const picks of everyPlan) {
    const result = workOut(model, picks), w = describe(data, picks, result), name = JSON.stringify(picks), { middle, first, last, spread } = result.range;
    const count = pickedNames(picks).length, notes = w.notes.join(" ");
    if (!count) { assert.match(w.headline, /^Today’s law.*2032$/); continue; }
    assert.match(w.headline, /^Our estimate/, name);
    assert.match(w.more, /off by a year or more/, name);
    if (spread > 1) assert.ok(w.headline.includes(String(first)) && (last === null ? /or later/.test(w.headline) : w.headline.includes(String(last))), name);
    else assert.ok(w.headline.includes(String(middle ?? "through 2100")), name);
    assert.equal(/no official estimate for this mix/.test(notes), count > 1, name);
    assert.equal(/only one official example/.test(notes), Boolean(picks.rate && picks.cap), name);
    assert.equal(w.official !== null, planLink(picks) === "#cap=E2.1", name); // CBO's date only for the change it estimated
    assert.equal(w.payable === null, middle === null, name);
    if (w.payable !== null) assert.ok(w.payable > 40 && w.payable < 100, `${name} ${w.payable}`);
    assert.doesNotMatch(`${w.headline} ${w.more} ${notes}`, /never|for good|undefined|NaN|null|\b1 years/i, name);
  }
});

test("a few results in full", () => {
  assert.equal(say(NONE).official.text, "CBO, from its own projections: 2032");
  const cap = say(plan("", "E2.1"));
  assert.equal(cap.headline, "Our estimate: it runs out in 2044");
  assert.match(cap.more, /12 years later/);
  assert.match(cap.official.text, /2038/);
  assert.match(cap.notes.join(" "), /6 years earlier than ours/);
  assert.match(say(plan("", "", "B7.5")).more, /1 year sooner/);
  assert.equal(say(plan("", "E2.1", "A1")).headline, "Our estimate: it runs out between 2077 and 2087");
  assert.equal(say(plan("4", "E2.1")).headline, "Our estimate: it lasts through 2100");
  assert.equal(gapText(-2.5), "$2.50 short for each $100 of taxed pay");
  assert.equal(gapText(0.25), "$0.25 extra for each $100 of taxed pay");
});

test("links hold every mix, old links open safely, and bad links are refused", () => {
  for (const picks of everyPlan.slice(1)) {
    assert.ok(isPlanHash(planLink(picks)));
    assert.deepEqual(readPlan(planLink(picks)), picks);
  }
  assert.equal(planLink(NONE), "#changes");
  for (const plain of ["", "#changes", "#method"]) assert.equal(isPlanHash(plain), false);
  // The first version of the page had 14 single changes. These four are still here.
  assert.deepEqual(readPlan("#change=E2.1"), plan("", "E2.1"));
  assert.deepEqual(readPlan("#change=E3.1"), plan("", "E3.1"));
  assert.deepEqual(readPlan("#change=A1"), plan("", "", "A1"));
  assert.deepEqual(readPlan("#change=B7.5"), plan("", "", "B7.5"));
  for (const gone of ["E1.1", "E1.4", "E1.10", "E2.2", "C1.2", "C1.4", "B7.2", "B3.8", "A3", "A6"]) assert.equal(readPlan(`#change=${gone}`), null, gone);
  for (const bad of ["#rate=5", "#rate=", "#rate=1&rate=2", "#cap=A1", "#nope=1", "#rate=1=2", "#rate=1&", "#=", "#toString=1", "#cap=<b>"]) assert.equal(readPlan(bad), null, bad);
});

test("every number written into the page matches the data, or is on a short list", () => {
  const marked = [...html.matchAll(/data-fact="([\w.]+)">([^<]+)</g)];
  assert.ok(marked.length >= 8);
  for (const [, path, shown] of marked) assert.equal(shown, String(path.split(".").reduce((o, k) => o[k], data.facts)), path);
  const { trustees, cbo, cboRemoveCap } = data.facts;
  assert.equal(cboRemoveCap.retirementRunsOut - cbo.retirementRunsOut, 6);
  assert.equal(workOut(model, plan("", "E2.1")).runsOutIn - trustees.retirementRunsOut, 12);
  const rest = html.slice(html.indexOf("<body>")).replace(/<(\w+)[^>]*data-fact="[^"]+">[^<]+<\/\1>/g, "").replace(/<[^>]+>/g, " ");
  // Years, $100, the 75 years, the rates and their split, CBO's 6 and our 12, and the test results for 7%, 1%, and 2010.
  const known = ["2010", "2025", "2026", "2032", "2036", "2100", "100", "75", "17.0", "10.6", "12.4", "6", "12", "7", "1"];
  assert.deepEqual([...new Set(rest.match(/\d[\d,.]*\d|\d/g))].filter((n) => !known.includes(n)), []);
});

test("every fact has a source, a year, and a retrieval date", () => {
  for (const s of [...Object.values(data.sources), ...Object.values(data.facts).map((f) => f.source)]) {
    assert.match(s.url, /^https:\/\/www\.(ssa|cbo)\.gov\//);
    assert.match(s.year, /2026/);
    assert.equal(s.retrieved, "2026-12-29");
  }
});

test("the wording stays neutral, about one fund, and nothing is picked at the start", () => {
  const words = [html, script, read("site/social-security-words.js"), JSON.stringify(data)].join(" ");
  assert.doesNotMatch(words, /\b(bankrupt|broke|collapse|gut|fair|unfair|best option|popular|recommended|entitlements|earned benefits)\b/i);
  assert.doesNotMatch(words, /[\u2013\u2014]/);
  assert.doesNotMatch(html, /2034|if combined/); // the date for both funds together
  assert.deepEqual(Object.values(NONE), ["", "", ""]);
});

test("every part of the page the script fills in exists, and every link within the page works", () => {
  const ids = new Set([...html.matchAll(/ id="([\w-]+)"/g)].map((m) => m[1]));
  const used = [...script.matchAll(/(?:\$|Chart)\("([\w-]+)"/g)].map((m) => m[1]);
  const linked = [...html.matchAll(/href="#([\w-]+)"|labelledby="([\w-]+)"/g)].map((m) => m[1] ?? m[2]);
  assert.ok(used.length > 15);
  for (const id of [...used, ...linked]) assert.ok(ids.has(id), id);
});

test("the pages link to each other, and the pages' engine files do not mention our notes", () => {
  for (const page of ["index.html", "how-it-works.html"]) {
    assert.ok(read(`site/${page}`).includes('href="social-security.html'));
    assert.ok(html.includes(`href="${page}`));
  }
  for (const file of ["trust-fund.js", "retirement-fund.js"]) assert.doesNotMatch(read(`engine/${file}`), /docs\//);
});
