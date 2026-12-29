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
