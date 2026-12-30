// The link format all the pages share. The plan is in part 4 of docs/spending.md.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NO_CHANGE, SPENDING, TAX_YEAR, carryPlan, droppedWords, isPlanLink, readLink, writeLink } from "../site/link.js";
import { CAP_CHOICES } from "../engine/cap-cbo.js";
import { GROUPS, betweenWords, isPlanHash, readPlan } from "../site/social-security-words.js";
import { LEVERS, isSettingsHash, planFromHash, todayBrackets } from "../site/state.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8"), load = (name) => JSON.parse(read(`data/${name}`));
const law = load("households-2027.json"), spending = load("spending.json"), today = todayBrackets(law.bracketStarts.single);
const plan = (changes) => ({ ...NO_CHANGE, ...changes });
const full = plan({ brackets: [{ rate: 10, start: 0 }, { rate: 39.6, start: 1000000 }], payrollRate: 13.4, corporateRate: 23, spending: ["premiums", "freeze"], cap: "E2.1", benefits: "A1" });
const FULL = "#v2&tax=2027-ss_13.4-corp_23-10_0-39.6_1000000&spend=premiums.freeze&fund=cap_E2.1-benefits_A1";

test("the lists in the link code match the data", () => {
  assert.deepEqual(SPENDING, Object.fromEntries(spending.changes.map((c) => [c.id, c.group])));
  assert.equal(TAX_YEAR, law.taxYear);
  // Every rate and cap choice on the Social Security page can be counted on the home page.
  assert.equal(LEVERS.payrollRate.max, 16.4);
  assert.equal(LEVERS.payrollRate.max, Math.max(...GROUPS[0].choices.map((c) => Math.round((12.4 + Number(c.code)) * 10) / 10)));
  assert.deepEqual(GROUPS[1].choices.map((c) => c.code), Object.keys(CAP_CHOICES));
});

