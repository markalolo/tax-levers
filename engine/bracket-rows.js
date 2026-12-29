// Sets up the changes that docs/bracket-editor.md compares with other groups.
// It holds no estimates of ours and runs nothing. The tests and the "How this works" page both use it.
import { RATES } from "./engine.js";
import { STATUSES } from "./brackets.js";

const TOP = RATES.length - 1;
const overOneMillion = { single: 1000000, head: 1000000, joint: 1000000, separate: 500000 };

export function bracketRows(older) {
  return {
    oldTopBracket: { rate: 39.6, starts: older.brackets[37][2026].starts, dollarsOf: 2026, replacesTop: true },
    overOneMillion: { rate: 39.6, starts: overOneMillion, dollarsOf: 2025 },
    overTwoAndAHalfMillion: { rate: 39.6, starts: { single: 2500000, head: 2500000, joint: 5000000, separate: 2500000 }, dollarsOf: 2025 },
    // The Tax Foundation's version: $1 million for every filing status. Its page does not say
    // which year's dollars, so we use 2025 as above.
    overOneMillionAt40: { rate: 40, starts: { single: 1000000, head: 1000000, joint: 1000000, separate: 1000000 }, dollarsOf: 2025 },
  };
}

// Every start grows with the single filers' top bracket start, rounded to the nearest dollar.
export const startIn = (yearStarts, row, status, year) =>
  Math.round((row.starts[status] * yearStarts[year].single[TOP]) / yearStarts[row.dollarsOf].single[TOP]);

export const bracketsFor = (yearStarts, row) => (year) =>
  Object.fromEntries(STATUSES.map((status) => {
    const today = RATES.map((rate, j) => ({ rate, start: yearStarts[year][status][j] }));
    const kept = row.replacesTop ? today.slice(0, TOP) : today;
    return [status, [...kept, { rate: row.rate, start: startIn(yearStarts, row, status, year) }]];
  }));
