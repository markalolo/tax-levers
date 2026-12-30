// The Social Security page. Its numbers come from data/social-security-page.json, and the dates from engine/retirement-fund.js.
import { exact } from "./format.js";
import { GROUPS, NONE, describe, gapText, isPlanHash, isToday, pickedNames, planLink, prepare, readPlan, workOut } from "./social-security-words.js";

const $ = (id) => document.getElementById(id);
const load = async (name) => (await fetch(new URL(`../data/${name}`, import.meta.url))).json();
let data, model, before, picks = { ...NONE }, speak;

// ---- The chart ----

const WIDTH = 1000, HEIGHT = 200;
const perHundred = (v) => `$${v.toFixed(2)}`;
const yearList = () => Array.from({ length: data.lastYear - data.firstYear + 1 }, (_, i) => data.firstYear + i);
// Dollars in and out for each $100 of taxed pay, one of each a year.
const flows = (result) => ({
  in: yearList().map((y) => model.law.incomeRate[y] + result.change.incomeRate[y]),
  out: yearList().map((y) => model.law.costRate[y] + result.change.costRate[y]),
});

function moneyChart(id, now, was) {
  const lines = [
    ...(was ? [{ kind: "was-in", name: "Money in, today’s law", values: was.in }, { kind: "was-out", name: "Money out, today’s law", values: was.out }] : []),
    { kind: "money-in", name: was ? "Money in, your choices" : "Money in", values: now.in },
    { kind: "money-out", name: was ? "Money out, your choices" : "Money out", values: now.out },
  ];
  const count = data.lastYear - data.firstYear, top = Math.ceil(Math.max(...lines.flatMap((l) => l.values)) / 10) * 10;
  const x = (i) => (i / count) * WIDTH, y = (v) => HEIGHT - (v / top) * HEIGHT;
  const path = (values) => values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  $(id).innerHTML = `<ul class="lines-key">${lines.map((l) => `<li class="${l.kind}">${l.name}</li>`).join("")}</ul>
    <div class="steps" aria-hidden="true"><div class="y"><span>$${top}</span><span>$${top / 2}</span><span>$0</span></div>
      <svg viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="none"><path class="grid" d="M0,${HEIGHT / 2}H${WIDTH}"/>${lines.map((l) => `<path class="${l.kind}" d="${path(l.values)}"/>`).join("")}<path class="cross" d=""/></svg>
      <div class="x">${[0, 1, 2, 3].map((k) => `<span>${data.firstYear + Math.round((k * count) / 3)}</span>`).join("")}</div></div>
    <p class="readout" aria-hidden="true"></p>`;
  const svg = $(id).querySelector("svg"), cross = svg.querySelector(".cross"), readout = $(id).querySelector(".readout");
  const show = (i) => {
    cross.setAttribute("d", `M${x(i)},0V${HEIGHT}`);
    readout.textContent = `${data.firstYear + i}: ${perHundred(now.in[i])} in, ${perHundred(now.out[i])} out${was ? `. Today’s law: ${perHundred(was.in[i])} in, ${perHundred(was.out[i])} out` : ""}`;
  };
  const point = (e) => {
    const box = svg.getBoundingClientRect();
    show(Math.max(0, Math.min(count, Math.round(((e.clientX - box.left) / box.width) * count))));
  };
  svg.addEventListener("pointermove", point);
  svg.addEventListener("pointerdown", point);
  show(data.facts.trustees.retirementRunsOut - data.firstYear);
}

// ---- The parts that do not change ----

function showFixedParts() {
  const { dollars, facts: f, sources: s } = data, runsOut = f.trustees.retirementRunsOut, most = Math.max(...dollars.map((d) => d.left));
  $("fund-chart").innerHTML = dollars.map((d) => `<div><span>${(d.left / 1000).toFixed(1)}T</span><i style="height:${((d.left / most) * 140).toFixed(0)}px"></i><span>’${String(d.year).slice(2)}</span></div>`).join("")
    + `<div><span>Runs out</span><span>’${String(runsOut).slice(2)}</span></div>`;
  $("fund-table").innerHTML = `<table><caption>The retirement fund, billions of dollars, calendar years. ${dollars[0].year} is actual. It is projected to run out in ${runsOut}.</caption>
    <thead><tr><th scope="col">Year</th><th scope="col">Money in</th><th scope="col">Interest</th><th scope="col">Money out</th><th scope="col">Left at year end</th></tr></thead>
    <tbody>${dollars.map((d) => `<tr><th scope="row">${d.year}</th><td>${exact(d.in)}</td><td>${exact(d.interest)}</td><td>${exact(d.out)}</td><td>${exact(d.left)}</td></tr>`).join("")}</tbody></table>`;

  const names = Object.fromEntries(GROUPS.flatMap((g) => g.choices.map((c) => [c.code, c.name])));
  const official = [["Tax rate, the table we scale from", data.rateTable], ...data.changes.map((c) => [names[c.code], c])];
  $("official-list").innerHTML = official.map(([name, c]) => `<li><b>${name}.</b> ${c.official} <a href="${c.url}">Official yearly table, ${c.code}</a></li>`).join("");
  const list = [
    [f.trustees.source, "today’s date and the share of benefits that could be paid"], [f.range.source, "the worse and better cases"],
    [s.rates, "yearly money in and money out"], [s.economy, "taxed pay and interest"], [s.dollars, "the retirement fund’s dollars"],
    [s.split, "how the tax is split between the two funds"], [s.changes, "all the official changes"], [s.pair, "the one example of a rate and cap change together"],
    [f.cbo.source, "CBO’s projections and what the law says"], [f.cboRemoveCap.source, "CBO’s date if the cap is removed"],
    [f.cboCovered.source, "the share of all pay that is under the cap"],
  ];
  $("source-list").innerHTML = list.map(([x, note]) => `<li><a href="${x.url}">${x.name}, ${x.year}</a>: ${note}</li>`).join("") + "<li>All retrieved December 29, 2026.</li>";

  const choice = (g, code, name, small) => `<label><input type="radio" name="${g.id}" value="${code}"${code ? "" : " checked"}> <span>${name}${small ? `<small>${small}</small>` : ""}</span></label>`;
  $("picks").innerHTML = GROUPS.map((g) => `<fieldset aria-describedby="about-${g.id}"><legend>${g.name}</legend><p class="note" id="about-${g.id}">${g.about}</p>${choice(g, "", "No change")}${g.choices.map((c) => choice(g, c.code, c.name, c.small)).join("")}</fieldset>`).join("");
}

