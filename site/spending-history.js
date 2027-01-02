// The research page on spending since 1940: one large chart, eight small ones, and the full table.
// Every number comes from data/spending-history.json. The groups and the checks are in docs/spending-history.md.
const $ = (id) => document.getElementById(id);
const load = async (name) => (await fetch(new URL(`../data/${name}`, import.meta.url))).json();

// In the order they are stacked, from the bottom up.
export const GROUPS = [
  ["military", "Military", "National defense. It includes nuclear weapons and other defense work outside the Defense Department."],
  ["socialSecurity", "Social Security", "Taxes and the first payments began in 1937. Monthly checks began in 1940."],
  ["medicare", "Medicare", "After premiums. It became law in 1965, and the first amount is in 1966."],
  ["medicaid", "Medicaid", "The federal share. It became law in 1965. The budget tables start this line in 1961."],
  ["interest", "Interest on the debt", "Net interest, which subtracts interest the government receives."],
  ["veterans", "Veterans", "Disability payments, health care, education, and other benefits."],
  ["food", "Food assistance", "No amount is listed before 1947. Until 1962 it is school meals and milk only."],
  ["everythingElse", "Everything else", "All other spending, less money that federal programs take in. The jump from 2020 to 2022 is mostly from COVID-19."],
];
export const VIEWS = { all: { from: 1940, top: 45, ticks: [0, 15, 30, 45] }, later: { from: 1948, top: 35, ticks: [0, 10, 20, 30] } };
const WIDTH = 1000;

// One decimal, or two when one would hide the number.
export const percentOf = (v) => (v === null ? "not listed" : `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(Math.abs(v) < 0.995 ? 2 : 1)}%`);
// A round top for a small chart, just above its highest year.
export const roundTop = (most) => [0.5, 1, 2, 4, 6, 8, 10, 15, 20, 30, 40, 60].find((t) => t >= most);

// The stacked bands for one view. A year below zero is drawn as zero.
export function bands(years, from) {
  const list = Object.keys(years).map(Number).filter((y) => y >= from), base = list.map(() => 0);
  return GROUPS.map(([id]) => {
    const low = [...base];
    list.forEach((y, i) => { base[i] += Math.max(0, years[y].share[id] ?? 0); });
    return { id, low, high: [...base] };
  });
}

let data, year, view = "all";
const first = () => VIEWS[view].from, last = () => Number(Object.keys(data.years).at(-1));
const across = (y, from) => ((y - from) / (last() - from)) * WIDTH;

const frame = (ticks, top, height, inside, from) => `<div class="steps history" aria-hidden="true"><div class="y">${ticks.map((t) => `<span style="bottom:${(t / top) * 100}%">${t}%</span>`).join("")}</div>
  <svg viewBox="0 0 ${WIDTH} ${height}" preserveAspectRatio="none">${ticks.slice(1).map((t) => `<path class="grid" d="M0,${height - (t / top) * height}H${WIDTH}"/>`).join("")}${inside}<path class="cross" d=""/></svg>
  <div class="x"><span>${from}</span><span>${Math.round((from + last()) / 2)}</span><span>${last()}</span></div></div>`;

function drawLarge() {
  const { from, top, ticks } = VIEWS[view], height = 340, y = (v) => (height - (v / top) * height).toFixed(1), x = (i) => across(from + i, from).toFixed(1);
  const shapes = bands(data.years, from).map(({ id, low, high }) => `<path class="band-${id}" d="M${high.map((v, i) => `${x(i)},${y(v)}`).join("L")}L${low.map((v, i) => `${x(i)},${y(v)}`).reverse().join("L")}Z"/>`);
  $("large-chart").innerHTML = frame(ticks, top, height, shapes.join(""), from);
}

