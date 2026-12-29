// Interest saved when added revenue lowers borrowing. The method is in docs/interest-savings.md.
// No page code and no file loading in here. Money is in billions of dollars, fiscal years.

// averageRate[year]: CBO's projected average interest rate on the debt, in percent.
// lessBorrowing[year]: how much smaller the deficit is before interest. Negative means more borrowing.
// Returns the interest saved each year, the borrowing avoided by the end of each year, and the total.
export function interestSaved(averageRate, lessBorrowing) {
  const years = Object.keys(lessBorrowing).map(Number).sort((a, b) => a - b);
  const byYear = {}, avoidedByEnd = {};
  let avoided = 0, total = 0;
  years.forEach((year, i) => {
    if (i > 0 && year !== years[i - 1] + 1) throw new Error(`A year is missing before ${year}`);
    const rate = averageRate[year], less = lessBorrowing[year];
    if (!Number.isFinite(rate)) throw new Error(`No interest rate for ${year}`);
    if (!Number.isFinite(less)) throw new Error(`Bad amount for ${year}`);
    // This year's money arrives through the year, so on average it is there for half of it.
    byYear[year] = (rate / 100) * (avoided + less / 2);
    avoided += less + byYear[year];
    avoidedByEnd[year] = avoided;
    total += byYear[year];
  });
  return { byYear, avoidedByEnd, total };
}
