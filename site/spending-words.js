// The words on the spending page. The numbers, CBO's names, dates, and notes come from data/spending.json. No page code in here.
import { bigDollars } from "./format.js";
import { LATER, NOW, cboAmount } from "./balance.js";

const CBO = "https://www.cbo.gov/budget-options";
const AGENCIES = "Defense, schools, transport, research, veterans’ health care, and other agencies.";
// who: one plain line on who is affected. counts: what it counts toward, when another page has a choice that looks like it. more: what else to know, shown under "More."
export const WORDS = {
  raises: { who: "People who get Social Security, federal or military retirement, or veterans’ payments. Also some health and food programs.",
    counts: "This counts in the budget here and on the home page. It does not move the retirement fund’s date on the <a href=\"social-security.html\">Social Security page</a>. That page has a different choice, which makes each raise 1 point smaller.",
    more: ["Raises would follow a different measure of prices. It has grown about 0.25 points a year more slowly."] },
  base: { who: "People who first qualify in 2028 or later, retired or disabled. CBO says about one-quarter of them would get more in 2028, and about three-quarters less.",
    more: ["The base benefit is 125% of the poverty guideline, about $1,755 a month in 2028. It is still lower for people who claim early and higher for people who wait."] },
  premiums: { who: "People who pay the standard Medicare Part B premium. It would rise from about 25% of costs to 35% by 2032.",
    more: ["State Medicaid programs pay this premium for some people."] },
  medicaid: { who: "States that expanded Medicaid, the adults it covers there, and health care providers. CBO expects some people to lose coverage.",
    more: ["Today the federal government pays 90% of the cost for these adults. It would pay each state’s usual share instead.",
      "The savings depend heavily on whether states keep covering these adults. <a href=\"https://www.kff.org/medicaid/eliminating-the-medicaid-expansion-federal-match-rate-state-by-state-estimates/\">KFF looked at both cases</a>.",
      "CBO’s number also counts a little less tax coming in."] },
  veterans: { who: "Veterans with household income above $155,000 a year, not counting this pay. CBO says that is about 30% of the people who get it.",
    more: ["Above that income, the pay would shrink by $1 for each $2 more a household makes."] },
  freeze: { who: AGENCIES, more: ["Without a freeze, CBO projects that this spending grows each year."] },
  grow: { who: AGENCIES, more: ["That is faster than CBO projects this spending to grow."] },
  defensecut: { who: "Service members, civilian staff, and defense companies. CBO does not say which programs would shrink.", more: [] },
  defenserequest: { who: "Service members, civilian staff, and defense companies.", label: "This is the President’s request, not law.", more: [] },
};
export const GROUP_NOTES = {
  socialSecurity: `CBO says Social Security’s retirement fund would still run out in 2032 with <a href="${CBO}/62969">smaller raises</a> or <a href="${CBO}/62965">a base benefit</a>.`,
  medicare: "Medicare’s cost is after premiums and other payments into the program.",
  yearly: "Congress votes on this part each year. These four overlap, so you can pick only one.",
};

const day = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
const row = (change) => change.rows[change.use];
export const amountIn = (change, year) => row(change).byYear[year];
export const tenYears = (change) => row(change).tenYear ?? Object.values(row(change).byYear).reduce((t, v) => t + v, 0);
const moves = (v) => `${v < 0 ? "Lowers" : "Raises"} borrowing by`;
export const amountWords = (change) => `${amountIn(change, NOW) > 0 ? '<span class="tag">Raises borrowing</span> by' : moves(amountIn(change, NOW))} <b>${cboAmount(change, amountIn(change, NOW))}</b> in ${NOW} and <b>${cboAmount(change, amountIn(change, LATER))}</b> in ${LATER}.`;
// A label for a number that could go out of date on a known day.
export const labelWords = (change) => (WORDS[change.id].label ? `${WORDS[change.id].label} We will check this number again after ${day(change.checkAgain.date)}, or sooner if Congress decides.` : "");

export const moreWords = (change) => [
  ...WORDS[change.id].more,
  ...(change.note ? [`${change.note.text} <a href="${change.note.url}">Source for this note</a>`] : []),
  `<b>Starts:</b> ${change.starts}.`,
  `<b>Over 10 years, 2027 to 2036:</b> ${moves(tenYears(change)).toLowerCase()} ${bigDollars(tenYears(change))}.`,
  `<b>CBO’s name for it:</b> <a href="${change.url}">${change.cboName}</a>${change.table ? `, ${change.table}` : ""}.${change.alternative ? ` CBO lists more than one version. We use this one. ${change.alternative}.` : ""}`,
  `<b>Published:</b> ${change.edition}. It uses CBO’s projections from ${change.projections}.`,
];

// Cautions for the changes picked together. bracketsChanged: the income tax brackets are not today's.
// capAddsBenefits: the cap choice gives added benefits for the newly taxed pay.
export function mixNotes(picked, { bracketsChanged = false, capAddsBenefits = false } = {}) {
  const has = (id) => picked.includes(id), notes = [];
  if (has("premiums") && has("medicaid")) notes.push("Medicaid pays the Medicare premium for some people, so these two changes affect each other. The sum leaves that out.");
  if (has("raises") && ["premiums", "medicaid", "veterans"].some(has)) notes.push("Smaller yearly raises also change veterans’ payments and some health spending. The sum leaves out how that affects your other choices.");
  if (has("medicaid") && bracketsChanged) notes.push("CBO’s Medicaid number includes a little lost tax. CBO worked that out at today’s tax rates, not yours.");
  if (capAddsBenefits && (has("raises") || has("base"))) notes.push("Raising the Social Security cap partway adds some benefits. Your Social Security spending change could make those added benefits smaller. The sum leaves that out.");
  if (has("raises") || has("base")) notes.push("People pay income tax on some Social Security benefits. Lower benefits should mean a little less of that tax. CBO’s numbers do not mention it, so the savings may be a little high.");
  return notes;
}
