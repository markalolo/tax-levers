// The research page on the debt since 1940: the debt, what was borrowed each year, and what moved the debt's share of GDP.
// Every number comes from data/debt-history.json. The math and the checks are in docs/debt-history.md.
import { bigDollars, dollars, signedWhole } from "./format.js";
import { bar, key } from "./overview.js";

const $ = (id) => document.getElementById(id);
const load = async (name) => (await fetch(new URL(`../data/${name}`, import.meta.url))).json();

export const VIEWS = {
  share: { of: (r) => r.debtShare, top: 120, ticks: [0, 40, 80, 120], tick: (t) => `${t}%` },
  dollars: { of: (r) => r.debt / 1000, top: 36, ticks: [0, 12, 24, 36], tick: (t) => (t ? `$${t}T` : "0") },
};
export const BORROWED = { top: 750, bottom: -450, ticks: [-250, 0, 250, 500, 750] };
export const PERIOD_WORDS = { 1940: "World War II", 1946: "After the war", 1974: "", 1993: "With surpluses from 1998 to 2001", 2001: "", 2007: "The 2008 recession and after", 2019: "COVID-19 and after" };
const WIDTH = 1000;

export const pointsOf = (v) => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(1)}`;
export const splitWords = (year, r) => {
  const per = Math.round(r.borrowedPerThousand);
  return per >= 0 ? `For every $1,000 it spent, the government collected <b>${dollars(1000 - per)}</b> and borrowed <b>${dollars(per)}</b>.`
    : `For every $1,000 it spent, the government collected <b>${dollars(1000 - per)}</b>. It had <b>${dollars(-per)}</b> left over.`;
};
// The year's sum: the debt at the start, the deficit, other borrowing, and the debt at the end.
export const sumRows = (r) => (r.before === undefined ? [] : [
  ["Debt at the start of the year", bigDollars(r.before)],
  r.deficit >= 0 ? ["The deficit", signedWhole(r.deficit)] : ["The surplus", signedWhole(r.deficit)],
  [r.other >= 0 ? "Other borrowing" : "Other changes", signedWhole(r.other)],
  ["Debt at the end of the year", bigDollars(r.debt)],
]);

let data, list, year, view = "share";
const middle = (y) => ((y - list[0] + 0.5) / list.length) * WIDTH;

const frame = ({ top, bottom = 0, ticks }, tick, height, inside) => {
  const from = (v) => ((v - bottom) / (top - bottom)) * 100;
  return `<div class="steps history" aria-hidden="true"><div class="y">${ticks.map((t) => `<span style="bottom:${from(t)}%">${tick(t)}</span>`).join("")}</div>
  <svg viewBox="0 0 ${WIDTH} ${height}" preserveAspectRatio="none">${ticks.filter((t) => t !== bottom).map((t) => `<path class="${t === 0 ? "zero" : "grid"}" d="M0,${height - (from(t) / 100) * height}H${WIDTH}"/>`).join("")}${inside}<path class="cross" d=""/></svg>
  <div class="x"><span>${list[0]}</span><span>${Math.round((list[0] + list.at(-1)) / 2)}</span><span>${list.at(-1)}</span></div></div>`;
};

function drawDebt() {
  const v = VIEWS[view], height = 300, line = list.map((y) => `${middle(y).toFixed(1)},${(height - (v.of(data.years[y]) / v.top) * height).toFixed(1)}`).join("L");
  $("debt-chart").innerHTML = frame(v, v.tick, height, `<path class="wash" d="M${middle(list[0])},${height}L${line}L${middle(list.at(-1))},${height}Z"/><path class="debt-line" d="M${line}"/>`);
}

function drawBorrowed() {
  const { top, bottom } = BORROWED, height = 300, at = (v) => height - ((v - bottom) / (top - bottom)) * height, wide = WIDTH / list.length;
  $("borrowed-chart").innerHTML = frame(BORROWED, (t) => (t < 0 ? `−$${-t}` : `$${t}`), height, list.map((y) => {
    const v = data.years[y].borrowedPerThousand, [a, b] = [at(Math.max(v, 0)), at(Math.min(v, 0))];
    return `<rect class="${v >= 0 ? "borrowed" : "left"}" x="${(middle(y) - wide * 0.4).toFixed(1)}" width="${(wide * 0.8).toFixed(1)}" y="${a.toFixed(1)}" height="${(b - a).toFixed(1)}"/>`;
  }).join(""));
}

// Each period has three bars on one scale, to the right when a part raised the debt's share and to the left when it lowered it.
function drawPeriods() {
  const parts = [["Deficits", "deficitPoints"], ["Other borrowing", "otherPoints"], ["Growth in the economy", "growthPoints"]];
  const most = Math.max(...data.periods.flatMap((p) => parts.map(([, k]) => Math.abs(p[k]))));
  $("periods").innerHTML = data.periods.map((p) => {
    const share = (y) => data.years[y].debtShare.toFixed(1), words = PERIOD_WORDS[p.from];
    return `<li><h3>${p.from} to ${p.to}</h3><p>${words ? `${words}. ` : ""}From ${share(p.from)}% of GDP to <b>${share(p.to)}%</b></p>
      <dl>${parts.map(([name, k]) => `<div><dt>${name}</dt><dd><span class="track" aria-hidden="true"><i class="${p[k] < 0 ? "lowered" : "raised"}" style="width:${((Math.abs(p[k]) / most) * 50).toFixed(2)}%"></i></span><b>${pointsOf(p[k])}</b></dd></div>`).join("")}</dl></li>`;
  }).join("");
}

function showYear(y) {
  year = Math.min(list.at(-1), Math.max(list[0], y));
  const r = data.years[year], slider = $("year"), per = Math.round(r.borrowedPerThousand);
  slider.value = year;
  slider.setAttribute("aria-valuetext", `${year}, ${per >= 0 ? `borrowed ${dollars(per)}` : `${dollars(-per)} left over`} of every $1,000 spent, debt ${r.debtShare.toFixed(1)}% of GDP`);
  $("year-title").innerHTML = `<b>${year}</b>: the debt was ${bigDollars(r.debt)}, or ${r.debtShare.toFixed(1)}% of GDP`;
  $("year-words").innerHTML = splitWords(year, r);
  const scale = Math.max(1000, 1000 - per), into = [{ kind: "in", name: "Collected", v: 1000 - per, text: dollars(1000 - per) }, ...(per >= 0 ? [{ kind: "gap", name: "Borrowed", v: per, text: dollars(per) }] : [])];
  $("year-bars").innerHTML = `<p class="bar-title"><b>Money out</b> <span>$1,000</span></p>${bar([{ kind: "out", v: 1000 }], scale)}
    <p class="bar-title"><b>Money in</b> <span>${dollars(1000 - per)}</span></p>${bar(into, scale)}${key(into)}`;
  const rows = sumRows(r);
  $("year-sum").innerHTML = rows.length ? `<table class="sum"><caption>What happened to the debt in ${year}</caption><tbody>${rows.map(([name, v], i) => `<tr${i === rows.length - 1 ? ' class="change"' : ""}><th scope="row">${name}</th><td>${v}</td></tr>`).join("")}</tbody></table>`
    : "<p>The budget tables have no debt for the year before, so there is no sum for 1940.</p>";
  for (const id of ["debt-chart", "borrowed-chart"]) $(id).querySelector(".cross").setAttribute("d", `M${middle(year).toFixed(1)},0V300`);
}

function showTable() {
  const whole = (n) => `${n < 0 ? "−" : ""}${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  $("full-table").innerHTML = `<table><caption>Billions of dollars, fiscal years. A minus sign means a surplus</caption>
    <thead><tr>${["Year", "Collected", "Spent", "Deficit", "Borrowed per $1,000 spent", "Debt", "Debt, percent of GDP"].map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead>
    <tbody>${list.map((y) => [y, data.years[y]]).map(([y, r]) => `<tr><th scope="row">${y}</th>${[whole(r.in), whole(r.out), whole(r.deficit), dollars(r.borrowedPerThousand), whole(r.debt), r.debtShare.toFixed(1)].map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

function listen() {
  $("year").addEventListener("input", (e) => showYear(Number(e.target.value)));
  for (const id of ["debt-chart", "borrowed-chart"]) for (const kind of ["pointermove", "pointerdown"]) $(id).addEventListener(kind, (e) => {
    const svg = e.target.closest?.("svg");
    if (!svg) return;
    const { left, width } = svg.getBoundingClientRect();
    showYear(list[0] + Math.floor(((e.clientX - left) / width) * list.length));
  });
  for (const name of Object.keys(VIEWS)) $(`view-${name}`).addEventListener("click", () => {
    view = name;
    for (const other of Object.keys(VIEWS)) $(`view-${other}`).setAttribute("aria-pressed", other === name);
    drawDebt();
    showYear(year);
  });
}

if (globalThis.document) {
  try {
    data = await load("debt-history.json");
    list = Object.keys(data.years).map(Number);
    drawDebt();
    drawBorrowed();
    drawPeriods();
    showTable();
    listen();
    showYear(list.at(-1));
    for (const id of ["charts", "periods", "full"]) $(id).hidden = false;
  } catch {
    $("problem").textContent = "The charts could not load. Try reloading the page. The tables below still work.";
  }
}
