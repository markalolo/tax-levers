# Spending history, 1940 to 2026

Read January 1, 2027. Mark approved these files that day. They are from the White House Office of Management and Budget (OMB), [Historical Tables](https://www.whitehouse.gov/omb/information-resources/budget/historical-tables/), fiscal year 2027 edition, April 2026.

The Excel files themselves are not saved here. They were opened in a browser on OMB's site, and a script copied the rows we use. A SHA-256 check then showed that each CSV here is the same as the text the browser made.

| Table | File at whitehouse.gov/wp-content/uploads/2026/04/ | Size, bytes | SHA-256 of the Excel file |
|---|---|---|---|
| 3.1, by function | `hist03z1_fy2027.xlsx` | 40,892 | `47864b5078698919c3237038ad7296fb7aeb62f6942c3d8acccf98ad0a7122f7` |
| 3.2, by subfunction | `hist03z2_fy2027.xlsx` | 60,343 | `78100f3efb1a6b08d675b24af173a57359e47dce103a2f1499d905a4bbba06ce` |
| 8.5, mandatory programs | `hist08z5_fy2027.xlsx` | 34,266 | `d92390e8f994357726406a85eb5fd6a8433b18a58fbcba4e718f32bb356faa8d` |
| 10.1, GDP | `hist10z1_fy2027.xlsx` | 13,680 | `a96b9aba7ece50daf1c04d26a8036dd758be47da825a31869df3ab450cb1bd53` |
| 11.3, payments for individuals | `hist11z3_fy2027.xlsx` | 81,259 | `de61d964e51d90b407bc61cc82aa586a9e55bf6d0cf259b09453af441bbe35ce` |

Tables 3.2 and 8.5 were only used to look at the numbers. Nothing in the CSV files comes from them.

## `historical-tables-fy2027.csv`

Millions of dollars, and GDP in billions. Fiscal years. `TQ` is July to September 1976. `2026e` is OMB's estimate from April 2026, and the page does not use it. Dots are OMB's mark for no amount.

- From Table 3.1: defense, medicare, social_security, veterans, net_interest, undistributed (offsetting receipts), total.
- From Table 11.3, "Total" columns: medicaid, snap, child_nutrition, wic, commodity, food_total.
- From Table 10.1: gdp.

## `printed-shares-of-gdp-fy2027.csv`

OMB's own percents of GDP from the bottom of Table 3.1, used as a check. The long decimals are how Excel stores them.

## `pandemic-rows-fy2027.csv`

Two rows from Table 11.3, "Total" columns, millions of dollars. They were typed from the browser's output and explain the jump in 2020 and 2021.

## `treasury-and-gdp-2026.csv`

- [Monthly Treasury Statement, September 2026, Table 9](https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/mts/mts_table_9?filter=record_date:eq:2026-09-30&page[size]=100): final 2026 spending by OMB's functions.
- [The same statement, Table 5](https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/mts/mts_table_5?filter=record_date:eq:2026-09-30&page[size]=1000): the food agency's total.
- [Bureau of Economic Analysis GDP, through FRED](https://fred.stlouisfed.org/series/GDP), updated December 23, 2026.

Medicaid for 2026 is in `data/raw/cbo/61986-monthly-budget-review-fy2026.csv`.
