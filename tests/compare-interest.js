// Compares our interest math with CBO's four spending scenarios.
// The rule is in docs/interest-savings.md. Do not adjust the math after running this.
import { readFileSync } from "node:fs";
import { interestSaved } from "../engine/interest.js";

const inputs = JSON.parse(readFileSync(new URL("../data/interest-inputs.json", import.meta.url)));
const PASS = 0.1, SMALL = 10;
const years = Array.from({ length: 10 }, (_, i) => 2027 + i);
const lines = [], graded = [];
for (const [id, s] of Object.entries(inputs.scenarios)) {
  // Fiscal 2026 is included because a scenario may already differ from CBO's projections that year.
  const less = Object.fromEntries(Object.entries(s.changeInPrimaryDeficit).map(([y, v]) => [y, -v]));
  const ours = interestSaved(inputs.averageInterestRate, less);
  const sum = (by) => years.reduce((t, y) => t + by[y], 0);
  const a = sum(ours.byYear), b = -sum(s.debtService);
  const within = Math.abs(b) < SMALL ? null : Math.abs(a / b - 1) <= PASS;
  if (id !== "freeze") graded.push(within);
  lines.push(`\n${s.name}${id === "freeze" ? " (seen before, not blind)" : ""}`,
    `  Interest saved 2027 to 2036: ours ${a.toFixed(1)}, CBO ${b.toFixed(1)}, difference ${((a / b - 1) * 100).toFixed(1)}%`,
    `  Within 10 percent: ${within === null ? "too small to grade" : within ? "yes" : "NO"}`,
    ...years.map((y) => `    ${y}  ${ours.byYear[y].toFixed(1).padStart(7)}  ${(-s.debtService[y]).toFixed(1).padStart(7)}`));
}
const counted = graded.filter((g) => g !== null);
console.log(lines.join("\n"));
console.log(`\nResult: ${counted.length === 0 ? "NOTHING TO GRADE" : counted.every(Boolean) ? "PASS" : "MISS. Report it and stop."}`);
