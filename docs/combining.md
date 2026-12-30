# Combining the levers

**Where this stands:** built, and both exact checks pass. No published estimate exists to test the combination, so nothing here can pass or fail against an outside number. The page must say so.

This covers putting four things on one balance: the income tax brackets, the Social Security rate, the corporate rate, and interest savings. The earnings cap is shown as information only.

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

It does not feed the balance. Reasons:

- CBO's numbers are for the 12.4 percent rate. With a higher rate, newly taxed pay would owe more, and CBO has not published how much.
- Taxing pay above the cap lowers the wages of people in the top brackets. That changes what new top rates raise. We can't work that out from CBO's two numbers.
- Our own math for it failed its test twice.

A switch that added CBO's number would look like the other levers but would leave all of that out. So the page shows CBO's numbers and says why they are not in the balance.

## Limits on the sliders

- **Social Security rate:** from no change to 2 points higher. CBO's tests are 1 and 2 points. Cuts were never tested.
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

Spending changes from [data/spending.json](../data/spending.json) are added to the plan the way the corporate rate is: CBO's own numbers, with no range, not calculated together with the rest. Interest runs once, on taxes and spending together. The rules for what can be added are in part 3 of [spending.md](spending.md). With no spending change, nothing on this page changes. The home page counts them since step 4 of that plan.
