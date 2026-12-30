// Runs the real page scripts against a small stand-in for the browser, to check how plans move between pages.
// It checks behavior only. How the pages look has to be checked in a browser.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isPlanLink } from "../site/link.js";
import { isSettingsHash, todayBrackets } from "../site/state.js";
import { Item, hashOf, open } from "./stand-in.js";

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

test("3 and 4 points count on the home page, with a plain warning past 2", async () => {
  const plain = await open("index.html"), left = [];
  for (const points of [1, 2, 3, 4]) {
    const ss = await open("social-security.html", `#rate=${points}`), home = await open("index.html", hashOf(ss.linkTo("index.html")));
    assert.equal(home.get("payroll-exact").value, Math.round((12.4 + points) * 10) / 10);
    assert.equal(home.place.hash, `#plan-2027-ss_${(12.4 + points).toFixed(1)}`);
    assert.equal(home.text("kept"), "");
    left.push(Number(/\$([\d.]+) trillion/.exec(home.text("headline"))[1]));
    assert.equal(/rough picture/.test(home.text("payroll-effect")), points > 2);
    assert.match(home.text("verdict"), points > 2 ? /Past what we could check/ : /Our own number, with no current CBO estimate/);
    assert.equal(/A rough number/.test(home.text("my-plan-items")), points > 2);
  }
  assert.ok(left.every((v, i) => v < (left[i - 1] ?? Number(/\$([\d.]+) trillion/.exec(plain.text("headline"))[1]))));
});

test("the cap counts on the home page, and moves between the pages both ways", async () => {
  for (const [code, name, sure] of [["E2.1", "Remove the cap and tax all pay", /CBO’s own number/], ["E2.5", "Also tax pay above $250,000", /12 percent higher/], ["E3.1", "Raise the cap partway", /not checked/]]) {
    const ss = await open("social-security.html", `#cap=${code}`), home = await open("index.html", hashOf(ss.linkTo("index.html")));
    assert.deepEqual(home.get("cap").inputs.filter((i) => i.checked).map((i) => i.value), [code]);
    assert.ok(home.text("cap").includes(name) && home.text("my-plan-items").includes(name));
    assert.match(home.text("headline"), /still borrowing/);
    assert.match(home.text("range"), /^No range, because CBO gives none/);
    assert.match(home.text("verdict"), sure);
    assert.doesNotMatch(home.text("my-plan-items") + home.text("kept"), /[Nn]ot counted|not in this balance/);
    assert.doesNotMatch(["balance", "sure", "ten", "cbo", "year-table", "homes", "cap", "cap-effect"].map((id) => home.text(id)).join(" "), /undefined|NaN|null/);
    assert.equal(home.place.hash, `#v2&fund=cap_${code}`);
    home.act("cap", "change", { value: "" });
    assert.deepEqual([home.place.hash, home.text("cap-effect")], ["", ""]);
    home.act("cap", "change", { value: code });
    assert.match((await open("social-security.html", hashOf(home.linkTo("social-security.html")))).text("picked"), new RegExp(name.replace("$", "\\$")));
  }
});

test("the cap with a higher rate says what was added, and that nothing tests it", async () => {
  const home = await open("index.html", "#v2&tax=2027-ss_14.4&fund=cap_E2.1");
  assert.match(home.text("cap-effect"), /^Lowers borrowing by \$214 billion in 2028, before interest\. Scaled from CBO’s number\. .*includes \$30 billion because/);
  assert.match(home.text("range"), /^Partial range: /);
  assert.match(home.text("sure"), /no published budget estimate that tests this.*CBO’s number, plus your higher rate/);
  assert.match((await open("index.html", "#v2&tax=2027-ss_14.4-corp_23&fund=cap_E2.1")).text("range"), /^Partial range: /);
  assert.match((await open("index.html", "#v2&tax=2027-ss_14.4-corp_23&spend=freeze&fund=cap_E2.1")).text("range"), /^Partial range: /);
});

