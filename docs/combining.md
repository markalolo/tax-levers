# Combining the levers

**Where this stands:** built, and both exact checks pass. No published estimate exists to test the combination, so nothing here can pass or fail against an outside number. The page must say so.

This covers putting four things on one balance: the income tax brackets, the Social Security rate, the corporate rate, and interest savings. The earnings cap was added later. See "The Social Security cap, and a rate up to 4 points higher" at the end.

**Decided by Claude while Mark was away, December 29, 2026.** Before writing this page, Claude ran the Social Security math on today's projections and tried a few higher income tax rates, to see if the effect was big enough to matter. It is small: each added point of income tax rate takes about 6.5 billion off a 1 point Social Security increase over 10 years, out of about 1,100.

## Why adding the two estimates is not enough

A higher Social Security rate lowers wages, because employers take their half out of pay. Lower wages mean less income tax. How much less depends on the income tax rates, and people can change those here. So the Social Security estimate has to use the brackets a person has set, not today's.

## The method

1. **Brackets first.** Run `engine/brackets.js` as it is, on CBO's projected income.
2. **Find the new average rate on a next dollar.** For each year, take everyone in the IRS tables, look up the rate on their next dollar, and average it, counting each person by their ordinary income. Do this for today's brackets and for the new ones.
3. **Scale CBO's rate.** `engine/payroll.js` uses CBO's average income tax rate on a next dollar of pay, about 18.5 percent in 2027. Multiply it by the new average over today's average. CBO's combined rate goes up or down by the same number of points.
4. **Social Security second.** Run `engine/payroll.js` on those rates. Nothing else in it changes.
5. **Add the two.** The income tax lost on lower wages is counted once, in step 4, at the new rates.
6. **Add CBO's corporate number**, scaled by `engine/corporate-cbo.js`. It is added, not calculated together with the rest. See below.
7. **Interest** runs on the total for each year, with `engine/interest.js`.

**Two checks must hold exactly, as automatic tests:**

- With today's brackets, the result equals `engine/payroll.js` alone.
- With today's Social Security rate, the result equals the bracket math alone, including its range and interest.

### Two choices we made

- **Counting people by income.** Counting each person once would give more weight to lower incomes. Counting by income gives more weight to the top, though pay above the cap owes no Social Security tax. We use income because CBO's rate also covers all pay, including pay above the cap. When only the top rates go up, this takes off a little too much.
- **Multiplying, not adding points.** Our average is about 25 percent and CBO's is about 18.5. Ours is higher partly because it leaves out people who owe no income tax. If we added our change in points, setting every rate to zero would push CBO's rate below zero. Multiplying takes it to zero. For a small increase in every rate, multiplying moves CBO's rate a little less than it should.

After the code is written, we will show how much each choice matters at the end of this page.

## The range

- **Brackets** have three runs: middle, low response, and high response.
- **Social Security** has three runs: version E, its low end, and its high end.
- We work out **all nine pairs**, each with its own interest, and show the lowest and highest. The middle is the two middle runs together.

This is the widest way to join the two ranges. It covers the case where both miss in the same direction.

**The corporate number has no range, because CBO gives none.** It goes into all nine pairs as one fixed amount. So when it is in the total:

- The range still covers the brackets and Social Security only. The page says so beside it.
- When corporate is the only change, the page shows no range at all.

## The corporate rate

It can't be calculated together with the others. CBO's number is for that one change under today's law, and our own corporate math failed its test. The page shows it on its own line and says it is added.

Likely overlaps we do not count: lower profits after tax mean smaller dividends and stock gains, which are taxed under the income tax.

CBO's printed 10-year total is 309.8 billion, and its yearly numbers add to 309.7 because of rounding. We use the printed total for 10 years and the yearly numbers for each year.

## The earnings cap: information only

**Replaced December 29, 2026.** The home page now counts the cap. See the last part of this page. This section is kept as a record.

It does not feed the balance. Reasons:

- CBO's numbers are for the 12.4 percent rate. With a higher rate, newly taxed pay would owe more, and CBO has not published how much.
- Taxing pay above the cap lowers the wages of people in the top brackets. That changes what new top rates raise. We can't work that out from CBO's two numbers.
- Our own math for it failed its test twice.

A switch that added CBO's number would look like the other levers but would leave all of that out. So the page shows CBO's numbers and says why they are not in the balance.

## Limits on the sliders

