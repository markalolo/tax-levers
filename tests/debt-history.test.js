// The debt since 1940: the data against the saved tables, and the words and tables on the page against the data.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BORROWED, PERIOD_WORDS, VIEWS, pointsOf, splitWords, sumRows } from "../site/debt-history.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const csv = (path) => { const [head, ...rows] = read(path).trim().split(/\r?\n/).map((l) => l.split(",")); return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]]))); };
const { years, periods, whole } = JSON.parse(read("data/debt-history.json")), html = read("site/research/debt-history.html"), overview = read("site/research/index.html");
const all = Object.keys(years).map(Number), close = (a, b, by, name) => assert.ok(Math.abs(a - b) <= by, `${name}: ${a} ${b}`);
const tables = [...html.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].map(([, body]) => [...body.matchAll(/<tr><th scope="row">(.*?)<\/th>(.*?)<\/tr>/g)].map(([, name, cells]) => [name, ...[...cells.matchAll(/<td>(.*?)<\/td>/g)].map((m) => m[1])]));
const whole0 = (n) => Math.round(n).toLocaleString("en-US");

test("every year from 1940 to 2026 is there, and matches the saved tables", () => {
  assert.deepEqual(all, Array.from({ length: 87 }, (_, i) => 1940 + i));
  const saved = csv("data/raw/omb/debt-history-fy2027.csv").filter((r) => r.year !== "TQ");
  assert.equal(saved.length, 86);
  for (const r of saved) assert.deepEqual([years[r.year].in, years[r.year].out, years[r.year].deficit, years[r.year].debt, years[r.year].gross].map((v) => Math.round(v * 1000)), [r.receipts, r.outlays, -r.surplus, r.public, r.gross].map(Number), r.year);
});

test("the shares match the percents OMB prints", () => {
  for (const r of csv("data/raw/omb/printed-debt-shares-fy2027.csv").filter((r) => r.year !== "TQ")) {
    const y = years[r.year];
    for (const [v, printed] of [[y.in, r.receipts], [y.out, r.outlays], [-y.deficit, r.surplus], [y.debt, r.public], [y.gross, r.gross]]) close((v / y.gdp) * 100, Number(printed), 0.0501, r.year);
  }
});

test("2026 is the same as the home page", () => {
  const home = JSON.parse(read("data/budget.json")).actuals.years[2026], y = years[2026];
  assert.deepEqual([y.in, y.out, y.deficit, y.debt], [home.totalIn, home.totalOut, home.deficit, home.debt]);
  assert.match(splitWords(2026, y), /\$731<\/b> and borrowed <b>\$269/);
});

test("the debt each year starts with, the deficit, and other borrowing add up to the debt", () => {
  for (const y of all.slice(1)) {
    const r = years[y];
    close(r.before + r.deficit + r.other, r.debt, 0.001, y);
    if (y !== 1977 && y !== 2026) assert.equal(r.before, years[y - 1].debt, String(y));
  }
  assert.deepEqual(sumRows(years[1940]), []);
  assert.equal(sumRows(years[2000])[1][0], "The surplus");
  close(years[1940].debt + whole.deficit + whole.other + whole.source, years[2026].debt, 0.01, "all years");
});

test("the tables on the page match the data", () => {
  const [grew, moved, decades] = tables, inT = (v) => (v / 1000).toFixed(2);
  assert.deepEqual(grew.map((r) => r[1]), [inT(years[1940].debt), ...[whole.deficit, whole.other, whole.source].map((v) => `+${inT(v)}`), inT(years[2026].debt)]);
  assert.deepEqual(moved, periods.map((p) => [`${p.from} to ${p.to}`, years[p.from].debtShare.toFixed(1), pointsOf(p.deficitPoints), pointsOf(p.otherPoints), pointsOf(p.growthPoints), years[p.to].debtShare.toFixed(1)]));
  assert.deepEqual(Object.keys(PERIOD_WORDS).map(Number), periods.map((p) => p.from));
  for (const p of periods) close(p.deficitPoints + p.otherPoints + p.growthPoints, years[p.to].debtShare - years[p.from].debtShare, 0.01, p.from);
  assert.equal(decades.length, 9);
  for (const [name, per, surpluses, deficits, debt, share] of decades) {
    const [from, to] = name.split(" to ").map(Number), ys = all.filter((y) => y >= from && y <= to), sum = (k) => ys.reduce((t, y) => t + years[y][k], 0);
    assert.deepEqual([per, surpluses, deficits, debt, share], [`$${Math.round((sum("deficit") / sum("out")) * 1000)}`, String(ys.filter((y) => years[y].deficit < 0).length), whole0(sum("deficit")), whole0(years[to].debt), years[to].debtShare.toFixed(1)], name);
  }
});

test("the words on the page and the overview are true of the data", () => {
  const surplus = all.filter((y) => years[y].deficit < 0), most = (list, k) => list.reduce((a, b) => (years[b][k] > years[a][k] ? b : a)), per = (y) => Math.round(years[y].borrowedPerThousand);
  assert.equal(surplus.length, 12);
  assert.deepEqual(surplus.filter((y) => y > 1990), [1998, 1999, 2000, 2001]);
  assert.equal(all.length - surplus.length, 75);
  assert.deepEqual([most(all, "borrowedPerThousand"), per(1943), most(all.filter((y) => y > 1945), "borrowedPerThousand"), per(2020), per(2026)], [1943, 694, 2020, 475, 269]);
  assert.deepEqual([most(all, "debtShare"), years[1946].debtShare.toFixed(1), years[1974].debtShare.toFixed(1), years[2026].debtShare.toFixed(1)], [1946, "106.1", "23.2", "100.5"]);
  assert.deepEqual([1940, 1946, 1974].map((y) => Math.round(years[y].debt)), [43, 242, 344]);
  assert.equal(Math.round((whole.deficit / (years[2026].debt - years[1940].debt)) * 100), 91);
  assert.deepEqual([years[2025].gross, years[2025].debt, years[2026].debt].map((v) => (v / 1000).toFixed(2)), ["37.37", "30.17", "32.43"]);
  assert.equal(Math.round(years[2026].before - years[2025].debt), 111);
  for (const n of ["75 of the last 87 years", "$269 of every $1,000", "$32.43 trillion", "100.5 percent of GDP", "106.1 percent"]) for (const page of [html, overview]) assert.ok(page.includes(n), n);
});

test("the charts hold every number they draw", () => {
  for (const { of, top } of Object.values(VIEWS)) assert.ok(all.every((y) => of(years[y]) >= 0 && of(years[y]) < top));
  assert.ok(all.every((y) => years[y].borrowedPerThousand < BORROWED.top && years[y].borrowedPerThousand > BORROWED.bottom));
});
