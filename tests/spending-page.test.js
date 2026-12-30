// The spending page: the choices, the pick-one rules, the words, and moving a plan between all the pages.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NO_CHANGE, SPENDING, writeLink } from "../site/link.js";
import { WORDS, amountWords, labelWords, mixNotes, moreWords, tenYears } from "../site/spending-words.js";
import { Item, hashOf, open } from "./stand-in.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8"), data = JSON.parse(read("data/spending.json"));
const of = (id) => data.changes.find((c) => c.id === id);
const link = (spending) => writeLink({ ...NO_CHANGE, spending });
const choose = (page, id, checked = true) => page.act("picks", "change", { name: SPENDING[id], value: id, type: ["socialSecurity", "yearly"].includes(SPENDING[id]) ? "radio" : "checkbox", checked });
const plain = (html) => html.replace(/<[^>]+>/g, "");

test("every change is on the page once, with its amounts, who it affects, and CBO's link", async () => {
  const html = (await open("spending.html")).get("picks").innerHTML;
  assert.deepEqual([...html.matchAll(/<input[^>]* value="(\w+)"/g)].map((m) => m[1]), Object.keys(SPENDING));
  assert.deepEqual(Object.keys(WORDS), Object.keys(SPENDING));
  for (const c of data.changes) {
    assert.ok(html.includes(c.name) && html.includes(`<small>${amountWords(c)}`) && amountWords(c).startsWith('<span class="tag">Raises borrowing</span> by') === ["grow", "defenserequest"].includes(c.id) && html.includes(`<a href="${c.url}">${c.cboName}</a>`) && html.includes(c.starts), c.id);
    if (c.note) assert.ok(html.includes(c.note.text), c.id);
  }
  // Groups with more than one choice use round buttons, so only one can be picked.
  for (const g of data.groups) {
    const kinds = [...html.matchAll(new RegExp(`<input type="(\\w+)" name="${g.id}"`, "g"))].map((m) => m[1]), many = data.changes.filter((c) => c.group === g.id).length > 1;
    assert.ok(kinds.every((k) => k === (many ? "radio" : "checkbox")), g.id);
  }
  assert.equal(html.match(/<legend>/g).length, 5);
  assert.doesNotMatch(plain(html), /\$\d,\d{3} billion/);
});

test("the amounts are CBO's, in plain words", () => {
  assert.equal(plain(amountWords(of("raises"))), "Lowers borrowing by $4.5 billion in 2028 and $65 billion in 2036.");
  assert.equal(plain(amountWords(of("defenserequest"))), "Raises borrowing by $189 billion in 2028 and $224 billion in 2036.");
  assert.deepEqual(Object.keys(SPENDING).map((id) => Math.round(tenYears(of(id)))), [-301, -664, -575, -643, -511, -2202, 1536, -1751, 2439]);
});

test("the two choices that make raises smaller each say what they count toward, and name the other", async () => {
  const ours = (await open("spending.html", "#v2&tax=2027-ss_13.4")).get("picks").innerHTML, theirs = (await open("social-security.html", "#rate=1")).get("picks").innerHTML;
  assert.match(plain(ours), /This counts in the budget here and on the home page\. It does not move the retirement fund’s date on the Social Security page\. That page has a different choice, which makes each raise 1 point smaller\./);
  assert.match(plain(theirs), /This moves the fund’s date here\. It does not count in the budget on the home page\. The spending page has a different choice that does count there\. It makes raises about a quarter of a point smaller\./);
  assert.ok(ours.includes('<a href="social-security.html">') && theirs.includes('<a href="spending.html">'));
  // The sizes are the ones each page already gives.
  assert.match(WORDS.raises.more[0], /about 0\.25 points a year/);
  assert.match(theirs, /Make each yearly raise 1 point smaller/);
});

test("rows CBO gives in whole billions get no decimal", () => {
  assert.equal(plain(amountWords(of("base"))), "Lowers borrowing by $3 billion in 2028 and $193 billion in 2036.");
});