test("households show a cap change only where we can work it out", async () => {
  const all = await open("index.html", "#v2&fund=cap_E2.1"), steps = await open("index.html", "#v2&fund=cap_E3.1");
  assert.match(all.text("homes"), /\$8,227/);
  assert.match(all.text("homes"), /\$38,155 to \+\$50,077/);
  assert.equal(steps.text("homes").match(/and maybe more from the cap/g).length, 3); // the three with pay above today's cap
  assert.match(steps.text("homes-more"), /that part is not shown/);
  assert.doesNotMatch(all.text("homes") + all.text("homes-more"), /more from the cap|not shown/);
  assert.doesNotMatch((await open("index.html")).text("homes"), /workers’ half/);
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

test("the home page takes whole points, and an older link in tenths still opens", async () => {
  const home = await open("index.html", "#plan-2027-ss_13.9"), slide = (value) => home.act("payroll", "input", { value });
  assert.deepEqual([home.get("payroll-exact").value, home.get("payroll").value, home.get("payroll").step, home.place.hash], [13.9, 13.9, 0.1, "#plan-2027-ss_13.9"]);
  slide("14"); // one key press to the right
  assert.deepEqual([home.get("payroll-exact").value, home.get("payroll").step, home.place.hash], [14.4, 1, "#plan-2027-ss_14.4"]);
  home.act("payroll-exact", "change", { value: "13.8", setAttribute() {} });
  assert.match(home.text("payroll-error"), /^Type 12\.4, 13\.4, 14\.4, 15\.4, or 16\.4\.$/);
  assert.equal(home.place.hash, "#plan-2027-ss_14.4");
  home.act("payroll-exact", "change", { value: "15.4%" });
  assert.equal(home.place.hash, "#plan-2027-ss_15.4");
});

test("each page keeps the parts it does not own", async () => {
  const home = await open("index.html", EVERYTHING);
  assert.match(home.text("kept"), /^Your benefit choice.*not in this balance/);
  home.act("corporate", "input", { value: "22" });
  assert.equal(home.place.hash, EVERYTHING.replace("corp_23", "corp_22"));
  home.act("reset", "click", {});
  assert.equal(home.place.hash, "#v2&spend=premiums.freeze&fund=benefits_A1"); // the cap is a tax change, so it goes too
  assert.match(home.text("done"), /taxes are back.*other choices are kept/);

  const ss = await open("social-security.html", EVERYTHING);
  ss.act("picks", "change", { name: "benefits", value: "" });
  assert.equal(ss.place.hash, EVERYTHING.replace("-benefits_A1", ""));
  ss.act("my-plan-over", "click", {}); // clears the parts from the other pages too
  assert.equal(ss.place.hash, "#changes");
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

test("a menu link opens a page at the top, and a copied link opens on the choices", async () => {
  const places = { "index.html": "levers", "spending.html": "changes", "social-security.html": "changes" };
  // The test browser can't copy, so the page shows the link instead.
  const copied = async (page, hash) => {
    const p = await open(page, hash);
    await new Promise((done) => setTimeout(done, 60));
    await p.get("share").listeners.click();
    return p.text("done").replace("Copy this link: https://example.test/site/", "");
  };
  for (const plan of [EVERYTHING, "#v2&tax=2027-ss_13.4", "#v2&spend=freeze"]) for (const [page, section] of Object.entries(places)) {
    for (const from of [...Object.keys(places), "how-it-works.html"].filter((p) => p !== page)) assert.equal((await open(page, hashOf((await open(from, plan)).linkTo(page)))).scrolledTo, null, `${from} to ${page} ${plan}`);
    const link = await copied(page, plan), [to, hash] = [link.slice(0, link.indexOf("#")), hashOf(link)];
    assert.equal(to, page);
    const opened = await open(page, hash);
    assert.deepEqual([opened.scrolledTo, opened.text("headline")], [section, (await open(page, plan)).text("headline")], link);
  }
  const how = await copied("how-it-works.html", EVERYTHING);
  assert.equal(how, `index.html${EVERYTHING}&at=levers`);
  // Short links from this page alone still open on the choices.
  assert.equal((await open("social-security.html", "#rate=2")).scrolledTo, "changes");
  assert.equal((await open("index.html", "#plan-2027-ss_13.4")).scrolledTo, "levers");
});

test("one line says how sure we are, and the rest is one step away", async () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const seven = todayBrackets(JSON.parse(read("data/households-2027.json")).bracketStarts.single).map((b) => `${b.rate}_${b.start}`).join("-");
  const verdict = async (hash) => { const p = await open("index.html", hash); return [p.text("verdict"), p.get("sure-more").hidden]; };
  assert.equal((await verdict(""))[1], true);
  assert.equal((await open("index.html")).get("sure-box").hidden, true); // with no change there is nothing to check
  // With no official estimate, the line that is always shown says so.
  for (const [hash, words] of [
    ["#plan-2027-ss_13.4", /no current CBO estimate/], ["#plan-2027-ss_16.4", /CBO has no current estimate .* rough picture/], ["#plan-2027-corp_22", /no official estimate for this exact rate/],
    ["#v2&fund=cap_E3.1", /no official estimate for this change/], ["#v2&tax=2027-ss_13.4&fund=cap_E2.1", /no official estimate for these changes made together/], ["#v2&spend=freeze.medicaid", /no official estimate for these changes made together/],
    [`#brackets-2027-${seven.replace("22_", "30_")}`, /no official estimate for this change, so treat it as a rough picture/], ["#brackets-2027-22_0", /no official estimate for this change/],
    [`#brackets-2027-${seven}-39.6_1500000`, /no official estimate for this change\. Warning: our number runs high/],
  ]) { const [text, hidden] = await verdict(hash); assert.match(text, words, hash); assert.equal(hidden, false); }
  // Each link to a part that opens has one, and the cautions kept there are all on the page.
  const html = read("site/index.html"), app = read("site/app.js");
  for (const [, id] of (html + app).matchAll(/href="#([a-z]+-(?:trust|more))"/g)) assert.ok(html.includes(`<details id="${id}"`), id);
  for (const id of ["payroll", "cap", "corporate"]) assert.ok(html.includes(`<details id="${id}-trust"`));
  for (const words of ["3.6 to 7.1 percent too high", "weaker proof than a first try", "goes beyond what we could check", "could fall outside our range", "with no added benefits", "so this is a rough check", "so we could not check it", "probably a little too much", "no published budget estimate that tests that mix", "has not passed a test of our own", "not calculated together with them", "today’s Social Security rate"]) assert.ok(html.includes(words), words);
});

test("each bracket is named by its income, and the names follow the starts", async () => {
  const law = JSON.parse(readFileSync(new URL("../data/households-2027.json", import.meta.url), "utf8")), money = (n) => `$${n.toLocaleString("en-US")}`;
  const home = await open("index.html"), starts = law.bracketStarts.single, names = (n) => Array.from({ length: n }, (_, i) => home.text(`name-${i}`));
  assert.deepEqual(names(7), starts.map((start, i) => `Rate on: Income ${i === 0 ? `up to ${money(starts[1])}` : i === 6 ? `over ${money(start)}` : `from ${money(start)} to ${money(starts[i + 1])}`}`));
  home.act("rows", "change", { dataset: { start: "1" }, value: "$20,000" });
  assert.deepEqual(names(2), ["Rate on: Income up to $20,000", `Rate on: Income from $20,000 to ${money(starts[2])}`]);
  // The worked example comes from the data.
  const [h] = law.households;
  assert.ok(home.text("taxable-example").endsWith(`the taxable income is ${money(h.wages - law.standardDeduction[h.status])}.`));
  assert.equal((await open("index.html", "#brackets-2027-22_0")).text("name-0"), "Rate on: All taxable income");
});

test("no part of a page has a name that looks like a share link", async () => {
  // A link to such a part would be read as a plan we can't open, and the visitor's plan would be lost.
  for (const page of ["index.html", "spending.html", "social-security.html", "how-it-works.html"]) {
    await open(page, EVERYTHING);
    assert.ok(Item.made.size > 10, page);
    for (const id of Item.made) assert.ok(!isSettingsHash(`#${id}`) && !isPlanLink(`#${id}`), `${page}: ${id}`);
  }
  const home = await open("index.html", "#plan-2027-ss_13.4"), before = home.text("headline");
  home.goTo("#whole-plan");
  assert.deepEqual([home.text("headline"), home.place.hash, home.get("problem").hidden], [before, "#plan-2027-ss_13.4", true]);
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
