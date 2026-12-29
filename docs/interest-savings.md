# Interest savings

**Where this stands:** method and code only. The blind test has not been run.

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

Source: CBO's February 2026 budget projections, listed with the link and date in [data/interest-inputs.json](../data/interest-inputs.json).
