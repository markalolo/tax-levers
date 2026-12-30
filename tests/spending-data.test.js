// The nine spending changes: data/spending.json against CBO's saved rows. The plan is in docs/spending.md.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readCsv } from "./ssa-tables.js";

const read = (path) => readFileSync(new URL(`../data/${path}`, import.meta.url), "utf8");
const data = JSON.parse(read("spending.json")), interest = JSON.parse(read("interest-inputs.json"));
const by = Object.fromEntries(data.changes.map((c) => [c.number, c]));
const years = Array.from({ length: 10 }, (_, i) => 2027 + i);
const counted = (c) => c.rows[c.use];
const sum = (row) => years.reduce((t, y) => t + (row.byYear[y] ?? 0), 0);

test("the nine changes, with every detail filled in", () => {
  assert.deepEqual(data.changes.map((c) => c.number), [1, 2, 3, 5, 7, 8, 9, 10, 11]);
  assert.equal(new Set(data.changes.map((c) => c.id)).size, 9);
  for (const c of data.changes) {
    assert.match(c.id, /^[a-z]+$/); // these words go in links, so they must not change
    assert.ok(data.groups.some((g) => g.id === c.group), c.id);
    for (const key of ["name", "cboName", "starts", "edition", "projections"]) assert.ok(c[key]?.length > 5, `${c.id} ${key}`);
    assert.match(c.url, /^https:\/\/www\.cbo\.gov\/(budget-options|publication)\/\d+$/);
    assert.match(c.retrieved, /^\d{4}-\d\d-\d\d$/);
    assert.ok(c.checkAgain.why);
    assert.deepEqual(Object.keys(c.rows), ["outlays", "revenues", "deficit"]);
    for (const y of years) assert.ok(Number.isFinite(counted(c).byYear[y]), `${c.id} ${y}`);
    // Where CBO prints a net number, that is the one we count.
    assert.equal(c.use, c.rows.deficit ? "deficit" : "outlays");
  }
});

test("the amounts in the plan are the ones in the file", () => {
  const plan = { 1: [-4.5, -64.7, -301.2], 2: [-3, -193, -664], 3: [-12, -101, -575], 5: [-75.7, -77, -643.2], 7: [-40, -68, -511],
    8: [-65.1, -433.7, -2201.9], 9: [40, 317.1, 1535.8], 10: [-29, -293, -1751], 11: [189, 224, 2439] };
  for (const [n, [first, last, total]] of Object.entries(plan)) {
    const row = counted(by[n]);
    assert.deepEqual([row.byYear[2028], row.byYear[2036], row.tenYear ?? sum(row)].map((v) => Math.round(v * 10) / 10), [first, last, total], n);
  }
});

test("yearly numbers add to CBO's printed totals within rounding", () => {
  for (const c of data.changes) for (const [name, row] of Object.entries(c.rows)) {
    if (!row) continue;
    if (row.tenYear === null) { assert.equal(Math.round(sum(row) / 100) / 10, row.tenYearInTrillions, c.id); continue; }
    const step = Object.values(row.byYear).every((v) => Number.isInteger(v ?? 0)) ? 1 : 0.1;
    const room = (step / 2) * (1 + years.filter((y) => row.byYear[y] !== 0).length);
    assert.ok(Math.abs(sum(row) - row.tenYear) <= room + 1e-9, `${c.id} ${name}`);
  }
});

test("the file holds the saved rows and nothing else", () => {
  const raw = readCsv(read("raw/cbo/spending-options-2026-12.csv").replace(/"([\d,-]+)"/g, (_, n) => n.replace(/,/g, "")));
  const lines = { 1: ["Total", "Change in revenues", "Decrease (-) in the deficit"], 2: ["Set Social Security benefits to 125 percent of the federal poverty guidelines"],
    3: ["Change in mandatory outlays"], 5: ["Change in mandatory outlays", "Change in revenues", "Decrease (-) in the deficit"], 7: ["Change in mandatory outlays"], 10: ["Outlays"] };
  for (const [n, names] of Object.entries(lines)) names.forEach((name, i) => {
    const row = by[n].rows[["outlays", "revenues", "deficit"][i]], printed = raw.find((r) => by[n].url.endsWith(r.page) && r.row === name);
    for (const y of years) assert.equal(row.byYear[y], printed[y] === "*" ? null : Number(printed[y]), `${n} ${name} ${y}`);
  });
  for (const n of [2, 3, 7, 8, 9, 10, 11]) assert.equal(by[n].rows.revenues, null); // CBO lists none
  for (const [n, id] of [[8, "freeze"], [9, "gdp_growth"]]) {
    for (const y of years) assert.equal(by[n].rows.deficit.byYear[y], interest.scenarios[id].changeInPrimaryDeficit[y]);
    assert.equal(by[n].rows.outlays, null);
  }
});

test("very small amounts stay blank and are named", () => {
  const { revenues } = by[1].rows;
  assert.deepEqual([revenues.byYear[2028], revenues.byYear[2029], revenues.tooSmallToPrint], [null, null, ["2028", "2029"]]);
});

test("the notes that must be there, in words fit for the site", () => {
  assert.match(by[7].note.text, /December 28, 2026/);
  assert.match(by[11].note.text, /request, not a law/);
  assert.equal(by[11].checkAgain.date, "2027-03-19");
  assert.equal(data.range, null);
  assert.doesNotMatch(JSON.stringify(data), /[\u2013\u2014]|\bMark\b|docs\/|\b(fair|unfair)\b/i);
});
