// The research pages: links resolve, every outside link has a name, and typed numbers match the saved records.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url), folder = new URL("site/research/", root);
const files = readdirSync(folder).filter((f) => f.endsWith(".html"));
const pages = Object.fromEntries(files.map((f) => [f, readFileSync(new URL(f, folder), "utf8")]));
const data = (name) => JSON.parse(readFileSync(new URL(`data/${name}.json`, root), "utf8"));
const strip = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const ids = (html) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const links = (html) => [...html.matchAll(/<a\b[^>]*\shref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ to: m[1], words: strip(m[2]) }));
const show = (n, digits = 1) => Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

test("every link inside the site goes to a real page and a real spot on it", () => {
  for (const [file, html] of Object.entries(pages)) {
    assert.equal(new Set(ids(html)).size, ids(html).length, `${file} uses an id twice`);
    for (const { to } of links(html).filter((l) => !/^https?:/.test(l.to))) {
      const [path, spot] = to.split("#"), target = new URL(path || file, folder);
      assert.ok(existsSync(target) && target.pathname.endsWith(".html"), `${file} links to ${to}`);
      if (spot) assert.ok(ids(readFileSync(target, "utf8")).includes(spot), `${file} links to a missing spot, ${to}`);
    }
  }
});

test("the overview links to every page, and every page links back", () => {
  const listed = pages["index.html"].split('id="organizations"')[1].split("<h2")[0];
  for (const file of files.filter((f) => f !== "index.html")) {
    assert.ok(links(listed).some((l) => l.to === file), `${file} is not in the list`);
    assert.ok(links(pages[file]).some((l) => l.to === "index.html"), `${file} has no way back`);
  }
});

test("every outside link is secure and says what it opens", () => {
  let count = 0;
  for (const [file, html] of Object.entries(pages)) for (const { to, words } of links(html)) {
    if (!/^https?:/.test(to)) continue;
    count++;
    assert.match(to, /^https:/, `${file}: ${to}`);
    assert.ok(words, `${file}: ${to} has no words`);
    assert.doesNotMatch(words, /^(here|link|source|this page|click here|https?:.*)$/i, `${file}: ${to}`);
  }
  assert.ok(count > 100);
});

test("every source has a title, a line on who and when, what it found, and how it was used", () => {
  let count = 0;
  for (const [file, html] of Object.entries(pages)) for (const block of html.split("<h3 ").slice(1)) {
    const name = `${file}: ${strip(block.slice(block.indexOf(">") + 1)).slice(0, 60)}`;
    assert.match(block, /^id="[\w-]+"><cite><a href="https:[^"]+">[^<]+<\/a><\/cite><\/h3>\s*<p class="note">[^<]+/, name);
    assert.match(block.split("</p>")[0], /(Opened|Read|opened)[^.]* (December (29|30)|January 1, 2027)/, `${name}: when it was read`);
    assert.match(block, /<dt>What it found<\/dt>/, name);
    assert.match(block, /<dt>How this site used it<\/dt>/, name);
    count++;
  }
  assert.ok(count > 50);
});

