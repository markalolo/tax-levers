// Compares our retirement fund math with official numbers.
// Run: node tests/compare-retirement.js 1   (today's law)
//      node tests/compare-retirement.js 2   (scaled tax rates)
//      node tests/compare-retirement.js 3   (a tax rate change with a cap change)
//      node tests/compare-retirement.js 4   (run-out years beside CBO's, not graded)
//      node tests/compare-retirement.js 5   (how much the split between the funds matters)
// The rules are in docs/social-security-balance.md, "Part 5". Do not adjust the math after running this.
import { readFileSync } from "node:fs";
import { retirementFund, runOutRange, scaleRate } from "../engine/retirement-fund.js";
import { runFund } from "../engine/trust-fund.js";
import { readChange } from "./ssa-tables.js";
import { gradePair, gradeRate, gradeRetirementToday, readPairs, readRetirementLaw, readRuns, readSteps, resultOf } from "./retirement-tables.js";

const read = (path) => readFileSync(new URL(`../data/${path}`, import.meta.url), "utf8");
const both = JSON.parse(read("social-security-inputs.json")), { firstYear, lastYear } = both;
const table = (path) => readChange(read(`raw/ssa/${path}.csv`), both).change;
const retirement = () => readRetirementLaw(both, read("raw/ssa/lr4b1-2026-intermediate.csv"), read("raw/ssa/retirement/iv-a1-2026-intermediate.csv"));
const saved = { rate: "202", removeCap: "137", removeCapCredit: "149", cover90: "180", smallerRaise: "113", raise5: "210", age69: "101", slowerIndex: "115" };
const official = (name) => table(`provisions/run${saved[name]}`);
const say = (year) => String(year ?? "never");
const finish = (result) => console.log(`Result: ${result}${result === "PASS" ? "" : ". Report it and stop."}`);
const which = process.argv[2];

