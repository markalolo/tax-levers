# CBO spending rows

Read December 29, 2026, from CBO's web pages in a browser. The rows were typed from the page text, and then a script in the browser compared every cell with the page. No file was downloaded.

| File | Source | Units |
|---|---|---|
| `spending-options-2026-12.csv` | `https://www.cbo.gov/budget-options/<page>`, all published December 10, 2026 | Billions of dollars, fiscal years |
| `62546-table-1-defense-2026-06.csv` | https://www.cbo.gov/publication/62546, Table 1, June 2026 | Billions of dollars, fiscal years |

- Numbers are as printed, with two changes: the letters that point to footnotes are left off the row names, and minus signs are plain hyphens.
- `*` is CBO's mark for a very small amount. On page 62969 it means between -$50 million and zero.
- Only the rows for the choices we use are here. Pages 62954 and 62965 have other alternatives.
- When each option starts, as printed: January 2028 on 62969, 62965, 62957, and 62968. October 2027 on 62954 and 62970.
- The two choices about all yearly spending are in `ten_year_budget_annual_fy_2026-02.csv`, in the rows that start with `scen_disc_freeze` and `scen_disc_gdp_growth`.

## `61912-calculator-results.csv`

The debt service row from CBO's [interest calculator](https://www.cbo.gov/publication/61912) for three made-up plans, run December 29, 2026. It uses CBO's February 2026 projections. Billions of dollars, fiscal years. The amounts put in are in `tests/compare-calculator.js`. Commas are left out.
