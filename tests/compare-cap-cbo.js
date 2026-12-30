// Checks our scaled number for taxing pay above $250,000 against CBO's December 2024 estimate.
// The rule is in docs/combining.md, "The Social Security cap." Run with: node tests/compare-cap-cbo.js
import { readFileSync } from "node:fs";
import { scaleCap } from "../engine/cap-cbo.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const { editions } = load("cbo-tests-cap.json"), official = load("social-security-page.json");
const edition = (name) => editions.find((e) => e.edition === name);
const cbo = edition("December 2026"), older = edition("December 2024");
const row = (name) => older.rows.find((r) => r.name === name);
const YEARS = [2028, 2029, 2030, 2031, 2032, 2033, 2034];
const pct = (ours, theirs) => `${ours >= theirs ? "+" : ""}${((ours / theirs - 1) * 100).toFixed(1)}%`;

function compare(title, ours, theirs) {
  console.log(`\n${title}\nYear   Ours   CBO 2024   Difference`);
  for (const y of YEARS) console.log(`${y}  ${ours[y].toFixed(1).padStart(6)}  ${theirs[y].toFixed(1).padStart(6)}  ${pct(ours[y], theirs[y])}`);
  const [a, b] = [ours, theirs].map((r) => YEARS.reduce((t, y) => t + r[y], 0));
  console.log(`Sum   ${a.toFixed(1)}  ${b.toFixed(1)}  ${pct(a, b)}`);
  return a / b - 1;
}
const miss = Math.abs(compare("GRADED: also tax pay above $250,000 (E2.5)", scaleCap(cbo, official, "E2.5").tax.byYear, row("Tax earnings over $250,000")));
console.log(`Result: ${miss <= 0.1 ? "PASS" : miss <= 0.2 ? "CLOSE" : "FAIL"}`);

const steps = scaleCap(cbo, official, "E3.1"), net = Object.fromEntries(YEARS.map((y) => [y, steps.tax.byYear[y] - steps.benefits.byYear[y]]));
compare("NOT GRADED: raise the cap in steps to 90 percent (E3.1), less added benefits. CBO's row does it all at once", net, row("90 percent of earnings taxed"));