- **Social Security rate:** from no change to 2 points higher. CBO's tests are 1 and 2 points. Cuts were never tested. **Replaced December 29, 2026:** the limit is now 4 points. See the last part of this page.
- **Corporate rate:** 21 to 23 percent, as decided.

## What this leaves out

- **People respond to the total.** A higher Social Security rate and higher brackets together leave people with less of a next dollar than either one does. The middle estimate does not add a response for that. The low end of the Social Security range does.
- **Income people stop reporting because of higher brackets** may include wages that owe Social Security tax. We leave that out, as the bracket math always has. For increases, this makes our number a little high.
- **The mix of people** stays as it was in 2023.
- **The state of the economy** stays the same.
- **Order.** Social Security runs after the brackets, so all of the overlap shows on the Social Security line. Running them the other way would move it to the bracket line. The total is what counts.

## The sample households

The page adds one line for each household: the **workers' half** of the Social Security increase. That is half the added points, times wages up to the cap. The cap for 2027 is $192,300, from the [Federal Register notice](https://www.federalregister.gov/documents/2026/10/26/2026-21796/cost-of-living-increase-and-other-determinations-for-2027) of October 26, 2026.

- The cap applies to each worker. For couples with wages above it, the amount depends on how pay is split. We show the lowest and highest it can be.
- **Employers' half is not shown.** Our revenue math assumes it comes out of pay over time. The households hold pay the same, so the page says this is missing.
- The corporate rate is not shown for households. We have no tested way to split it.

# How much the two choices matter

Added after the code was written. Nothing was changed because of it. To repeat it: `node tests/show-combining.js`. The code is in [engine/plan.js](../engine/plan.js) and its tests are in [tests/plan.test.js](../tests/plan.test.js).

Added revenue from a 1 point Social Security increase, 2027 to 2036, in billions. Alone, with today's brackets, it is 1,099.3.

| Brackets | **Used:** by income, multiplied | Counting each person once | By income, adding points |
|---|---|---|---|
| All seven rates up 2 points | **1,089.3** | 1,083.7 | 1,086.3 |
| Top two rates up 10 points | **1,084.9** | 1,097.5 | 1,080.6 |
| All seven rates up 10 points | **1,049.1** | 1,020.1 | 1,033.6 |
| One 22% rate for everyone | **1,115.2** | 1,053.5 | 1,120.0 |
| Every rate at zero | **1,220.9** | 1,220.9 | 1,256.8 |

- **For small changes the choices hardly matter:** under 6 billion out of about 1,090.
- **For one flat rate, even the direction depends on the choice.** Counting by income, a flat 22 percent lowers the average rate. Counting each person once, it raises it. The gap is about 62 billion, or 6 percent. The page's range does not include this.
- In 2027 our average is 25.1 percent by income and 16.1 percent by person. CBO's is 18.5, between the two.

# Spending changes, added December 29, 2026

**The share of the gap closed.** `gapClosed` in `site/balance.js` divides the borrowing avoided in 2028 by the 2028 deficit under today's law. It uses the low, middle, and high amounts from `borrowingLeft`, so it is the same estimate written another way. Below zero, the page says how much bigger the gap is.

Spending changes from [data/spending.json](../data/spending.json) are added to the plan the way the corporate rate is: CBO's own numbers, with no range, not calculated together with the rest. Interest runs once, on taxes and spending together. The rules for what can be added are in part 3 of [spending.md](spending.md). With no spending change, nothing on this page changes. The home page counts them since step 4 of that plan.

# The Social Security cap, and a rate up to 4 points higher

**Asked for by Mark on December 29, 2026:** "I'd like the home page calculations to include cap changes on social security and also to accept [up] to 4% increases in the payroll tax rate." We read the second part as up to 4 percentage points, from 12.4 to 16.4 percent, as on the Social Security page.

This reopens three earlier decisions: the cap was information only, the rate slider stopped at 2 points, and a rate 3 or 4 points higher was carried but not counted. "The earnings cap: information only" and "Limits on the sliders" above are kept as a record.

On accuracy, Mark said: "We are building a model, it has assumptions. It's OK if the numbers aren't perfect. We try to get them to match the CBO where the scenarios line up."

## Written before any comparison

The math is in [engine/cap-cbo.js](../engine/cap-cbo.js). It was committed with this section, before we ran it on the two scaled choices. `engine/cap.js` failed its test twice and stays unused.

### The cap: scale CBO's number

This is the same idea as the corporate rate. Two sources go in:

