// The Social Security page: every number is checked against the saved official tables.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RUNS, SUMMARY_HEADER, number, readChange, readCsv } from "./ssa-tables.js";
import { allChanges, codeFromHash, codeLink, describe, findChange, isChangeHash, levelIn, shareClosed } from "../site/social-security-words.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const data = JSON.parse(read("data/social-security-page.json")), html = read("site/social-security.html");
const raw = (name) => read(`data/raw/ssa/${name}`);
const law = JSON.parse(read("data/social-security-inputs.json"));
const summary = readCsv(raw("provisions/summary.csv"), SUMMARY_HEADER), changes = allChanges(data);
const years = Array.from({ length: 75 }, (_, i) => 2026 + i);

test("all 14 changes are there once, in five groups", () => {
  assert.deepEqual(changes.map((c) => c.code).sort(), Object.values(RUNS).sort());
  assert.equal(data.groups.length, 5);
});

test("each change matches its raw table, every year", () => {
  for (const [run, code] of Object.entries(RUNS)) {
    const c = findChange(data, code), text = raw(`provisions/run${run}.csv`), table = readCsv(text), s = summary.find((r) => r.run === run);
    const { levels } = readChange(text, law);
    years.forEach((year, i) => {
      assert.equal(c.moneyIn[i], number(table[i].income_rate), `${code} ${year}`);
      assert.equal(c.moneyOut[i], number(table[i].cost_rate), `${code} ${year}`);
      assert.equal(c.balance[i], number(table[i].balance), `${code} ${year}`);
      assert.equal(levelIn(data, c, year), levels[year] ?? null, `${code} ${year}`);
    });
    assert.equal(c.gap2100, number(table[74].balance));
    assert.equal(c.effect75, number(s.change_actuarial_balance));
    assert.equal(String(c.runsOutIn ?? "N/A"), s.runs_out);
    assert.ok(c.url.endsWith(`table_run${run}.html`));
    assert.ok(raw("provisions/descriptions.csv").includes(c.official));
    // The shortfall under today's law, worked back from each table.
    assert.ok(Math.abs(number(s.change_actuarial_balance) - number(s.actuarial_balance) - data.today.shortfall75) < 0.0151);
  }
});

test("today's law matches the raw tables", () => {
  const rates = readCsv(raw("lr4b1-2026-intermediate.csv"));
  years.forEach((year, i) => {
    assert.equal(number(rates[i].year), year);
    assert.equal(data.today.moneyIn[i], number(rates[i].oasdi_income_rate));
    assert.equal(data.today.moneyOut[i], number(rates[i].oasdi_cost_rate));
    assert.equal(data.today.balance[i], number(rates[i].oasdi_balance));
  });
  assert.equal(data.today.gap2100, number(rates[74].oasdi_balance));
  const dollars = readCsv(raw("lr6g2-2026-intermediate.csv")).map((r) => ({ year: number(r.year), in: number(r.non_interest_income), interest: number(r.interest_income), out: number(r.cost), left: number(r.reserves_end_of_year) }));
  assert.deepEqual(data.today.dollars, dollars);
  assert.equal(data.today.runsOutIn, 2034);
});

test("the fund levels we work out for today's law match an official table", () => {
  // B3.8 changes nothing before 2034, so its levels through January 2034 are today's.
  const sameAsToday = findChange(data, "B3.8").januaryLevel;
  assert.equal(data.today.januaryLevel.length, 9);
  assert.deepEqual(data.today.januaryLevel.map(Math.round), sameAsToday);
});

test("the shares of the gap closed match the ones the actuaries print", () => {
  // Read on the actuaries' summary pages, December 29, 2026. See docs/social-security-balance.md.
  const printed = { "E1.10": 20, "E1.4": 33, "E1.1": 101, "E3.1": 19, "E2.2": 45, "E2.1": 58, "C1.2": 13, "C1.4": 32, "B7.2": 15, "B3.8": 25, "B7.5": -19, A3: 15, A1: 46, A6: -7 };
  assert.deepEqual(Object.fromEntries(changes.map((c) => [c.code, shareClosed(data, c)])), printed);
});

test("numbers in our short names are in the official descriptions", () => {
  for (const c of changes) for (const n of c.name.match(/\d+(\.\d+)?/g) ?? []) assert.ok(c.official.includes(n), `${c.code}: ${n}`);
});

