// Turning numbers into plain words. Revenue is in billions, household tax in dollars.
const number = (n, digits = 0) => n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function billions(n) {
  const size = Math.abs(n);
  if (size >= 999.5) return `$${number(size / 1000, 2)} trillion`;
  return `$${number(size, size < 10 ? 1 : 0)} billion`;
}
export const signedBillions = (n) => (n < 0 ? "−" : "+") + billions(n);
export const exact = (n) => (n < 0 ? "−" : "") + number(Math.abs(n), 1);
export const percent = (n) => `${n < 0 ? "−" : "+"}${number(Math.abs(n) * 100, 1)}%`;
export const dollars = (n) => (Math.round(n) < 0 ? "−" : "") + "$" + number(Math.abs(Math.round(n)));
export const signedDollars = (n) => (Math.round(n) === 0 ? "No change" : (n < 0 ? "−" : "+") + dollars(Math.abs(n)));
export const points = (n) => `${n} ${Math.abs(n) === 1 ? "point" : "points"}`;
// Always in billions, so amounts on a budget bar can be compared at a glance.
export const wholeBillions = (n) => `$${number(Math.abs(n), Math.abs(n) < 9.95 ? 1 : 0)} billion`;
export const signedWhole = (n) => (Math.abs(n) < 0.05 ? "$0" : (n < 0 ? "−" : "+") + wholeBillions(n));
export const share = (part, whole) => `${number((part / whole) * 100)}%`;
