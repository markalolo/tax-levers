// Compares our trust fund math with Social Security's own tables.
// Run: node tests/compare-social-security.js 1   (today's law)
//      node tests/compare-social-security.js 2   (one change at a time, needs data/raw/ssa/provisions)
//      node tests/compare-social-security.js 3   (adding changes, needs data/raw/ssa/letters)
// The rules are in docs/social-security-balance.md. Do not adjust the math after running this.
import { readFileSync } from "node:fs";
import { runFund } from "../engine/trust-fund.js";
import { gradeLetters, readLetters } from "./ssa-letters.js";
import { RUNS, SUMMARY_HEADER, gradeChange, gradeToday, number, readChange, readCsv } from "./ssa-tables.js";

const read = (path) => readFileSync(new URL(`../data/${path}`, import.meta.url), "utf8");
const law = JSON.parse(read("social-security-inputs.json"));
const which = process.argv[2];

if (which === "1") {
  const published = readCsv(read("raw/ssa/lr6g2-2026-intermediate.csv")).map((row) => ({
    year: number(row.year), reserves: number(row.reserves_end_of_year), cost: number(row.cost), interest: number(row.interest_income) }));
  const result = runFund(law);
  const { rows, pass } = gradeToday(result, published, law.published.runsOutIn);
  console.log("Test 1: today's law. Fund at the end of each year, billions.\nyear     ours   Trustees   miss, percent of the year's cost");
  for (const r of rows) console.log(`${r.year}  ${r.ours?.toFixed(1).padStart(7)}  ${r.reserves.toFixed(1).padStart(7)}  ${r.miss.toFixed(2).padStart(6)}  ${r.ok ? "" : "OVER 1 PERCENT"}`);
  console.log(`Interest, ours and theirs: ${published.map((p) => `${p.year} ${result.byYear[p.year]?.interest.toFixed(1)}/${p.interest.toFixed(1)}`).join(", ")}`);
  console.log(`Runs out in: ours ${result.runsOutIn}, Trustees ${law.published.runsOutIn}\nResult: ${pass ? "PASS" : "MISS. Report it and stop."}`);
} else if (which === "2") {
  // Read and check every table before showing any result, so a bad copy cannot lead to a partial run.
  const summary = readCsv(read("raw/ssa/provisions/summary.csv"), SUMMARY_HEADER);
  const changes = Object.entries(RUNS).map(([run, code]) => {
    const found = summary.filter((s) => s.run === run);
    if (found.length !== 1 || found[0].code !== code) throw new Error(`Check run ${run} in summary.csv`);
    const runsOut = found[0].runs_out === "N/A" ? null : number(found[0].runs_out);
    return { run, code, runsOut, ...readChange(read(`raw/ssa/provisions/run${run}.csv`), law) };
  });
  const graded = changes.map((c) => {
    const result = runFund(law, c.change);
    return { ...c, ours: result.runsOutIn, ...gradeChange(result, c.levels, c.runsOut, law.lastYear) };
  });
  const grades = graded.map((g) => g.grade);
  console.log("Test 2: one change at a time. The worst year is the largest miss for the rule.\ncode   seen before  ours   theirs  worst year: ours, theirs   grade");
  for (const g of graded) {
    console.log(`${g.code.padEnd(6)} ${(g.code === "E1.1" ? "yes" : "no").padEnd(12)} ${String(g.ours ?? "never").padEnd(6)} ${String(g.runsOut ?? "never").padEnd(7)} ${g.worst.year}: ${g.worst.ours.toFixed(1)}, ${g.worst.official}   ${g.grade}`);
  }
  console.log(`Result: ${grades.every((g) => g === "pass") ? "PASS" : grades.includes("fail") ? "FAIL. Report it and stop." : "CLOSE. Report it and stop."}`);
} else if (which === "3") {
  // Read and check every file before showing any result.
  const saved = readLetters(read("raw/ssa/letters/letters.csv"), read("raw/ssa/letters/effects.csv"));
  const { graded, result } = gradeLetters(saved);
  console.log("Test 3: adding changes. 75-year effects, percent of taxed pay. A plus miss means our sum is too high.\nletter, plan      changes  our sum  theirs   miss   percent  rate and cap  their run-out  grade");
  for (const g of graded) {
    console.log(`${`${g.letter}, ${g.plan}`.padEnd(17)} ${String(g.effects.length).padEnd(8)} ${g.ours.toFixed(2).padStart(6)}  ${g.total.toFixed(2).padStart(6)}  ${g.miss.toFixed(2).padStart(6)}  ${g.percent.toFixed(1).padStart(6)}   ${(g.rateAndCap ? "yes" : "no").padEnd(13)} ${g.runsOut.padEnd(14)} ${g.grade}`);
  }
  for (const l of saved.letters.filter((x) => x.usable === "no")) console.log(`${l.letter}: not usable, ${l.reason}`);
  console.log(`Result: ${result}${result === "PASS" ? "" : ". Report it and stop."}`);
} else {
  console.error("Say which test to run: 1, 2, or 3.");
  process.exitCode = 1;
}