test("the words about each result are true", () => {
  for (const c of changes) {
    const w = describe(data, c), year = c.runsOutIn;
    assert.equal(w.headline.startsWith("Still 2034"), year === 2034, c.code);
    if (year === 2034) assert.ok(w.why.includes(c.slow), c.code);
    if (year && year !== 2034) assert.ok(w.headline.includes(`in ${year}, not 2034`), c.code);
    if (!year) assert.match(w.headline, /do not run out through 2100/);
    if (w.now !== null) assert.ok(w.more.includes(`${w.now}% of a year’s cost`), c.code);
    assert.ok(w.more.includes(`${Math.abs(shareClosed(data, c))}%`), c.code);
  }
  assert.match(describe(data, findChange(data, "B7.5")).more, /already run out.*19% larger/);
  assert.match(describe(data, findChange(data, "B7.5")).why, /2 years sooner/);
  assert.match(describe(data, findChange(data, "A6")).more, /less full than/);
  assert.match(describe(data, findChange(data, "B3.8")).more, /about as full as/);
  assert.match(describe(data, findChange(data, "E1.10")).why, /1 year later/);
  assert.match(describe(data, null).headline, /Today’s law.*2034/);
});

test("where the run-out year stays the same, more of the effect does come later", () => {
  const effect = (c, year) => Math.abs(c.balance[year - 2026] - data.today.balance[year - 2026]);
  const same = changes.filter((c) => c.slow);
  assert.equal(same.length, 7);
  for (const c of same) assert.ok(effect(c, 2034) < 0.3 && effect(c, 2100) > 1.5 * effect(c, 2034), `${c.code} ${effect(c, 2034)} ${effect(c, 2100)}`);
});

test("every number written into the page matches the data, or is on a short list", () => {
  const marked = [...html.matchAll(/data-(fact|today)="([\w.]+)">([^<]+)</g)];
  assert.ok(marked.length > 25);
  for (const [, kind, path, shown] of marked) {
    const value = path.split(".").reduce((o, k) => o[k], kind === "fact" ? data.facts : data.today);
    assert.equal(shown, String(value), path);
  }
  const removal = data.facts.cboChanges.find((c) => c.name.startsWith("Remove the cap, without"));
  assert.ok(html.includes(`id="cap-ssa">${findChange(data, "E2.1").effect75}<`) && html.includes(`id="cap-cbo">${removal.effect75.toFixed(1)}<`));
  const rest = html.slice(html.indexOf("<body>")).replace(/<(\w+)[^>]*data-(?:fact|today)="[^"]+">[^<]+<\/\1>/g, "").replace(/<span id="cap-\w+">[^<]+<\/span>/g, "").replace(/<[^>]+>/g, " ");
  // Years, the 75 years, the 14 changes, the $100 in the chart, 100% full, and the Trustees' 5,000 simulations and 95 percent.
  const known = ["2026", "2033", "2036", "2100", "75", "14", "100", "5,000", "95"];
  assert.deepEqual([...new Set(rest.match(/\d[\d,.]*\d|\d/g))].filter((n) => !known.includes(n)), []);
});

test("every fact has a source, a year, and a retrieval date", () => {
  const sources = [...Object.values(data.sources), data.facts.trustees.source, data.facts.range.source, data.facts.cbo.source, ...data.facts.cboChanges.map((c) => c.source)];
  for (const s of sources) {
    assert.match(s.url, /^https:\/\/www\.(ssa|cbo)\.gov\//);
    assert.match(s.year, /2026/);
    assert.equal(s.retrieved, "2026-12-29");
  }
});

test("links to a change open that change, and nothing else", () => {
  for (const c of changes) {
    assert.ok(isChangeHash(codeLink(c.code)));
    assert.equal(findChange(data, codeFromHash(codeLink(c.code))), c);
  }
  assert.equal(findChange(data, codeFromHash("#change=nope")), null);
  assert.equal(isChangeHash("#changes"), false);
});

test("the wording stays neutral, and nothing is picked at the start", () => {
  const words = [html, read("site/social-security.js"), read("site/social-security-words.js"), JSON.stringify(data)].join(" ");
  assert.doesNotMatch(words, /\b(bankrupt|broke|collapse|gut|fair|unfair|best option|popular|recommended|entitlements|earned benefits)\b/i);
  assert.doesNotMatch(words, /[\u2013\u2014]/);
  assert.doesNotMatch(read("site/social-security.js"), /engine\//); // official numbers only
});

test("every part of the page the script fills in exists, and every link within the page works", () => {
  const ids = new Set([...html.matchAll(/ id="([\w-]+)"/g)].map((m) => m[1]));
  const used = [...read("site/social-security.js").matchAll(/(?:\$|Chart)\("([\w-]+)"/g)].map((m) => m[1]);
  const linked = [...html.matchAll(/href="#([\w-]+)"|labelledby="([\w-]+)"/g)].map((m) => m[1] ?? m[2]);
  assert.ok(used.length > 15);
  for (const id of [...used, ...linked]) assert.ok(ids.has(id), id);
});

test("the pages link to each other", () => {
  for (const page of ["index.html", "how-it-works.html"]) {
    assert.ok(read(`site/${page}`).includes('href="social-security.html'));
    assert.ok(html.includes(`href="${page}`));
  }
});
