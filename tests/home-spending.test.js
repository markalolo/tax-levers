// The home page counts spending with taxes, and every page shows the same plan box.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { interestSaved } from "../engine/interest.js";
import { INTEREST_CHECKED, pastInterestCheck, shiftRates, todayBrackets } from "../site/state.js";
import { planItems, without } from "../site/plan-box.js";
import { balanceAmounts, closedRange, closedWords, gapClosed, loadBudget } from "../site/balance.js";
import { bigDollars } from "../site/format.js";
import { NO_CHANGE, SPENDING, readLink, writeLink } from "../site/link.js";
import { Item, hashOf, open } from "./stand-in.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8"), load = (name) => JSON.parse(read(`data/${name}`));
const spending = load("spending.json"), budget = load("budget.json"), interest = load("interest-inputs.json"), starts = load("households-2027.json").bracketStarts.single;
const cells = (html) => [...html.matchAll(/<td>(.*?)<\/td>/g)].map((m) => m[1]).join(" | ");
// The same math the pages run, before any rounding for the words.
const exactly = async (hash) => (await loadBudget()).workOut(readLink(hash).plan);

// Saved from the page before it counted spending, when every amount was in billions. The page now writes $1,000 billion and up in trillions.
const inTrillionsToo = (words) => words.replace(/\$(\d+),(\d{3}) billion/g, (_, a, b) => bigDollars(Number(a + b)));
test("with no spending change, the results are the ones the page gave before", async () => {
  for (const [hash, headline, range, ten] of [
    ["", "2028: borrowing $2.08 trillion", "That is $255 of every $1,000 spent. Change a tax to start.", ""],
    ["#plan-2027-ss_13.4-corp_23", "2028: still borrowing $1.95 trillion", "Partial range: $1.94 trillion to $1.95 trillion. Today’s law: $2.08 trillion.",
      "+$1,099 billion | +$1,000 billion to +$1,146 billion | +$310 billion | None | +$1,409 billion | +$1,310 billion to +$1,455 billion | +$279 billion | +$260 billion to +$288 billion | +$1,688 billion | +$1,570 billion to +$1,743 billion"],
    ["#plan-2027-corp_22.5", "2028: still borrowing $2.06 trillion", "No range, because CBO gives none. Today’s law: $2.08 trillion.", "+$232 billion | None | +$47 billion | None | +$280 billion | None"],
    ["#brackets-2027-22_0", "2028: still borrowing $1.70 trillion", "Range: $1.67 trillion to $1.72 trillion. Today’s law: $2.08 trillion.",
      "+$3,972 billion | +$3,689 billion to +$4,235 billion | +$801 billion | +$747 billion to +$851 billion | +$4,772 billion | +$4,436 billion to +$5,087 billion"],
    ["#brackets-2027-10_0-70_50000", "2028: still borrowing $527 billion", "Range: $344 billion left over to borrowing $1.57 trillion. Today’s law: borrowing $2.08 trillion.",
      "+$17,758 billion | +$5,898 billion to +$27,701 billion | +$3,422 billion | +$1,138 billion to +$5,336 billion | +$21,180 billion | +$7,036 billion to +$33,037 billion"],
  ]) {
    const home = await open("index.html", hash);
    // The share of the gap closed was added to the words later.
    assert.deepEqual([home.text("headline"), home.text("range").replace(/Gap (closed|added): .* (?=Today)/, ""), cells(home.get("ten").innerHTML)], [headline, range, inTrillionsToo(ten)], hash);
    assert.doesNotMatch(home.text("balance") + home.text("sum") + home.text("balance-parts") + home.text("sure") + home.text("ten"), /[Ss]pending changes/);
  }
});

