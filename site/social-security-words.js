// The choices on the Social Security page, their links, and the words for each result. No page code in here.
// The numbers come from data/social-security-page.json. The math is in engine/retirement-fund.js.
import { retirementFund, runOutRange } from "../engine/retirement-fund.js";

// small: the words on this page. counts: what a choice counts toward, when another page has one that looks like it. short: a shorter version for the home page, where there is one.
export const GROUPS = [
  { id: "rate", name: "Tax rate", about: "Workers and employers each pay half of this tax. The combined rate is 12.4% today. A raise would start in 2027.", choices: [
    { code: "1", name: "Up 1 point, to 13.4%" }, { code: "2", name: "Up 2 points, to 14.4%" },
    { code: "3", name: "Up 3 points, to 15.4%" }, { code: "4", name: "Up 4 points, to 16.4%" },
  ] },
  { id: "cap", name: "Social Security cap", about: "Pay above a yearly cap does not owe this tax today. Benefits are based on pay up to the cap.", choices: [
    { code: "E3.1", name: "Raise the cap partway", short: "The cap rises in steps from 2027 to 2036, until 90% of all workers’ pay is under it. The newly taxed pay earns added benefits.", small: "In 2022, about 82% of all workers’ pay, added together, was under the cap. This raises the cap in steps from 2027 to 2036, until 90% is. The newly taxed pay earns added benefits." },
    { code: "E2.5", name: "Also tax pay above $250,000", short: "From 2027. The newly taxed pay earns no added benefits. Once today’s cap passes $250,000, this taxes all pay, so by 2035 it raises the same amount as removing the cap.", small: "From 2027. The newly taxed pay earns no added benefits." },
    { code: "E2.1", name: "Remove the cap and tax all pay", small: "From 2027. The newly taxed pay earns no added benefits." },
  ] },
  { id: "benefits", name: "Benefits", about: "These reach people who already get benefits, as well as new retirees. They move the fund’s date, but they do not count in the budget on the home page.", choices: [
    { code: "A1", name: "Make each yearly raise 1 point smaller", small: "Benefits rise each year with prices. This would start in December 2027.",
      counts: "This moves the fund’s date here. It does not count in the budget on the home page. The <a href=\"spending.html\">spending page</a> has a different choice that does count there. It makes raises about a quarter of a point smaller." },
    { code: "B7.5", name: "Raise benefits 5% for everyone", small: "From 2027." },
  ] },
];
export const NONE = { rate: "", cap: "", benefits: "" };
export const allows = (id, code) => code === "" || GROUPS.find((g) => g.id === id).choices.some((c) => c.code === code);
export const isToday = (picks) => GROUPS.every((g) => !picks[g.id]);
export const pickedNames = (picks) => GROUPS.flatMap((g) => g.choices.filter((c) => c.code === picks[g.id]).map((c) => `${g.name}: ${c.name}`));

// ---- Links ----

export const planLink = (picks) => (isToday(picks) ? "#changes" : `#${GROUPS.filter((g) => picks[g.id]).map((g) => `${g.id}=${picks[g.id]}`).join("&")}`);
export const isPlanHash = (hash) => hash.includes("=");
// Returns the picks, or null if the link makes no sense or uses a choice the page no longer has.
export function readPlan(hash) {
  const picks = { ...NONE };
  for (const part of hash.slice(1).split("&")) {
    let [id, code, ...rest] = part.split("=");
    // The first version of this page had links with one change, like #change=E2.1.
    if (id === "change") id = /^E1/.test(code) ? "rate" : /^E/.test(code) ? "cap" : "benefits";
    if (rest.length || !code || !(id in NONE) || picks[id] || !allows(id, code)) return null;
    picks[id] = code;
  }
  return picks;
}

// ---- The math ----