test("the request is labeled, and the cautions are there", () => {
  assert.match(labelWords(of("defenserequest")), /^This is the President’s request, not law\. We will check this number again after March 19, 2027/);
  for (const c of data.changes) if (c.id !== "defenserequest") assert.equal(labelWords(c), "");
  assert.match(moreWords(of("veterans")).join(" "), /December 28, 2026/);
  assert.match(moreWords(of("medicaid")).join(" "), /depend heavily on whether states keep covering these adults\. <a href="https:\/\/www\.kff\.org/);
  assert.equal(mixNotes(["premiums", "medicaid"]).length, 1);
  assert.equal(mixNotes(["medicaid"], { bracketsChanged: true }).length, 1);
  assert.equal(mixNotes(["raises", "veterans"]).length, 2);
  assert.deepEqual(mixNotes(["freeze", "veterans"]), []);
  assert.match(mixNotes(["base"], { capAddsBenefits: true })[0], /added benefits smaller/);
  assert.deepEqual(mixNotes(["freeze"], { capAddsBenefits: true }), []);
});

test("picking works, one from each group, and the box goes back when it is unticked", async () => {
  const p = await open("spending.html"), start = p.text("headline");
  assert.equal(start, "2028: borrowing $2.08 trillion");
  choose(p, "raises"); choose(p, "medicaid"); choose(p, "freeze");
  assert.equal(p.place.hash, link(["raises", "medicaid", "freeze"]));
  choose(p, "base"); choose(p, "grow"); // each replaces the one before it
  assert.equal(p.place.hash, link(["base", "medicaid", "grow"]));
  assert.deepEqual(p.get("picks").inputs.filter((i) => i.checked).map((i) => i.value), ["base", "medicaid", "grow"]);
  assert.match(p.speak(), /^2028: still borrowing \$[\d.]+ trillion, [\d.]+% of the gap closed\. No range, because CBO gives none\. .*2036: .*Social Security benefits/);
  choose(p, "medicaid", false);
  p.act("picks", "change", { name: "socialSecurity", value: "", type: "radio", checked: true });
  p.act("picks", "change", { name: "yearly", value: "", type: "radio", checked: true });
  assert.deepEqual([p.text("headline"), p.place.hash, p.get("my-plan-box").hidden, p.get("mix").hidden], [start, "", true, true]);
});

test("Remove in the plan box unticks the choice", async () => {
  const p = await open("spending.html", link(["premiums", "defensecut"]));
  p.act("my-plan-items", "click", { closest: () => ({ dataset: { removeChoice: "1" } }) });
  assert.deepEqual(p.get("picks").inputs.filter((i) => i.checked).map((i) => i.value), ["", "premiums", ""]); // both round groups go back to "No change"
  p.act("my-plan-over", "click", {});
  assert.deepEqual([p.place.hash, Item.focused], ["", "changes"]);
});

test("the home page and the spending page always give the same result", async () => {
  const tax = (rest) => `#v2&tax=2027-${rest}`;
  for (const hash of ["", link(["veterans"]), link(["defenserequest"]), tax("ss_13.4-corp_23&spend=premiums.freeze"), tax("corp_22"), tax("ss_15.4&spend=medicaid"), tax("10_0-70_50000&spend=base.freeze"), tax("ss_14.4-20_0-60_100000&spend=freeze"), "#v2&fund=cap_E2.1", "#v2&spend=base&fund=cap_E3.1", tax("ss_15.4&fund=cap_E2.5"), tax("ss_16.4-corp_23-20_0-60_100000&spend=freeze&fund=cap_E2.1-benefits_A1")]) {
    const home = await open("index.html", hash), page = await open("spending.html", hash);
    for (const id of ["headline", "later", "later-more", "my-plan-summary"]) assert.equal(page.text(id), home.text(id), `${id} ${hash}`);
    if (hash) assert.equal(page.text("range"), home.text("range"), hash);
  }
});

test("a plan goes through every page and back without a change", async () => {
  const whole = "#v2&tax=2027-ss_13.4-corp_23-10_0-39.6_1000000&spend=premiums.freeze&fund=cap_E2.1-benefits_A1";
  let hash = whole;
  for (const [page, next] of [["index.html", "spending.html"], ["spending.html", "social-security.html"], ["social-security.html", "spending.html"], ["spending.html", "how-it-works.html#spending"], ["how-it-works.html", "spending.html"], ["spending.html", "index.html#levers"]])
    hash = hashOf((await open(page, hash)).linkTo(next)).replace(/&at=.*/, "");
  assert.equal(hash, whole);
  const p = await open("spending.html", whole);
  choose(p, "defensecut"); // keeps the parts from the other pages
  assert.equal(p.place.hash, whole.replace("freeze", "defensecut"));
  assert.equal((await open("how-it-works.html", hashOf(p.linkTo("how-it-works.html#spending")))).scrolledTo, "spending");
});

test("bad links say what was left out", async () => {
  const p = await open("spending.html", "#v2&spend=premiums.freeze.grow");
  assert.ok(!p.get("problem").hidden && /a spending change/.test(p.text("problem")));
  assert.equal(p.place.hash, link(["premiums"]));
});

test("every page links to the spending page, and the words are neutral", () => {
  for (const page of ["index", "social-security", "how-it-works"]) assert.match(/<nav[\s\S]*?<\/nav>/.exec(read(`site/${page}.html`))[0], /href="spending\.html"/, page);
  for (const file of ["spending.html", "spending-words.js", "plan-box.js", "balance.js"]) assert.doesNotMatch(read(`site/${file}`), /[\u2013\u2014]|\bunfair\b|\bfair\b|\bwaste|\bslash/i, file);
});