test("with only spending, the home page shows CBO's numbers plus interest, and no range", async () => {
  for (const { id, name, rows, use } of spending.changes) {
    const home = await open("index.html", `#v2&spend=${id}`), less = Object.fromEntries(Object.entries(rows[use].byYear).map(([y, v]) => [y, -v]));
    const saved = interestSaved(interest.averageInterestRate, less).byYear, left = budget.years[2028].deficit - less[2028] - saved[2028];
    assert.ok(Math.abs((await exactly(`#v2&spend=${id}`)).left[2028].middle - left) < 1e-6, id);
    assert.ok(home.text("headline").endsWith(` borrowing ${bigDollars(left)}`), id);
    assert.equal(home.text("headline").includes("still"), left < budget.years[2028].deficit);
    assert.match(home.text("range"), /^No range, because CBO gives none/);
    assert.match(home.text("later"), /^2036: (still )?borrowing about .* Today’s law: \$3\.12 trillion\.$/);
    assert.ok(home.text("balance-parts").includes(name));
    assert.doesNotMatch(home.text("balance") + home.text("sum") + home.text("balance-parts") + home.text("later-more") + home.text("ten"), /undefined|NaN|\(range/);
    assert.match(home.text("verdict"), /^CBO’s own numbers\. CBO gives no range/);
    assert.equal(home.place.hash, `#v2&spend=${id}`);
  }
});

test("a change we checked does not set off the interest warning, and a bigger one does", async () => {
  for (const id of ["grow", "freeze"]) assert.doesNotMatch((await open("index.html", `#v2&spend=${id}`)).text("sure"), /bigger changes than any we checked/, id);
  assert.match((await open("index.html", "#v2&spend=defenserequest")).text("sure"), /added interest here comes from bigger changes than any we checked/);
});

test("the bars add up: money out less money in is what is borrowed", async () => {
  for (const hash of ["", "#v2&fund=cap_E3.1", "#v2&tax=2027-ss_16.4-corp_23&spend=medicaid&fund=cap_E3.1", "#v2&spend=medicaid", "#v2&spend=raises.premiums.medicaid.veterans.freeze", "#v2&tax=2027-ss_13.4-corp_23&spend=medicaid.defenserequest"]) {
    const home = await open("index.html", hash), { effect, left } = await exactly(hash), y = budget.years[2028];
    const sideTax = readLink(hash).plan.spending.reduce((t, id) => t + (spending.changes.find((c) => c.id === id).rows.revenues?.byYear[2028] ?? 0), 0);
    const { out, income } = balanceAmounts(effect, y, sideTax);
    assert.ok(Math.abs(out - income - left[2028].middle) < 1e-6, hash);
    // The page shows these amounts.
    assert.deepEqual([...home.get("balance").innerHTML.matchAll(/<span>(\$[^<]+)<\/span>/g)].map((m) => m[1]), [out, income].map(bigDollars), hash);
    assert.ok(home.text("headline").includes(bigDollars(left[2028].middle)), hash);
  }
  // The sum under the bars: money out, less or plus each row, is what is borrowed. Each row is rounded, so it can be off by a little.
  for (const hash of ["", "#v2&spend=grow", "#v2&spend=defenserequest", "#v2&tax=2027-8_0-10_12800-20_52025-22_109125", "#v2&tax=2027-ss_16.4-corp_23&spend=medicaid&fund=cap_E3.1", "#v2&tax=2027-28_0-30_12800-40_52025-42_109125-50_208325-53_264550-55_661375"]) {
    const home = await open("index.html", hash), table = /<table class="sum">.*?<\/table>/s.exec(home.get("sum").innerHTML)[0], { left } = await exactly(hash);
    const rows = [...table.matchAll(/<tr.*?<\/tr>/gs)].map(([row]) => [/>(minus|plus|equals) </.exec(row)?.[1] ?? "plus", Number(/<td>([\d,.]+)<\/td>/.exec(row)[1].replaceAll(",", ""))]);
    const [sign, total] = rows.pop();
    assert.equal(sign, "equals");
    assert.ok(Math.abs(rows.reduce((t, [s, v]) => t + (s === "minus" ? -v : v), 0) - left[2028].middle) <= rows.length / 2, hash);
    assert.ok(Math.abs(total - Math.abs(left[2028].middle)) <= 0.5);
    assert.match(table, left[2028].middle > 0 ? /Borrowed/ : /Left over/);
  }
  // CBO lists 2.4 billion less tax with the Medicaid change.
  const medicaid = await open("index.html", "#v2&spend=medicaid");
  assert.match(medicaid.text("sum"), /Your spending changes 76 /);
  assert.match(medicaid.text("balance-parts"), /CBO expects \$2\.4 billion less tax from the spending changes, and that is counted in them here/);
});

test("a range with spending says it covers taxes only", async () => {
  assert.match((await open("index.html", "#v2&tax=2027-ss_13.4&spend=premiums")).text("range"), /^Partial range: /);
  const both = await open("index.html", "#v2&tax=2027-ss_13.4-corp_23&spend=premiums");
  assert.match(both.speak(), /2028: still borrowing .*Partial range: .*2036: still borrowing about .*How sure are we\? No estimate to check this combination\./);
  assert.match(both.text("range"), /^Partial range: /);
  assert.match(both.text("later"), /^2036: still borrowing about \$[\d.]+ trillion\. Partial range: \$/);
  assert.match(both.text("sure"), /The range is partial\. .*leaves out the corporate rate and spending changes, because CBO gives no range for those\./);
  for (const hash of ["", "#plan-2027-ss_13.4", "#plan-2027-corp_23"]) assert.doesNotMatch((await open("index.html", hash)).text("sure"), /range is partial/, hash);
  assert.match((await open("index.html", "#v2&tax=2027-corp_23&spend=premiums")).text("range"), /^No range/);
  assert.match(both.text("ten"), /ranges for the totals are partial\. What they leave out/);
});

test("totals read in trillions from $1,000 billion up, and no amount in the results is written two ways", async () => {
  assert.deepEqual([999.4, 999.6, 2079.658, -1366.9, 4.5].map(bigDollars), ["$999 billion", "$1.00 trillion", "$2.08 trillion", "$1.37 trillion", "$4.5 billion"]);
  for (const hash of ["", "#v2&tax=2027-ss_13.4-corp_23&spend=medicaid"]) {
    const home = await open("index.html", hash);
    home.act("units", "click", { dataset: { unit: "billions" } });
    // The year's deficit, the debt, and the results.
    for (const id of ["headline", "range", "later", "later-more", "my-plan-summary", "gap-deficit", "gap-debt", "in-title", "out-title"]) assert.doesNotMatch(home.text(id), /\$\d,\d{3} billion/, `${id} ${hash}`);
    assert.doesNotMatch(["in-rows", "out-rows", "decided", "ten"].map((id) => home.text(id)).join(" "), /\$\d,\d{3} billion/, hash);
    assert.ok(home.text("big-bars").includes(home.text("gap-deficit").split(" in ")[0]));
  }
  // A change too small to move two decimals does not get the same number twice as a range.
  assert.match((await open("index.html", "#plan-2027-ss_12.5")).text("range"), /^Range: \$2\.07 trillion at both ends, after rounding\./);
});

test("there are five examples, and the one that reaches balance is the smallest equal rise that does", async () => {
  const home = await open("index.html"), html = home.get("examples").innerHTML, app = read("site/app.js");
  assert.equal(html.match(/<button/g).length, 5);
  assert.match(html, /One way to reach balance with income tax rates alone<small>All seven rates up 18 points\. This goes beyond what we could check\.<\/small>/);
  const up = Number(/const POINTS_TO_BALANCE = (\d+);/.exec(app)[1]), { workOut } = await loadBudget();
  const left = (points) => workOut({ ...NO_CHANGE, brackets: shiftRates(todayBrackets(starts), points) }).left[2028].middle;
  assert.equal(up, 18);
  assert.ok(left(up - 1) > 0 && left(up) <= 0);
  home.act("examples", "click", { dataset: { i: "4" } });
  assert.match(home.text("headline"), /^2028: balanced, with \$37 billion left over$/);
  assert.equal(home.text("closed"), "the whole gap closed");
  assert.match(home.text("range"), /^Range: \$254 billion left over to borrowing \$222 billion\. Gap closed: 89\.3% to all of it\./);
  assert.match(home.text("verdict"), /^Beyond the CBO estimates we use\./);
});

test("the share of the gap closed comes from the amounts in the result", async () => {
  // The top two rates up 2 points. The low end is 1.13 percent before rounding.
  const home = await open("index.html", writeLink({ ...NO_CHANGE, brackets: todayBrackets(starts).map((b, i) => (i < 5 ? b : { ...b, rate: b.rate + 2 })) }));
  assert.equal(home.text("closed"), "1.5% of the gap closed");
  assert.match(home.text("range"), /^Range: \$2\.04 trillion to \$2\.06 trillion\. Gap closed: 1\.1% to 1\.8%\. Today’s law: \$2\.08 trillion\.$/);
  assert.match(home.speak(), /^2028: still borrowing \$2\.05 trillion, 1\.5% of the gap closed\. Range: /);
  assert.equal((await open("index.html")).text("closed"), "");
  for (const hash of ["#v2&tax=2027-ss_13.4", "#v2&spend=freeze", "#v2&spend=grow", "#v2&tax=2027-ss_16.4-corp_23&spend=raises.freeze&fund=cap_E2.1"]) {
    const page = await open("index.html", hash), { left } = await exactly(hash), { today, middle } = left[2028];
    assert.equal(page.text("closed"), middle > today ? `the gap is ${((middle / today - 1) * 100).toFixed(1)}% bigger` : `${((1 - middle / today) * 100).toFixed(1)}% of the gap closed`, hash);
    assert.equal((await open("spending.html", hash)).text("closed"), page.text("closed"));
  }
  const of = (low, middle, high) => { const share = gapClosed({ today: 1000, low, middle, high }); return [closedWords(share.middle), closedRange(share)]; };
  assert.deepEqual(of(-200, -50, 100), ["the whole gap closed", "Gap closed: 90.0% to all of it."]);
  assert.deepEqual(of(-200, -50, -10), ["the whole gap closed", "Gap closed: all of it."]);
  assert.deepEqual(of(0.1, 0.2, 0.3), ["99.9% of the gap closed", "Gap closed: 99.9%."]);
  assert.deepEqual(of(1010, 1020, 1030), ["the gap is 2.0% bigger", "Gap added: 1.0% to 3.0%."]);
  assert.deepEqual(of(990, 1005, 1020), ["the gap is 0.5% bigger", "Gap: 2.0% bigger to 1.0% closed."]);
  assert.deepEqual(of(1000, 1000, 1000), ["0.0% of the gap closed", "Gap closed: 0.0%."]);
});

test("what the site says about the interest check matches the check", () => {
  const rows = read("data/raw/cbo/61912-calculator-results.csv").trim().split(/\r?\n/).slice(1).map((line) => -Number(line.split(",").at(-1)));
  const plans = [Array(10).fill(250), Array(10).fill(750), [100, 189, 278, 367, 456, 544, 633, 722, 811, 900]];
  assert.equal(INTEREST_CHECKED.inOneYear, Math.max(...plans.flat()));
  // None of the seven changes we checked sets off the warning, and the limits are no wider than they need to be.
  const scenarios = Object.values(interest.scenarios).map((s) => Object.entries(s.changeInPrimaryDeficit).filter(([y]) => y >= 2027).map(([, v]) => -v));
  const totals = [...plans, ...scenarios].map((list) => {
    const ours = interestSaved(interest.averageInterestRate, Object.fromEntries(list.map((v, i) => [2027 + i, v]))).total;
    assert.equal(pastInterestCheck(list, ours), false, String(ours));
    return ours;
  });
  assert.deepEqual([INTEREST_CHECKED.saved, INTEREST_CHECKED.added], [Math.ceil(Math.max(...totals)), Math.ceil(-Math.min(...totals))]);
  // "3 to 4 percent high" by 2036, as both pages say.
  const last = read("data/raw/cbo/61912-calculator-results.csv").trim().split(/\r?\n/).slice(1).map((line) => -Number(line.split(",")[12]));
  plans.forEach((plan, i) => {
    const high = Math.round((interestSaved(interest.averageInterestRate, Object.fromEntries(plan.map((v, k) => [2027 + k, v]))).byYear[2036] / last[i] - 1) * 100);
    assert.ok(high >= 3 && high <= 4, String(high));
  });
  const how = read("site/how-it-works.html"), table = cells(/<tbody id="calculator">(.*?)<\/tbody>/s.exec(how)[1]).split(" | ");
  const by = (list) => Object.fromEntries(list.map((v, i) => [2027 + i, v]));
  assert.deepEqual(table, plans.flatMap((plan, i) => {
    const ours = interestSaved(interest.averageInterestRate, by(plan)).total;
    return [ours.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), rows[i].toLocaleString("en-US"), `+${((ours / rows[i] - 1) * 100).toFixed(1)}%`];
  }));
  assert.ok(pastInterestCheck([901], 10) && pastInterestCheck([1], 1612) && pastInterestCheck([-1], -208));
});

