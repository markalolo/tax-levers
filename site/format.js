// Turning numbers into plain words. Revenue is in billions, household tax in dollars.
const number = (n, digits = 0) => n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const exact = (n) => (n < 0 ? "−" : "") + number(Math.abs(n), 1);
export const percent = (n) => `${n < 0 ? "−" : "+"}${number(Math.abs(n) * 100, 1)}%`;
export const dollars = (n) => (Math.round(n) < 0 ? "−" : "") + "$" + number(Math.abs(Math.round(n)));
export const signedDollars = (n) => (Math.round(n) === 0 ? "No change" : (n < 0 ? "−" : "+") + dollars(Math.abs(n)));
export const points = (n) => `${n} ${Math.abs(n) === 1 ? "point" : "points"}`;
// One rule on every page:
//   Totals, such as a year's borrowing or all the money in, use bigDollars. From $1,000 billion up, they read in trillions.
//   Parts of a total, the size of one change, and table cells stay in billions, so they can be compared at a glance.
export const wholeBillions = (n) => `$${number(Math.abs(n), Math.abs(n) < 9.95 ? 1 : 0)} billion`;
export const inTrillions = (n) => number(Math.abs(n) / 1000, 2);
export const bigDollars = (n) => (Math.abs(n) < 999.5 ? wholeBillions(n) : `$${inTrillions(n)} trillion`);
export const signedWhole = (n) => (Math.abs(n) < 0.05 ? "$0" : (n < 0 ? "−" : "+") + wholeBillions(n));
export const list = (words) => (words.length < 3 ? words.join(" and ") : `${words.slice(0, -1).join(", ")}, and ${words.at(-1)}`);
export const share = (part, whole) => `${number((part / whole) * 100)}%`;
