// Sizes the possible causes of the 2026 miss, one at a time. Changes nothing in the engine.
// Run with: node tests/diagnose-cap.js
import { readFileSync } from "node:fs";
import { estimateCap } from "../engine/cap.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const baselines = load("payroll-baselines.json").editions, { tests } = load("cap-inputs.json"), { editions } = load("cbo-tests-cap.json");
const TPC_RESPONSE = 0.4; // percent drop in taxed pay for each point added to the tax gap (Tax Policy Center, July 2026)

for (const [name, inputs] of Object.entries(tests)) {
  const edition = name.split(",")[0], baseline = baselines[edition === "December 2026" ? "Current" : edition];
  const cbo = editions.find((e) => e.edition === edition).rows.find((r) => r.role === "test");
  const first = baseline.firstYear;
  const show = (label, value) => console.log(`  ${label.padEnd(58)} ${value.toFixed(0).padStart(5)}  ${((value / cbo.tenYear - 1) * 100).toFixed(1)}%`);
  const D = estimateCap(baseline, inputs), C = estimateCap(baseline, inputs, { healthResponse: 0 });
  console.log(`\n${name}: CBO ${cbo.tenYear}`);
  show("D, as tested", D.tenYear);
  const slowStart = estimateCap(baseline, { ...inputs, firstYearShare: cbo[first] / cbo[first + 1] });
  show("D with CBO's own first-year share", slowStart.tenYear);

  // Shifted pay either stays under the income tax (as business profits) or escapes it (as benefits).
  const lost = (taxedAsIncome) => {
    let sum = 0;
    for (let y = first; y <= baseline.lastYear; y++) {
      const of = (v) => (typeof v === "object" ? v[y] : v);
      const r = inputs.rates["all years"] ?? inputs.rates[Object.keys(inputs.rates)[y <= 2025 ? 0 : 1]];
      const pay = (baseline.socialSecurityTax[y] / 0.124) * inputs.abovePerTaxedDollar * of(inputs.affectedPayPerAboveDollar);
      const rate = 0.124 + 0.029 + r.extraMedicare / 100 + (taxedAsIncome ? 0 : r.used / 100);
      sum += (y === first ? inputs.firstYearShare : 1) * pay * (TPC_RESPONSE / 100) * 12.4 * rate;
    }
    return sum;
  };
  show("C with TPC's response, shifted pay still income taxed", C.tenYear - lost(true));
  show("C with TPC's response, shifted pay not taxed at all", C.tenYear - lost(false));
}
const now = tests["December 2026, no cap"];
const swap = { ...now, abovePerTaxedDollar: (11755901 - 9838972) / 9838972 }; // SSA, 2023
console.log(`\n2026 row with SSA's 2023 share instead of 2024: ${estimateCap(baselines.Current, swap).tenYear.toFixed(0)}`);