// Turns the lists in the data file into numbers by year.
export function prepare(data) {
  const byYear = (list) => Object.fromEntries(list.map((value, i) => [data.firstYear + i, value]));
  const change = (c) => ({ incomeRate: byYear(c.incomeRate), costRate: byYear(c.costRate) });
  const law = { firstYear: data.firstYear, lastYear: data.lastYear, startingFund: data.law.startingFund };
  for (const key of ["taxedPay", "interestFactor", "incomeRate", "costRate", "disabilityCostRate"]) law[key] = byYear(data.law[key]);
  return { law, rateTable: change(data.rateTable), changes: Object.fromEntries(data.changes.map((c) => [c.code, change(c)])) };
}
// The run-out year, the range from how a change is split between the two trust funds, and the yearly numbers.
export function workOut(model, picks) {
  const plan = {
    points: Number(picks.rate), rateTable: model.rateTable, cap: picks.cap ? model.changes[picks.cap] : undefined,
    benefit: picks.benefits ? { change: model.changes[picks.benefits], kind: "everyone" } : undefined,
  };
  return { ...retirementFund(model.law, plan, { pair: true }), range: runOutRange(model.law, plan, { pair: true }) };
}

// ---- The words ----

// For a tax rate from an older link that is not one of the choices here. The checks on our dates did not cover it.
export const betweenWords = (rate) => ({
  headline: `Tax rate: ${rate}%. We have no date for this rate`,
  more: "It came from an older link. Rates now move in whole points, and we checked our dates only for the rates listed here. Pick one of them, or no change, to see a date.",
  official: null, notes: [],
});

const years = (n) => `${n} ${n === 1 ? "year" : "years"}`;
export const gapText = (gap) => `$${Math.abs(gap).toFixed(2)} ${gap < 0 ? "short" : "extra"} for each $100 of taxed pay`;

export function describe(data, picks, result) {
  const { trustees, cbo, cboRemoveCap } = data.facts, today = trustees.retirementRunsOut, { middle, first, last, spread } = result.range;
  const plain = isToday(picks), wide = spread > 1, end = data.lastYear, gap = result.gapIn(end);

  const headline = plain ? `Today’s law: the retirement fund runs out in ${today}`
    : wide ? `Our estimate: it runs out ${last === null ? `in ${first} or later` : `between ${first} and ${last}`}`
    : middle === null ? `Our estimate: it lasts through ${end}`
    : middle === today ? `Our estimate: still ${today}` : `Our estimate: it runs out in ${middle}`;
  const more = plain ? "This is the Trustees’ projection. Our math gives the same year."
    : `${wide || middle === null || middle === today ? `Under today’s law it is ${today}.` : `That is ${years(Math.abs(middle - today))} ${middle > today ? "later" : "sooner"} than under today’s law.`} Our dates can be off by a year or more.`;

  // CBO has a date for the retirement fund only for today's law and for removing the cap by itself.
  const capAlone = picks.cap === cboRemoveCap.code && !picks.rate && !picks.benefits;
  const official = plain ? { text: `CBO, from its own projections: ${cbo.retirementRunsOut}`, url: cbo.source.url }
    : capAlone ? { text: `CBO’s date for this change, from its own projections: ${cboRemoveCap.retirementRunsOut}`, url: cboRemoveCap.source.url } : null;

  const picked = pickedNames(picks).length, notes = [];
  if (picked > 1) notes.push("We know of no official estimate for this mix.");
  else if (picked && !capAlone) notes.push("We know of no official date for the retirement fund with this change.");
  if (capAlone) notes.push(`CBO’s date is ${Math.abs(middle - cboRemoveCap.retirementRunsOut)} years earlier than ours. CBO expects a different population and economy. That likely explains part of the difference, but we have not shown how much.`);
  if (picks.rate && picks.cap) notes.push("We checked the math for raising the rate and the cap together against only one official example. It is from 2010, and its changes were smaller.");
  if (wide) notes.push(`The years depend on how the benefit change is split between the retirement and disability funds. The split is our estimate.`);
  if (!plain && middle === null) notes.push(gap < 0 ? `Our numbers stop in ${end}. More money would still be going out than coming in, so the fund could run out later.` : `Our numbers stop in ${end}, so we can’t say what happens after that.`);

  const payable = middle === null ? null : Math.round(result.payable(middle));
  return { headline, more, official, notes, payable, payableWhen: `${middle}${wide ? ", our middle estimate" : ""}`, gap };
}
