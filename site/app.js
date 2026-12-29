import { RATES, RESPONSE, estimate, estimateWithRange } from "../engine/engine.js";
import { householdTax } from "../engine/household.js";
import { LIMIT, STEP, findCboMatch, fromHash, noChanges, toHash } from "./state.js";
import { billions, dollars, exact, percent, points, signedBillions, signedDollars } from "./format.js";

const $ = (id) => document.getElementById(id);
const load = async (name) => {
  const reply = await fetch(new URL(`../data/${name}`, import.meta.url));
  if (!reply.ok) throw new Error(`${name}: ${reply.status}`);
  return reply.json();
};

// Why our number differs. Written for each change CBO has scored.
const REASONS = [
  "We come in lower. We assume people report somewhat less income when rates rise. CBO's total fits a smaller response than ours when every rate goes up together.",
  "The two are close. Small gaps are expected, because the official estimate uses detailed tax returns and we use published totals.",
  "We come in higher. We use the same response for everyone. A major research review notes that the highest earners may respond more, which would lower our number.",
];

let inputs, cbo, law;
let changes = noChanges();
let speak;

function buildSliders() {
  const { single, joint } = law.bracketStarts;
  $("sliders").innerHTML = RATES.map((rate, i) => `
    <div class="lever">
      <label for="rate-${rate}"><span>${rate}% bracket</span><output id="out-${rate}" for="rate-${rate}"></output></label>
      <input type="range" id="rate-${rate}" min="${-LIMIT}" max="${LIMIT}" step="${STEP}" value="0" aria-describedby="who-${rate}">
      <small id="who-${rate}">${i === 0 ? `Up to ${dollars(single[1])} of taxable income single, ${dollars(joint[1])} married` : `Taxable income over ${dollars(single[i])} single, ${dollars(joint[i])} married`}</small>
    </div>`).join("");
  for (const rate of RATES)
    $(`rate-${rate}`).addEventListener("input", (e) => {
      changes = { ...changes, [rate]: Number(e.target.value) };
      update();
    });
  $("presets").innerHTML = cbo.rows.map((row, i) => `<button type="button" data-row="${i}">${row.name}</button>`).join("");
  $("presets").addEventListener("click", (e) => {
    const row = cbo.rows[e.target.dataset?.row];
    if (row) { changes = { ...noChanges(), ...row.changes }; update(); }
  });
}

function showSliders(match) {
  for (const rate of RATES) {
    const c = changes[rate];
    const words = c === 0 ? `${rate}%, no change` : `${rate + c}%, ${c > 0 ? "up" : "down"} ${points(Math.abs(c))}`;
    $(`rate-${rate}`).value = c;
    $(`rate-${rate}`).setAttribute("aria-valuetext", words);
    // Fill the track from the center out, so "no change" looks empty.
    const at = 50 + (c / LIMIT) * 50;
    $(`rate-${rate}`).style.setProperty("--from", `${Math.min(50, at)}%`);
    $(`rate-${rate}`).style.setProperty("--to", `${Math.max(50, at)}%`);
    $(`out-${rate}`).innerHTML = c === 0 ? "No change" : `${c > 0 ? "up" : "down"} ${points(Math.abs(c))} to <b>${rate + c}%</b>`;
  }
  $("caution").hidden = !RATES.some((r) => Math.abs(changes[r]) > 2);
  document.querySelectorAll("#presets button").forEach((b, i) => b.setAttribute("aria-pressed", cbo.rows[i] === match));
}

function showCbo(result, match, changed) {
  if (!match) {
    $("cbo").innerHTML = changed
      ? "<p>CBO has not published an estimate that matches these exact settings.</p>"
      : "<p>Pick one of the changes CBO has scored to see its number next to ours.</p>";
    return;
  }
  const ours = result.tenYear.total;
  $("cbo").innerHTML = `
    <table>
      <caption>Added revenue, 2027 to 2036, billions of dollars</caption>
      <tbody>
        <tr><th scope="row">This site</th><td>${exact(ours)}</td></tr>
        <tr><th scope="row">CBO</th><td>${exact(match.tenYear)}</td></tr>
        <tr class="change"><th scope="row">Difference</th><td>${percent(ours / match.tenYear - 1)}</td></tr>
      </tbody>
    </table>
    <p class="note">${REASONS[cbo.rows.indexOf(match)]}</p>
    <p><a href="${cbo.source.url}">See CBO's page</a>. Published by CBO, December 2026. Estimated by the staff of the Joint Committee on Taxation.</p>`;
}