test("a whole plan goes into a link and comes back the same", () => {
  assert.equal(writeLink(full), FULL);
  assert.deepEqual(readLink(FULL), { plan: full, at: "", dropped: [] });
  assert.deepEqual(readLink(writeLink(full, "payroll")), { plan: full, at: "payroll", dropped: [] });
  for (const brackets of [null, today, [{ rate: 22, start: 0 }]])
    for (const payrollRate of [12.4, 13.9, 14.4, 15.4, 16.4])
      for (const corporateRate of [21, 22.5])
        for (const picked of [[], ["base"], ["raises", "medicaid", "veterans", "defenserequest"]])
          for (const cap of ["", ...GROUPS[1].choices.map((c) => c.code)])
            for (const benefits of ["", ...GROUPS[2].choices.map((c) => c.code)]) {
              const p = { brackets, payrollRate, corporateRate, spending: picked, cap, benefits }, link = writeLink(p, "tests");
              if (link === "#tests") { assert.deepEqual(p, NO_CHANGE); continue; }
              assert.match(link, /^#[\w.&=-]+$/);
              assert.deepEqual(readLink(link), { plan: p, at: "tests", dropped: [] });
            }
});

test("no change needs no plan in the link", () => {
  assert.equal(writeLink(NO_CHANGE), "");
  assert.equal(writeLink(NO_CHANGE, "method"), "#method");
  assert.deepEqual(readLink("#v2"), { plan: NO_CHANGE, at: "", dropped: [] });
});

test("each kind of link is known by one reader only, so old links still open", () => {
  const starts = law.bracketStarts.single;
  for (const old of ["#rates-0-0-0-0-0-20-20", "#brackets-2027-22_0", "#plan-2027-ss_13.4-corp_23"]) assert.ok(!isPlanLink(old) && isSettingsHash(old) && planFromHash(old, starts), old);
  for (const old of ["#rate=2&cap=E2.1", "#rate=4", "#change=E2.1", "#benefits=A1"]) assert.ok(!isPlanLink(old) && isPlanHash(old) && readPlan(old), old);
  assert.ok(isPlanLink(FULL) && isPlanLink("#v2") && !isSettingsHash(FULL));
  for (const other of ["", "#gap", "#v2x", "#v20&tax=2027", "#V2"]) assert.equal(isPlanLink(other), false, other);
  // Both pages look for the shared form first, because it has = in it too.
  for (const page of ["app", "social-security"]) assert.match(read(`site/${page}.js`), /function openLink\(\) \{\s+if \(isPlanLink\(location\.hash\)\)/);
});

test("a choice we can't use is dropped, and the rest is kept", () => {
  const { spending: _, ...noSpending } = full;
  const gone = readLink(FULL.replace("premiums.freeze", "premiums.grants"));
  assert.deepEqual([gone.plan, gone.dropped], [{ ...noSpending, spending: ["premiums"] }, ["a spending change"]]);
  const badTax = readLink(FULL.replace("ss_13.4", "ss_17"));
  assert.deepEqual([badTax.plan, badTax.dropped], [{ ...full, brackets: null, payrollRate: 12.4, corporateRate: 21 }, ["the tax changes"]]);
  const badFund = readLink(FULL.replace("cap_E2.1", "cap_E9"));
  assert.deepEqual([badFund.plan, badFund.dropped], [{ ...full, cap: "" }, ["a Social Security cap or benefit choice"]]);
});

test("two spending changes from one group are never both kept", () => {
  for (const [a, group] of Object.entries(SPENDING)) for (const [b, other] of Object.entries(SPENDING)) {
    if (a === b) continue;
    const { plan: p, dropped } = readLink(`#v2&spend=${a}.${b}`);
    assert.deepEqual([p.spending.length, dropped.length > 0], group === other ? [0, true] : [2, false], `${a} ${b}`);
  }
});

test("bad links do no harm", () => {
  for (const bad of ["#v2&", "#v2&tax=", "#v2&tax=2027-ss_1e1", "#v2&tax=2027-ss_12.3", "#v2&tax=2027-ss_16.5", "#v2&tax=2027-corp_25", "#v2&tax=2027-22_5", "#v2&tax=2027-71_0", "#v2&tax=x",
    "#v2&spend=", "#v2&spend=toString.constructor.__proto__", "#v2&spend=..", "#v2&fund=cap_A1", "#v2&fund=cap", "#v2&fund=__proto___x", "#v2&fund=rate_4", "#v2&fund=cap_E2.1_x",
    "#v2&nope=1", "#v2&__proto__=1", "#v2&spend=<img src=x onerror=alert(1)>", "#v2&at=\"><script>", "#v2&at=javascript:alert(1)", "#v2&tax=2027%20", "#v2&&&&", `#v2&tax=2027${"-10_0".repeat(5000)}`]) {
    const { plan: p, at, dropped } = readLink(bad);
    assert.equal(dropped.length, 1, bad.slice(0, 60));
    assert.doesNotMatch(droppedWords(dropped), /[<>_=]|undefined/); // never the link's own text
    assert.equal(at, "");

    assert.deepEqual(p, NO_CHANGE, bad.slice(0, 60));
  }
  const twice = readLink("#v2&spend=premiums&spend=freeze");
  assert.deepEqual([twice.plan.spending, twice.dropped], [["premiums"], ["a spending change"]]);
  assert.deepEqual(NO_CHANGE, { brackets: null, payrollRate: 12.4, corporateRate: 21, spending: [], cap: "", benefits: "" }); // never changed by reading
});

test("links between pages carry the plan, and other links are left alone", () => {
  const link = (href) => ({ dataset: {}, href, getAttribute: (n) => (n === "href" ? this_(href) : null), setAttribute(n, v) { this.href = v; } });
  const this_ = (href) => href, hrefs = ["index.html", "how-it-works.html#payroll", "social-security.html#method", "#gap", "https://www.cbo.gov/", "index.htmlx"];
  const links = hrefs.map(link);
  globalThis.document = { querySelectorAll: () => links };
  try {
    carryPlan(full);
    assert.deepEqual(links.map((a) => a.href), [`index.html${FULL}`, `how-it-works.html${FULL}&at=payroll`, `social-security.html${FULL}&at=method`, ...hrefs.slice(3)]);
    carryPlan(NO_CHANGE); // back to today's law, the links go back too
    assert.deepEqual(links.map((a) => a.href), hrefs);
  } finally { delete globalThis.document; }
});

test("the page shows no date for a rate we have not checked", () => {
  const words = betweenWords(13.9);
  assert.match(words.headline, /13\.9%.*no date/);
  assert.deepEqual([words.official, words.notes], [null, []]);
  assert.doesNotMatch(words.headline + words.more, /20\d\d|[\u2013\u2014]/);
});

test("nothing is saved on the visitor's device, and no plan goes to the server", () => {
  for (const file of ["app", "how", "social-security", "link", "state", "social-security-words", "spending", "spending-words", "plan-box", "balance"]) {
    const text = read(`site/${file}.js`);
    assert.doesNotMatch(text, /localStorage|sessionStorage|indexedDB|document\.cookie|location\.search/, file);
  }
});
