// The Social Security page. Every number comes from data/social-security-page.json.
import { exact } from "./format.js";
import { CHECK_YEAR, codeFromHash, codeLink, describe, findChange, gapText, isChangeHash } from "./social-security-words.js";

const $ = (id) => document.getElementById(id);
const load = async (name) => (await fetch(new URL(`../data/${name}`, import.meta.url))).json();
let data, change = null, speak;

// ---- Charts ----

const WIDTH = 1000, HEIGHT = 200;
// lines: [{ kind, name, values, unit }], one value a year from the first year. The top is a round number.
function lineChart(id, lines, { step, unit, say, lastYear = data.lastYear }) {
  const count = lastYear - data.firstYear;
  const top = Math.ceil(Math.max(...lines.flatMap((l) => l.values)) / step) * step;
  const x = (i) => (i / count) * WIDTH, y = (v) => HEIGHT - (v / top) * HEIGHT;
  const path = (values) => values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  $(id).innerHTML = `<ul class="lines-key">${lines.map((l) => `<li class="${l.kind}">${l.name}</li>`).join("")}</ul>
    <div class="steps" aria-hidden="true"><div class="y"><span>${unit(top)}</span><span>${unit(top / 2)}</span><span>${unit(0)}</span></div>
      <svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="none"><path class="grid" d="M0,${HEIGHT / 2}H${WIDTH}"/>${lines.map((l) => `<path class="${l.kind}" d="${path(l.values)}"/>`).join("")}<path class="cross" d=""/></svg>
      <div class="x">${[0, 1, 2, 3].map((k) => `<span>${data.firstYear + Math.round((k * count) / 3)}</span>`).join("")}</div></div>
    <p class="readout" aria-hidden="true"></p>`;
  const svg = $(id).querySelector("svg"), cross = svg.querySelector(".cross"), readout = $(id).querySelector(".readout");
  const show = (i) => {
    cross.setAttribute("d", `M${x(i)},0V${HEIGHT}`);
    readout.textContent = `${data.firstYear + i}: ${say(i)}`;
  };
  const point = (e) => {
    const box = svg.getBoundingClientRect();
    show(Math.max(0, Math.min(count, Math.round(((e.clientX - box.left) / box.width) * count))));
  };
  svg.addEventListener("pointermove", point);
  svg.addEventListener("pointerdown", point);
  show(CHECK_YEAR - data.firstYear);
}

const perHundred = (v) => `$${v.toFixed(2)}`;
function moneyChart(id, picked) {
  const now = picked ?? data.today, was = data.today;
  lineChart(id, [
    ...(picked ? [{ kind: "was-in", name: "Money in, today’s law", values: was.moneyIn }, { kind: "was-out", name: "Money out, today’s law", values: was.moneyOut }] : []),
    { kind: "money-in", name: picked ? "Money in, with this change" : "Money in", values: now.moneyIn },
    { kind: "money-out", name: picked ? "Money out, with this change" : "Money out", values: now.moneyOut },
  ], { step: 10, unit: (v) => `$${v}`, say: (i) => `${perHundred(now.moneyIn[i])} in, ${perHundred(now.moneyOut[i])} out${picked ? `. Today’s law: ${perHundred(was.moneyIn[i])} in, ${perHundred(was.moneyOut[i])} out` : ""}` });
}
const levelText = (values, i) => (values[i] === undefined ? "run out" : `${Math.round(values[i])}%`);
function levelChart(picked) {
  const was = data.today.januaryLevel;
  // Most lines end by 2036, so the chart stops soon after the longer one instead of running to 2100.
  const lastYear = Math.max(2040, data.firstYear + Math.max(was.length, picked?.januaryLevel.length ?? 0) - 1);
  lineChart("level-chart", [
    ...(picked ? [{ kind: "was-in", name: "Today’s law", values: was }, { kind: "money-in", name: "With this change", values: picked.januaryLevel }]
      : [{ kind: "money-in", name: "Today’s law", values: was }]),
  ], { lastYear, step: 100, unit: (v) => `${v}%`, say: (i) => (picked ? `${levelText(picked.januaryLevel, i)}. Today’s law: ${levelText(was, i)}` : levelText(was, i)) });
}

