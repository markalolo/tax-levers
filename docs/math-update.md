# Math update: a better income tax model

## The rules, written before running the December 2024 test

Versions compared:

- **A.** Stage 1: 2023 IRS income grown at CBO's rate, one response of 0.25 for everyone.
- **B.** CBO's projected income in each bracket used directly, 0.25 for everyone.
- **C.** Same start as B. Response of 0 for the bottom three brackets, 0.15 for the 24 and 32 percent brackets, and 0.35 for the top two.

C's responses were chosen by looking at CBO's December 2026 estimates, then rounded. So matching those rows proves nothing. The test is CBO's December 2024 options, run on CBO's June 2024 projections.

- **Pass:** C is within 15 percent on both 10-year totals, and its average miss is smaller than A's.
- **If not:** do not adjust C to fit. Report it and discuss with Mark.

Expected before running: we may run high from 2027 on. Under the law at the time, many more people would have owed the alternative minimum tax starting in 2026. CBO says that lowers what a rate increase raises, and we do not model it.

## Results

10-year difference from CBO:

| CBO estimate | Role | A. Stage 1 | B. CBO start | C. Higher earners respond more |
|---|---|---|---|---|
| 2024: all seven up 1 point | **Test** | -0.4% | -0.6% | +2.6% |
| 2024: top four up 2 points | **Test** | +0.3% | +1.6% | -0.6% |
| 2026: all seven up 2 points | Used to choose C | -4.9% | -4.9% | -2.7% |
| 2026: top four up 2 points | Used to choose C | +1.3% | +2.3% | -1.0% |
| 2026: top two up 2 points | Used to choose C | +10.0% | +15.0% | -1.1% |

**C did not fully pass.** It is well within 15 percent on both test rows, but its average miss there is 1.6 percent and A's is 0.4 percent. The rule said C had to beat A. Nothing was adjusted after the test.

The test has a gap: the 2024 edition has no estimate for the top two rates alone, which is where A is weakest and C differs most.

CBO's number is inside C's range on all five rows.

## Why the 37 percent bracket did not match

CBO and the IRS measure the same thing. Their 2021 and 2022 figures for this bracket agree within about 1.5 percent. CBO's 2023 figure was a forecast, and the IRS data that came out in March 2026 was about 7 percent lower. Version A starts from the lower IRS number but uses growth measured from CBO's higher forecast. Versions B and C use CBO's projection directly, so they rest on the same income as CBO's own estimates.

## Status

Waiting for Mark to choose between A and C. The words on the site still describe A.
The numbers in `docs/stage-1-results.md` come from the Stage 1 engine and can be reproduced from commit a4436cd.
