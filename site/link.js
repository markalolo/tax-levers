// The plan as a link, shared by every page. The whole plan is in the part after #, which is not sent to the server.
//   #v2&tax=2027-ss_13.4-corp_23-10_0-12_12800&spend=premiums.medicaid&fund=cap_E2.1-benefits_A1&at=payroll
// tax: the Social Security rate, the corporate rate, and the brackets, written as in state.js.
// spend: spending changes. fund: the other choices on the Social Security page. at: a section to open, not part of the plan.
// Anything left out is at today's law. Links are always written from values we have checked, never from a link's own text.
import { CURRENT_RATE } from "../engine/corporate-cbo.js";
import { TODAY_PAYROLL } from "../engine/plan.js";
import { allows } from "./social-security-words.js";
import { fromHash, readLever } from "./state.js";

export const TAX_YEAR = 2027; // whose dollars the bracket starts are in
export const MAX_CARRIED_RATE = 16.4; // the highest rate on the Social Security page. The balance counts less: see LEVERS in state.js.
// Each spending change and its group. One from each group. A test checks these against data/spending.json.
export const SPENDING = {
  raises: "socialSecurity", base: "socialSecurity", premiums: "medicare", medicaid: "medicaid", veterans: "veterans",
  freeze: "yearly", grow: "yearly", defensecut: "yearly", defenserequest: "yearly",
};
const FUND = ["cap", "benefits"];

// Today's law. brackets: null means today's brackets.
export const NO_CHANGE = { brackets: null, payrollRate: TODAY_PAYROLL, corporateRate: CURRENT_RATE, spending: [], cap: "", benefits: "" };

export const isPlanLink = (hash) => /^#v2(&|$)/.test(hash);

function readTax(text) {
  const found = /^\d{4}(?:-ss_(\d{2}(?:\.\d)?))?(?:-corp_(\d{2}(?:\.\d)?))?((?:-[\d.]+_\d+)*)$/.exec(text);
  if (!found) return null;
  const [, payroll, corporate, list] = found, tax = {};
  if (payroll) tax.payrollRate = Number(payroll) >= TODAY_PAYROLL && Number(payroll) <= MAX_CARRIED_RATE ? Number(payroll) : null;
  if (corporate) tax.corporateRate = readLever("corporateRate", Number(corporate));
  if (list) tax.brackets = fromHash(`#brackets-${TAX_YEAR}${list}`);
  return Object.values(tax).includes(null) ? null : tax;
}

const PARTS = { tax: "the tax changes", spend: "a spending change", fund: "a Social Security cap or benefit choice" };
export const droppedWords = (dropped) => (dropped.length ? `We could not use everything in that link, so we left this out: ${dropped.join(", ")}.` : "");

// Returns { plan, at, dropped }. What we can't read, or no longer offer, is left out, and dropped lists where it was.
export function readLink(hash) {
  const plan = { ...NO_CHANGE }, seen = new Set(), dropped = new Set();
  let at = "";
  for (const part of hash.split("&").slice(1)) {
    const [, name, text] = /^(tax|spend|fund|at)=([\w.-]+)$/.exec(part) ?? [];
    if (!name || seen.has(name)) { dropped.add(PARTS[name] ?? "an unknown part"); continue; }
    seen.add(name);
    if (name === "at") at = text;
    if (name === "tax") {
      const tax = readTax(text);
      if (tax) Object.assign(plan, tax);
      else dropped.add(PARTS.tax);
    }
    if (name === "spend") {
      const known = [...new Set(text.split("."))].filter((id) => Object.hasOwn(SPENDING, id));
      // Two from one group overlap. We can't tell which was meant, so neither is kept.
      plan.spending = Object.keys(SPENDING).filter((id) => known.includes(id) && known.filter((other) => SPENDING[other] === SPENDING[id]).length === 1);
      if (plan.spending.length !== text.split(".").length) dropped.add(PARTS.spend);
    }
    if (name === "fund") for (const pair of text.split("-")) {
      const [id, code, ...rest] = pair.split("_");
      if (FUND.includes(id) && code && !rest.length && !plan[id] && allows(id, code)) plan[id] = code;
      else dropped.add(PARTS.fund);
    }
  }
  return { plan, at, dropped: [...dropped] };
}

// The link for a plan, and for a section of the page if one is named. With no change, only the section is left.
export function writeLink(plan, at = "") {
  const { brackets, payrollRate, corporateRate, spending } = plan;
  const tax = (payrollRate === TODAY_PAYROLL ? "" : `-ss_${payrollRate}`) + (corporateRate === CURRENT_RATE ? "" : `-corp_${corporateRate}`)
    + (brackets ? brackets.map((b) => `-${b.rate}_${b.start}`).join("") : "");
  const fund = FUND.filter((id) => plan[id]).map((id) => `${id}_${plan[id]}`).join("-");
  const parts = [tax && `tax=${TAX_YEAR}${tax}`, spending.length && `spend=${spending.join(".")}`, fund && `fund=${fund}`].filter(Boolean);
  if (!parts.length) return at && `#${at}`;
  return `#${["v2", ...parts, ...(at ? [`at=${at}`] : [])].join("&")}`;
}

// Makes every link to another page of this site carry the plan. Call it again after the plan or the page's links change.
export function carryPlan(plan) {
  for (const a of document.querySelectorAll("a[href]")) {
    a.dataset.to ??= a.getAttribute("href");
    const [, page, at] = /^(index\.html|spending\.html|social-security\.html|how-it-works\.html)(?:#([\w-]+))?$/.exec(a.dataset.to) ?? [];
    if (page) a.setAttribute("href", page + writeLink(plan, at));
  }
}