function ratesTable(caption, r) {
  return `<table><caption>${caption} Money is dollars for each $100 of taxed pay. A minus means more goes out than comes in. The level is the funds on January 1, as a percent of the year’s cost. Rounding can make a gap look off by 0.01.</caption>
    <thead><tr><th scope="col">Year</th><th scope="col">In</th><th scope="col">Out</th><th scope="col">Gap</th><th scope="col">Level</th></tr></thead>
    <tbody>${r.moneyIn.map((v, i) => `<tr><th scope="row">${data.firstYear + i}</th><td>${v.toFixed(2)}</td><td>${r.moneyOut[i].toFixed(2)}</td><td>${r.balance[i].toFixed(2).replace("-", "−")}</td><td>${levelText(r.januaryLevel, i)}</td></tr>`).join("")}</tbody></table>`;
}

// ---- The story ----

function showStory() {
  const { dollars, runsOutIn } = data.today, most = Math.max(...dollars.map((d) => d.left));
  $("fund-chart").innerHTML = dollars.map((d) => `<div><span>${(d.left / 1000).toFixed(1)}T</span><i style="height:${((d.left / most) * 180).toFixed(0)}px"></i><span>’${String(d.year).slice(2)}</span></div>`).join("")
    + `<div><span>Runs out</span><span>’${String(runsOutIn).slice(2)}</span></div>`;
  $("fund-table").innerHTML = `<table><caption>Billions of dollars, calendar years, both funds together. The Trustees print dollar amounts through ${dollars.at(-1).year}. The funds run out in ${runsOutIn}.</caption>
    <thead><tr><th scope="col">Year</th><th scope="col">Money in</th><th scope="col">Interest</th><th scope="col">Money out</th><th scope="col">Left at year end</th></tr></thead>
    <tbody>${dollars.map((d) => `<tr><th scope="row">${d.year}</th><td>${exact(d.in)}</td><td>${exact(d.interest)}</td><td>${exact(d.out)}</td><td>${exact(d.left)}</td></tr>`).join("")}</tbody></table>`;
  moneyChart("today-chart", null);
  $("today-table").innerHTML = ratesTable("Today’s law, both funds together.", data.today);

  $("cbo-table").innerHTML = `<table><caption>CBO, December 2026. The effect is percent of taxed pay over 75 years. CBO’s gap is ${data.facts.cbo.shortfall75}. Changes are compared with today’s law. The run-out years in this table are calendar years, while CBO’s dates for today’s law are fiscal years.</caption>
    <thead><tr><th scope="col">Change</th><th scope="col">Effect</th><th scope="col">Retirement fund runs out</th><th scope="col">Both funds run out</th></tr></thead>
    <tbody>${data.facts.cboChanges.map((c) => `<tr><th scope="row"><a href="${c.source.url}">${c.name}</a></th><td>${c.effect75.toFixed(1)}</td><td>${c.retirement}</td><td>${c.combined}</td></tr>`).join("")}</tbody></table>`;

  const { sources: s, facts: f } = data;
  const list = [
    [f.trustees.source, "run-out years and the share of benefits that could be paid"], [f.range.source, "the range for the run-out years"],
    [s.rates, "yearly money in and money out, as a percent of taxed pay"], [s.dollars, "yearly dollars"], [s.taxedPay, "taxed pay, used for the 2034 fund level"],
    [s.changes, "the full list of changes, with links to the yearly tables"], [f.cbo.source, "CBO’s projections and what the law says"],
  ];
  $("source-list").innerHTML = list.map(([x, note]) => `<li><a href="${x.url}">${x.name}, ${x.year}</a>: ${note}</li>`).join("") + "<li>All retrieved December 29, 2026.</li>";
}

// ---- Picking a change ----