- **CBO, December 2026:** the yearly row "No cap, no added benefits," and the row beside it with added benefits. Both use the February 2026 projections, as the home page does.
- **Social Security's actuaries, 2026:** the yearly change in income for each choice, as a share of taxed pay. We use only how big one choice is next to another.

| Choice | Added tax in a year |
|---|---|
| `E2.1`, remove the cap | CBO's row, exactly as printed |
| `E2.5`, also tax pay above $250,000 | CBO's row, times the actuaries' income change for E2.5, divided by theirs for E2.1 |
| `E3.1`, raise the cap in steps until 90 percent of pay is under it | The same, with E3.1 |

- **Years.** The actuaries use calendar years and CBO uses fiscal years. Each fiscal year uses the ratio for the calendar year with the same number. For E3.1, which rises each January, that puts the ratio a little ahead of CBO's year, so it may run slightly high.
- **Added benefits.** Only E3.1 adds them. The cost is the gap between CBO's two rows, times the same ratio. This probably takes off a little too much: the cap rises in steps, so added benefits should build up later. It is shown as spending, not as less revenue.
- **10-year totals.** CBO prints 1,893.3, and its years add to 1,893.4. For E2.1 we use the printed total. For the other two we add our years.
- **No range,** because CBO gives none. Only E2.1 at today's rate is CBO's own number. The rest is scaled by us.

### The cap with a higher rate

Newly taxed pay owes the added points too. So the added tax is multiplied by 1 + points / 12.4. Benefits do not change. This is the same idea as `pairIncome` in [engine/retirement-fund.js](../engine/retirement-fund.js). The extra goes on the cap's line and has no range.

**No published estimate tests this for the budget.** The page says so.

### The cap and everything else

- The cap amount is added. It is **not** calculated together with the income tax brackets. Taxing more pay lowers wages at the top, and CBO's number counts that at today's income tax rates.
- Interest runs once, on everything.

### The rate

Version E in `engine/payroll.js` does not change. The limit goes from 2 points to 4. CBO's tests cover 1 and 2 points. Above 2, the page says this goes past what we could check, so it is a rough picture.

### Does the data support this?

Yes, with these limits:

- **The actuaries count Social Security's income only.** CBO counts the whole budget, including income tax lost on lower wages. Scaling assumes both shrink in step.
- **The actuaries' numbers are rounded** to 0.01 percent of taxed pay.
- **For E3.1,** their income change may include a little income tax on the added benefits.

### The check, run once

Compare our E2.5 with CBO's December 2024 row "Tax earnings over $250,000," for 2028 to 2034. These are the years both cover after each one's first year.

- **Measure:** the sum of our seven years, unrounded, divided by the sum of CBO's seven, less 1. Each year is shown too.
- **Pass:** within 10 percent, counting exactly 10. **Close:** within 20 percent, counting exactly 20. **Fail:** more.
- **It is not blind.** CBO's rows have been seen. It also mixes projections: February 2024 for CBO's row, and February 2026 for ours.
- **The actuaries' $250,000 table was once on our held-out list** in [social-security-cap.md](social-security-cap.md). The Social Security page has used it since then. It is an input here, not a test.
- **E3.1 has no matching CBO row,** because it phases in. It is unchecked. We show CBO's December 2024 "90 percent" row beside it as context, not graded. That row starts all at once.

**On a pass or close:** use it.

**On a fail:** change nothing in the math. E3.1 is not counted, and the page says so. E2.5 falls back to this, set now:

| Year | Fallback for E2.5 |
|---|---|
| 2027 | CBO's December 2024 row: its 2025 amount / its 2026 amount × its 2027 amount |
| 2028 to 2034 | CBO's December 2024 row, same year |
| 2035 and 2036 | CBO's December 2026 no-cap row for that year × (December 2024 row in 2034 / December 2026 no-cap row in 2034) |

To run it: `node tests/compare-cap-cbo.js`.

## Result: close, so we use it

Run once, after the method, math, and rule were committed (`ad4d5ba`). Nothing was adjusted. To repeat it: `node tests/compare-cap-cbo.js`.

**Also tax pay above $250,000 (E2.5), graded.** Billions of dollars:

| Year | Ours | CBO, December 2024 | Difference |
|---|---|---|---|
| 2028 | 151.8 | 136.7 | +11.0% |
| 2029 | 161.8 | 143.7 | +12.6% |
| 2030 | 171.2 | 152.5 | +12.3% |
| 2031 | 181.2 | 161.7 | +12.1% |
| 2032 | 192.5 | 171.5 | +12.2% |
| 2033 | 205.1 | 181.5 | +13.0% |
| 2034 | 212.6 | 192.0 | +10.7% |
| **Sum** | **1,276.1** | **1,139.6** | **+12.0%** |

- More than 10 percent and less than 20, so by the rule it is **close**. It is not a pass. The fallback is not needed.
- We are higher in every year, by about the same share.
- The two use different projections, two years apart. That may explain some of the gap. We have not shown how much.

**Raise the cap in steps (E3.1), not graded.** Ours after added benefits, next to CBO's December 2024 "90 percent" row, which does it all at once:

| Year | Ours | CBO, December 2024 | Difference |
|---|---|---|---|
| 2028 | 20.9 | 75.3 | -72.3% |
| 2029 | 31.8 | 77.0 | -58.8% |
| 2030 | 41.4 | 78.9 | -47.6% |
| 2031 | 51.1 | 80.2 | -36.2% |
| 2032 | 59.8 | 81.4 | -26.5% |
| 2033 | 68.0 | 82.5 | -17.6% |
| 2034 | 75.6 | 83.6 | -9.6% |

Ours starts far lower and climbs toward CBO's, as a change made in steps should. That is context, not a test. **E3.1 is unchecked.**

## What was built, December 29, 2026

Public since that work was pushed. The cap has its own line in [engine/plan.js](../engine/plan.js), next to the rate. Tests are in [tests/cap-cbo.test.js](../tests/cap-cbo.test.js), [tests/plan.test.js](../tests/plan.test.js), and [tests/plan-before-cap.test.js](../tests/plan-before-cap.test.js). The last one checks 80 saved plans with no cap change and 0 to 2 points. They give the same results as before.

Each change alone, in billions. "Less borrowing" counts added benefits and interest saved.

| Change | Added revenue, 2028 | Less borrowing, 2028 | Added revenue, 2036 | Less borrowing, 2036 |
|---|---|---|---|---|
| Raise the cap in steps | 21.0 | 21.4 | 99.3 | 113.1 |
| Also tax pay above $250,000 | 151.8 | 156.0 | 225.6 | 300.4 |
| Remove the cap | 184.3 | 189.5 | 225.6 | 306.8 |
| Rate up 1 point | 98.2 | 102.5 | 131.2 | 178.6 |
| Rate up 2 points | 195.5 | 204.0 | 261.1 | 355.3 |
| Rate up 3 points | 291.7 | 304.4 | 389.6 | 530.3 |
| Rate up 4 points | 387.0 | 403.9 | 516.9 | 703.5 |

- **Raising the cap in steps** also adds benefits: 0.1 in 2028 and 7.4 in 2036.
- **Removing the cap with the rate up 2 points** adds 409.5 in 2028: 195.5 from the rate and 214.0 from the cap. Of the cap's part, 29.7 is the higher rate on newly taxed pay.
- **Two choices give the same amount in 2036.** Taxing pay above $250,000 taxes all pay once today's cap passes $250,000. The actuaries' tables give the same income change for both from 2035 on. The page says so, and a test checks it.

**Choices Claude made, for Mark to confirm**

- "Reset the taxes" and the example buttons clear the cap, because it is a tax change.
- Added benefits show as money out, not as less revenue.
- Couples see the lowest and highest cap amount over every way to split their pay.
- There is a new example button, "Remove the Social Security cap."

**The example buttons were cut from ten to five** on December 30, 2026. How each was picked:

- **"Top two rates up 2 points" and "All seven rates up 2 points"** are changes CBO has published, so the page can compare them with CBO. One is small and one is large.
- **"Social Security rate up 1 point" and "Remove the Social Security cap"** show the other two taxes that bring in the most here.
- **"One way to reach balance with income tax rates alone"** raises all seven rates by the same number of whole points. 18 is the smallest number that balances 2028 in our middle estimate. It leaves about $37 billion. The range runs from $254 billion left over to $222 billion still borrowed. We used equal points so that we did not have to choose who pays more. A test in `tests/home-spending.test.js` checks that 17 does not balance and 18 does. It goes far past the 1 and 2 point changes we checked, and the button says so.
- **Taken out:** top four rates up 2, all seven down 2, a new 39.6% bracket, removing the 12% bracket, one 22% rate, and the corporate rate at 23%. A visitor can still set each of these by hand.
