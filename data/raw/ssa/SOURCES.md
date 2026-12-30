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

## `retirement/`: tables for the retirement fund page

Read December 29, 2026, after the math and its rules were committed (`855ed4f`).

- `iv-a1-2026-intermediate.csv` is from [table IV.A1](https://www.ssa.gov/OACT/TR/2026/IV_A_SRest.html), the retirement fund, best estimate, billions of dollars. Each year's end amount matches the year before plus income less cost, to rounding.
- `run214.csv` (E2.5), `run199.csv` (E1.8), and `run200.csv` (E1.9) are in the same format as `provisions/`. A script copied the rows from the page text. All 76 rows in each passed the arithmetic checks.
- `input-runs.csv` and `test-runs.csv` hold the 75-year line from the same pages. `descriptions.csv` has the official descriptions, word for word. E1.8 and E1.9 change only the tax rate on pay already taxed, so both are usable.
- `rate-steps.csv` is worked out from the official descriptions.
- **The 10.6 and 1.8 percent split:** Social Security's [tax rate table](https://www.ssa.gov/OACT/ProgData/oasdiRates.html) gives 10.6 percent for the retirement fund and 1.8 percent for the disability fund, for "2019 and later."

### `pairs.csv`: a rate change with a cap change

**One usable pair was found.** It is Option 4 in the actuaries' [January 13, 2010 memo](https://www.ssa.gov/OACT/solvency/NRCNAPA_20100113.pdf) for the National Research Council and the National Academy of Public Administration, page 6.

- The cap change alone is 0.69. It adds no benefits.
- The rate change alone is 0.83. The rate rises in steps to 14.7 percent in 2080.
- The memo also gives the rate change's "incremental" effect, 0.89. That is its effect with the earlier provisions already in place, and the cap change is the only earlier one.
- **The `together` number, 1.58, is ours:** 0.69 plus 0.89. The memo does not print that sum. Each number is rounded, so it could be off by about 0.01.
- Option 4 also has a third change, a new tax above the new cap. It comes after these two, so it is in none of these numbers.

**What else was checked, and why it was not used:**

- The payroll tax list and the overlap page give no pairs.
- These letters have both kinds of change, but show overlap only for a whole plan with other changes in it: the Moore letters of 2013, 2019, 2022, 2023, and 2025, the Larson letters of 2014, 2015, 2017, and January and September 2019, the Bipartisan Policy Center letters of June and October 2016, and the Hoyer and Primus letter of 2025. For most, we read the list of changes and not the whole letter. We opened the June 2016 letter but did not read its list. The October letter says it updates the same plan.
- The May 18, 2010 Senate Aging Committee memo gives one number for a cap change and a tax above it, with neither alone. The October 18, 2010 Pomeroy letter was read only in part, and those parts are about benefits.
- Letters from 2010 on that were not opened were passed over because of their titles, or because the actuaries' payroll tax list does not link them to a rate change. That list may not name every plan, so a pair could have been missed.

## `letters/`: six letters for test 3

Read on screen on December 29, 2026, and typed by hand from Table A in each letter. No file was saved. We did not add up the changes while copying.

- All six are usable. Each says its changes are measured "on a stand-alone basis relative to current law, unless otherwise stated," and gives a "Total for all provisions, including interaction," in percent of taxed pay for both funds.
- None prints a separate line for overlap.
- The three 2016 links were found on the actuaries' [list of letters](https://www.ssa.gov/OACT/solvency/index.html). Each is the only one that fits the name and month in our list.
- `never` means the letter says the funds would last the full 75 years.
- The October 2016 letter says change 4 is set to keep its value the same "with the other provisions of this package incorporated." Its printed number is used.
- The Moore and Hirono letters use the 2024 and 2025 reports, updated for laws passed later.
