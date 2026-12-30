# Interest savings

**Where this stands: pass.** Within 2 percent of CBO on all three blind scenarios. A second check, on much larger amounts, also passed on December 29, 2026. It was only partly blind.

When added revenue shrinks the deficit, the government borrows less and later pays less interest. This is Part 3 of Stage 5.

## Written before the blind test

### Method

For each fiscal year:

1. Take the borrowing avoided by the end of last year, including interest already saved.
2. Add half of this year's added revenue. Money comes in through the year, so on average it is there for half of it.
3. Multiply by CBO's projected average interest rate on the debt for that year (February 2026).

The interest saved is added to the borrowing avoided, and the next year starts from there. The code is in [engine/interest.js](../engine/interest.js).

### What we already knew

PLAN.md says this gives 303 billion on CBO's spending freeze scenario, against CBO's 298 billion. We confirmed it: 303.0 against 297.7. We tried counting none, half, and all of the current year's money, and got 255.8, 303.0, and 350.2. **Half is the version that matches the plan's number.** So the freeze scenario is not a blind test.

### The blind test

CBO's data has three more spending scenarios with their interest effects:

- spending that grows with the economy
- a scenario for emergency spending
- a scenario without infrastructure (IIJA) and safer communities (BSCA) funding

The files were already in the repo. We had seen only the names of these rows, not their values. For each one, we feed in CBO's change in the deficit before interest and compare our interest with CBO's.

**Pass rule, set by Claude while Mark was away:**

- **Pass:** the 2027 to 2036 total is within 10 percent of CBO's on every one of the three. If CBO's total is under 10 billion, that scenario is reported but not graded, because rounding matters too much.
- **Miss:** any graded one is further off. Do not adjust. Record it, leave interest savings off the site, and wait for Mark.

### Range

Interest is worked out separately for the middle, low, and high revenue estimates. That range covers how people respond to taxes. It does not cover the chance that interest rates turn out different from CBO's projection. The page must say so.

### Known weak spots

- **One average rate.** New borrowing would really be avoided at that year's rates, not at the average on all debt.
- **Interest rates stay the same.** Much less borrowing could lower rates. We leave that out.
- **Interest is not taxed back.** People and banks who earn less interest pay a little less tax. We leave that out too.

# Results: pass

Run once on December 29, 2026, after the method and code were committed (`bb80cf5`). Nothing was adjusted. To repeat it: `node tests/compare-interest.js`.

Interest saved over 2027 to 2036, in billions. Minus means added interest.

| CBO scenario | Role | Ours | CBO | Difference |
|---|---|---|---|---|
| Spending grows with the economy | **Blind test** | -206.2 | -202.6 | 1.8% |
| Emergency spending | **Blind test** | -143.0 | -140.5 | 1.8% |
| Without IIJA and BSCA funding | **Blind test** | 55.0 | 54.0 | 1.9% |
| Spending freeze | Seen before | 303.0 | 297.7 | 1.8% |

- **We run about 2 percent high every time.** We start slightly low and end slightly high.
- **The largest scenario is about 300 billion of interest.** Balancing the budget would save far more than that. We have not tested changes that big, and the page must say so.

Source: CBO's February 2026 budget projections, listed with the link and date in [data/interest-inputs.json](../data/interest-inputs.json).

# A second check: CBO's interest calculator

The home page warns when interest savings are larger than any we tested. This check covers larger amounts. The plan for it is in part 2 of [spending.md](spending.md).

## Written before the run

**Method.** Put three made-up plans into CBO's [interest calculator](https://www.cbo.gov/publication/61912), February 2026 projections, and into [engine/interest.js](../engine/interest.js) as it is:

| Plan | Less borrowing each year, 2027 to 2036, billions |
|---|---|
| 250 a year | 250 every year |
| 750 a year | 750 every year |
| Rising from 100 to 900 | 100, 189, 278, 367, 456, 544, 633, 722, 811, 900 |

- The third one rises evenly, rounded to whole billions. Both sides get the same rounded numbers.
- In the calculator, the amounts go in the **Revenues** row as increases. 2026 is 0, and the Outlays row is all 0. We will not try the other row afterward.
- The number we read is **"Increase or decrease (-) in debt service,"** in the 2027 to 2036 column. The yearly numbers are saved too, but not graded.
- The calculator runs on its page. No file is downloaded.
- Our side: `node tests/compare-calculator.js`. It also prints the exact links to open.

**Pass rule.** Total interest saved, 2027 to 2036, is within 10 percent of CBO's on all three.

**Miss.** Any one is further off. Change nothing, keep the warning on the page, and report it.

**How blind it is: partly.** We opened the calculator with every amount at zero and have not run it with any other amount. We had seen one worked example: CBO says 50 less borrowing in 2027 saves about 20 in interest from 2028 to 2036. We also knew our math ran about 2 percent high on CBO's spending scenarios. We have not worked out our own totals for these three plans.

## Results: pass

Run once on December 29, 2026, after the method and script were committed (`3065ce0`). Nothing was adjusted. To repeat it: `node tests/compare-calculator.js`. CBO's rows are saved in `data/raw/cbo/61912-calculator-results.csv`.

Interest saved over 2027 to 2036, in billions:

| Plan | Ours | CBO | Difference |
|---|---|---|---|
| 250 a year | 537.0 | 530 | 1.3% |
| 750 a year | 1,610.9 | 1,590 | 1.3% |
| Rising from 100 to 900 | 745.6 | 733 | 1.7% |

- **The same pattern as before.** We start a little low and end a little high. In 2036 we are about 3 to 4 percent high.
- **This is a partly blind pass,** for the reasons above.
- **It covers up to about 1,600 billion of interest over 10 years.** It does not show that interest rates would stay the same after changes that big. CBO's calculator leaves that out too, because it uses the rates in its projections.
- **The site still says we have not tested changes that big.** We left those words alone, because this check was not meant to change the home page. **Updated later that day,** in step 4 of [spending.md](spending.md): the site now says what this check covered, and that ending all borrowing takes bigger changes than it did.
