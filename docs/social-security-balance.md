# Balancing Social Security by itself: plan for a new page

**Where this stands:** Mark approved the plan on December 29, 2026. The fund math is written ([engine/trust-fund.js](../engine/trust-fund.js)). It passed tests 1 and 2. Test 3, on adding changes together, has not been run. Step 1 of the page is built but not public yet. See "Results" in Part 3.

All sources were opened on December 29, 2026, unless marked "not confirmed."

## Mark's decisions, December 29, 2026

1. **Design B, in two steps.** Step 1 shows official estimates for one change at a time. Step 2 lets people combine changes, and only goes live if our adding passes its test.
2. **Benefit changes are included.** The home page still changes taxes only.
3. **No range on each change.** Social Security's actuaries publish none, and the page says so. It shows the official range for the run-out date instead.
4. **A higher tax rate and a cap change cannot be picked together,** unless a test supports it. The home page keeps these apart too, because a higher rate would also apply to the newly taxed pay ([combining.md](combining.md)).
5. **Social Security's tables may be downloaded.** The first ones are in [data/raw/ssa](../data/raw/ssa/SOURCES.md).

# Part 1: the facts

## 1. When the money runs out

Social Security has two trust funds: one for retirement and survivors (OASI) and one for disability (DI).

| Fund | [Trustees, June 2026](https://www.ssa.gov/OACT/TR/2026/II_A_highlights.html) | [CBO, December 2026](https://www.cbo.gov/publication/62890) |
|---|---|---|
| **Retirement** | October to December 2032 | Fiscal year 2032 (October 2031 to September 2032) |
| **Disability** | Does not run out through 2100 | Does not run out through 2100 |
| **Both, if combined** | July to September 2034 | Fiscal year 2033 (October 2032 to September 2033) |

**Checking "six or seven years."** Counting from the end of December 2026:

- **Retirement fund:** a little under six years by the Trustees. About five to under six by CBO. So "six or seven" is slightly long.
- **Both combined:** about seven and a half to under eight years by the Trustees. About six to under seven by CBO.

**The two sources are close but not the same.** Both say 2032 for the retirement fund, but CBO uses the government's fiscal year. The Trustees' date falls just after CBO's fiscal 2032 ends.

**Why they differ.** CBO says most of the difference in the 75-year shortfall comes from different projections of the population and economy. The Trustees expect more births, and a larger and faster-growing economy ([CBO report](https://www.cbo.gov/system/files/2026-12/62890-social-security.pdf), note 15). CBO does not say this about the dates, so the page should not either.

**The date is uncertain.** The Trustees show this three ways ([section II.D](https://www.ssa.gov/OACT/TR/2026/II_D_project.html)):

| | Better for the funds | Best estimate | Worse for the funds |
|---|---|---|---|
| Retirement fund | 2035 | 2032 | 2031 |
| Both combined | 2048 | 2034 | 2032 |

They also ran 5,000 simulations. In 95 percent of them, the combined date falls from 2032 to 2039.

**Combining the funds would take a change in law.**

- The law says disability benefits are paid only from the disability fund, and other benefits only from the retirement fund ([42 U.S.C. 401(h)](https://www.law.cornell.edu/uscode/text/42/401)).
- A rule let one fund borrow from the other, but only before January 1988 ([401(l)](https://www.law.cornell.edu/uscode/text/42/401)).
- The Trustees say that under current law one fund cannot share money with the other ([section IV.A](https://www.ssa.gov/OACT/TR/2026/IV_A_SRest.html)).

So **2032 is the date under today's law**. The combined date is a "what if."

## 2. What happens then

**Payroll taxes keep coming in, so benefits do not stop.** The money coming in would no longer cover all of them.

| Share of scheduled benefits that could be paid | At the start | In 2100 |
|---|---|---|
| Retirement fund, Trustees | 78 percent | 62 percent |
| Both combined, Trustees | 83 percent | 65 percent |
| Retirement fund, CBO | 74 percent in 2033, the first full year | about 60 percent |

CBO states its figures as cuts: 26 percent smaller in 2033 and about 40 percent smaller by 2100 (report, page 2).

**What the law says and does not say.** From CBO's report, page 2:

- Benefits can be paid only from the trust funds.
- After a fund runs out, Social Security would not have legal authority to pay full benefits on time.
- People would still be entitled to their full scheduled benefits.
- The Social Security Act does not say how payments should be adjusted. Payments could be delayed, reduced, or both, for some people or for everyone.

A separate law bars federal officials from spending more than a fund holds, unless another law allows it ([31 U.S.C. 1341](https://www.law.cornell.edu/uscode/text/31/1341)). How it would apply here is a legal question. We did not confirm a source on it.

**So the page should not say everyone gets a 22 percent cut in 2032.** It should say the money coming in would cover about 78 percent, and the law does not say who would get less.

## 3. Money in and money out

Calendar years, billions of dollars, Trustees' best estimate. 2025 is actual. From [tables IV.A1 and IV.A3](https://www.ssa.gov/OACT/TR/2026/IV_A_SRest.html).

**Retirement fund**

| Year | Payroll tax | Tax on benefits | Interest | Total in | Total out | Left at year end |
|---|---|---|---|---|---|---|
| 2025 | 1,130.7 | 56.4 | 61.7 | 1,248.8 | 1,448.8 | 2,338.3 |
| 2026 | 1,166.5 | 60.0 | 57.9 | 1,284.6 | 1,528.0 | 2,094.9 |
| 2027 | 1,204.5 | 69.1 | 52.6 | 1,326.2 | 1,619.9 | 1,801.3 |
| 2028 | 1,276.5 | 74.6 | 45.3 | 1,396.4 | 1,710.9 | 1,486.8 |
| 2029 | 1,338.4 | 83.7 | 36.9 | 1,459.1 | 1,803.1 | 1,142.8 |
| 2030 | 1,402.8 | 90.2 | 27.6 | 1,520.6 | 1,896.2 | 767.2 |
| 2031 | 1,469.7 | 96.4 | 17.4 | 1,583.5 | 1,990.0 | 360.7 |
| 2032 | 1,537.4 | 103.3 | not shown | not shown | 2,084.1 | runs out |

**Both combined**

| Year | Payroll tax | Tax on benefits | Interest | Total in | Total out | Left at year end |
|---|---|---|---|---|---|---|
| 2025 | 1,322.6 | 57.8 | 68.9 | 1,449.3 | 1,609.5 | 2,561.3 |
| 2026 | 1,364.6 | 61.4 | 67.0 | 1,493.2 | 1,696.8 | 2,357.7 |
| 2027 | 1,409.0 | 70.8 | 63.4 | 1,543.2 | 1,798.7 | 2,102.2 |
| 2028 | 1,493.2 | 76.4 | 57.9 | 1,627.5 | 1,894.4 | 1,835.3 |
| 2029 | 1,565.7 | 85.6 | 51.8 | 1,703.1 | 1,990.0 | 1,548.5 |
| 2030 | 1,641.0 | 92.2 | 45.1 | 1,778.3 | 2,086.5 | 1,240.2 |
| 2031 | 1,719.3 | 98.4 | 37.9 | 1,855.6 | 2,183.8 | 912.0 |
| 2032 | 1,798.4 | 105.4 | 29.1 | 1,933.0 | 2,285.6 | 559.4 |
| 2033 | 1,881.7 | 113.6 | 16.9 | 2,012.2 | 2,388.7 | 182.9 |

- **Most money out is benefits.** Of the 1,609.5 billion in 2025, benefits were 1,596.5, administration 7.0, and the exchange with railroad retirement 6.0.
- **Small transfers from the general fund** (0.2 billion in 2026) are in the totals but have no column here.
- **How far it goes.** Dollar amounts of the combined fund go back to 1970 ([table VI.G2](https://www.ssa.gov/OACT/TR/2026/lr6g2.html)). The list of [single-year tables](https://www.ssa.gov/OACT/TR/2026/lrIndex.html) shows money in, money out, and the gap for every year through 2100.
- **CBO** has its own 75-year file ([publication 62556](https://www.cbo.gov/publication/62556), September 17, 2026). We have not opened the file itself.

## 4. How the shortfall is measured

| Measure | Today's number | What it tells you | What it hides |
|---|---|---|---|
| **Yearly cash gap** | 203.6 billion in 2026, combined. That counts interest as income. | The gap right now | How long the savings last |
| **75-year balance** | 4.42 percent of taxed pay (Trustees), 4.6 (CBO) | The average change needed over 75 years | When the money runs out, and what comes after 2100 |
| **Full benefits through what year** | 2032 for the retirement fund | What people are asking about | How big the gap is afterward |

**Recommended: lead with "full benefits through what year,"** and show the share of the 75-year shortfall closed right beside it. Neither is enough alone. CBO's options show why:

- CBO looked at giving all newly eligible people the same base benefit, 150 percent of the poverty guideline ([option 18](https://www.cbo.gov/budget-options/62965)).
- That more than closes the 75-year gap: 4.8 against a shortfall of 4.6.
- Yet the retirement fund still runs out in 2032. Our reading is that the savings build up too slowly: 25 billion in 2032, and 100 billion by 2036.

Add a third, smaller line: **the gap left in the last year, 2100.** CBO and the Trustees both warn that a plan can cover 75 years and still leave a large gap after that.

**A 10-year window hides most of this.** Raising the retirement age saves 127 billion in CBO's 10 years, but closes about a third of CBO's 75-year gap (1.5 of 4.6).

**The size of the whole gap.** With one change alone, made at once:

- **Trustees:** raise the combined 12.4 percent rate to 16.65, or lower all scheduled benefits by 25.2 percent, starting January 2026. Waiting until 2034 makes those 17.30 percent and 28.5 percent.
- **CBO:** raise the rate to 17.0 percent, or lower benefits by 25 percent. CBO's rate figure leaves a year of benefits in the funds in 2100. The Trustees' 4.42 percent measure also includes that reserve, but their 16.65 percent rate does not appear to.

## 5. What single changes would do

### Social Security's actuaries

- **Based on** the 2026 Trustees report, for both funds combined.
- **Unit:** percent of taxed pay, over 75 years (2026 to 2100). The shortfall is 4.42. In the 75th year alone it is 6.57.
- **Minus** means the change makes the shortfall larger.

These are the 14 we suggest for the page, from a much longer list:

| Code | Change | 75-year effect | Share of 75-year gap closed | Share of 75th-year gap closed |
|---|---|---|---|---|
| **[Tax rate](https://www.ssa.gov/OACT/solvency/provisions/payrolltax_summary.html)** | | | | |
| E1.10 | Rise by 0.1 a year from 2028, to 13.4 percent in 2037 | 0.89 | 20% | 16% |
| E1.4 | Rise by 0.1 a year from 2032, to 14.4 percent in 2051 | 1.47 | 33% | 31% |
| E1.1 | 17.0 percent from 2027 | 4.47 | 101% | 71% |
| **[Cap on taxed pay](https://www.ssa.gov/OACT/solvency/provisions/payrolltax_summary.html)** | | | | |
| E3.1 | Raise it to cover 90 percent of pay by 2036, with added benefits | 0.82 | 19% | 10% |
| E2.2 | Remove it in 2027, with added benefits | 1.98 | 45% | 23% |
| E2.1 | Remove it in 2027, without added benefits | 2.55 | 58% | 40% |
| **[Retirement age](https://www.ssa.gov/OACT/solvency/provisions/retireage_summary.html)** | | | | |
| C1.2 | Raise the full age to 68, for people who turn 62 in 2032 | 0.57 | 13% | 12% |
| C1.4 | Raise it to 69 for people who turn 62 in 2038, then 1 month every 2 years | 1.42 | 32% | 42% |
| **[Benefit formula](https://www.ssa.gov/OACT/solvency/provisions/benefitlevel_summary.html)** | | | | |
| B7.2 | 5 percent lower for people newly eligible from 2027 | 0.65 | 15% | 14% |
| B3.8 | Lower the formula for the upper half of earners, phased in from 2033 to 2066 | 1.09 | 25% | 42% |
| B7.5 | 5 percent higher for everyone from 2027 | -0.84 | -19% | -14% |
| **[Yearly cost-of-living raise](https://www.ssa.gov/OACT/solvency/provisions/cola_summary.html)** | | | | |
| A3 | Use a slower price index, about 0.3 points lower a year | 0.65 | 15% | 14% |
| A1 | 1 point lower each year | 2.03 | 46% | 44% |
| A6 | Use an index for older people, about 0.15 points higher a year | -0.33 | -7% | -7% |

B3.8 also trims the middle part of the formula slightly. The page must give the full official description behind a "details" link.

**Each change has a yearly table.** It lists money in and out for every year from 2026 to 2101, how full the combined fund is each January, and the year it runs out. We opened one, for [E1.1](https://www.ssa.gov/OACT/solvency/provisions/tables/table_run202.html). That is what makes this page possible without our own estimates.

**Limits.** The tables cover the combined funds only, not the retirement fund alone. They count some change in behavior: people respond to tax changes, and employers' added tax comes out of pay ([method](https://www.ssa.gov/OACT/solvency/provisions/updatedEstimates.html)).

### CBO

- **Based on** CBO's 2026 projections, published December 10, 2026.
- **Units:** billions of dollars over 2027 to 2036, and percent of taxed pay over 75 years. CBO's shortfall is 4.6.

| Change | 10 years | 75-year effect | Retirement fund runs out | Combined funds run out |
|---|---|---|---|---|
| Today's law | | | 2032 | 2033 |
| [Lower benefits for the top 30 percent of earners](https://www.cbo.gov/budget-options/62964) | 53 | 1.0 | no change | no change |
| [Lower benefits for the top half, over 9 years](https://www.cbo.gov/budget-options/62964) | 128 | 2.0 | no change | no change |
| [Same base benefit for all, at 150 percent of the poverty guideline](https://www.cbo.gov/budget-options/62965) | 324 | 4.8 | no change | no change |
| [Raise the full retirement age to 70](https://www.cbo.gov/budget-options/62966) | 127.1 | 1.5 | no change | no change |
| [Slower price index for yearly raises](https://www.cbo.gov/budget-options/62969) | 221.3 | 0.6 | no change | no change |
| [Remove the cap, no added benefits](https://www.cbo.gov/budget-options/62996) | 1,893.3 | 3.0 | 6 years later, 2038 | 16 years later, 2049 |
| [Remove the cap, with added benefits](https://www.cbo.gov/budget-options/62996) | 1,827.2 | 2.1 | 5 years later | 11 years later |

- The first five are lower Social Security spending. The last two are the effect on the whole deficit, after lost income tax. **Do not compare the 10-year column across those two kinds.**
- The run-out years are fiscal for today's law and calendar for the cap rows. That is how CBO prints them.
- CBO has no current estimate for raising the existing payroll tax rate. See [social-security-rate.md](social-security-rate.md).

### What can be added together

- **Never mix the two sources.** Removing the cap is 2.55 for the actuaries and 3.0 for CBO. They use different projections, and their shortfalls differ too.
- **Never add two changes from the same group,** such as two retirement ages.
- **Across groups, adding is only a rough guide.** The actuaries say the sum is often larger than the true combined effect, because each change is measured alone against today's law ([their explanation](https://www.ssa.gov/OACT/solvency/provisions/interaction.html)).
- **Sometimes the sum is too small.** A higher rate with no cap also applies to the newly taxed pay, so together they should raise more than the sum. This is our reasoning, not a published figure.
- **Yearly tables can be added more safely than run-out years.** Years cannot be added at all.

## 6. How this connects to the home page

Our home page shows the whole deficit. This page would show one program. They overlap, but they are not the same.

- **Interest is money the government pays itself.** The funds hold Treasury securities. The interest on them, 67.0 billion in 2026 by the Trustees' estimate, comes from the general fund. CBO says such payments raise the funds' balances without immediately changing the deficit.
- **The securities are real claims, and the government still has to find the cash.** Social Security has a legal claim on that money. To pay it, the Treasury uses taxes or borrowing. The page should give both halves of this and not call the funds "empty" or "fully saved."
- **Social Security already adds to the deficit.** Without interest, CBO puts the gap at 243 billion in fiscal 2026 and more than 600 billion in fiscal 2036.
- **The home page assumes full benefits forever.** The law tells CBO to project them, even after a fund runs out. If payments were limited to money coming in, CBO says deficits would be significantly smaller than it projects.

**Fixing one does not fix the other:**

| Change | Social Security funds | Whole deficit |
|---|---|---|
| Move general money into the funds | Last longer | No immediate change |
| Raise income tax rates | Little change | Smaller |
| Raise the payroll tax or the cap | Last longer | Smaller, but by less, because income tax falls |
| Lower scheduled benefits | Last longer, if soon enough | Smaller |

The first and third rows follow CBO. The second and fourth are our reasoning.

# Part 2: the page

## Three designs

### A. Explain and compare

The story, then a table of official estimates. Nothing to add up. Simple and fully official. But people cannot try to close the gap, so it falls short of what Mark asked for.

### B. Pick changes and see how long full benefits last (chosen)

The same story, then five groups of choices using the actuaries' own yearly tables.

**What a visitor sees**

1. **The short answer:** "The retirement fund is projected to run out in late 2032. Benefits would not stop. The money coming in would cover about 78 percent."
2. **A chart** of money in and money out by year, and the amount left in the fund.
3. **What would happen then,** and what the law does not say.
4. **What would it take?** Five groups: tax rate, cap, retirement age, benefit formula, and yearly raise. Each has "No change" and two or three choices.
5. **The result,** which stays in view:
   - "Runs out in: 2034" (combined funds)
   - "Share of the 75-year gap closed: 0 percent"
   - "Gap left in 2100"
6. **CBO's numbers beside it,** labeled as a separate source, including its dates for the retirement fund alone.
7. **How this connects to the whole deficit,** with a link to the home page.

**Built in two steps**

- **Step 1: one change at a time.** Picking one clears the others. Every number is official, so there is nothing to test beyond copying it right.
- **Step 2: combine them,** one from each group. We add the official yearly effects and work out the fund ourselves. The result is labeled "our estimate." **It goes live only if it passes the tests below.** If it fails, step 1 stays as it is.

**On a phone:** one column. Each group is a set of large buttons, one choice per line. The result sits in a bar at the bottom, in words as well as numbers. The chart has a table behind a "See the numbers" link. Everything works by keyboard, and a screen reader hears the new result after each choice.

**The combined date needs care.** The headline is 2032 for the retirement fund, but the choices move the 2034 combined date. The page must say why, right beside the result: "The actuaries publish these for both funds together. Under today's law, the retirement fund alone would run out sooner."

### C. Our own sliders

Any tax rate, any cap, any retirement age, with our own formulas. The most freedom and the least proof. It needs a long-range model of who retires, when, and with what benefit. We have none, and our cap formula already failed twice. **Not recommended.**

## Should benefit changes be on the page?

**Yes. Mark approved this on December 29, 2026.** The reasons:

- Money in and money out both decide when the fund runs out. Showing only taxes would suggest that taxes are the only answer.
- The official estimates already exist, so this needs no spending math of our own.
- It should include choices that raise benefits as well as ones that lower them. Two of the 14 do.
- It would not put spending levers on the home page. That stays as planned.

## The earnings cap, if our formula stays unused

This page does not need our formula. The actuaries publish the cap changes with yearly tables, so the cap works like every other choice. CBO's 1,893.3 and 1,827.2 billion stay on the home page as they are. The page should say that the two sources differ (58 percent of the 75-year gap by the actuaries, 3.0 of 4.6 by CBO) and that we do not know exactly why.

# Part 3: the math and its tests

Step 1 of the page needs no math of ours. Step 2 needs these two pieces.

## Piece 1: how long the fund lasts

**Final method, written before any run.** The code is in [engine/trust-fund.js](../engine/trust-fund.js). It covers both funds combined, by calendar year.

Start with 2,561.3 billion at the end of 2025. Then for each year from 2026 to 2100:

1. **Money in and money out.** Take today's income rate and cost rate, and add the change's effect on each. Multiply by projected taxed pay.
2. **Interest.** This year's interest rate, times the fund at the start of the year plus half of the year's gap. The gap is money in less money out.
3. **Fund at the end of the year:** the start, plus the gap, plus the interest.
4. **Run-out year:** the first year the fund ends below zero. The math stops there.

The **January level** is the fund at the start of the year, as a percent of that year's cost.

### Getting the interest rate from the factor

The Trustees do not print a yearly rate in these tables. They print a factor that builds up over time. Our first plan was to divide each year's factor by the last one. **That was wrong,** and note c on [table VI.G1](https://www.ssa.gov/OACT/TR/2026/lr6g1.html) shows why. It says:

- The factor builds up the fund's effective yield, with half a year of interest in each row for that row's year.
- The effective yield is the interest earned, divided by everything that was exposed to interest: the fund, and all money in and out during the year.

So each row is a mid-year value. Dividing one row by the last mixes half of last year's rate with half of this year's. Instead:

- Keep a running total of interest built up to January 1. It starts at 1 on January 1, 2026.
- This year's factor is that total, times 1 plus half of this year's rate. Solve for the rate.
- Then grow the total by the full rate, and go to the next year.

The same definition gives step 2. Money that comes in through the year is exposed for half of it on average.

**Two parts are our reading, not the note's words:**

- **The total is 1 on January 1, 2026.** The note does not say so. The report values everything as of that date.
- **Half a year's interest means half the rate.** It could mean the square root of a full year's growth. At these rates, the two differ by about 0.03 percent or less.

**We chose this from the definition,** before running it and without comparing it with the published fund. The factors are rounded to four decimals, so single-year rates are slightly rough.

## Piece 2: adding changes

Add the yearly effects. No correction for overlap, because no source gives one.

## Tests, and pass rules set before any run

| Test | Compare with | Pass | Blind? |
|---|---|---|---|
| **1. Today's law** | The fund at each year end, 2026 to 2033, and the run-out year | Every year within 1 percent of that year's cost, and 2034 exactly | **No.** The numbers are in this page. |
| **2. One change at a time** | The run-out year and the January level, for all 14 | Same run-out year on all 14, or no run-out where they show none. January level within 5 points, or within 5 percent of theirs if that is larger, in every year | **Yes for 13,** if their yearly tables stay unopened until this is committed. **No for E1.1.** |
| **3. Adding changes** | Actuaries' letters that show each change alone and all together | Our sum within 10 percent of their combined 75-year effect, on every letter | **Yes,** if the letters stay unopened until then |

- **Years compared in test 2:** 2026 through 2100, or through the run-out year if there is one. The January level that year still counts, because the fund has money in January. If the two run-out years differ, we compare through the earlier one.
- **Test 1 has only pass or miss.** On a miss, stop. Do not adjust.
- **Close, for test 2:** every January level is within the limit, but a run-out year is one year off. **Close, for test 3:** within 20 percent. Stop and discuss. Do not adjust.
- **Fail:** anything worse. Step 2 does not go live.
- **Test 2 is only partly blind.** We have seen the 75-year effect of all 14, though not the run-out years. It also checks only the fund math, because the yearly effects come from the same tables.
- **The run-out year for a combination has no full test.** Test 3 checks the 75-year effect only. Tests 2 and 3 together make the year likely, but do not prove it. If a letter gives a combined run-out year, report it beside ours. If none does, step 2 shows only the share of the 75-year gap.
- **To repeat them:** `node tests/compare-social-security.js 1`, or `2`.

### Results

**Test 1: pass.** Run once on December 29, 2026, after commit `f9a4546`. Nothing was adjusted. The test was not blind.

| Year | Our fund at year end (billions) | Trustees | Miss, percent of the year's cost |
|---|---|---|---|
| 2026 | 2,355.6 | 2,357.7 | -0.12 |
| 2027 | 2,099.1 | 2,102.2 | -0.18 |
| 2028 | 1,831.3 | 1,835.3 | -0.21 |
| 2029 | 1,542.9 | 1,548.5 | -0.28 |
| 2030 | 1,232.6 | 1,240.2 | -0.37 |
| 2031 | 903.2 | 912.0 | -0.40 |
| 2032 | 547.9 | 559.4 | -0.50 |
| 2033 | 168.8 | 182.9 | -0.59 |
| Runs out in | 2034 | 2034 | Same |

- **We run a little low every year,** and the miss grows. By 2033 it is 14.1 billion.
- **Most of that is interest.** Ours is 1.0 to 2.4 billion a year lower than the Trustees', or 12.2 billion over the eight years. We have not worked out why, and we did not change the math.
- **What this does not show.** It checks eight years under today's law. Changes that keep the fund going for decades are checked only by test 2.

**Test 2: pass, all 14.** Run once on December 29, 2026, with the math and rules from commit `f9a4546`. Nothing was adjusted, and the script needed no fix to read the files. The yearly tables were unopened for 13 of the 14. E1.1 was not blind.

| Change | Our run-out year | Official | Worst year | Our January level then | Official |
|---|---|---|---|---|---|
| C1.4 | 2034 | 2034 | 2034 | 10.2 | 11 |
| A1 | 2036 | 2036 | 2035 | 15.2 | 16 |
| A3 | 2034 | 2034 | 2033 | 27.3 | 28 |
| A6 | 2034 | 2034 | 2033 | 21.4 | 22 |
| E2.1 | 2058 | 2058 | 2034 | 113.8 | 113 |
| E2.2 | 2055 | 2055 | 2047 | 69.6 | 69 |
| B3.8 | 2034 | 2034 | 2031 | 56.4 | 57 |
| E3.1 | 2036 | 2036 | 2035 | 19.1 | 20 |
| E1.4 | 2034 | 2034 | 2031 | 56.4 | 57 |
| E1.10 | 2035 | 2035 | 2035 | 6.9 | 8 |
| E1.1 | never | never | 2100 | 125.5 | 131 |
| B7.2 | 2034 | 2034 | 2031 | 57.3 | 58 |
| B7.5 | 2032 | 2032 | 2032 | 16.3 | 17 |
| C1.2 | 2034 | 2034 | 2034 | 10.3 | 11 |

- **"Worst year"** is the largest miss measured against the rule. Levels are percent of the year's cost.
- **The closest call was E1.1,** the only change that keeps the fund going to 2100. We are 5.5 points low there, and the limit was 6.55 points.
- **What this does not show:** whether changes can be added together. That is test 3.

**Test 3:** not run yet. The adding math comes first.

### Files for test 2

One file for each change: `data/raw/ssa/provisions/run<NNN>.csv`, with the number as in the web address (`run099.csv` keeps its zero).

- **First line, exactly:** `year,cost_rate,income_rate,balance,fund_level,change_cost_rate,change_income_rate,change_balance`
- **76 rows,** 2026 to 2101, in the same column order as the web page. The 2101 row is saved but not used, because taxed pay ends in 2100.
- **Units:** all are percent of taxed pay under today's law, except `fund_level`. That is the fund on January 1 as a percent of the year's cost.
- **Copy numbers as printed,** without commas or percent signs. After the fund runs out, copy whatever mark is printed for the level.

And one file, `summary.csv`, from the "Summarized Estimates" line at the bottom of each page:

- **First line, exactly:** `run,code,cost_rate,income_rate,actuarial_balance,runs_out,change_cost_rate,change_income_rate,change_actuarial_balance`
- **14 rows.** `run` keeps its zero (`099`). `runs_out` is the year, or `N/A` as printed.

| Code | Run | Code | Run | Code | Run |
|---|---|---|---|---|---|
| E1.1 | 202 | E3.1 | 180 | B7.5 | 210 |
| E1.4 | 195 | C1.2 | 099 | A1 | 113 |
| E1.10 | 201 | C1.4 | 101 | A3 | 115 |
| E2.1 | 137 | B3.8 | 159 | A6 | 116 |
| E2.2 | 149 | B7.2 | 209 | | |

The script checks every file before it shows any result. The columns come from the one table we have opened, E1.1.

## Test 3, for later

- **Test 3 is the one that matters.** It should include letters with benefit cuts, retirement age, and yearly raises together, not only tax changes. Letters on proposals by Ribble (2016), Johnson (2016), and the Bipartisan Policy Center (October 2016) use these kinds of changes. Newer ones include [Hirono, August 2025](https://www.ssa.gov/OACT/solvency/MHirono_20250807.pdf), [Moore, May 2025](https://www.ssa.gov/OACT/solvency/GMoore_20250520.pdf), and [Larson, July 2023](https://www.ssa.gov/OACT/solvency/JLarson_20230712.pdf).
- **What test 3 cannot show.** The letters use older projections, so they test adding, not our totals.
- **Already seen:** pages 8 and 9 of the Moore letter, which describe its Table A but do not give the values. Pick the final list of letters, and commit it, before opening any.

## What about `engine/payroll.js`?

**Do not use it on this page.** Leave it on the home page.

- **It stops in 2036.** It runs on CBO's 10-year projections. This page needs 75 years.
- **It answers a different question.** It gives added revenue for the whole budget, after lost income tax. The trust funds do not lose that income tax.
- **It is tested only for 1 and 2 points.** Closing the whole gap takes over 4.
- **It uses fiscal years and CBO's projections.** The actuaries use calendar years and their own.

One comparison may help later. For E1.1, the actuaries' income rises by 4.34 percent of taxed pay for a 4.6 point increase, so about 5.7 percent is lost. The Social Security part of our own offset is 5.1 percent, but that was for a 1 point increase, so the two are not a direct match. We noticed this while planning, so it is not a test.

A slider between the official rates may be possible later. It would need its own plan and test.

# Part 4: files, limits, and building it

## Data files needed

| File | Source | Needed for | Where it stands |
|---|---|---|---|
| Three single-year tables: rates, taxed pay and interest, and dollars | [SSA single-year tables](https://www.ssa.gov/OACT/TR/2026/lrIndex.html) | Step 1 chart, tests 1 and 2 | Saved in `data/raw/ssa`. They replace the Excel file |
| 14 yearly tables and `summary.csv` | [SSA provisions](https://www.ssa.gov/OACT/solvency/provisions/index.html) | Step 1, test 2 | To be saved after the fund math is committed |
| `62556-2026-Long-Term-Social-Security-Projections.xlsx`, 106.7 KB | [CBO 62556](https://www.cbo.gov/publication/62556) | CBO's yearly numbers, if the page shows them | Not saved. CBO blocks scripts, so it has to be downloaded in Chrome |
| Actuaries' letters, about six PDFs | [SSA proposals](https://www.ssa.gov/OACT/solvency/index.html) | Test 3 only | Leave unopened until the adding math is committed |

The retirement fund's yearly dollars (table IV.A1) are on a web page and can be copied by hand with a source link.

## Not confirmed, or not opened

- **Bot check, stopped there:** the Congressional Research Service report "Social Security: What Would Happen If the Trust Funds Ran Out?" It covers how the spending law would apply. **Mark can open** [congress.gov/crs-product/RL33514](https://www.congress.gov/crs-product/RL33514) in Chrome and look for the part on the Antideficiency Act. CBO already covers the main point, so this does not hold anything up.
- **Not opened when the fund math was committed:** the CBO workbook, and 13 of the 14 yearly tables. The 13 were left closed on purpose, for test 2.
- **Partly read:** CBO's options 17, 18, and 49 are long. We read the parts used here, not the last alternatives on each page. For the cap with added benefits, we read "5 years later" and "11 years later" but not the notes that give the exact years.
- **No number in this page comes only from a search summary.**

## What the page leaves out

- Which people would gain or lose from each change. CBO publishes some of this, by income and birth year. It could come later.
- Effects on the size of the economy.
- Medicare, which has its own trust fund.
- Income tax on benefits, benefits for family members, investing the funds in stocks, and covering more workers. The actuaries have estimates for all of these.
- What happens after 2100, apart from a warning.
- Any range for a single change.

## Wording that stays neutral

| Say | Avoid |
|---|---|
| "The fund is projected to run out" | "Bankrupt," "broke," "collapse" |
| "Money coming in would cover about 78 percent" | "Benefits end," "a 22 percent cut for everyone" |
| "Raises" or "lowers" benefits or taxes | "Fix," "save," "gut," "fair share" |
| "Scheduled benefits" and "benefits that could be paid" | "Promised," "earned," "entitlements" |
| "Closes 58 percent of the 75-year gap" | "Solves" |

- **List the groups in a fixed order** and say that the order means nothing. No starting choice, no "popular" picks, and no score.
- **"Full retirement age" is changing.** A law signed November 20, 2026, has Social Security switch to "standard monthly benefit age" over 12 months. Use "full retirement age" for now, with the new name in parentheses.
- **Say "deficit" for the whole budget only.** For this program, say "gap" or "shortfall."

## Step 1, as built

The page is `site/social-security.html`. `data/build_social_security_page.py` makes its numbers from the saved tables. `tests/social-security-page.test.js` checks the yearly tables, run-out years, and 75-year effects against the raw files.

- **About 30 facts have no raw file:** the Trustees' dates, range, and shares of benefits, and every CBO number. They were read at the original pages and typed into the build script. The tests only check that the page shows what the script holds.
- **The reasons the run-out year stays the same are our words,** from the official descriptions and yearly tables. A test checks that each of those changes has a bigger effect in 2100 than in 2034.

- **The result stays at the top of the screen,** not the bottom, to match the home page.
- **One set of 15 radio buttons:** today's law and the 14 changes. Picking one clears the last. Today's law is selected at the start.
- **When the run-out year stays at 2034,** the page says "Still 2034," gives the reason for that change, and shows the fund level on January 1, 2034, the share of the 75-year gap closed, and the gap in 2100.
- **The fund level chart stops in 2040,** or later if the fund lasts longer, so short lines are not squeezed.
- **Today's 2034 fund level, 7 percent, is worked out,** not copied: the fund at the end of 2033, divided by 2034's cost. Our levels for 2026 to 2034 match an official table to the nearest percent. B3.8 changes nothing before 2034, so its table shows today's levels.
- **CBO's list leaves out the 10-year dollars,** because the spending and tax rows count different things.
- **The page does not use our fund math.** Step 2 would.
- **Not checked yet:** how it looks in a real browser, on a phone, and with a screen reader.

## Build order

1. Commit the fund math, tests 1 and 2, and their pass rules, before opening the 13 yearly tables.
2. Run test 1 once and record the result.
3. Save the 14 yearly tables. Run test 2 once and record the result.
4. Build step 1: the story, the chart, and one change at a time. Check every number against the source by test. Step 1 does not depend on the fund math passing.
5. Show Mark, on a phone. Publish after a yes.
6. Commit the adding math, test 3, and the list of letters.
7. Open the letters, run once, and record the result, pass or fail. Stop for Mark.
8. If all three tests pass and Mark agrees, turn on combining.

**Yearly upkeep:** a new Trustees report usually comes out by summer, and the actuaries then update their estimates. All of the page's numbers must change together.
