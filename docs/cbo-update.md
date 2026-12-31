# Updating the site when CBO publishes new projections

**Where this stands:** written December 29, 2026, before the update. Nothing here has been done yet. The parts marked "decide" need Mark.

**When:** CBO says it will publish budget and economic projections for 2027 to 2037 early in 2027. It gives no exact date. Look at [CBO's outlook page](https://www.cbo.gov/topics/budget/outlook-budget-and-economy) and its [data on GitHub](https://github.com/US-CBO/cbo-data). The GitHub files may come later than the report.

**What it is:** the site rests on CBO's February 2026 projections. They say how much the government would collect, spend, and borrow if the law stays the same. When CBO replaces them, most results on the site move, even though our math does not.

## Decide first

1. **Start year and balance year.** The site says changes start in January 2027 and balances 2028. By the time of the update, January 2027 has passed.
   - **Recommended: keep both, and say "as if it had started in January 2027."** CBO's own estimates for the corporate rate, the cap, and most spending changes assume starts in 2027 or early 2028. We can't move those without making up numbers.
   - The other way is to move to January 2028 and balance 2029. That fits the calendar better, but those CBO numbers would no longer match.
2. **Mixing old and new numbers.** The new projections will not come with new estimates for every change. CBO's list of options is usually redone every two years.
   - **Recommended: use the new projections for the starting point, keep CBO's newest estimate for each change, and show the date of each.** The site does this already for the defense increase.
3. **The last year.** The new file should run to 2037. **Recommended: keep 2036** until the estimates for the changes reach 2037 too.

## Step 1: Keep the old numbers for the tests

**Do this before replacing anything. It is the easiest thing to get wrong.**

`data/inputs.json`, `data/payroll-baselines.json`, and `data/interest-inputs.json` do two jobs. The pages use them, and so do the comparisons with CBO. CBO's December 2026 estimates were made from the February 2026 projections. If we compare them with results from new projections, the test means nothing.

- [ ] Save the February 2026 versions as their own files, such as `data/baseline-2026-02/`.
- [ ] Point the CBO comparisons at the saved versions. These are `tests/cbo.test.js`, `tests/compare.js`, `tests/compare-brackets.js`, `tests/compare-interest.js`, `tests/compare-calculator.js`, and the payroll "Current" edition.
- [ ] "How this works" runs some comparisons live, in `site/how.js`. Point those at the saved versions too, and add the files to `.assetsignore`.
- [ ] Run all the tests. Every result must be exactly what it was. Commit this step alone.

This step can be done now, before CBO publishes.

## Step 2: Get the files

Ask Mark before each download. Give the name, source, and size. The sizes below are the February 2026 files, as a guide.

| File we use now | Size | What it feeds |
|---|---|---|
| `ten_year_budget_annual_fy_2026-02.csv` | 149 KB | Money in, money out, deficits, debt, interest rates, and spending changes 8 and 9 |
| `revenue_detail_annual_cy_iit_2026-02.csv` | 61 KB | Income taxed in each bracket |
| `revenue_detail_annual_fy_2026-02.csv` | 78 KB | Social Security tax |
| `tax_parameters_annual_cy_2026-02.csv` | 80 KB | Bracket starts by year, and tax rates on pay |

All four are from [CBO's data on GitHub](https://github.com/US-CBO/cbo-data/tree/main/data/budget).

- [ ] Add the new files to `data/raw/cbo/`. Do not change or replace the old ones.
- [ ] Write down the commit they came from and the date.
- [ ] Check that the row names the scripts read are still there. If a name changed, find out what it means before using it.
- [ ] Look for the two rows of scenarios behind spending changes 8 and 9 (`scen_disc_freeze` and `scen_disc_gdp_growth`). If CBO did not repeat them, keep the February 2026 numbers and their date.

## Step 3: Write the rules, then rebuild

- [ ] Before looking at any new result, write down and commit what we expect to move and what must not. The math does not change in this update.
- [ ] Update the file names, dates, and commit in the scripts below. Then run them in this order.

| Script | Builds |
|---|---|
| `data/build_data.py` (needs the `xlrd` package) | `inputs.json` and `older-baseline-2024.json` |
| `data/build_brackets.py` | `bracket-starts.json` |
| `data/build_payroll.py` | `payroll-baselines.json` |
| `data/build_interest.py` | `interest-inputs.json` |
| `data/build_budget.py` | `budget.json` |
| `data/build_spending.py`, last, because it reads `interest-inputs.json` | `spending.json` |

- [ ] The scripts stop if a row is missing or parts do not add up. If one stops, find the cause. Do not work around it.
- [ ] `build_corporate.py` and `build_cap.py` feed formulas the site does not use. Leave them on the old files.

## Step 4: Check the estimates for each change

| Change | Where our number comes from | What to do |
|---|---|---|
| Income tax brackets | Our math, on CBO's projected income | Moves by itself. Our response sizes were set using CBO's December 2026 estimates. Keep them |
| Social Security rate | Our math, on CBO's projected Social Security tax | Moves by itself |
| Social Security cap | CBO, December 2026, some of it scaled by us | Look for a newer CBO estimate. If none, keep it with its date |
| Corporate rate | CBO, December 2026, scaled by us | The same |
| Spending 1, 2, 3, 5, 7, and 10 | CBO, December 2026 | The same |
| Spending 8 and 9 | The projections file | Use the new rows if CBO gives them |
| Spending 11, the defense increase | CBO, June 2026 | See below |
| Interest | Our math, on CBO's projected interest rates | Moves by itself |

- [ ] **Watch for double counting.** If a change has become law, the new projections already include it. Take it off the list, or it counts twice.
- [ ] **The defense increase.** Short-term funding for most agencies ends March 19, 2027. If Congress has passed the main defense bill, the number is out of date. Check for a 2028 request too.
- [ ] **Veterans' disability pay.** CBO's number came before the law signed December 28, 2026. Look for an update.
- [ ] **Tariffs.** The new projections should include the trade changes through the date CBO gives. If so, take the August 20, 2026 sentence off the home page.
- [ ] **The interest check.** If CBO updates its [calculator](https://www.cbo.gov/publication/61912), the check can be run again. Write the rule first, as before.

## Step 5: Fix the words

These are typed by hand, so the scripts will not change them. Search `site/` for `February 2026`, `early in 2027`, `August 20`, and `March 19`.

- [ ] `site/index.html`: the note under the budget chart, the notes on 2028 and the start date, and the 10-year heading
- [ ] `site/how-it-works.html`: the projection dates, the updated-spending note (about 15 billion), and any typed totals
- [ ] `site/spending.html`: "The numbers will change"
- [ ] `site/balance.js` and `site/app.js`: the notes that name February 2026
- [ ] `site/how.js`: the source list, and the places that pick the "December 2026" edition
- [ ] The payments that move into 2028 because of the calendar. Check that this is still true and still the same size
- [ ] `docs/` and `PLAN.md`: what changed, and the new date

## Step 6: Check it and show Mark

- [ ] Run all the tests. Some hold typed totals, so they should fail at first. For each one, check the new number against CBO's file by hand before changing it. Never paste in whatever the code gives.
- [ ] Compare our 2028 and 2036 deficits with CBO's printed summary table.
- [ ] Make a before and after table: today's law, then each change alone, for 2028 and 2036. Explain any big move.
- [ ] Look at every page at phone and computer width.
- [ ] Open an old shared link. It should still work. Its result will be different, and that is expected.
- [ ] Show Mark the before and after table. Push only after a yes.

## Also replace: 2027 prices in "Rates from the past"

The three historical examples use a **projected** 2027 price level, 342.197. It rests on CBO's December 2026 forecast. See [historical-examples.md](historical-examples.md).

- [ ] When BLS publishes the 2026 average of CPI-U (series CUUR0000SA0), in January 2027, use it in place of 2025 and the 3.8 percent.
- [ ] When BLS publishes the 2027 average, in January 2028, use it in place of the whole projection.
- [ ] Change the numbers in `data/build_past_rates.py`, run it, and check the amounts on the page. Older shared links keep the old amounts.

## What this update does not touch

- **The Social Security page's run-out dates.** They come from the Trustees' 2026 report, not these projections. That page needs its own update when the next Trustees' report comes out. It does show a few of CBO's dates and gaps, typed in `data/build_social_security_page.py`, so check those.
- **The 2026 results** at the top of the home page. They are actual results. CBO's report on 2027 comes in the fall of 2027.
- **The sample households** and the 2027 tax brackets, which come from the IRS.