const choice = (code, name) => `<label><input type="radio" name="change" value="${code}"${code ? "" : " checked"}> <span>${name}</span></label>`;
function showChoices() {
  $("picks").innerHTML = choice("", "Today’s law, no change") + data.groups.map((g, i) =>
    `<fieldset aria-describedby="about-${i}"><legend>${g.name}</legend><p class="note" id="about-${i}">${g.about}</p>${g.changes.map((c) => choice(c.code, c.name)).join("")}</fieldset>`).join("");
}

function update() {
  const words = describe(data, change), gap = (change ?? data.today).gap2100;
  $("headline").textContent = words.headline;
  $("result-more").textContent = words.more;
  $("detail-title").textContent = change ? change.name : "Today’s law";
  $("why").textContent = words.why;
  $("why").hidden = !words.why;
  const row = (name, value, was) => `<div><dt>${name}</dt><dd><b>${value}</b>${change ? ` Today’s law: ${was}` : ""}</dd></div>`;
  const run = (year) => year ?? `Not through ${data.lastYear}`;
  $("measures").innerHTML = row("Both funds together run out", run(change ? change.runsOutIn : data.today.runsOutIn), run(data.today.runsOutIn))
    + row(`Fund level, January 1, ${CHECK_YEAR}`, words.now === null ? "Already run out" : `${words.now}% of a year’s cost`, `${words.before}%`)
    + row("75-year gap", words.share, gapText(data.today.shortfall75))
    + row(`Gap in ${data.lastYear} alone`, gapText(gap), gapText(data.today.gap2100));
  moneyChart("change-chart", change);
  levelChart(change);
  $("change-table").innerHTML = ratesTable(change ? `${change.name}. Both funds together.` : "Today’s law, both funds together.", change ?? data.today);
  $("official").innerHTML = change ? `<details><summary>Read the official description</summary><p>${change.official}</p><p class="note"><a href="${change.url}">The actuaries’ yearly table for this change (${change.code})</a></p></details>` : "";
  for (const input of $("picks").elements) if (input.type === "radio") input.checked = input.value === (change?.code ?? "");
  $("reset").disabled = !change;
  $("done").textContent = "";
}
function pick(code) {
  change = findChange(data, code);
  update();
  const words = describe(data, change);
  clearTimeout(speak);
  speak = setTimeout(() => ($("live").textContent = [words.headline, words.more, words.why].filter(Boolean).join(". ").replaceAll("..", ".")), 700);
  try { history.replaceState(null, "", link()); } catch { /* the link button still works */ }
}
const link = () => location.href.split("#")[0] + codeLink(change?.code);

function openLink() {
  if (!isChangeHash(location.hash)) return false;
  const found = findChange(data, codeFromHash(location.hash));
  change = found;
  update();
  $("problem").textContent = found ? "" : "We could not find the change in that link, so this page shows today’s law.";
  $("problem").hidden = Boolean(found);
  $(found ? "changes" : "problem").scrollIntoView();
  return true;
}

try {
  data = await load("social-security-page.json");
  showStory();
  showChoices();
  update();
  $("picks").addEventListener("change", (e) => pick(e.target.value));
  $("picks").addEventListener("submit", (e) => e.preventDefault());
  $("reset").addEventListener("click", () => {
    pick("");
    $("picks").querySelector("input").focus();
    $("done").textContent = "Back to today’s law.";
  });
  $("share").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(link()); $("done").textContent = "Link copied."; }
    catch { $("done").textContent = `Copy this link: ${link()}`; }
  });
  // Moves down without changing the address, so a reload keeps the choice.
  $("to-charts").addEventListener("click", (e) => {
    e.preventDefault();
    $("detail-title").scrollIntoView();
    $("detail-title").focus({ preventScroll: true });
  });
  addEventListener("hashchange", openLink);
  // The charts push the page down, so go back to the part the link asked for.
  if (!openLink() && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
} catch (error) {
  console.error(error);
  $("problem").textContent = "This page could not load its data. Try reloading it.";
  $("problem").hidden = false;
}