test("the plan box lists every choice, and Remove takes away only that one", () => {
  const { plan } = readLink("#v2&tax=2027-ss_15.4-corp_23-22_0&spend=raises.freeze&fund=cap_E2.1-benefits_A1");
  const items = planItems(plan, starts, spending);
  assert.deepEqual(items.map((i) => i.id), ["brackets", "payrollRate", "cap", "corporateRate", "raises", "freeze", "benefits"]);
  assert.deepEqual(items.filter((i) => i.note).map((i) => i.id), ["payrollRate", "benefits"]); // a rough number, and one that is not counted
  assert.match(items.at(-1).note, /Not counted/);
  for (const item of items) assert.deepEqual(planItems(without(plan, item), starts, spending).map((i) => i.id), items.map((i) => i.id).filter((id) => id !== item.id));
  assert.equal(writeLink(items.reduce(without, plan)), "");
  assert.deepEqual(planItems(NO_CHANGE, starts, spending), []);
});

const PLAN = "#v2&tax=2027-ss_13.4-corp_23&spend=premiums.freeze&fund=benefits_A1";
const settle = () => new Promise((done) => setTimeout(done, 60));
const press = (page, i) => page.act("my-plan-items", "click", { closest: () => ({ dataset: { removeChoice: String(i) } }) });
test("the box shows the same numbers on every page, and its buttons work there", async () => {
  const seen = new Set();
  for (const page of ["index.html", "social-security.html", "how-it-works.html"]) {
    const p = await open(page, PLAN);
    await settle();
    assert.equal(p.get("my-plan-box").hidden, false, page);
    seen.add(p.text("my-plan-summary").replace(/ 2028 borrowing: .*/, ""));
    // The home page shows what is borrowed just above, so its box does not repeat it.
    if (page !== "index.html") assert.match(p.text("my-plan-summary"), / 2028 borrowing: about \$1\.\d\d trillion\.$/);
    press(p, 2); // the Medicare premium
    assert.equal(p.place.hash, PLAN.replace("premiums.", ""), page);
    assert.equal(p.get("my-plan-items").children.length, 4);
    p.act("my-plan-over", "click", {});
    assert.equal(p.get("my-plan-box").hidden, true);
    assert.ok(!p.place.hash.includes("v2"), page);
    assert.equal(Item.focused, { "index.html": "levers", "social-security.html": "changes", "how-it-works.html": "how-title" }[page]);
  }
  assert.equal(seen.size, 1);
  assert.match([...seen][0], /^Taxes: 2 changes\. Spending: 2 changes\. Social Security benefits: 1 choice\.$/);
});