function showYears(result, match) {
  const years = Object.keys(result.byYear);
  const low = estimate(inputs, changes, { response: RESPONSE.more }).byYear;
  const high = estimate(inputs, changes, { response: RESPONSE.less }).byYear;
  const rows = years.map((y) => ({
    y, ours: result.byYear[y].total,
    ends: [low[y].total, high[y].total].sort((a, b) => a - b),
    cbo: match?.[y],
  }));
  const all = rows.flatMap((r) => [0, ...r.ends, r.cbo ?? 0]);
  const top = Math.max(...all), bottom = Math.min(...all);
  const span = top - bottom || 1;
  const H = 250, padTop = 14, padBottom = 26, left = 46;
  const W = Math.max(280, $("chart").clientWidth);
  const slot = (W - left) / rows.length;
  const zero = top === bottom;
  const yOf = (v) => (zero ? H - padBottom : padTop + ((top - v) / span) * (H - padTop - padBottom));
  const rough = span / 4, mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= rough);
  const ticks = [];
  if (zero) ticks.push(0);
  else for (let t = Math.ceil(bottom / step); t * step <= top; t++) ticks.push(t * step);
  const tickText = (t) => (t < 0 ? "−" : "") + "$" + Math.abs(+t.toFixed(3)).toLocaleString("en-US");
  const bar = (r, i) => {
    const w = Math.min(24, slot * 0.6), x = left + slot * (i + 0.5), a = yOf(0), b = yOf(r.ours);
    const h = Math.abs(a - b), k = Math.min(4, h), d = b < a ? 1 : -1;
    return `<path d="M${x - w / 2} ${a}V${b + d * k}q0 ${-d * k} ${k} ${-d * k}h${w - 2 * k}q${k} 0 ${k} ${d * k}V${a}Z" fill="var(--ours)"/>
      ${h ? `<path d="M${x} ${yOf(r.ends[0])}V${yOf(r.ends[1])}" stroke="var(--ink)" stroke-width="2"/>` : ""}
      ${r.cbo === undefined ? "" : `<circle cx="${x}" cy="${yOf(r.cbo)}" r="5" fill="var(--cbo)" stroke="var(--bg)" stroke-width="2"/>`}`;
  };
  $("chart").innerHTML = `
    <p class="key"><span>Our estimate</span><span class="k-range">Range</span>${match ? '<span class="k-cbo">CBO</span>' : ""}</p>
    <p class="note">Change in revenue by fiscal year, billions of dollars</p>
    <div style="position:relative"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
      ${ticks.map((t) => `<path d="M${left} ${yOf(t)}H${W}" stroke="${t === 0 ? "var(--soft)" : "var(--rule)"}"/><text x="${left - 8}" y="${yOf(t) + 4}" text-anchor="end">${tickText(t)}</text>`).join("")}
      ${rows.map(bar).join("")}
      ${rows.map((r, i) => `<text x="${left + slot * (i + 0.5)}" y="${H - 6}" text-anchor="middle">${W < 460 ? `’${r.y.slice(2)}` : r.y}</text>
        <rect class="hit" data-i="${i}" x="${left + slot * i}" y="0" width="${slot}" height="${H - padBottom}"/>`).join("")}
    </svg><div class="tip" hidden></div></div>`;
  const tip = $("chart").querySelector(".tip"), svg = $("chart").querySelector("svg");
  svg.addEventListener("pointermove", (e) => {
    const r = rows[e.target.dataset?.i];
    tip.hidden = !r;
    if (!r) return;
    tip.innerHTML = `<b>${r.y}</b><br>Ours ${exact(r.ours)}<br>Range ${exact(r.ends[0])} to ${exact(r.ends[1])}${r.cbo === undefined ? "" : `<br>CBO ${exact(r.cbo)}`}`;
    const x = left + slot * (Number(e.target.dataset.i) + 0.5), half = tip.offsetWidth / 2;
    tip.style.left = `${Math.max(half, Math.min(W - half, x))}px`;
  });
  svg.addEventListener("pointerleave", () => (tip.hidden = true));

  $("year-table").innerHTML = `<table><caption>Billions of dollars. Fiscal years run October to September, so 2027 has nine months of the change.</caption>
    <thead><tr><th scope="col">Year</th><th scope="col">Ours</th><th scope="col">Range</th>${match ? '<th scope="col">CBO</th>' : ""}</tr></thead>
    <tbody>${rows.map((r) => `<tr><th scope="row">${r.y}</th><td>${exact(r.ours)}</td><td>${exact(r.ends[0])} to ${exact(r.ends[1])}</td>${match ? `<td>${exact(r.cbo)}</td>` : ""}</tr>`).join("")}</tbody></table>`;
}

