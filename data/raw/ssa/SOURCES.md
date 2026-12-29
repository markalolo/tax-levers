# Social Security tables, 2026 Trustees report

Read December 29, 2026, from Social Security's web pages. Only the best estimate ("Intermediate") rows are here. A script copied the rows from the page text, and nothing was typed by hand. Column names are ours. Commas were removed from numbers.

| File | Table | Source | Units |
|---|---|---|---|
| `lr4b1-2026-intermediate.csv` | IV.B1, income rates, cost rates, and balances, 2026 to 2100 | https://www.ssa.gov/OACT/TR/2026/lr4b1.html | Percent of taxable payroll |
| `lr6g1-2026-intermediate.csv` | VI.G1, selected economic variables, 2025 to 2100 | https://www.ssa.gov/OACT/TR/2026/lr6g1.html | Payroll and GDP in billions of dollars |
| `lr6g2-2026-intermediate.csv` | VI.G2, both funds combined, 2026 to 2033 | https://www.ssa.gov/OACT/TR/2026/lr6g2.html | Billions of dollars |

- `e` in a balance column is Social Security's mark for a very small amount. It is kept as printed.
- Checks when saved: payroll times the income and cost rates matches the dollar tables within 0.6 billion, 2026 to 2033. Income rate less cost rate matches every combined balance to rounding.
- Social Security also offers these as one Excel file, `SingleYearTRTables_TR2026.xlsx`. We did not save it.

**Interest factor, note c on table VI.G1, in our words:** the factor builds up the yearly effective yield over time, and each year's row includes half a year of interest for that year.

## `provisions/`: what 14 single changes would do

Read December 29, 2026, after the trust fund math and its pass rules were committed (`f9a4546`). Both funds combined, 2026 to 2101, best estimate. A script copied the rows from the page text.

- `run<NNN>.csv` comes from `https://www.ssa.gov/OACT/solvency/provisions/tables/table_run<NNN>.html`. Rates are percent of taxed pay under today's law. `fund_level` is the fund on January 1 as a percent of that year's cost. A long dash is printed after the fund runs out, and it is kept.
- `summary.csv` is the "Summarized Estimates" line for 2026 to 2100 on each page, without the percent signs.
- `descriptions.csv` has the official description from the top of each page, word for word.
