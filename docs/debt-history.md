# Debt history: a research page

**Asked for by Mark on January 1, 2027:** a research page on the national debt. It should show how the debt grew, how much was borrowed each year as a share of spending, the way the home page does, and how that borrowing made the debt grow. It is separate from the spending page, because the debt is a running total and spending is one year. It covers 1940 to 2026, to match that page.

## What each number is

| Number | 1940 to 2025 | 2026 |
|---|---|---|
| Collected, spent, and the deficit | OMB Historical Tables, Table 1.1 | CBO's Monthly Budget Review, the same whole billions as the home page |
| Debt held by the public, end of year | OMB, Table 7.1 | Treasury, Debt to the Penny, the same as the home page |
| Gross debt, end of year | OMB, Table 7.1 | Not used |
| GDP | OMB, Table 10.1, already saved | The same number as the spending page |

**Debt held by the public** is the measure on the home page. It leaves out what one part of the government owes another, such as the Social Security trust funds. The page also gives gross debt for 2025, and says why it is larger.

## The math

- **Borrowed per $1,000 spent** is the deficit, divided by spending, times 1,000. This is the home page's math. In a surplus year it is what was left over.
- **Debt as a share of GDP** is the debt at the end of the year, divided by that fiscal year's GDP.
- **Other borrowing** is the change in the debt less the deficit. It covers things like cash on hand and federal loans. We do not estimate it. It is what is left.
- **What moved the share.** For each year, the change in the debt's share of GDP is exactly the sum of three parts:
  1. the deficit, divided by this year's GDP
  2. other borrowing, divided by this year's GDP
  3. growth: last year's share, times (last year's GDP divided by this year's GDP, less 1). It is below zero when the economy grows. It counts higher prices as well as more output.
- The parts are added up over seven periods: 1940 to 1946, 1946 to 1974, 1974 to 1993, 1993 to 2001, 2001 to 2007, 2007 to 2019, and 2019 to 2026. They start and end near high and low points of the share, or just before the 2008 recession and COVID-19.
- **July to September 1976** is not shown as a year, but its deficit and debt are real. It is counted with 1977 when adding up what moved the debt.
- **2026** uses two Treasury numbers for the change in the debt, 2026 less 2025. Treasury's 2025 number is a little higher than OMB's, and mixing them would look like extra borrowing. That difference is its own line in the sum from 1940 to 2026.

## Checks, written before the build script was run

1. **The gap.** Collected less spent must equal OMB's own deficit, within 2 million dollars of rounding. Spending must equal the total already saved from Table 3.1.
2. **Shares.** The deficit, collected, and spending as percents of GDP must match Table 1.2, and both debt shares must match Table 7.1, to the one decimal OMB prints.
3. **2025, other sources.** OMB's debt must be within 0.1 percent of CBO's. Treasury's must be within 1 percent of OMB's.
4. **The parts add up.** In each period the three parts must add to the change in the share, within 0.001 points. In dollars, the 1940 debt, every deficit, other borrowing, and the change of source must add to the 2026 debt.
5. **Nothing missing.** Every number is there in every year.

**These are not blind.** We know the broad history of the debt, and chose the periods from it. They check copying and arithmetic, not a forecast.

## Results

Run January 1, 2027. **All five checks passed the first time.** For 2025, OMB has the debt at 30,167.2 billion, CBO at 30,172.4, and the Treasury at 30,277.8.

**One more comparison, made after seeing the results, so it is not a test.** CBO's 2020 primer says other borrowing added about 1.6 trillion dollars from 2005 to 2019. Ours adds to 1.62 trillion.

## The page

- `site/research/debt-history.html` is the page, and `site/debt-history.js` draws the charts.
- The first chart is the debt, as a share of GDP or in dollars. The second is the amount borrowed of every $1,000 spent, with surpluses below the line. They share one scale of years and one slider.
- Below them, the chosen year gets the home page's two bars, and a sum from the debt at the start of the year to the debt at the end.
- The bars for the seven periods show what raised and lowered the debt's share of GDP. The same numbers are in a table that works without JavaScript.
- `tests/debt-history.test.js` compares the tables and the numbers in the sentences with the data.
- The home page says the 2026 debt is about 100 percent of the economy, from CBO in whole percents. This page says 100.5, from the same debt and the GDP we saved. The page explains this.

**To update it:** when OMB's next Historical Tables come out, save Tables 1.1, 1.2, and 7.1 in `data/raw/omb/`, change the years in `data/build_debt_history.py`, run it, and check the words by hand.

**Still to do:** a real phone and a screen reader.