if (which === "1") {
  const { law, published } = retirement(), result = retirementFund(law);
  const said = JSON.parse(read("social-security-page.json")).facts.trustees;
  const facts = { runsOutIn: said.retirementRunsOut, pays: said.retirementPays, pays2100: said.retirementPays2100 };
  const { rows, shares, pass } = gradeRetirementToday(result, published, facts);
  console.log("Test R1: the retirement fund under today's law, billions, at the end of each year.\nyear     ours   Trustees   miss, percent of the year's cost");
  for (const r of rows) console.log(`${r.year}  ${r.ours?.toFixed(1).padStart(7)}  ${r.reserves.toFixed(1).padStart(7)}  ${r.miss.toFixed(2).padStart(6)}  ${r.ok ? "" : "OVER 1 PERCENT"}`);
  console.log(`Interest, ours and theirs: ${published.map((p) => `${p.year} ${result.byYear[p.year]?.interest.toFixed(1)}/${p.interest.toFixed(1)}`).join(", ")}`);
  console.log(`Runs out in: ours ${say(result.runsOutIn)}, Trustees ${facts.runsOutIn}\nShare of benefits payable: ${shares.map(([a, b]) => `ours ${a.toFixed(1)}, Trustees ${b}`).join("; ")}`);
  finish(pass ? "PASS" : "MISS");
} else if (which === "2") {
  // Read and check every file before showing any result.
  const steps = read("raw/ssa/retirement/rate-steps.csv"), e1 = official("rate");
  const seen = [["E1.4", "195", 2034], ["E1.10", "201", 2035]].map(([code, run, runsOut]) => ({ code, blind: "no", runsOut, change: table(`provisions/run${run}`) }));
  const tests = readRuns(read("raw/ssa/retirement/test-runs.csv"), ["E1.8", "E1.9"]);
  const fresh = tests.filter((t) => t.usable === "yes").map((t) => ({ code: t.code, blind: "yearly", runsOut: t.runsOut, change: table(`retirement/run${t.run}`) }));
  const graded = [...seen, ...fresh].map((t) => {
    const ours = scaleRate(e1, readSteps(steps, t.code, firstYear, lastYear), firstYear, lastYear), runsOutIn = runFund(both, ours).runsOutIn;
    return { ...t, runsOutIn, ...gradeRate(ours, t.change, runsOutIn, t.runsOut, firstYear, lastYear) };
  });
  console.log("Test R2: tax rates scaled from E1.1, both funds together. The worst year is the largest miss for the rule.\ncode   blind    ours   theirs  worst year: ours, theirs   grade");
  for (const g of graded) console.log(`${g.code.padEnd(6)} ${g.blind.padEnd(8)} ${say(g.runsOutIn).padEnd(6)} ${say(g.runsOut).padEnd(7)} ${g.worst.year}: ${g.worst.ours.toFixed(2)}, ${g.worst.official.toFixed(2)}   ${g.grade}`);
  for (const t of tests.filter((x) => x.usable === "no")) console.log(`${t.code}: not usable, ${t.reason}`);
  const result = resultOf(graded.map((g) => g.grade));
  finish(result === "PASS" && !fresh.length ? "NO BLIND TEST" : result);
} else if (which === "3") {
  const graded = readPairs(read("raw/ssa/retirement/pairs.csv")).map(gradePair);
  console.log("Test R3: a tax rate change with a cap change. 75-year effects, percent of taxed pay.\npair            rate   cap    our extra  theirs  our total  theirs  off by   grade");
  for (const g of graded) console.log(`${g.pair.padEnd(15)} ${g.rate.toFixed(2)}   ${g.cap.toFixed(2)}   ${g.ourExtra.toFixed(2)}       ${g.extra.toFixed(2)}    ${g.ours.toFixed(2)}       ${g.together.toFixed(2)}    ${g.off.toFixed(1)}%   ${g.grade}`);
  finish(resultOf(graded.map((g) => g.grade)));
} else if (which === "4") {
  const { law } = retirement(), today = retirementFund(law).runsOutIn;
  console.log(`Test R4: years the retirement fund lasts past today's date. Not graded. Ours for today's law: ${say(today)}\nchange                          ours   CBO`);
  // CBO, December 2026: https://www.cbo.gov/budget-options/62996 (cap) and https://www.cbo.gov/budget-options/62969 (price index).
  let far = false;
  for (const [name, picks, cbo] of [["Remove the cap", { cap: official("removeCap") }, 6], ["Remove it, added benefits", { cap: official("removeCapCredit") }, 5],
    ["Slower price index", { benefit: { change: official("slowerIndex"), kind: "everyone" } }, 0]]) {
    const year = retirementFund(law, picks).runsOutIn, later = year === null ? Infinity : year - today;
    if (Math.abs(later - cbo) > 2) far = true;
    console.log(`${name.padEnd(30)} ${later}      ${cbo}${Math.abs(later - cbo) > 2 ? "   MORE THAN 2 YEARS APART" : ""}`);
  }
  console.log(far ? "At least one is more than 2 years apart. Report it and stop for Mark." : "All are within 2 years. This does not prove the math.");
} else if (which === "5") {
  const { law } = retirement(), rateTable = official("rate");
  const inputs = readRuns(read("raw/ssa/retirement/input-runs.csv"), ["E2.5"]);
  const singles = {
    ...Object.fromEntries([1, 2, 3, 4].map((points) => [`Rate up ${points}`, { points, rateTable }])),
    "Cap: 90 percent": { cap: official("cover90") }, "Cap: tax over $250,000": { cap: table(`retirement/run${inputs[0].run}`) },
    "Cap: remove": { cap: official("removeCap") }, "Cap: remove, added benefits": { cap: official("removeCapCredit") },
    "Raises 1 point smaller": { benefit: { change: official("smallerRaise"), kind: "everyone" } },
    "Benefits 10 percent lower": { benefit: { change: official("raise5"), kind: "everyone", scale: -2 } },
    "Benefits 5 percent higher": { benefit: { change: official("raise5"), kind: "everyone" } },
    "Full age to 69 and up": { benefit: { change: official("age69"), kind: "retirees" } },
  };
  console.log("Test R5: run-out year with the low, middle, and high split between the funds.\nchange                          middle  first  last");
  for (const [name, picks] of Object.entries(singles)) {
    const r = runOutRange(law, picks);
    console.log(`${name.padEnd(30)} ${say(r.middle).padEnd(7)} ${say(r.first).padEnd(6)} ${say(r.last)}${r.spread > 1 ? "   MORE THAN 1 YEAR: leave this choice out" : ""}`);
  }
  console.log("\nBenefit choices with a change that makes the fund last longer. Reported only.");
  for (const [name, picks] of Object.entries(singles).filter(([, p]) => p.benefit)) {
    for (const other of ["Rate up 4", "Cap: remove"]) {
      const r = runOutRange(law, { ...singles[other], ...picks });
      console.log(`${`${name}, ${other}`.padEnd(40)} ${say(r.middle).padEnd(7)} ${say(r.first).padEnd(6)} ${say(r.last)}`);
    }
  }
} else {
  console.error("Say which test to run: 1, 2, 3, 4, or 5.");
  process.exitCode = 1;
}
