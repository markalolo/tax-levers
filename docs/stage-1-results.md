# Stage 1 results: untuned

Status: waiting for Mark's review. Nothing has been tuned.

The engine was committed before it was first compared with CBO (commit 16a8003). It has not changed since.

## Main result: the plan's method

Added revenue, fiscal years 2027 to 2036, in billions of dollars.

| Change | Role | Ours | CBO | Difference | Our range |
|---|---|---|---|---|---|
| All seven rates up 2 points | Tune | 2,811.2 | 2,933.1 | -4.2% | 2,638.9 to 2,983.5 |
| Top four rates up 2 points | Test | 686.2 | 763.5 | **-10.1%** | 571.2 to 801.2 |
| Top two rates up 2 points | Test | 341.1 | 353.3 | **-3.4%** | 269.5 to 412.8 |

Both test rows are within 15 percent, so this is a **pass** under the plan's rule.

| Single years: difference from CBO | 2027 | 2028 | 2036 |
|---|---|---|---|
| All seven | +1.0% | -2.6% | -5.1% |
| Top four | -9.3% | -5.2% | -12.5% |
| Top two | -12.6% | +1.2% | -3.3% |

## Alternative: each bracket grows at CBO's own rate

CBO also publishes projected income for each bracket. This run was planned before any results were seen. It uses no tuning.

| Change | Ours | CBO | Difference |
|---|---|---|---|
| All seven | 2,788.0 | 2,933.1 | -4.9% |
| Top four | 773.5 | 763.5 | +1.3% |
| Top two | 388.8 | 353.3 | +10.0% |

This also passes. CBO expects income in the higher brackets to grow faster than the total, so the plan's method starts with too little income there. Part of the plan's close match on the top two rates may be two errors canceling out: too little growth, and too small a behavior response or other effects we leave out.

## Method

1. Income taxed at each rate in 2023 comes from IRS Table 3.6. Capital gains rates are left out.
2. It grows with CBO's February 2026 projection of ordinary taxable income. No receipts approximation was needed.
3. Before behavior: rate change times income.
4. Behavior: percent change in what people keep of an extra dollar, times 0.25, times the ordinary income of people whose top bracket changed (IRS Table 3.4). That income change is taxed at the new rate. The range uses 0.10 and 0.40.
5. The change starts January 1, 2027. Each fiscal year gets nine months of its own calendar year and three of the one before.

The response values follow Saez, Slemrod, and Giertz (Journal of Economic Literature, 2012, https://www.aeaweb.org/articles?id=10.1257%2Fjel.50.1.3). They put the best available estimates between 0.12 and 0.40. The plan's low end of 0.10 is slightly below that.

## Known gaps

- The IRS data is from 2023, before the 2025 tax law. CBO's growth includes that law, but the 2023 starting split between brackets does not.
- Economy-wide growth effects are not included.
- The alternative minimum tax, credits, and people moving income between years are not modeled.
- People whose highest rate is a capital gains rate are left out of the behavior step.
- CBO's website refused automated downloads. CBO's projections come from its official GitHub data. The CBO test numbers were matched to a web search summary of the report, not read from the page. The 0.12 to 0.40 range was also read from search results. Someone should check both by eye:
  - https://www.cbo.gov/budget-options/62984
  - https://eml.berkeley.edu/~saez/saez-slemrod-giertzJEL12.pdf

## Run it again

`npm test` runs the checks. `npm run compare` prints every number above.