// ---- Picking changes ----

function yearTable(result) {
  const { in: moneyIn, out } = flows(result);
  return `<table><caption>${isToday(picks) ? "Today’s law, our math." : "Our estimate with your choices."} Money is dollars for each $100 of taxed pay. A minus means more goes out than comes in. What is left is billions of dollars at the end of the year.</caption>
    <thead><tr><th scope="col">Year</th><th scope="col">In</th><th scope="col">Out</th><th scope="col">Gap</th><th scope="col">Left</th></tr></thead>
    <tbody>${yearList().map((y, i) => {
      const left = result.byYear[y]?.fund;
      return `<tr><th scope="row">${y}</th><td>${moneyIn[i].toFixed(2)}</td><td>${out[i].toFixed(2)}</td><td>${(moneyIn[i] - out[i]).toFixed(2).replace("-", "−")}</td><td>${left === undefined || left < 0 ? "Run out" : Math.round(left).toLocaleString("en-US")}</td></tr>`;
    }).join("")}</tbody></table>`;
}

function update() {
  const result = workOut(model, picks), words = describe(data, picks, result), today = isToday(picks), names = pickedNames(picks);
  $("headline").textContent = words.headline;
  $("result-more").textContent = words.more;
  $("result-cbo").innerHTML = words.official ? `<a href="${words.official.url}">${words.official.text}</a>` : "";
  $("picked").innerHTML = (today ? ["Today’s law, no change"] : names).map((n) => `<li>${n}</li>`).join("");
  $("notes").innerHTML = words.notes.map((n) => `<li>${n}</li>`).join("");
  $("notes").hidden = !words.notes.length;
  const row = (name, value) => `<div><dt>${name}</dt><dd><b>${value}</b></dd></div>`;
  $("measures").innerHTML = (words.payable === null ? "" : row(`Share of benefits the money coming in would cover, ${words.payableWhen}`, `About ${words.payable}%`)) + row(`Gap in ${data.lastYear}`, gapText(words.gap));
  moneyChart("change-chart", flows(result), today ? null : before);
  $("change-table").innerHTML = yearTable(result);
  for (const input of $("picks").querySelectorAll("input")) input.checked = input.value === picks[input.name];
  $("reset").disabled = today;
  $("done").textContent = "";
  return words;
}
function pick(next) {
  picks = next;
  const words = update();
  $("problem").hidden = true;
  clearTimeout(speak);
  speak = setTimeout(() => ($("live").textContent = [words.headline, words.more, words.official?.text, ...words.notes].filter(Boolean).map((t) => t.replace(/\.$/, "")).join(". ")), 700);
  try { history.replaceState(null, "", link()); } catch { /* the link button still works */ }
}
const link = () => location.href.split("#")[0] + planLink(picks);

function openLink() {
  if (!isPlanHash(location.hash)) return false;
  const found = readPlan(location.hash);
  picks = found ?? { ...NONE };
  update();
  $("problem").textContent = found ? "" : "This page no longer has a choice in that link, or the link is not complete. It shows today’s law instead.";
  $("problem").hidden = Boolean(found);
  $(found ? "changes" : "problem").scrollIntoView();
  return true;
}

try {
  data = await load("social-security-page.json");
  model = prepare(data);
  before = flows(workOut(model, NONE));
  showFixedParts();
  update();
  $("picks").addEventListener("change", (e) => pick({ ...picks, [e.target.name]: e.target.value }));
  $("picks").addEventListener("submit", (e) => e.preventDefault());
  $("reset").addEventListener("click", () => {
    pick({ ...NONE });
    $("picks").querySelector("input").focus();
    $("done").textContent = "Back to today’s law.";
  });
  $("share").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(link()); $("done").textContent = "Link copied."; }
    catch { $("done").textContent = `Copy this link: ${link()}`; }
  });
  // Moves down without changing the address, so a reload keeps the choices.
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
