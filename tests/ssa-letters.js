// Reads the saved numbers from the actuaries' letters and grades our adding against them (test 3).
// Used by tests/compare-social-security.js. The list, format, and rules are in docs/social-security-balance.md.
// The list and rules were committed before any letter was opened. Do not change them afterward.
import { GROUPS, addEffects } from "../engine/trust-fund.js";
import { number, readCsv } from "./ssa-tables.js";

const HOME = "https://www.ssa.gov/OACT/solvency/";
// mixed: chosen for mixing benefit cuts, retirement age, yearly raises, and taxes.
// url is null where we did not have the link when the list was committed. The doc says how to find those.
export const LETTERS = {
  "ribble-2016": { date: "2016", url: null, mixed: true },
  "johnson-2016": { date: "2016", url: null, mixed: true },
  "bpc-2016": { date: "2016-10", url: null, mixed: true },
  "larson-2023": { date: "2023-07-12", url: `${HOME}JLarson_20230712.pdf`, mixed: false },
  "moore-2025": { date: "2025-05-20", url: `${HOME}GMoore_20250520.pdf`, mixed: false },
  "hirono-2025": { date: "2025-08-07", url: `${HOME}MHirono_20250807.pdf`, mixed: false },
};
export const LETTERS_HEADER = "letter,date,trustees_report,url,retrieved,usable,reason";
export const EFFECTS_HEADER = "letter,plan,kind,group,label,effect_75,runs_out,page";
export const REASONS = ["not_found", "not_alone", "stacked", "no_total", "other_unit", "one_change", "zero_total"];
const LEAST_USABLE = 4, LEAST_MIXED = 2;

// Checks everything and returns the plans to grade. Error messages never give a result.
export function readLetters(lettersText, effectsText) {
  const need = (ok, message) => { if (!ok) throw new Error(message); };
  const letters = readCsv(lettersText, LETTERS_HEADER), effects = readCsv(effectsText, EFFECTS_HEADER);
  need(letters.map((l) => l.letter).sort().join() === Object.keys(LETTERS).sort().join(), "letters.csv must list each of the six letters once");
  for (const l of letters) {
    const listed = LETTERS[l.letter], rows = effects.filter((e) => e.letter === l.letter);
    need(["yes", "no"].includes(l.usable), `${l.letter}: usable must be yes or no`);
    need(l.usable === "yes" ? l.reason === "-" : REASONS.includes(l.reason), `${l.letter}: check the reason`);
    need(l.usable === "yes" ? rows.length > 0 : rows.length === 0, `${l.letter}: effects.csv must have rows for usable letters only`);
    need(/^\d{4}-\d\d-\d\d$/.test(l.retrieved), `${l.letter}: check the retrieved date`);
    if (l.reason === "not_found") continue;
    need(/^\d{4}-\d\d-\d\d$/.test(l.date) && l.date.startsWith(listed.date), `${l.letter}: the date does not match the list`);
    need(listed.url ? l.url === listed.url : l.url.startsWith(HOME), `${l.letter}: the link does not match the list`);
    need(/^20\d\d$/.test(l.trustees_report), `${l.letter}: check the Trustees report year`);
  }
  const plans = new Map();
  for (const e of effects) {
    const where = `${e.letter}, plan ${e.plan}, "${e.label}"`;
    need(e.letter in LETTERS, `Not on the list: ${e.letter}`);
    need(/^[1-9]$/.test(e.plan), `${where}: plan must be 1 to 9`);
    need(["provision", "interaction", "total"].includes(e.kind), `${where}: unknown kind`);
    need(e.kind === "provision" ? [...GROUPS, "other"].includes(e.group) : e.group === "-", `${where}: check the group`);
    need(e.kind === "total" ? /^(20\d\d|21\d\d|never|not_given)$/.test(e.runs_out) : e.runs_out === "-", `${where}: check runs_out`);
    need(e.label && /^[1-9]\d*$/.test(e.page), `${where}: label and page are needed`);
    const key = `${e.letter} ${e.plan}`;
    if (!plans.has(key)) plans.set(key, { letter: e.letter, plan: e.plan, rows: [] });
    const printed = e.effect_75 === "negligible" && e.kind !== "total" ? 0 : number(e.effect_75);
    need(Math.abs(printed * 100 - Math.round(printed * 100)) < 1e-6, `${where}: more than two decimals`);
    plans.get(key).rows.push({ ...e, effect: printed });
  }
  return { letters, plans: [...plans.values()].map(({ letter, plan, rows }) => {
    const where = `${letter}, plan ${plan}`, of = (kind) => rows.filter((r) => r.kind === kind);
    const provisions = of("provision"), totals = of("total"), interactions = of("interaction");
    need(provisions.length >= 2 && totals.length === 1 && interactions.length <= 1, `${where}: needs two or more provisions, one total, and at most one interaction`);
    need(new Set(provisions.map((r) => r.label)).size === provisions.length, `${where}: a label appears twice`);
    need(totals[0].effect !== 0, `${where}: a total of zero cannot be graded`);
    const effectsAlone = provisions.map((r) => r.effect);
    if (interactions.length) {
      // Each printed number can be off by half a hundredth. This only catches copying mistakes.
      const off = addEffects([...effectsAlone, interactions[0].effect]) - totals[0].effect;
      need(Math.abs(off) <= 0.005 * (rows.length) + 1e-9, `${where}: the lines and the interaction do not add to the total. Check the copy`);
    }
    const groups = provisions.map((r) => r.group);
    return { letter, plan, effects: effectsAlone, total: totals[0].effect, runsOut: totals[0].runs_out, rateAndCap: groups.includes("rate") && groups.includes("cap") };
  }) };
}

// Pass is a miss of 10 percent or less of the actuaries' combined effect. Close is 20 percent or less.
export function gradeSum(ours, total) {
  const miss = Math.round(ours * 100) - Math.round(total * 100), size = Math.abs(Math.round(total * 100));
  const grade = Math.abs(miss) * 10 <= size ? "pass" : Math.abs(miss) * 5 <= size ? "close" : "fail";
  return { ours, total, miss: miss / 100, percent: (miss / size) * 100, grade };
}

export function gradeLetters({ letters, plans }) {
  const graded = plans.map((p) => ({ ...p, ...gradeSum(addEffects(p.effects), p.total) }));
  const usable = letters.filter((l) => l.usable === "yes");
  const enough = usable.length >= LEAST_USABLE && usable.filter((l) => LETTERS[l.letter].mixed).length >= LEAST_MIXED;
  const grades = graded.map((g) => g.grade);
  const result = grades.includes("fail") ? "FAIL" : !enough ? "NOT ENOUGH LETTERS" : grades.includes("close") ? "CLOSE" : "PASS";
  return { graded, enough, result };
}