function showDeficit(result, changed) {
  const d = inputs.cboFiscalYear.deficit;
  const base = -Object.keys(result.byYear).reduce((t, y) => t + d[y], 0);
  const cut = result.tenYear.total;
  $("deficit").innerHTML = `<p>CBO projects deficits adding up to <b>${billions(base)}</b> from 2027 to 2036. ${changed
    ? `These settings would ${cut >= 0 ? "lower" : "raise"} that by about ${billions(cut)}, to <b>${billions(base - cut)}</b>. The range is ${billions(base - result.range.to)} to ${billions(base - result.range.from)}.`
    : "Move a slider to see how that changes."}</p>
    <p class="note">This leaves out interest. ${changed ? `A ${cut >= 0 ? "smaller" : "larger"} deficit would also ${cut >= 0 ? "lower" : "raise"} what the government pays in interest.` : ""}</p>`;
}

function showHomes() {
  $("homes").innerHTML = `<table class="homes">
    <thead><tr><th scope="col">Household</th><th scope="col">Now</th><th scope="col">With your changes</th><th scope="col">Difference</th></tr></thead>
    <tbody>${law.households.map((h) => {
      const before = householdTax(law, h), after = householdTax(law, h, changes);
      return `<tr><th scope="row">${h.name}<small>${dollars(h.wages)} in wages</small></th>
        <td data-label="Now">${dollars(before)}</td><td data-label="With changes">${dollars(after)}</td>
        <td class="change" data-label="Difference">${signedDollars(after - before)}</td></tr>`;
    }).join("")}</tbody></table>
    <p class="note">An amount below zero means the household gets a payment, because its credits are larger than its tax.</p>`;
}

function update() {
  const changed = RATES.some((r) => changes[r]);
  const result = estimateWithRange(inputs, changes);
  const match = findCboMatch(cbo.rows, changes);
  const total = result.tenYear.total;
  const headline = changed ? `${total >= 0 ? "Raises" : "Lowers"} revenue by ${billions(total)}` : "No change yet";
  const range = changed ? `Range: ${signedBillions(result.range.from)} to ${signedBillions(result.range.to)}` : "Move a slider to start";
  $("headline").textContent = headline;
  $("range").textContent = range;
  $("share-status").textContent = "";
  showSliders(match);
  showCbo(result, match, changed);
  showYears(result, match);
  showDeficit(result, changed);
  showHomes();
  clearTimeout(speak);
  speak = setTimeout(() => ($("live").textContent = `${headline}. ${range}.`), 700);
  try { history.replaceState(null, "", toHash(changes) || location.pathname + location.search); } catch { /* the link button still works */ }
}

const link = () => location.href.split("#")[0] + toHash(changes);

try {
  [inputs, cbo, law] = await Promise.all(["inputs.json", "cbo-tests.json", "households-2027.json"].map(load));
  changes = fromHash(location.hash);
  buildSliders();
  update();
  $("reset").addEventListener("click", () => { changes = noChanges(); update(); });
  $("share").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(link()); $("share-status").textContent = "Link copied."; }
    catch { $("share-status").textContent = `Copy this link: ${link()}`; }
  });
  addEventListener("hashchange", () => { changes = fromHash(location.hash); update(); });
  let width = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; update(); } });
} catch (error) {
  console.error(error);
  $("headline").textContent = "This page could not load its data";
  $("range").textContent = "Try reloading the page.";
}
