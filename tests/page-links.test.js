// Runs the real page scripts against a small stand-in for the browser, to check how plans move between pages.
// It checks behavior only. How the pages look has to be checked in a browser.
import test from "node:test";
import assert from "node:assert/strict";
import { hashOf, open } from "./stand-in.js";

const EVERYTHING = "#v2&tax=2027-ss_13.4-corp_23-10_0-39.6_1000000&spend=premiums.freeze&fund=cap_E2.1-benefits_A1";

test("the Social Security rate goes from the home page to the Social Security page and back", async () => {
  const home = await open("index.html", "#plan-2027-ss_14.4-corp_23");
  assert.equal(home.get("payroll-exact").value, 14.4);
  assert.equal(home.place.hash, "#plan-2027-ss_14.4-corp_23"); // the short form stays short
  const ss = await open("social-security.html", hashOf(home.linkTo("social-security.html")));
  assert.match(ss.text("picked"), /Up 2 points/);
  assert.match(ss.text("headline"), /2039/);
  ss.act("picks", "change", { name: "rate", value: "1" });
  const back = await open("index.html", hashOf(ss.linkTo("index.html")));
  assert.deepEqual([back.get("payroll-exact").value, back.get("corporate-exact").value, back.text("kept")], [13.4, 23, ""]);
  assert.equal(back.place.hash, "#plan-2027-ss_13.4-corp_23");
});

test("3 and 4 points are carried but not counted, and 2 can be counted instead", async () => {
  const plain = await open("index.html");
  for (const points of [3, 4]) {
    const ss = await open("social-security.html", `#rate=${points}`);
    assert.equal(ss.place.hash, `#rate=${points}`);
    const home = await open("index.html", hashOf(ss.linkTo("index.html")));
    assert.match(home.text("kept"), new RegExp(`by ${points} points. Our budget math stops at 2`));
    assert.equal(home.text("headline"), plain.text("headline"));
    assert.equal(home.place.hash, `#v2&tax=2027-ss_${(12.4 + points).toFixed(1)}`);
    home.act("corporate", "input", { value: "23" }); // another change here keeps the carried rate
    assert.equal(home.place.hash, `#v2&tax=2027-ss_${(12.4 + points).toFixed(1)}-corp_23`);
    home.act("kept", "click", { id: "count-two" });
    assert.deepEqual([home.text("kept"), home.get("payroll-exact").value, home.place.hash], ["", 14.4, "#plan-2027-ss_14.4-corp_23"]);
  }
});

test("a rate between the choices shows no date, and keeps through other picks", async () => {
  const ss = await open("social-security.html", "#v2&tax=2027-ss_13.9");
  assert.match(ss.text("headline"), /13.9%. We have no date/);
  assert.deepEqual([ss.get("numbers").hidden, ss.text("measures"), ss.text("result-cbo")], [true, "", ""]);
  assert.ok(ss.get("picks").inputs.filter((i) => i.name === "rate").every((i) => !i.checked));
  ss.act("picks", "change", { name: "cap", value: "E2.1" });
  assert.match(ss.text("headline"), /no date/);
  assert.equal(ss.place.hash, "#v2&tax=2027-ss_13.9&fund=cap_E2.1");
  ss.act("picks", "change", { name: "rate", value: "" });
  assert.match(ss.text("headline"), /2044/);
  assert.deepEqual([ss.get("numbers").hidden, ss.place.hash], [false, "#cap=E2.1"]);
});

test("each page keeps the parts it does not own", async () => {
  const home = await open("index.html", EVERYTHING);
  assert.match(home.text("kept"), /cap and benefit choices.*not in this balance/);
  home.act("corporate", "input", { value: "22" });
  assert.equal(home.place.hash, EVERYTHING.replace("corp_23", "corp_22"));
  home.act("reset", "click", {});
  assert.equal(home.place.hash, "#v2&spend=premiums.freeze&fund=cap_E2.1-benefits_A1");
  assert.match(home.text("done"), /taxes are back.*other choices are kept/);

  const ss = await open("social-security.html", EVERYTHING);
  ss.act("picks", "change", { name: "benefits", value: "" });
  assert.equal(ss.place.hash, EVERYTHING.replace("-benefits_A1", ""));
  ss.act("reset", "click", {});
  assert.equal(ss.place.hash, "#v2&tax=2027-corp_23-10_0-39.6_1000000&spend=premiums.freeze");
});

test("How this works passes the plan along, and its sections still open", async () => {
  const home = await open("index.html", EVERYTHING), how = await open("how-it-works.html", hashOf(home.linkTo("how-it-works.html#tests")));
  assert.equal(how.scrolledTo, "tests");
  assert.equal(how.linkTo("index.html"), `index.html${EVERYTHING}`);
  assert.equal(how.linkTo("social-security.html#method"), `social-security.html${EVERYTHING}&at=method`);
  how.goTo("#interest"); // a link within the page
  assert.equal(how.place.hash, `${EVERYTHING}&at=interest`);
  const plain = await open("how-it-works.html", "#interest");
  assert.deepEqual([plain.scrolledTo, plain.place.hash, plain.linkTo("index.html")], ["interest", "#interest", "index.html"]);
  assert.equal((await open("social-security.html", hashOf(how.linkTo("social-security.html#method")))).scrolledTo, "method");
});

test("a link to a section of the page does not lose the plan", async () => {
  for (const page of ["index.html", "social-security.html"]) {
    const p = await open(page, EVERYTHING);
    p.goTo(page === "index.html" ? "#gap" : "#method");
    assert.equal(p.place.hash, EVERYTHING, page);
  }
  const plain = await open("social-security.html");
  plain.goTo("#method");
  assert.equal(plain.place.hash, "#method");
});

test("every old link still opens, and bad links do no harm", async () => {
  for (const [old, rate, corporate] of [["#rates-0-0-0-0-0-20-20", 12.4, 21], ["#brackets-2027-22_0", 12.4, 21], ["#plan-2027-ss_13.4-corp_23-22_0", 13.4, 23]]) {
    const home = await open("index.html", old);
    assert.deepEqual([home.get("payroll-exact").value, home.get("corporate-exact").value, home.get("problem").hidden], [rate, corporate, true], old);
  }
  for (const [old, words] of [["#change=E2.1", /Remove the cap/], ["#rate=2&cap=E2.1", /Up 2 points.*Remove the cap/], ["#benefits=B7.5", /Raise benefits 5%/]]) {
    const ss = await open("social-security.html", old);
    assert.match(ss.text("picked"), words);
    assert.equal(ss.get("problem").hidden, true);
  }
  const plain = await open("index.html"), date = (await open("social-security.html")).text("headline");
  for (const bad of ["#v2&tax=2027-ss_99", "#v2&spend=freeze.grow", "#v2&junk", "#v2&fund=cap_<b>"]) {
    const home = await open("index.html", bad), ss = await open("social-security.html", bad);
    assert.equal(home.text("headline"), plain.text("headline"), bad);
    assert.equal(ss.text("headline"), date, bad);
    for (const p of [home, ss]) assert.ok(!p.get("problem").hidden && /we left this out/.test(p.text("problem")) && !p.place.hash.includes("v2"), bad);
    await open("how-it-works.html", bad);
  }
  assert.match((await open("index.html", "#plan-2027-ss_17")).text("problem"), /could not read/);
});