test("examples are open at first, and fold once there is a plan", async () => {
  for (const [hash, open_] of [["", true], ["#plan-2027-ss_13.4", false], ["#v2&spend=freeze", false]]) {
    const home = await open("index.html", hash);
    assert.equal(home.get("examples-box").open, open_, hash);
    // Picking one does not close them.
    home.get("examples-box").open = true;
    home.act("examples", "click", { dataset: { i: "0" } });
    assert.equal(home.get("examples-box").open, true);
    // Using a control does, and going back to today's law opens them.
    home.act("cap", "change", { value: "E2.1" });
    assert.equal(home.get("examples-box").open, false);
    home.act("my-plan-over", "click", {});
    assert.equal(home.get("examples-box").open, true);
  }
});

test("the box is just under the result, and shows as soon as anything has changed", async () => {
  for (const page of ["index", "spending", "social-security"]) assert.match(read(`site/${page}.html`), /<div class="result"(?:(?!<\/div>)[\s\S])*<\/div>\s*(<p id="later" class="later">&nbsp;<\/p>\s*)?(<p id="live" class="hidden" role="status"><\/p>\s*)?(<div id="whole-plan">\s*)?<div id="my-plan-box" hidden><\/div>\s*<p id="done"/, page);
  const home = await open("index.html");
  home.act("cap", "change", { value: "E2.1" });
  assert.equal(home.get("my-plan-box").hidden, false);
  assert.deepEqual([home.get("my-plan-no-spending").hidden, home.get("reset").hidden], [false, false]);
  assert.match(home.text("my-plan-box"), /Spending: none yet\. Change the spending/);
  const ss = await open("social-security.html", "#rate=2");
  await settle();
  assert.equal(ss.get("my-plan-box").hidden, false);
  // With only spending, there are no taxes to reset.
  const spend = await open("index.html", "#v2&spend=freeze");
  assert.deepEqual([spend.get("my-plan-no-spending").hidden, spend.get("reset").hidden], [true, true]);
  // At most two buttons on a page clear anything.
  for (const [page, buttons] of [["index.html", 2], ["spending.html", 1], ["social-security.html", 1], ["how-it-works.html", 1]]) {
    const p = await open(page, PLAN), html = read(`site/${page}`) + p.get("my-plan-box").innerHTML;
    assert.equal((html.match(/>(Reset the taxes|Start over)</g) ?? []).length, buttons, page);
    assert.equal((html.match(/>Copy link<span class="long"> to your plan</g) ?? []).length, 1, page);
  }
});