test("the pages work with a keyboard and a screen reader, as far as the HTML shows", () => {
  for (const [file, html] of Object.entries(pages)) {
    assert.equal((html.match(/<h1/g) ?? []).length, 1, file);
    assert.match(html, /<html lang="en">/);
    assert.match(html, /class="skip" href="#text"/);
    assert.equal((html.match(/<table[ >]/g) ?? []).length, (html.match(/<div class="scroll wide" tabindex="0" role="region" aria-label="[^"]+"><table(?: class="text")?>\s*<caption>/g) ?? []).length, `${file}: a table is not in a labeled scroll box`);
    for (const [table] of html.matchAll(/<table[ >][\s\S]*?<\/table>/g)) {
      const columns = table.match(/<th scope="col">/g).length;
      for (const [row] of table.split("<tbody>")[1].matchAll(/<tr>[\s\S]*?<\/tr>/g)) assert.equal(row.match(/<th scope="row">|<td>/g).length, columns, `${file}: ${strip(row)}`);
    }
  }
});

test("our own words follow the writing rules", () => {
  // Titles in <cite> are the publisher's words, and one has a long dash.
  for (const [file, html] of Object.entries(pages)) {
    const ours = strip(html.replace(/<cite>[\s\S]*?<\/cite>/g, ""));
    assert.doesNotMatch(ours, /—|–/, file);
    assert.doesNotMatch(ours, /\b(fair|unfair) share\b|\bunfair\b|bankrupt/i, file);
    assert.doesNotMatch(ours, /undefined|NaN/, file);
  }
});

test("CBO's numbers match the saved ones", () => {
  const has = (file, ...numbers) => { for (const n of numbers) assert.ok(strip(pages[file]).includes(n), `${file} should show ${n}`); };
  has("cbo-options-2026.html", ...data("cbo-tests").rows.map((r) => show(r.tenYear)));
  has("cbo.html", ...data("cbo-tests-older").editions.flatMap((e) => e.rows).map((r) => show(r.tenYear)));
  const payroll = data("cbo-tests-payroll").editions;
  has("cbo.html", ...payroll.slice(0, 2).flatMap((e) => e.rows).map((r) => show(r.tenYear)));
  has("cbo-options-2026.html", ...payroll.slice(2).flatMap((e) => e.rows).map((r) => show(r.tenYear)));
  has("cbo.html", ...data("cbo-tests-cap").editions.slice(1).flatMap((e) => e.rows).map((r) => show(r.tenYear)));
  const corporate = data("cbo-tests-corporate");
  has("cbo-options-2026.html", show(corporate.editions[0].tenYear));
  has("cbo.html", show(corporate.largerChange.tenYear, 0), ...corporate.editions.slice(1).map((e) => show(e.tenYear)));
});

test("the other groups' bracket numbers match the saved ones", () => {
  const [penn, foundation] = data("bracket-tests").groups, overview = strip(pages["index.html"]);
  for (const r of penn.rows) for (const text of [strip(pages["penn-wharton.html"]), overview]) assert.ok(text.includes(show(r.tenYear)));
  for (const r of foundation.rows) {
    for (const text of [strip(pages["tax-foundation.html"]), overview]) assert.ok(text.includes(show(r.tenYear)));
    assert.ok(strip(pages["tax-foundation.html"]).includes(show(r.tenYearDynamic)));
  }
});

test("spending rows match the saved ones", () => {
  const minus = (n) => `${n < 0 ? "−" : ""}${show(n)}`.replace(/\.0$/, "");
  for (const change of data("spending").changes.filter((c) => c.url.includes("budget-options"))) {
    const row = pages["cbo-options-2026.html"].match(new RegExp(`<tr><th scope="row"><cite><a href="${change.url}">[\\s\\S]*?</tr>`))[0];
    const shown = [...row.matchAll(/<td>([^<]*)<\/td>/g)].map((m) => m[1].replace(/\.0$/, ""));
    const saved = change.rows[change.use];
    assert.deepEqual(shown, [saved.byYear["2028"], saved.byYear["2036"], saved.tenYear].map(minus), change.name);
  }
});

test("the actuaries' letters and changes match the saved ones", () => {
  const csv = (path) => { const [head, ...rows] = readFileSync(new URL(`data/raw/ssa/${path}`, root), "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).map((l) => l.split(",")); return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]]))); };
  const page = pages["actuaries.html"], effects = csv("letters/effects.csv");
  for (const { letter, url } of csv("letters/letters.csv")) {
    const row = page.match(new RegExp(`<tr><th scope="row"><a href="${url}">[\\s\\S]*?</tr>`))[0], own = effects.filter((e) => e.letter === letter);
    const sum = own.filter((e) => e.kind === "provision").reduce((t, e) => t + (Number(e.effect_75) || 0), 0);
    assert.ok(row.includes(`<td>${sum.toFixed(2)}</td><td>${own.find((e) => e.kind === "total").effect_75}</td>`), letter);
  }
  const saved = [...csv("provisions/summary.csv").map((r) => [r.code, r.change_actuarial_balance]), ...csv("retirement/input-runs.csv").map((r) => [r.code, r.effect_75])];
  for (const code of ["E1.1", "E2.1", "E2.5", "E3.1", "A1", "B7.5"]) {
    const row = page.match(new RegExp(`<tr>(?:(?!</tr>)[\\s\\S])*<small>${code.replace(".", "\\.")}\\b[\\s\\S]*?</tr>`))[0];
    assert.equal(Number(row.match(/<td>([^<]*)<\/td>/)[1].replace("−", "-")), Number(saved.find(([c]) => c === code)[1]), code);
  }
});

test("every page has the same menu, the site's name, and the same footer", () => {
  const every = { ...pages, ...Object.fromEntries(["index", "spending", "social-security", "how-it-works"].map((p) => [`../${p}.html`, readFileSync(new URL(`site/${p}.html`, root), "utf8")])) };
  const current = { "../index.html": "Home", "../spending.html": "Change the spending", "../social-security.html": "Social Security", "../how-it-works.html": "How this works", "index.html": "Research" };
  const goesTo = { Home: "index.html", "Change the taxes": "index.html#levers", "Change the spending": "spending.html", "Social Security": "social-security.html", "How this works": "how-it-works.html", Research: "research/index.html" };
  assert.equal(Object.keys(every).length, 19);
  for (const [file, html] of Object.entries(every)) {
    const [header] = html.match(/<header class="band" id="top">[\s\S]*?<\/header>/), menu = links(header);
    assert.match(header, /<p class="brand">The Federal Gap<\/p>\s*<nav aria-label="On this site">/, file);
    assert.deepEqual(menu.map((l) => l.words), Object.keys(goesTo), file);
    // The page you are on is marked, and its link goes to the top. The rest go to the right page.
    // A source page is inside Research, so the menu marks that link too.
    assert.equal(header.includes('<a href="index.html" aria-current="true">Research</a>'), !current[file], file);
    assert.deepEqual([...header.matchAll(/<a href="#top" aria-current="page">([^<]+)</g)].map((m) => m[1]), current[file] ? [current[file]] : [], file);
    for (const { to, words } of menu.filter((l) => l.to !== "#top")) assert.equal(new URL(to, new URL(file, folder)).href, new URL(`site/${goesTo[words]}`, root).href, `${file}: ${words}`);
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)[0];
    assert.match(strip(footer), /^This is a teaching tool\. It is not an official score, tax advice, or an argument for any policy\. Sources, method, and limits$/, file);
  }
});
