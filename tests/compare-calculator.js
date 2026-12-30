// Compares our interest math with CBO's interest calculator for three made-up plans.
// The method and pass rule are in docs/interest-savings.md. Do not adjust the math after running this.
import { existsSync, readFileSync } from "node:fs";
import { interestSaved } from "../engine/interest.js";
import { readCsv } from "./ssa-tables.js";

const file = new URL("../data/raw/cbo/61912-calculator-results.csv", import.meta.url);
const { averageInterestRate } = JSON.parse(readFileSync(new URL("../data/interest-inputs.json", import.meta.url)));
const PASS = 0.1, years = Array.from({ length: 10 }, (_, i) => 2027 + i);
export const PLANS = {
  "250 a year": years.map(() => 250),
  "750 a year": years.map(() => 750),
  "Rising from 100 to 900": [100, 189, 278, 367, 456, 544, 633, 722, 811, 900],
};
if (!existsSync(file)) {
  console.log("CBO's results are not saved yet. The links to open:");
  for (const [name, amounts] of Object.entries(PLANS))
    console.log(`${name}: https://www.cbo.gov/publication/61912?revenues=0,${amounts.join()}&outlays=${Array(11).fill(0).join()}`);
} else {
  const cbo = readCsv(readFileSync(file, "utf8"));
  const passed = Object.entries(PLANS).map(([name, amounts]) => {
    const ours = interestSaved(averageInterestRate, Object.fromEntries(years.map((y, i) => [y, amounts[i]])));
    const row = cbo.find((r) => r.plan === name), theirs = -Number(row["2027-2036"]), miss = ours.total / theirs - 1;
    console.log(`\n${name}: interest saved 2027 to 2036, ours ${ours.total.toFixed(1)}, CBO ${theirs}, difference ${(miss * 100).toFixed(1)}%`);
    for (const y of years) console.log(`    ${y}  ${ours.byYear[y].toFixed(1).padStart(7)}  ${String(-Number(row[y])).padStart(7)}`);
    return Math.abs(miss) <= PASS;
  });
  console.log(`\nResult: ${passed.every(Boolean) ? "PASS" : "MISS. Report it and change nothing."}`);
}
