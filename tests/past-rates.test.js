// The three historical examples on the home page, against data/past-rates.json. The method is in docs/historical-examples.md.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkBrackets } from "../engine/brackets.js";
import { MAX_BRACKETS, WARN_ABOVE, confidence, planFromHash } from "../site/state.js";
import { open } from "./stand-in.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const load = (name) => JSON.parse(read(`data/${name}`));
const { prices, years } = load("past-rates.json"), starts = load("households-2027.json").bracketStarts.single, cbo = load("cbo-tests.json");
const pairs = (brackets) => brackets.map((b) => [b.rate, b.start]);
const taxOn = (brackets, income) => brackets.reduce((t, b, i) => t + (Math.max(0, Math.min(income, brackets[i + 1]?.start ?? Infinity) - b.start) * b.rate) / 100, 0);
const near = (a, b, words) => assert.ok(Math.abs(a - b) < 1e-6, `${words}: ${a} and ${b}`);

test("the stored schedules are the ones in the IRS instructions", () => {
  assert.deepEqual(pairs(years[1988].original), [[15, 0], [28, 17850], [33, 43150], [28, 89560]]);
  assert.deepEqual(pairs(years[1995].original), [[15, 0], [28, 23350], [31, 56550], [36, 117950], [39.6, 256500]]);
  assert.equal(years[1975].original.length, 25);
  // Form 4726 gives this tax for a single filer.
  near(taxOn(years[1975].original, 38000), 13290, "1975");
  near(taxOn(years[1975].original, 100000), 53090, "1975, top bracket");
  for (const { source } of Object.values(years)) assert.ok(source.url.startsWith("https://www.irs.gov/") && source.year && source.retrieved);
});

test("the simplified 1975 schedule has 15 brackets and the same tax wherever one starts", () => {
  const { original, simplified } = years[1975];
  assert.equal(simplified.length, MAX_BRACKETS);
  assert.deepEqual([simplified[0], simplified.at(-1)], [{ rate: 14, start: 0 }, { rate: 70, start: 100000 }]);
  for (const { start } of simplified) near(taxOn(simplified, start), taxOn(original, start), String(start));
  // The doc gives the largest difference in between.
  const gaps = Array.from({ length: 2001 }, (_, i) => Math.abs(taxOn(simplified, i * 50) - taxOn(original, i * 50)));
  near(Math.max(...gaps), 150, "largest gap");
  assert.equal(gaps.indexOf(Math.max(...gaps)) * 50, 44000);
  for (const year of [1988, 1995]) assert.deepEqual(years[year].simplified, years[year].original);
});

test("the 2027 starts are the old ones times prices", () => {
  const { averages, changes, level2027 } = prices;
  assert.equal(level2027.value, Math.round(averages[2025].value * (1 + changes[2026] / 100) * (1 + changes[2027] / 100) * 1000) / 1000);
  assert.equal(level2027.kind, "projection");
  for (const [year, y] of Object.entries(years)) {
    assert.deepEqual(y.in2027, y.simplified.map((b) => ({ rate: b.rate, start: Math.round((b.start * level2027.value) / averages[year].value) })), year);
    checkBrackets(y.in2027);
    assert.ok(y.in2027.at(-1).start < WARN_ABOVE);
  }
});

test("each button sets the stored brackets, works as a link, and says we could not check it", async () => {
  const home = await open("index.html");
  assert.deepEqual([...home.get("past-examples").innerHTML.matchAll(/<button[^>]*>([^<]+)</g)].map((m) => m[1]), ["1975 rates, simplified", "1988 rates", "1995 rates"]);
  assert.equal(home.get("examples").children.length, 5);
  for (const [i, { in2027 }] of Object.values(years).entries()) {
    home.act("past-examples", "click", { dataset: { i: String(i) } });
    assert.deepEqual(home.get("past-examples").children.map((b) => b.getAttribute("aria-pressed")), [0, 1, 2].map((n) => String(n === i)));
    assert.ok(home.get("examples").children.every((b) => b.getAttribute("aria-pressed") === "false"));
    assert.deepEqual(planFromHash(home.place.hash, starts).brackets, in2027);
    assert.equal(confidence(in2027, starts, cbo.rows).level, "noEstimate");
    assert.match(home.text("verdict"), /^No CBO estimate for this\. We have no official estimate for this change\./);
    assert.match(home.text("sure"), /Other changes have not been checked\..*This is a big change to the lower brackets\./);
    // Only the 1975 rates are at or above today's at every income.
    assert.equal(/Part of this change lowers an income tax rate/.test(home.text("sure")), i !== 0);
    assert.equal(home.get("examples-box").open, true);
  }
});

test("the page says what the old rates leave out", () => {
  const page = read("site/index.html").replace(/<[^>]+>/g, "");
  for (const words of ["These use only the old rates, in 2027 dollars, on today’s income, deductions, and credits.", "simplified version", "had 25 brackets", "wages were taxed at no more than 50%", "cannot match 1975 exactly",
    "A 5% surtax", "where it ends here is approximate", "couples’ amounts are approximate", "Consumer Price Index", "are a projection", "chained index. It would give somewhat lower amounts"]) assert.ok(page.includes(words), words);
});
