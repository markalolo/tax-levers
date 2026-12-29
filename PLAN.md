# Tax Policy Simulator: Build Plan

Working name: `tax-levers`. Rename any time.

## Goal

A free public website where anyone can move federal tax levers and see, right away, the estimated change in federal revenue, the deficit, and what sample households pay. Every result shows a range, not just one number.

It is a teaching tool. It is not an official score, tax advice, or an argument for any policy.

## Ground rules

1. Runs entirely in the browser. No accounts, server code, or visitor data collection.
2. Plain HTML, CSS, and JavaScript modules. No framework and no build step.
3. Nothing to install on Mark's laptop. Work happens in Claude Code cloud sessions connected to a GitHub repo. Tests run there.
4. Every input number is stored with its source link, year, and retrieval date.
5. Never invent or fill in a missing number. If a source can't be reached, stop and say so.
6. Plain language, no em-dashes. Neutral wording: say "raises" or "lowers," never "fair" or "unfair."
7. Work on a branch and open a pull request at the end of each stage. Stop there for Mark's review.

## Stage 1: Prove the math (no website yet)

Build only the seven ordinary income tax rates: 10, 12, 22, 24, 32, 35, and 37 percent.

### Inputs

| What | Source |
|---|---|
| Tax by marginal rate and each rate, by filing status, 2023 | IRS Table 3.4: https://www.irs.gov/pub/irs-soi/23in34tr.xls |
| Taxable income taxed at each rate, 2023 | IRS Table 3.6: https://www.irs.gov/pub/irs-soi/23in36tr.xls |
| Revenue and deficit baseline, 2026 to 2036 | CBO, February 2026: https://www.cbo.gov/publication/61882 |
| Test numbers | CBO, December 2026: https://www.cbo.gov/budget-options/62984 |

If the cloud session can't download a file, ask Mark to download it and add it to the repo's `data/raw` folder.

### Method

1. Take 2023 income taxed at each ordinary rate. Keep capital gains rates (0, 15, 20 percent) separate.
2. Grow it to 2027 through 2036 using CBO's projections. Look for CBO's projected taxable income first. If it isn't published, use growth in individual income tax receipts and label that as an approximation.
3. Before-behavior estimate: change in rate times income taxed at that rate.
4. Behavior adjustment: when the share of an extra dollar that people keep changes, reported income changes too. Apply this to taxpayers whose top bracket is the one that changed. Start with a response of 0.25, and use 0.12 and 0.40 for the ends of the range. Confirm these against published research and cite it.
5. Convert calendar years to federal fiscal years (October to September). A January 2027 start gives only a partial first year.

### Known gaps to write down

- The IRS data is from 2023. Tax law changed after that, including the 2025 tax law.
- Growing every bracket at the same speed is a simplification.
- Economy-wide growth effects are not included.

### The test

CBO estimates, 2027 to 2036, in billions of dollars of added revenue:

| Change | 2028 | 2036 | 10-year total | Role |
|---|---|---|---|---|
| All seven rates up 2 points | 248.4 | 360.2 | 2,933.1 | Tune |
| Top four rates up 2 points | 62.3 | 95.4 | 763.5 | Test |
| Top two rates up 2 points | 29.0 | 42.9 | 353.3 | Test |

Run the model untuned first and record the misses. Any tuning may use only the first row. The other two rows are the real test. Matching numbers we tuned to would prove nothing.

**Pass:** both test rows within 15 percent on the 10-year total.
**Close:** 15 to 30 percent. Find the reason and discuss before going on.
**Fail:** over 30 percent. Stop and choose between using PolicyEngine's open-source model and narrowing the project.

### Deliverable

The engine, the tests, and a one-page results note showing our number, CBO's number, and the percent difference.

## Stage 2: First public version

- Seven rate sliders, limited to 5 points up or down. CBO's tests are 2-point changes, so mark anything past 2 as less certain.
- Large result at the top: 10-year change in revenue, with its range.
- Side-by-side CBO comparison. When the sliders match a change CBO has scored, show CBO's 10-year number next to ours, with the percent difference, a link to CBO's page, and a plain reason for the gap. For any other setting, say that CBO has not published a matching estimate.
- Change in the deficit against CBO's baseline. Leave out interest savings at first and say so.
- Six sample households, with tax before and after. Vary income, filing status, and children.
- A shareable link that holds the slider settings.
- A reset button and a "How this works" page with sources, method, test results, and limits.
- Works well on a phone, by keyboard, and with a screen reader.

Household results must use current-year brackets and deductions from the IRS, not 2023 values.

**Done when:** Mark has tried it on his phone and a friend can use it without instructions.

## Stage 3: Put it online

1. Connect the GitHub repo to Cloudflare as a static site.
2. Use the free Cloudflare address first. Buy a domain only if the site earns one.
3. Each approved change goes live automatically.

## Stage 4: Add levers one at a time

Each lever needs its own test against a published estimate before it goes live.

| Order | Lever | Test against | Notes |
|---|---|---|---|
| 1 | Social Security payroll rate | CBO payroll options | Employers' share affects wages, which offsets some income tax |
| 2 | Social Security earnings cap | CBO option 49: 1,827 to 1,893 billion | **Decided: show CBO's numbers only, no slider.** Our math failed its test twice. 1,893 gives no added benefits; 1,827 is net of added benefits. See docs/social-security-cap.md |
| 3 | Corporate rate | CBO option 51: 310 billion | Confirmed: 2 points, from 21 to 23 percent. **Decided: slider from 21 to 23 percent that scales CBO's own number.** Our math failed its test, 30 to 63 percent too high. Can't be calculated together with other levers, so the site must say so. See docs/corporate-rate.md |
| 4 | Standard deduction | Find a published score | Needs household-level data |
| 5 | Child tax credit | Find a published score | Needs household-level data |

### Come back to this: a Social Security cap formula that works

For now, the site shows CBO's numbers for the earnings cap. We still want our own formula that passes its test. This is about lever 2 only. The payroll rate lever (lever 1) keeps its formula.

What to work out next time, with details in docs/social-security-cap.md:

- **Why 2026 is different.** The same math missed the 2026 row by 21 percent but the 2018 and 2020 rows by only about 5 percent.
- **The first year.** Our first year came out far too high.
- **How much pay gets shifted.** We don't know the size of the response CBO uses. Other groups' estimates vary widely, and CBO's is the lowest we found.

Any new try is a "second try, after seeing the answers" and must say so.

CBO's list of options: https://www.cbo.gov/system/files/2026-12/62259-Summary-Table.pdf

Levers 4 and 5 can't be done well from IRS summary tables. Before starting them, look at PolicyEngine's data and license, and see whether results can be calculated ahead of time and shipped as small files.

Once two or more levers are live, calculate them together. Do not add separate estimates, because levers change each other's results.

## Not in this version

Capital gains, wealth tax, tariffs, state taxes, spending changes, economic growth effects, accounts, and ads.

## Suggested folders

```
data/raw/        original downloaded files, never edited
data/            cleaned data with sources
engine/          the math, with no page code in it
tests/           CBO comparisons
site/            the web pages
docs/            method and test results
```

## Yearly upkeep

- **Late each year:** new IRS brackets and deductions
- **Early each year:** new CBO baseline
- **When released:** new IRS tables and CBO options, then rerun every test