function drawSmall() {
  const all = Object.keys(data.years).map(Number), height = 120;
  $("small-charts").innerHTML = GROUPS.map(([id, name, words]) => {
    const points = all.filter((y) => data.years[y].share[id] !== null).map((y) => [y, data.years[y].share[id]]);
    const [peak, most] = points.reduce((a, b) => (b[1] > a[1] ? b : a)), top = roundTop(most), at = ([y, v]) => `${across(y, 1940).toFixed(1)},${(height - (Math.max(0, v) / top) * height).toFixed(1)}`;
    const line = points.map(at).join("L");
    return `<li><h3><i class="band-${id}"></i>${name}</h3><p class="now" id="now-${id}"></p>
      ${frame([0, top], top, height, `<path class="wash band-${id}" d="M${across(points[0][0], 1940).toFixed(1)},${height}L${line}L${WIDTH},${height}Z"/><path class="line line-${id}" d="M${line}"/>`, 1940)}
      <p class="note">Highest: ${percentOf(most)} in ${peak}. ${words}</p></li>`;
  }).join("");
}

// Every chart marks the same year, and the key shows its numbers.
function showYear(y) {
  year = Math.min(last(), Math.max(first(), y));
  const row = data.years[year], slider = $("year");
  slider.min = first();
  slider.max = last();
  slider.value = year;
  slider.setAttribute("aria-valuetext", `${year}, total ${percentOf(row.totalShare)} of GDP`);
  slider.style.setProperty("--track", "var(--rule)");
  $("year-title").innerHTML = `<b>${year}</b>: the government spent ${percentOf(row.totalShare)} of GDP`;
  $("year-key").innerHTML = GROUPS.map(([id, name]) => `<li><i class="band-${id}"></i>${name}: <b>${percentOf(row.share[id])}</b></li>`).join("");
  $("large-chart").querySelector(".cross").setAttribute("d", `M${across(year, first())},0V340`);
  const small = [...$("small-charts").querySelectorAll(".cross")];
  GROUPS.forEach(([id], i) => {
    $(`now-${id}`).textContent = `${year}: ${percentOf(row.share[id])}`;
    small[i]?.setAttribute("d", `M${across(year, 1940)},0V120`);
  });
}

function showTable() {
  $("full-table").innerHTML = `<table><caption>Percent of GDP, fiscal years. A dash means the budget tables list no amount, and the money is in everything else.</caption>
    <thead><tr><th scope="col">Year</th>${GROUPS.map(([, name]) => `<th scope="col">${name}</th>`).join("")}<th scope="col">Total</th></tr></thead>
    <tbody>${Object.entries(data.years).map(([y, r]) => `<tr><th scope="row">${y}</th>${GROUPS.map(([id]) => `<td>${r.share[id] === null ? "-" : percentOf(r.share[id]).replace("%", "")}</td>`).join("")}<td>${percentOf(r.totalShare).replace("%", "")}</td></tr>`).join("")}</tbody></table>`;
}

function listen() {
  $("year").addEventListener("input", (e) => showYear(Number(e.target.value)));
  const follow = (box, from) => {
    const point = (e) => {
      const svg = e.target.closest?.("svg");
      if (!svg) return;
      const { left, width } = svg.getBoundingClientRect();
      showYear(Math.round(from() + ((e.clientX - left) / width) * (last() - from())));
    };
    box.addEventListener("pointermove", point);
    box.addEventListener("pointerdown", point);
  };
  follow($("large-chart"), first);
  follow($("small-charts"), () => 1940);
  for (const name of Object.keys(VIEWS)) $(`view-${name}`).addEventListener("click", () => {
    view = name;
    for (const other of Object.keys(VIEWS)) $(`view-${other}`).setAttribute("aria-pressed", other === name);
    drawLarge();
    showYear(year);
  });
}

if (globalThis.document) {
  try {
    data = await load("spending-history.json");
    drawLarge();
    drawSmall();
    showTable();
    listen();
    showYear(last());
    $("charts").hidden = false;
    $("full").hidden = false;
  } catch {
    $("problem").textContent = "The charts could not load. Try reloading the page. The table below still works.";
  }
}
