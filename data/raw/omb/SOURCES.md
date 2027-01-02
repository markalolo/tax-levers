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

## `debt-history-fy2027.csv` and `printed-debt-shares-fy2027.csv`

For the debt page. Mark approved these three files on January 1, 2027. They were read the same day and in the same way, from the same edition. Both CSVs match the browser's text by SHA-256.

| Table | File | Size, bytes | SHA-256 of the Excel file |
|---|---|---|---|
| 1.1, receipts, outlays, and deficits | `hist01z1_fy2027.xlsx` | 19,517 | `7e345100f4d057c895dfe6a3d69e52c77f90d5e052c36f27981601a353eb14b5` |
| 1.2, the same as percents of GDP | `hist01z2_fy2027.xlsx` | 16,491 | `c03b39ff14f203587c498231e375bc9448055a44a9dab8d35cbaf70ccea82b43` |
| 7.1, federal debt at the end of the year | `hist07z1_fy2027.xlsx` | 17,295 | `c3cfce645fe7e4eb9beeb46a970e2b0b30301f02f03f3e5461e9950538641ff9` |

- The first CSV is in millions of dollars. receipts, outlays, and surplus are the totals in Table 1.1, and a surplus below zero is a deficit. public and gross are debt held by the public and gross federal debt in Table 7.1.
- The second CSV has OMB's own percents of GDP for the same columns, from Tables 1.2 and 7.1, used as a check. They were rounded to six decimals to drop Excel's long tails.

## `treasury-and-gdp-2026.csv`

- [Monthly Treasury Statement, September 2026, Table 9](https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/mts/mts_table_9?filter=record_date:eq:2026-09-30&page[size]=100): final 2026 spending by OMB's functions.
- [The same statement, Table 5](https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/mts/mts_table_5?filter=record_date:eq:2026-09-30&page[size]=1000): the food agency's total.
- [Bureau of Economic Analysis GDP, through FRED](https://fred.stlouisfed.org/series/GDP), updated December 23, 2026.

Medicaid for 2026 is in `data/raw/cbo/61986-monthly-budget-review-fy2026.csv`.
