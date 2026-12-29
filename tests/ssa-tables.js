// Reads Social Security's saved tables and grades our fund math against them.
// Used by tests/compare-social-security.js. The rules are in docs/social-security-balance.md.
export const HEADER = "year,cost_rate,income_rate,balance,fund_level,change_cost_rate,change_income_rate,change_balance";
export const SUMMARY_HEADER = "run,code,cost_rate,income_rate,actuarial_balance,runs_out,change_cost_rate,change_income_rate,change_actuarial_balance";
export const RUNS = { 202: "E1.1", 195: "E1.4", 201: "E1.10", 137: "E2.1", 149: "E2.2", 180: "E3.1", "099": "C1.2", 101: "C1.4", 159: "B3.8", 209: "B7.2", 210: "B7.5", 113: "A1", 115: "A3", 116: "A6" };
const NUMBER = /^-?(\d+\.?\d*|\.\d+)$/;

export function readCsv(text, header) {
  const [first, ...rows] = text.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  if (header && first !== header) throw new Error(`Unexpected columns: ${first}`);
  const names = first.split(",");
  return rows.map((line) => {
    const cells = line.split(",");
    if (cells.length !== names.length) throw new Error(`Wrong number of columns: ${line}`);
    return Object.fromEntries(names.map((name, i) => [name, cells[i].trim()]));
  });
}
export function number(text) {
  if (!NUMBER.test(text ?? "")) throw new Error(`Not a number: "${text}"`);
  return Number(text);
}

// One change's yearly table, 2026 to 2101. The last year is read but not used, because taxed pay ends in 2100.
export function readChange(text, law) {
  const rows = readCsv(text, HEADER);
  if (rows.length !== 76) throw new Error(`Expected 76 years, found ${rows.length}`);
  const change = { incomeRate: {}, costRate: {} }, levels = {};
  rows.forEach((row, i) => {
    const year = number(row.year);
    if (year !== 2026 + i) throw new Error(`Expected ${2026 + i}, found ${year}`);
    change.incomeRate[year] = number(row.change_income_rate);
    change.costRate[year] = number(row.change_cost_rate);
    // After the fund runs out there is no level, so whatever is printed there is not a number.
    if (NUMBER.test(row.fund_level)) levels[year] = Number(row.fund_level);
    if (year > law.lastYear) return;
    // The copy must agree with today's law plus the change, within rounding.
    for (const key of ["income", "cost"]) {
      const off = number(row[`${key}_rate`]) - law[`${key}Rate`][year] - number(row[`change_${key}_rate`]);
      if (Math.abs(off) > 0.0151) throw new Error(`${year}: the ${key} rate does not match today's law plus the change`);
    }
  });
  return { change, levels };
}

// Test 1: the fund at the end of each year within 1 percent of that year's cost, and the same run-out year.
export function gradeToday(result, published, publishedRunsOut) {
  const rows = published.map(({ year, reserves, cost }) => {
    const ours = result.byYear[year]?.fund;
    const miss = ours === undefined ? NaN : ((ours - reserves) / cost) * 100;
    return { year, ours, reserves, miss, ok: Math.abs(miss) <= 1 };
  });
  return { rows, pass: rows.length > 0 && rows.every((r) => r.ok) && result.runsOutIn === publishedRunsOut };
}

// Test 2, one change: the same run-out year, and the January level within 5 points, or 5 percent if larger.
export function gradeChange(result, levels, publishedRunsOut, lastYear) {
  const last = Math.min(result.runsOutIn ?? lastYear, publishedRunsOut ?? lastYear);
  let worst = null, levelsOk = true;
  for (let year = 2026; year <= last; year++) {
    const official = levels[year], ours = result.byYear[year].januaryLevel;
    if (official === undefined) throw new Error(`No fund level for ${year}`);
    const miss = ours - official, share = Math.abs(miss) / Math.max(5, 0.05 * official);
    if (share > 1) levelsOk = false;
    if (!worst || share > worst.share) worst = { year, ours, official, miss, share };
  }
  const sameYear = result.runsOutIn === publishedRunsOut;
  const oneYearOff = result.runsOutIn !== null && publishedRunsOut !== null && Math.abs(result.runsOutIn - publishedRunsOut) === 1;
  return { worst, levelsOk, sameYear, grade: sameYear && levelsOk ? "pass" : (sameYear || oneYearOff) && levelsOk ? "close" : "fail" };
}
