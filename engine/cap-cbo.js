// The Social Security cap choices. This is CBO's own estimate for removing the cap, scaled. It is not our own math.
// Runs in a browser or in Node. No page code and no file loading in here. Money is in billions of dollars, fiscal years.
// The method and its check: docs/combining.md
import { SOCIAL_SECURITY_RATE } from "./payroll.js";

export const REMOVE_CAP = "E2.1"; // the change CBO estimated
export const HIGH_PAY = 250_000; // E2.5 taxes pay above this too. It does not grow over time.
// The choices, by the codes Social Security's actuaries use. True if the newly taxed pay earns added benefits.
export const CAP_CHOICES = { "E3.1": true, "E2.5": false, [REMOVE_CAP]: false };
const YEARS = Array.from({ length: 10 }, (_, i) => 2027 + i);
const sum = (byYear) => Object.values(byYear).reduce((t, v) => t + v, 0);

// cbo: the December 2026 edition in data/cbo-tests-cap.json.
// official: data/social-security-page.json, with the actuaries' yearly changes. Only their size next to each other is used.
// points: how much higher the Social Security rate is. The newly taxed pay owes those points too.
// Returns the added tax and the added benefits, each as { byYear, tenYear }. Both are zero or more.
export function scaleCap(cbo, official, code, points = 0) {
  if (typeof code !== "string" || !Object.hasOwn(CAP_CHOICES, code)) throw new RangeError(`There is no cap choice called ${code}`);
  if (!(points >= 0)) throw new RangeError("The Social Security change must be zero or more points");
  const income = (id) => official.changes.find((c) => c.code === id).incomeRate;
  const [plain, withBenefits] = cbo.rows, higherRate = 1 + points / (SOCIAL_SECURITY_RATE * 100);
  const tax = {}, benefits = {};
  for (const year of YEARS) {
    const i = year - official.firstYear, ratio = code === REMOVE_CAP ? 1 : income(code)[i] / income(REMOVE_CAP)[i];
    tax[year] = plain[year] * ratio * higherRate;
    benefits[year] = CAP_CHOICES[code] ? (plain[year] - withBenefits[year]) * ratio : 0;
    if (![tax[year], benefits[year]].every(Number.isFinite)) throw new Error(`Missing cap number for ${year}`);
  }
  return {
    // CBO's printed 10-year total differs from the sum of its years by rounding. It is used only for CBO's own change.
    tax: { byYear: tax, tenYear: code === REMOVE_CAP ? plain.tenYear * higherRate : sum(tax) },
    benefits: { byYear: benefits, tenYear: sum(benefits) },
    isCbosOwnNumber: code === REMOVE_CAP && points === 0,
    source: cbo.url,
  };
}
