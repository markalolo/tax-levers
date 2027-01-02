// Spending since 1940: the data against the saved tables, and the words and table on the page against the data.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GROUPS, VIEWS, bands, percentOf, roundTop } from "../site/spending-history.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const csv = (path) => { const [head, ...rows] = read(path).trim().split(/\r?\n/).map((l) => l.split(",")); return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]]))); };
const { years, firstListed } = JSON.parse(read("data/spending-history.json")), html = read("site/research/spending-history.html");
const sum = (o) => Object.values(o).reduce((t, v) => t + v, 0);

test("every year from 1940 to 2026 is there, and its groups add up to the total", () => {
  assert.deepEqual(Object.keys(years).map(Number), Array.from({ length: 87 }, (_, i) => 1940 + i));
  for (const [y, r] of Object.entries(years)) {
    assert.deepEqual(Object.keys(r.share).sort(), GROUPS.map(([id]) => id).sort());
    assert.ok(Math.abs(sum(r.billions) - r.totalBillions) < 0.01 && Math.abs(sum(r.share) - r.totalShare) < 0.001, y);
    for (const [id, v] of Object.entries(r.share)) assert.equal(v === null, Number(y) < (firstListed[id] ?? 1940), `${id} ${y}`);
  }
});

test("the shares match the percents OMB prints", () => {
  for (const r of csv("data/raw/omb/printed-shares-of-gdp-fy2027.csv").filter((r) => r.year !== "TQ")) {
    const ours = years[r.year];
    for (const [a, b] of [[ours.share.military, r.defense], [ours.share.interest, r.net_interest], [ours.totalShare, r.total]]) assert.ok(Math.abs(a - b) <= 0.0501, `${r.year}: ${a} ${b}`);
  }
});

test("the amounts are the saved ones", () => {
  const columns = { military: "defense", socialSecurity: "social_security", medicare: "medicare", medicaid: "medicaid", interest: "net_interest", veterans: "veterans", food: "food_total" };
  for (const r of csv("data/raw/omb/historical-tables-fy2027.csv").filter((r) => /^\d+$/.test(r.year))) for (const [id, c] of Object.entries(columns)) {
    assert.equal(years[r.year].billions[id], r[c].startsWith("..") ? null : Number(r[c]) / 1000, `${id} ${r.year}`);
  }
});

test("the table on the page matches the data", () => {
  const rows = [...html.matchAll(/<tr><th scope="row">(\d{4})<\/th>(.*?)<\/tr>/g)];
  assert.equal(rows.length, 11);
  for (const [, y, cells] of rows) {
    const show = (v) => (v === null ? "-" : percentOf(v).replace("%", ""));
    assert.deepEqual([...cells.matchAll(/<td>(.*?)<\/td>/g)].map((m) => m[1]), [...GROUPS.map(([id]) => show(years[y].share[id])), show(years[y].totalShare)], y);
  }
  assert.deepEqual([...html.matchAll(/<th scope="col">(.*?)<\/th>/g)].map((m) => m[1]), ["Year", ...GROUPS.map(([, name]) => name), "Total"]);
});

test("the words on the page and the overview are true of the data", () => {
  const s = (y, id) => years[y].share[id], three = (y) => (s(y, "socialSecurity") + (s(y, "medicare") ?? 0) + (s(y, "medicaid") ?? 0)).toFixed(1), all = Object.keys(years);
  assert.deepEqual([s(1953, "military").toFixed(1), s(2026, "military").toFixed(1), three(1953), three(2026)], ["13.8", "3.0", "0.7", "10.7"]);
  assert.equal(all.reduce((a, b) => (s(b, "interest") > s(a, "interest") ? b : a)), "2026");
  assert.equal(s(2026, "interest").toFixed(1), "3.3");
  for (const y of [2024, 2025, 2026]) assert.ok(s(y, "interest") > s(y, "military"), y);
  const byTotal = [...all].sort((a, b) => years[b].totalShare - years[a].totalShare);
  assert.equal(byTotal[0], "1944");
  assert.equal(byTotal.find((y) => y > 1946), "2020");
  assert.deepEqual([1944, 2020, 2026].map((y) => years[y].totalShare.toFixed(1)), ["42.7", "30.5", "22.9"]);
  assert.ok(s(1944, "veterans") < 0);
  const home = JSON.parse(read("data/budget.json")).actuals.years[2026], ours = years[2026];
  assert.deepEqual([ours.billions.military, home.moneyOut.defense, ours.totalBillions, home.totalOut].map(Math.round), [965, 917, 7396, 7396]);
  assert.deepEqual([ours.billions.interest, home.moneyOut.interest].map((v) => (v / 1000).toFixed(2)), ["1.05", "1.14"]);
});

test("the COVID-19 note matches OMB's rows and the chart", () => {
  const rows = Object.fromEntries(csv("data/raw/omb/pandemic-rows-fy2027.csv").map((r) => [r.row, Math.round((Number(r[2020]) + Number(r[2021])) / 1000)]));
  assert.deepEqual(rows, { "Unemployment Assistance": 860, "U.S. Coronavirus payments and credits": 855 });
  for (const n of ["were 860 billion", "were 855 billion"]) assert.ok(html.includes(n), n);
  const rise = (id, y) => years[y].share[id] - years[2019].share[id], total = (y) => years[y].totalShare - years[2019].totalShare;
  for (const y of [2020, 2021, 2022]) assert.ok(rise("everythingElse", y) > total(y) / 2, y);
});

test("the charts hold every number they draw", () => {
  for (const { from, top } of Object.values(VIEWS)) {
    const last = bands(years, from).at(-1);
    assert.ok(Math.max(...last.high) < top);
    assert.ok(bands(years, from).every(({ low, high }) => low.every((v, i) => high[i] >= v)));
  }
  for (const [id] of GROUPS) assert.ok(roundTop(Math.max(...Object.values(years).map((r) => r.share[id] ?? 0))), id);
  assert.deepEqual([percentOf(null), percentOf(-0.0589), percentOf(0.0285), percentOf(0.996), percentOf(37.02)], ["not listed", "−0.06%", "0.03%", "1.0%", "37.0%"]);
});
