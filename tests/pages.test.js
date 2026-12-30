// Some results are written into the pages by hand. These tests rerun the math and check the words still match.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VERSION_E, estimateCap } from "../engine/cap.js";
import { scaleCap } from "../engine/cap-cbo.js";
import { fitCurves } from "../engine/brackets.js";
import { estimateCorporate } from "../engine/corporate.js";
import { scaleCbo } from "../engine/corporate-cbo.js";
import { estimatePayroll } from "../engine/payroll.js";
import { payrollBaselineFor } from "../engine/plan.js";
import { exact, percent } from "../site/format.js";
import { shiftRates, todayBrackets } from "../site/state.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const load = (name) => JSON.parse(read(`data/${name}`));
const home = read("site/index.html"), app = read("site/app.js"), how = read("site/how-it-works.html");
const baselines = load("payroll-baselines.json").editions, corporate = load("cbo-tests-corporate.json"), cap = load("cbo-tests-cap.json");
const cells = (id) => [...new RegExp(`<tbody id="${id}">(.*?)</tbody>`, "s").exec(how)[1].matchAll(/<td>(.*?)<\/td>/g)].map((m) => m[1]);
const both = (ours, theirs) => `${exact(ours)} (${percent(ours / theirs - 1)})`;

test("the failed corporate test is written as it came out", () => {
  const inputs = load("corporate-inputs.json");
  assert.deepEqual(cells("corporate-fail"), corporate.editions.filter((e) => e.role === "test").flatMap((e) => {
    const ours = estimateCorporate(inputs.receipts[e.edition.slice(-4)].values, e.newRate / 100, inputs).tenYear;
    return [exact(ours), exact(e.tenYear), percent(ours / e.tenYear - 1)];
  }));
});

test("the failed cap tests are written as they came out", () => {
  const { tests } = load("cap-inputs.json");
  const expected = ["December 2026", "December 2020", "December 2018"].flatMap((edition) => {
    const inputs = tests[Object.keys(tests).find((name) => name.startsWith(edition))];
    const base = baselines[edition === "December 2026" ? "Current" : edition];
    const { tenYear } = cap.editions.find((e) => e.edition === edition).rows.find((r) => r.role === "test");
    return [exact(tenYear), both(estimateCap(base, inputs).tenYear, tenYear), both(estimateCap(base, inputs, VERSION_E).tenYear, tenYear)];
  });
  assert.deepEqual(cells("cap-fail"), expected);
});

test("what the pages say about the Social Security tests is true", () => {
  const misses = (options) => load("cbo-tests-payroll.json").editions.filter((e) => e.role === "test")
    .flatMap((e) => e.rows.map((row) => (estimatePayroll(baselines[e.edition], row.points, options).tenYear / row.tenYear - 1) * 100));
  const first = misses({ selfEmployment: false, healthResponse: 0 }), second = misses({});
  assert.equal(`${Math.min(...first).toFixed(1)} to ${Math.max(...first).toFixed(1)}`, "3.6 to 7.1");
  assert.equal(Math.max(...second.map(Math.abs)).toFixed(1), "2.4");
  for (const page of [home, how]) assert.ok(page.includes("3.6 to 7.1 percent") && page.includes("within 2.4 percent"));
});

test("the numbers in the corporate and cap sections match the data", () => {
  const now = corporate.editions[0], [plain, withBenefits] = cap.editions[0].rows;
  assert.ok(how.includes(`${exact(now.tenYear)} billion dollars over 10 years`) && how.includes(`half, or ${exact(scaleCbo(now, 22).tenYear)} billion`));
  assert.ok(how.includes(`CBO’s own number: ${exact(plain.tenYear)} billion over 10 years`) && how.includes(`${exact(withBenefits.tenYear)} billion after paying for them`));
  assert.equal((corporate.largerChange.tenYear / 7).toFixed(0), "126");
  assert.equal(corporate.editions[1].tenYear.toFixed(0), "136");
  assert.ok(how.includes("about 126 billion a point") && how.includes("about 136 billion"));
  assert.ok(how.includes(`$${exact(load("households-2027.json").socialSecurityCap).slice(0, -2)}`));
});

test("what the pages say about the cap check is true", () => {
  const changes = load("social-security-page.json"), ours = scaleCap(cap.editions[0], changes, "E2.5").tax.byYear;
  const theirs = cap.editions.find((e) => e.edition === "December 2024").rows.find((r) => r.name === "Tax earnings over $250,000");
  const sum = (row) => [2028, 2029, 2030, 2031, 2032, 2033, 2034].reduce((t, y) => t + row[y], 0), miss = (sum(ours) / sum(theirs) - 1) * 100;
  assert.equal(miss.toFixed(1), "12.0");
  assert.ok(how.includes("came out 12.0 percent higher, so it is close, not a pass"));
  assert.ok(home.includes("ours is 12 percent higher") && app.includes("Ours is 12 percent higher"));
  assert.equal(Math.round(100 / 12.4), 8); // "about 8 percent" for 1 point
  assert.ok(how.includes("or about 8 percent"));
});

test("the example of the two taxes together is right", () => {
  const inputs = load("inputs.json"), starts = load("households-2027.json").bracketStarts.single, today = todayBrackets(starts), fit = fitCurves(inputs);
  const run = (brackets) => estimatePayroll(payrollBaselineFor(inputs, fit, baselines.Current, starts, brackets), 1).tenYear;
  assert.ok(how.includes(`raises about ${exact(run(shiftRates(today, 2))).split(".")[0]} billion over 10 years instead of ${exact(run(today)).split(".")[0]}`));
});

test("the math that failed its tests is not on the site", () => {
  for (const file of ["site/app.js", "site/how.js", "site/state.js", "site/overview.js", "site/balance.js", "engine/plan.js", "engine/cap-cbo.js"]) assert.doesNotMatch(read(file), /\/cap\.js|\/corporate\.js/);
});