test("the box stays hidden with nothing to show, and flags two ways to make raises smaller", async () => {
  for (const [page, hash] of [["index.html", ""], ["spending.html", ""], ["how-it-works.html", "#interest"], ["social-security.html", ""]]) {
    const p = await open(page, hash);
    await settle();
    assert.equal(p.get("my-plan-box").hidden, true, page);
  }
  const both = await open("index.html", "#v2&spend=raises&fund=benefits_A1");
  assert.match(both.text("my-plan-notes"), /two ways to make yearly raises smaller.*Only the one from the spending page is counted/);
});

test("the two interest numbers have different names, and the page says why they differ", async () => {
  const home = await open("index.html"), split = () => home.text("decided");
  assert.match(split(), /Net interest: \$138, 14%.*Net interest is \$138 here, and “Interest on the debt” above is \$154\. This one subtracts some interest the government receives, and it is for 2025, not 2026\./);
  home.act("years", "click", { dataset: { year: "2025" } });
  home.act("units", "click", { dataset: { unit: "billions" } });
  assert.match(split(), /Net interest is \$970 billion here, and “Interest on the debt” above is \$1\.03 trillion\. This one subtracts some interest the government receives\./);
});

test("each thing has one name on every page", async () => {
  const files = ["index.html", "spending.html", "social-security.html", "how-it-works.html", "app.js", "balance.js", "plan-box.js", "spending.js", "spending-words.js", "social-security.js", "social-security-words.js"];
  for (const file of files) assert.doesNotMatch(read(`site/${file}`), /Cap on taxed pay|\bNow: |Copy link to (?!your plan)|to these (settings|choices)|has none\)|Back to today’s law<|Remove the spending changes|less borrowing`|more borrowing`/, file);
  assert.match(read("site/plan-box.js"), />Copy link<span class="long"> to your plan</);
  // When there is money left over, the comparison says it is borrowing.
  const over = await open("index.html", "#brackets-2027-70_0");
  assert.match(over.text("range"), /Today’s law: borrowing \$2\.08 trillion\.$/);
  assert.match(over.text("later"), /left over\. Today’s law: borrowing \$3\.12 trillion\.$/);
  assert.match((await open("index.html", "#v2&spend=freeze.medicaid")).text("balance-parts"), /Freeze[^:]*: lowers borrowing by \$\d+ billion in 2028 and \$\d+ billion in 2036\./);
  // The cap's amount after added benefits is the one beside the choice.
  const cap = await open("index.html", "#v2&fund=cap_E3.1"), net = /^Lowers borrowing by (\$[\d.]+ billion)/.exec(cap.text("cap-effect"))[1];
  assert.ok(cap.text("cap").includes(`Lowers borrowing by ${net} in 2028`));
});

test("words that are no longer true are gone", () => {
  for (const file of ["index.html", "app.js", "how-it-works.html"]) assert.doesNotMatch(read(`site/${file}`), /changes taxes only|does not count spending|not tested changes that big|not tested the interest|bigger than any we tested|are planned/, file);
  // The cap and rates up to 4 points higher now count.
  for (const file of ["index.html", "app.js", "how-it-works.html", "how.js", "plan-box.js", "balance.js", "social-security.html", "link.js"])
    assert.doesNotMatch(read(`site/${file}`), /Count 2 points|stops at 2 points because|math stops at|for information|why there is no slider|leaves them out of the balance|by up to 2 points|This is not in the balance/, file);
  assert.equal(Object.keys(SPENDING).length, 9);
});
