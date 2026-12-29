# Stage 1 results

Status: **pass**, with no tuning. Mark chose the growth method on review.

## Result

Added revenue, fiscal years 2027 to 2036, in billions of dollars. Each bracket grows at CBO's own projected rate for that bracket.

| Change | Role | Ours | CBO | Difference | Our range |
|---|---|---|---|---|---|
| All seven rates up 2 points | Tune | 2,788.0 | 2,933.1 | -4.9% | 2,602.4 to 2,948.9 |
| Top four rates up 2 points | Test | 773.5 | 763.5 | **+1.3%** | 643.3 to 886.4 |
| Top two rates up 2 points | Test | 388.8 | 353.3 | **+10.0%** | 307.1 to 459.6 |

Both test rows are within 15 percent. CBO's number is inside our range on all three rows.

| Single years: difference from CBO | 2027 | 2028 | 2036 |
|---|---|---|---|
| All seven | +0.4% | -3.2% | -6.1% |
| Top four | -1.2% | +4.0% | +2.0% |
| Top two | -2.4% | +13.8% | +13.2% |

The weakest spot is the top two rates, where we run high after the first year.

## How the growth method was chosen

The plan first called for every bracket to grow at the same speed. Both methods were run untuned, and both passed. The engine was committed before either was compared with CBO (commit 16a8003).

| Change | Same growth for all | CBO's growth for each bracket (chosen) |
|---|---|---|
| All seven | -4.2% | -4.9% |
| Top four | -10.1% | +1.3% |
| Top two | -3.4% | +10.0% |

This choice was made **after** seeing the test results, so the test is a little weaker than a fully blind one. The reason for it does not depend on the results: people will move one rate at a time, so the income in each bracket should follow CBO's projection for that bracket.

## Why it is not tuned

The plan allows tuning to the first row only. Making that row match exactly takes a behavior response of about 0.13 instead of 0.25. That makes the other rows worse:

| Change | Untuned | Tuned to the first row |
|---|---|---|
| All seven | -4.9% | 0.0% |
| Top four | +1.3% | +14.6% |
| Top two | +10.0% | +28.1% |

## Method

1. Income taxed at each rate in 2023 comes from IRS Table 3.6. Capital gains rates are left out.
2. Each bracket grows with CBO's February 2026 projection of the income in that bracket. No receipts approximation was needed.
3. Before behavior: rate change times income.
4. Behavior: percent change in what people keep of an extra dollar, times 0.25, times the ordinary income of people whose top bracket changed (IRS Table 3.4). That income change is taxed at the new rate. The range uses 0.12 and 0.40.
5. The change starts January 1, 2027. Each fiscal year gets nine months of its own calendar year and three of the one before.

The response values follow Saez, Slemrod, and Giertz, Journal of Economic Literature, 2012, page 42 (https://eml.berkeley.edu/~saez/saez-slemrod-giertzJEL12.pdf): "While there are no truly convincing estimates of the long-run elasticity, the best available estimates range from 0.12 to 0.40." They call 0.25 the approximate midpoint. The plan first used 0.10 for the low end. Mark changed it to 0.12 on review so that every value comes from the paper.

The same page notes that top earners could respond more than 0.25. That may be part of why we run high on the top two rates: a response of about 0.315 there would match CBO. We have not made that change, because it would be tuning to a test row.

## Known gaps

- The IRS data is from 2023, before the 2025 tax law. CBO's growth includes that law, but the 2023 starting split between brackets does not.
- Economy-wide growth effects are not included.
- The alternative minimum tax, credits, and people moving income between years are not modeled.
- People whose highest rate is a capital gains rate are left out of the behavior step.
- CBO's website refused automated downloads. CBO's projections come from its official GitHub data. Mark copied the test numbers from [CBO's page](https://www.cbo.gov/budget-options/62984), and all of them match. The estimates there were made by the staff of the Joint Committee on Taxation.

## Run it again

`npm test` runs the checks. `npm run compare` prints every number above.
