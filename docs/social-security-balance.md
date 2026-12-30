# Balancing Social Security by itself: plan for a new page

**Where this stands:** Mark approved the plan on December 29, 2026. The fund math is written ([engine/trust-fund.js](../engine/trust-fund.js)). It passed tests 1 and 2. Test 3, on adding changes together, passed on all six letters. Step 1 of the page is public. See "Results" in Part 3.

**The design changed later that day.** The page will show the retirement fund only, with bigger changes, and a tax rate change with a cap change. The new math and its tests are in Part 5. **Those tests did not all pass.** R2 was close, and R4 was too far from CBO. After seeing that, Mark chose to build the page with clear notes. See "Mark's decision after seeing the results" in Part 5.

All sources were opened on December 29, 2026, unless marked "not confirmed."

## Mark's decisions, December 29, 2026

1. **Design B, in two steps.** Step 1 shows official estimates for one change at a time. Step 2 lets people combine changes, and only goes live if our adding passes its test.
2. **Benefit changes are included.** The home page still changes taxes only.
3. **No range on each change.** Social Security's actuaries publish none, and the page says so. It shows the official range for the run-out date instead.
4. **A higher tax rate and a cap change cannot be picked together,** unless a test supports it. The home page keeps these apart too, because a higher rate would also apply to the newly taxed pay ([combining.md](combining.md)). **Replaced December 29, 2026:** both pages now let people pick the two together.
   **Replaced later that day:** the two can be picked together if the math for the pair passes its own test. See Part 5.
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
| [Remove the cap, with added benefits](https://www.cbo.gov/budget-options/62996) | 1,827.2 | 2.1 | 5 years later, 2037 | 11 years later, 2044 |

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

**Newer decision, December 29, 2026:** the home page now counts three cap choices by scaling CBO's number. See [combining.md](combining.md). The text below was written before that.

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

**Final method, written before any letter was opened.** The code is `combineChanges` and `addEffects` in [engine/trust-fund.js](../engine/trust-fund.js).

1. **Pick at most one change from each of the five groups.** The code refuses two from one group, and refuses a tax rate change with a cap change.
2. **For each year,** add the actuaries' effects on the income rate, and add their effects on the cost rate. Then run the fund as in piece 1.
3. **For the 75-year effect,** add the actuaries' own printed 75-year effects. We do not work it out from the yearly numbers.

There is no correction for overlap, because no source gives one.

**Why add the printed 75-year effects?**

- It is exactly what test 3 checks. The letters print 75-year effects, not yearly ones.
- With one change picked, the page shows the official number unchanged.
- Working it out from yearly numbers would need our own method for weighing the years and for the year of benefits left in the funds at the end. That would need its own test.
- The cost is rounding. Each printed effect can be off by 0.005, so a sum of four can be off by 0.02.

### Pairs that adding may handle badly

Written before any letter was opened. The sizes are our own rough figures from the 14 official changes. They are not published and not tested. "Too small" means our sum shows less help than the true combined effect.

| Pair | Our sum should be | Why | Rough size |
|---|---|---|---|
| **Tax rate and cap** | Too small | The higher rate also applies to the newly taxed pay | For E1.1 with E2.1, about 0.9 missing from a sum of 7.02 |
| **Two or three benefit cuts:** retirement age, formula, yearly raise | Too large | Each cut is measured on full benefits, but the second applies to benefits already cut | For C1.4, B3.8, and A1 together, about 0.4 too much in a sum of 4.54 |
| **Higher benefits with a benefit cut,** such as B7.5 with A1 | Too small | The cut also applies to the added benefits | About 0.1, but the sum is only 1.19, so the miss is large in percent |
| **Cap with added benefits, and a formula cut for higher earners,** such as E2.2 with B3.8 | Too small | The formula cut also lowers the added benefits | Under 0.4. The added benefits cost 0.58 in all |
| **Cap with added benefits, and any other benefit cut** | Slightly too small | Same reason | Small |
| **Tax rate and any benefit change** | About right | They work on different sides of the fund | Small |

How we got the sizes, using the actuaries' 75-year numbers:

- **Tax rate and cap:** removing the cap adds 2.48 at a 12.4 percent rate. At 4.6 more points, that is 2.48 / 12.4 x 4.6, or about 0.9.
- **Three benefit cuts:** today's cost is about 18.1. The cuts take 1.48, 1.15, and 2.14 off it, or 4.77 in all. That is 8.2, 6.4, and 11.8 percent. Taken one after another, they come to 4.38. The difference is 0.39, about 9 percent of what the true effect would be.
- **B7.5 with A1:** benefits rise by about 4.9 percent of cost, and A1's 2.14 cut applies to that too: about 0.1.
- **E2.2 with B3.8:** we assume the added benefits fall under the formula's top step, which B3.8 lowers from 15 to 5 percent by 2066. That is two thirds of 0.58, or 0.39. The true size is smaller, because the cut is phased in.

What follows from this:

- **Tax rate and cap stay apart, even if test 3 passes.** A letter's total mixes many changes, so it cannot show that this one pair works. It would take an official estimate that shows a rate change alone, a cap change alone, and just those two together, with its own rule set first.
- **The other pairs are not blocked.** Our rough misses are under 10 percent, though three benefit cuts and opposite changes come close. If test 3 passes, the page should say that adding can overstate cuts that overlap.
- **Misses can cancel.** In a plan with both kinds of pairs, one may hide the other. A pass on such a letter says less than it seems to.

## Tests, and pass rules set before any run

| Test | Compare with | Pass | Blind? |
|---|---|---|---|
| **1. Today's law** | The fund at each year end, 2026 to 2033, and the run-out year | Every year within 1 percent of that year's cost, and 2034 exactly | **No.** The numbers are in this page. |
| **2. One change at a time** | The run-out year and the January level, for all 14 | Same run-out year on all 14, or no run-out where they show none. January level within 5 points, or within 5 percent of theirs if that is larger, in every year | **Yes for 13,** if their yearly tables stay unopened until this is committed. **No for E1.1.** |
| **3. Adding changes** | Actuaries' letters that show each change alone and all together | Our sum within 10 percent of their combined 75-year effect, on every letter | **Mostly,** if the letters stay unopened until then. See "What is not blind" under "Test 3: the letters" |

- **Years compared in test 2:** 2026 through 2100, or through the run-out year if there is one. The January level that year still counts, because the fund has money in January. If the two run-out years differ, we compare through the earlier one.
- **Test 1 has only pass or miss.** On a miss, stop. Do not adjust.
- **Close, for test 2:** every January level is within the limit, but a run-out year is one year off. **Close, for test 3:** within 20 percent. Stop and discuss. Do not adjust.
- **Fail:** anything worse. Step 2 does not go live.
- **Test 2 is only partly blind.** We have seen the 75-year effect of all 14, though not the run-out years. It also checks only the fund math, because the yearly effects come from the same tables.
- **The run-out year for a combination has no full test.** Test 3 checks the 75-year effect only. Tests 2 and 3 together make the year likely, but do not prove it. If a letter gives a combined run-out year, report it beside ours. If none does, step 2 shows only the share of the 75-year gap. **Noted before opening any letter:** we probably cannot make "ours" for a letter. That takes each change's yearly numbers on that letter's older projections. Unless Mark decides otherwise, step 2 shows no combined run-out year.
- **To repeat them:** `node tests/compare-social-security.js 1`, `2`, or `3`.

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

**Test 3: pass, all six letters.** Run once on December 29, 2026, with the math and rules from commits `4edefa7` and `268d473`, before any letter was opened. Nothing was adjusted. See "What is not blind" below.

| Letter | Changes | Our sum | Actuaries' total | Miss | Has a rate and a cap change | Their run-out year |
|---|---|---|---|---|---|---|
| Ribble 2016 | 7 | 2.90 | 2.71 | 7.0% high | no | never |
| Johnson 2016 | 15 | 2.70 | 2.67 | 1.1% high | no | never |
| Bipartisan Policy Center 2016 | 12 | 2.63 | 2.77 | 5.1% low | yes | never |
| Larson 2023 | 16 | 3.16 | 3.14 | 0.6% high | no | 2066 |
| Moore 2025 | 5 | 2.17 | 2.25 | 3.6% low | yes | 2056 |
| Hirono 2025 | 2 | 1.94 | 1.94 | 0.0% | no | 2045 |

- **The largest miss was 7.0 percent.** The limit was 10.
- **The two letters with both a rate and a cap change are the two where our sum is too low.** We expected that direction. It does not prove the cause, because each letter has other changes too.
- **What this does not show:** run-out years, yearly effects, or any single pair.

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

## Test 3: the letters

**Everything in this section was committed before any letter was opened.** Do not change it afterward.

### The list

These are the six letters this plan already named. None is added or dropped.

| Name in our files | Plan | Letter date | Link | Why |
|---|---|---|---|---|
| `ribble-2016` | Representative Ribble | 2016 | To be found | Mixed plan |
| `johnson-2016` | Representative Sam Johnson | 2016 | To be found | Mixed plan |
| `bpc-2016` | Bipartisan Policy Center | October 2016 | To be found | Mixed plan |
| `larson-2023` | Representative Larson | July 12, 2023 | [PDF](https://www.ssa.gov/OACT/solvency/JLarson_20230712.pdf) | Newer |
| `moore-2025` | Representative Moore | May 20, 2025 | [PDF](https://www.ssa.gov/OACT/solvency/GMoore_20250520.pdf) | Newer |
| `hirono-2025` | Senator Hirono | August 7, 2025 | [PDF](https://www.ssa.gov/OACT/solvency/MHirono_20250807.pdf) | Newer |

"Mixed" means we expect it to combine benefit cuts, retirement age, yearly raises, and taxes. That comes from our earlier planning, not from the letters.

**We did not have links for the three 2016 letters.** We did not guess them, and we did not open the actuaries' [list of letters](https://www.ssa.gov/OACT/solvency/index.html), because it may describe results. To find them, use that list and this rule:

- Take the letter from the actuaries about that person's or group's own plan, with that date.
- If more than one fits, take the one with the latest date. Do not compare their contents.
- If none fits, record `not_found`.

### Is a letter usable?

Decide from how its table is built, never from how close our sum is. A letter is usable if all of these are true:

- It gives a 75-year effect for each change alone, measured against the law at that time.
- It gives one total for all of them together that allows for overlap.
- Both are in percent of taxed pay, for both funds combined.

If not, record the first reason that applies, and no numbers:

| Reason | Meaning |
|---|---|
| `not_found` | The letter could not be found or opened |
| `other_unit` | Not in percent of taxed pay for both funds |
| `no_total` | No combined effect, or the letter itself says its total is only the sum and leaves out overlap |
| `not_alone` | Some changes in the plan have no effect of their own |
| `stacked` | Each change is measured on top of the ones before it, so the lines always add up |
| `one_change` | The plan has only one change, so there is nothing to add |
| `zero_total` | The combined effect is exactly 0.00, so a percent cannot be worked out |

- **If a letter does not mention overlap,** it is usable as long as it presents the total as the effect of the whole plan. Do not compare the total with the lines to decide.
- **If a letter has several plans,** leave out any plan with only one change or a total of exactly 0.00, and say so in `SOURCES.md`. The reasons above apply only if no plan is left.
- **If a letter fits none of these rules,** or a true copy still fails the script's checks, stop before running the test. Change nothing, and report it to Mark.
- **No replacements.** An unusable letter is dropped, and the reason goes in the results.
- **At least four letters must be usable, with at least two of the three mixed plans.** Otherwise the test does not count as a pass. The script says "NOT ENOUGH LETTERS," and we stop.
- **A link that does not open is not a reason to drop a letter.** Try it in Mark's Chrome first.

### What gets graded

- **The rules do not change.** Pass is a miss of 10 percent or less of the actuaries' combined effect, on every letter. Close is 20 percent or less. Anything worse fails. Exactly 10 or 20 counts as inside.
- **The worst letter decides.** One fail means the test fails, even if there are too few usable letters.
- **Every change in the letter counts,** including kinds the page does not offer and two from the same group. The letter's total includes them, so our sum must too.
- **A letter with both a tax rate and a cap change still counts,** and the script marks it. Leaving it out would make the test easier.
- **If a letter has more than one full plan,** each plan that has a total is graded. If it shows one plan under two sets of projections, use the first.
- **Rounding gets no extra room.** We use the numbers as printed.
- **A combined run-out year is copied if printed,** but not graded.

### The files

Two files in `data/raw/ssa/letters/`. Use no commas inside a cell. Write a semicolon instead. Every column needs something, so use `-` where nothing applies.

**`letters.csv`**, six rows, one for each letter. First line, exactly:

`letter,date,trustees_report,url,retrieved,usable,reason`

| Column | What goes in it |
|---|---|
| `letter` | The name in our files, from the list above |
| `date` | The date on the letter, like `2016-10-20` |
| `trustees_report` | The year of the Trustees report it uses, like `2016` |
| `url` | The full link. For the three newer ones, exactly as listed |
| `retrieved` | The date it was read, like `2026-12-30` |
| `usable` | `yes` or `no` |
| `reason` | `-` if usable, or one reason from the table above |

For `not_found`, put `-` for the date, report, and link, and the date of the search in `retrieved`.

**`effects.csv`**, one row for each line of the letter's table, for usable letters only. First line, exactly:

`letter,plan,kind,group,label,effect_75,runs_out,page`

| Column | What goes in it |
|---|---|
| `letter` | The name in our files |
| `plan` | `1`, or `1`, `2`, and so on if a letter has more than one plan |
| `kind` | `provision` for a change alone, `interaction` if the letter prints a line for overlap, `total` for the combined effect |
| `group` | For a provision: `rate`, `cap`, `age`, `formula`, `raise`, or `other`. For the rest: `-` |
| `label` | A few words on the change, with the letter's own number for it. No two the same in one plan |
| `effect_75` | The change in the 75-year balance, as printed, up to two decimals. Plus means it helps the funds. For a change printed as negligible, write `negligible`, which counts as zero |
| `runs_out` | On the total row: the combined run-out year, `never`, or `not_given`. On other rows: `-` |
| `page` | The page of the PDF |

Made-up example:

```
letter,plan,kind,group,label,effect_75,runs_out,page
johnson-2016,1,provision,age,1. Higher age,1.00,-,12
johnson-2016,1,provision,raise,2. Smaller raises,0.50,-,12
johnson-2016,1,interaction,-,Interaction,-0.10,-,12
johnson-2016,1,total,-,Total,1.40,2050,12
```

- **Groups:** `rate` is the payroll tax rate on pay already taxed. `cap` is any tax on wages above today's cap. `age` is the full or early retirement age. `formula` is the basic benefit formula, or the same percent change for everyone. `raise` is the yearly cost-of-living raise. Everything else is `other`. Groups do not affect the grade.
- **One line of the letter's table is one provision,** even if it covers several small changes. Leave out subtotals.
- **The interaction line is only a check on copying.** Our sum does not use it. If the copy is right and the lines still do not add up, leave that row out and say so in `SOURCES.md`.
- **Do not work out our sum or the miss while copying.** The script does that once, after both files are complete.

The script checks both files before it shows any result: the six names, dates, links, groups, numbers, totals, and whether the lines plus the interaction add to the total. If a check fails, compare the copy with the letter. Do not change the script's rules.

### What is not blind

- **Pages 8 and 9 of the Moore letter** were seen while planning. They describe its table but give no values.
- **The actuaries say sums are often larger than the combined effect.** We read that on their [explanation page](https://www.ssa.gov/OACT/solvency/provisions/interaction.html) before writing this.
- **The 14 changes on our page** are known, including their 75-year effects. The rough pair sizes above come from them.
- **These letters are public, and Claude wrote this section.** Its training may include text about these plans. It used no remembered result to choose the list or the rules, but it cannot rule out some influence.
- **Not opened:** the rest of the Moore letter, the other five letters, and the actuaries' list of letters. No summary of their results was read for this work.

**Added December 29, 2026, still before any letter was opened.** While choosing benefit changes for Part 5, Claude read the actuaries' lists of [benefit changes](https://www.ssa.gov/OACT/solvency/provisions/benefitlevel_summary.html) and [yearly raise changes](https://www.ssa.gov/OACT/solvency/provisions/cola_summary.html). They name the plans that use each change, including the Ribble, Johnson, and Bipartisan Policy Center plans, next to what each change would do alone today. They give no plan totals and nothing on overlap. We did not add them up. The letter list and rules did not change.

### What test 3 cannot show

- The letters use older projections, so they test adding, not our totals.
- It does not test the yearly effects or the run-out year for a combination.
- It does not test any single pair.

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
| Actuaries' letters, about six PDFs | [SSA proposals](https://www.ssa.gov/OACT/solvency/index.html) | Test 3 only | Numbers to be saved in `data/raw/ssa/letters` after the adding math is committed |

The retirement fund's yearly dollars (table IV.A1) are on a web page and can be copied by hand with a source link.

## Not confirmed, or not opened

- **Bot check, stopped there:** the Congressional Research Service report "Social Security: What Would Happen If the Trust Funds Ran Out?" It covers how the spending law would apply. **Mark can open** [congress.gov/crs-product/RL33514](https://www.congress.gov/crs-product/RL33514) in Chrome and look for the part on the Antideficiency Act. CBO already covers the main point, so this does not hold anything up.
- **Not opened when the fund math was committed:** the CBO workbook, and 13 of the 14 yearly tables. The 13 were left closed on purpose, for test 2.
- **Partly read:** CBO's options 17, 18, and 49 are long. We read the parts used here, not the last alternatives on each page.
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

## Step 1, as built (replaced by the page in Part 5)

The page is `site/social-security.html`. `data/build_social_security_page.py` makes its numbers from the saved tables. `tests/social-security-page.test.js` checks the yearly tables, run-out years, and 75-year effects against the raw files.

- **About 30 facts have no raw file:** the Trustees' dates, range, and shares of benefits, and every CBO number. They were read at the original pages and typed into the build script. The tests only check that the page shows what the script holds. On December 29, 2026, a second session compared each one with its original page, and all matched.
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

# Part 5: the retirement fund alone, with bigger changes

**Written and committed December 29, 2026, before any test below was run.** Do not change the math or the rules afterward.

## What Mark asked for

> "it's too complicated to include all the scenarios for combining disability with the old age benefits. Let's condense that by removing the idea of combining them. We also need bigger changes because too many of the options don't actually change the date like increasing the witholding by .1% per year. We need bigger changes combined with cap changes."

How we read it. Mark can still correct this:

1. **Retirement fund only.** One date, 2032. No 2034 date. Disability gets one sentence.
2. **Bigger changes.** The tax rate goes up 1, 2, 3, or 4 points in 2027.
3. **A rate change and a cap change can be picked together,** if the math for the pair passes its test.

**The cost of this design:** the actuaries publish these changes for both funds together. So every retirement fund date except today's is our estimate, and the page must say so. For benefit changes, we found no official retirement-only date to test against, except CBO's "no change" for the slower price index.

## The choices

At most one from each of three groups. Everything starts from official yearly tables.

| Group | Choice | Built from |
|---|---|---|
| **Tax rate** | Up 1, 2, 3, or 4 points in 2027 | E1.1, scaled |
| **Cap** | Cover 90 percent of pay by 2036, with added benefits | E3.1 |
| | Tax pay above $250,000 | E2.5, not saved yet |
| | Remove it, without added benefits | E2.1 |
| **Benefits** | Each yearly raise 1 point smaller | A1 |
| | 5 percent higher for everyone from 2027 | B7.5 |
| **Benefits, left out unless Mark adds them** | 10 percent lower for everyone from 2027 | B7.5, turned around and doubled |
| | Full retirement age to 69, then up slowly | C1.4 |

- **One benefit choice at a time.** That removes the worst overlap we found, which is two or three benefit cuts together.
- **Why these.** The fund runs out in about five years, so only changes that reach people already getting benefits can do much by then. On the actuaries' lists of benefit and yearly raise changes, the large cuts apply only to people newly eligible. The two that reach current retirees soon are the smaller yearly raises (A1), and A9, which gives no raise above an income limit and is hard to explain.
- **"10 percent lower for everyone" is not on the official lists we read.** We made it from the official 5 percent increase. No official number tests it, and it goes past the size of the official table. The reason to trust it is simple: 10 percent of the same benefits is twice 5 percent. Mark decides.
- **The retirement age change is out because we can't defend its split.** We don't know how much cost would move to disability. It also may not move the date by itself. It would matter more when other changes keep the fund going for decades. Mark decides.
- **Left out:** the 0.1-point rate steps, the slower price index, the index for older people, and formula changes for new retirees.
- **Removing the cap with added benefits (E2.2)** also works in the math. The page can show it instead of E2.1, or beside it.

## The math

The code is [engine/retirement-fund.js](../engine/retirement-fund.js). It uses `runFund` from piece 1, unchanged.

### Today's law

- **Rates:** the retirement fund's own income and cost rates, from table IV.B1. Already saved.
- **Start:** the fund at the end of 2025, from table IV.A1. The web page shows 2,338.3 billion. It has to be saved first.
- **Interest:** the same factors as before. We use them as if both funds earn the same rate. The retirement fund holds nearly all the money, so its own rate should be close.
- **We give a year, not a quarter.** The Trustees say October to December 2032.

### Share of benefits payable

Take the tax on benefits off both the money in and the money out, then divide. If benefits are cut, the tax on them falls too.

- The tax on benefits is the income rate less 10.6, plus the change's own effect on it.
- **Not blind.** Dividing money in by money out gives 64 percent in 2100, and the Trustees say 62. We saw that before choosing this method.

### Splitting each change between the two funds

| Part of a change | Retirement fund's share | Low | High | Why, and how wrong it could be |
|---|---|---|---|---|
| **Rate and cap income** | 10.6 / 12.4, or 85.5 percent | same | same | This is the split in today's law. It matches section 3: 1,166.5 of the 1,364.6 billion in 2026. The 10.6 still needs its own source link. The official text for E1.10 uses it. It is wrong only if a law split the money another way |
| **Benefits that change for everyone:** A1, B7.5, and benefits that follow pay | The fund's share of that year's cost, about 90 percent | 85.5 | 100 | A 5 percent change is 5 percent in both funds. For A1 the true share is likely a little higher, because smaller raises add up most for the oldest people |
| **Retirement age:** C1.4 | 100 percent | 100 | 120 | People would stay on disability benefits longer. That adds cost there and saves more here than the total shows. The 120 is our guess, with no source |

- **The low and high shares are run too,** so a wrong share turns into a difference in years.
- **The income tax on benefits follows the same share** as the benefits.

### Bigger tax rates

For each year, take E1.1's effect on income and on cost, divide by its 4.6 points, and multiply by the points picked.

**Is straight scaling fair?** We think so:

- E1.1 brings in 4.34 for 4.6 points, so 5.7 percent is lost because pay falls.
- A smaller increase should lose a slightly smaller share, because less of each dollar is taxed. We estimate about 1 percent more income than straight scaling gives, for a 1 point increase. So our dates may be a little early.
- E1.1 shows less in 2027 (4.17) than later. Our rates also start in 2027, so that carries over correctly. For rates that rise later in steps, it does not matter.
- All four choices are inside the official 4.6 points. We do not scale beyond it.

### A rate change with a cap change

For each year:

> extra income = the rate change's income alone x the cap change's income alone / 12.4

- **Why:** the cap's income divided by 12.4 is the newly taxed pay, as a share of pay taxed today. The higher rate should bring in as much on each of those dollars as on today's.
- **Lower pay is counted.** Both official numbers already allow for it.
- **It may run a little high.** When a person above the cap is paid less, today's taxed pay does not fall. Without a cap it does. We estimate the total added rate income could be up to about 2 percent too high.
- **With added benefits, it runs slightly high too,** because a small part of the cap's income is tax on benefits.
- **Cost:** just added. The rate change barely affects benefits.
- **It is switched off in the code** until its test passes. `combineChanges` still refuses the pair.

### Benefit changes with the others

Just added, year by year. The overlap should be small: a benefit cut would also apply to benefits added by a cap change, so our result would be slightly too pessimistic there.

## What the page can show

- The year the retirement fund runs out, labeled "our estimate."
- The share of benefits the money coming in would cover then.
- The gap in 2100, for the retirement fund alone.
- **Not the 75-year share for combinations.** Those numbers are for both funds together.

## Tests, and pass rules set before any run

Run with `node tests/compare-retirement.js 1`, up to `5`. Each is run once and recorded.

| Test | Compare with | Pass | Blind? |
|---|---|---|---|
| **R1. Today's law** | Table IV.A1 for 2026 to 2031, the 2032 date, and the shares payable, 78 percent in 2032 and 62 in 2100 | Every year end within 1 percent of that year's cost, 2032 exactly, and both shares within 1 point | **No.** All of it was seen |
| **R2. Scaled rates** | E1.4, E1.10, E1.8, and E1.9, both funds together | Each year's change in the balance within 0.05 points, or 5 percent if larger, and the same run-out year | **No** for E1.4 and E1.10. **Yes for the yearly tables** of E1.8 and E1.9, though an earlier session saw the list page they are on |
| **R3. Rate with cap** | Official estimates that show a rate change alone, a cap change alone, and just those two together | Total within 5 percent, and the extra within 25 percent, or 0.03 if larger, on every one | **Yes** |
| **R4. CBO's dates** | Removing the cap: 6 years later, or 5 with added benefits. Slower price index: no change | Not graded. More than 2 years apart means stop and show Mark | **No** |
| **R5. The split** | Nothing. It compares our own low and high dates | Each single choice moves by 1 year at most. If not, leave that choice out | Not a comparison |

- **R1** has only pass or miss.
- **R2, close:** the yearly numbers pass but a run-out year is one year off. **R3, close:** the total is within 10 percent. Anything worse fails. Close or fail means stop.
- **R2 needs at least one blind table.** If E1.8 and E1.9 both turn out to change more than the rate, the result is "NO BLIND TEST," and we stop.
- **R2 tests scaling, not the split.** It uses both funds because the official tables do.
- **R3 looks at the extra by itself** because straight adding can pass a loose test. With 1 more point, the extra is only about 6 percent of the total.
- **R3 grades only caps without added benefits.** With them, the cap's printed effect hides how much new pay is taxed. Others are listed but not graded.
- **If no official pair can be found,** R3 says "NOT TESTED" and the pair stays off. Mark decides what to do then.
- **R4 cannot prove or disprove our math.** CBO uses its own projections. It gives removing the cap 3.0 percent of taxed pay, and the actuaries give 2.55. Its yearly gap also grows faster: over 600 billion in 2036 for both funds, against about 460 by the Trustees' numbers. So the two could be more than 2 years apart even if our math is right. We stop and look anyway.
- **R3 uses 75-year effects,** because letters print those, while the page's math works year by year. For changes that start at once and stay level, the two agree closely. If both changes rise over time, the 75-year version comes out a little low.
- **R2 grades a rate schedule even if it goes above 4.6 points.** The page never does.
- **R5 also shows each benefit choice** with the rate up 4 points, and with the cap removed. The split can matter more when the fund lasts longer. This part is reported, not graded.
- **For combinations on the page:** if the low and high dates are more than 1 year apart, show both years, not one.

### Does test 3 still cover what the page needs?

Only part of it. It stays as written, with the same letters and rules, and still has to pass before any changes are combined.

- **It covers** adding tax changes and benefit changes together.
- **It does not cover** the retirement fund's date, the split, the scaled rates, or the extra for a rate and cap pair. R1 to R5 do that, as far as official numbers allow.
- **One side effect:** a letter with both a rate and a cap change is still graded by straight adding, without the extra. It could fail for a reason the new math fixes. We are not changing the rule. If that happens, record the fail and stop for Mark.

### What has to pass

| To show | Needs |
|---|---|
| A cap or benefit change alone | R1 and R5 |
| A rate change alone | R1, R2, and R5 |
| A benefit change with a rate or cap change | All of those, and test 3 |
| A rate change with a cap change | All of those, and R3 |

**Not tested by anything:** the retirement fund's date for a combination.

## Results: not all passed

Each test was run once on December 29, 2026, with the math and rules from commit `855ed4f` and the files from `9e1ebc3`. Every file passed its checks. Nothing was adjusted afterward.

| Test | Result | Worst miss |
|---|---|---|
| **R1. Today's law** | **Pass** | 0.62 percent of the year's cost, in 2031. The limit was 1 |
| **R2. Scaled rates** | **Close** | E1.9 runs out in 2034 in our math, and 2035 officially |
| **R3. Rate with cap** | **Pass, on one pair** | Total off by 0.9 percent. Extra 0.05, against 0.06 |
| **R4. CBO's dates** | **Stop for Mark** | Removing the cap adds 12 years in our math, and 6 in CBO's |
| **R5. The split** | Every choice we planned to offer is inside 1 year | "10 percent lower for everyone" moves 2 years, so it is out |
| **Test 3. Adding changes** | **Pass** | 7.0 percent, on the Ribble letter. See Part 3 |

### R1: pass

| Year | Our fund at year end (billions) | Trustees | Miss, percent of the year's cost |
|---|---|---|---|
| 2026 | 2,096.3 | 2,094.9 | 0.09 |
| 2027 | 1,804.4 | 1,801.3 | 0.19 |
| 2028 | 1,492.5 | 1,486.8 | 0.33 |
| 2029 | 1,151.4 | 1,142.8 | 0.48 |
| 2030 | 778.7 | 767.2 | 0.61 |
| 2031 | 373.1 | 360.7 | 0.62 |

- **Runs out in:** 2032 in both.
- **Share payable:** 77.7 percent against 78 in 2032, and 61.8 against 62 in 2100.
- **We run a little high every year.** Our interest is 1.6 to 2.8 billion a year more than the Trustees'. For both funds together, we ran low.

### R2: close

| Change | Yearly table blind? | Our run-out year | Official | Worst year | Our change in balance | Official | Grade |
|---|---|---|---|---|---|---|---|
| E1.4 | no | 2034 | 2034 | 2051 | 1.98 | 1.93 | pass |
| E1.10 | no | 2035 | 2035 | 2072 | 1.01 | 1.02 | pass |
| E1.8 | yes | 2035 | 2035 | 2063 | 0.60 | 0.61 | pass |
| E1.9 | yes | 2034 | 2035 | 2052 | 2.28 | 2.22 | **close** |

- **The scaled yearly effects passed on all four.** Only one date missed, by one year.
- **What we found when we looked afterward,** changing nothing: the scaling does not cause this miss. The official yearly effects for E1.9, run through our fund math, also give 2034. The official table shows the fund at 0 percent of a year's cost in January 2035, so it only just gets there. Ours falls 16 billion short at the end of 2034, out of 2,493 billion in cost. We already knew that our math for both funds runs about 14 billion low by 2033 (test 1).
- **What it means:** when a fund ends a year close to zero, our date can be a year off.

### R3: pass, but on one pair

| Pair | Rate alone | Cap alone | Our extra | Theirs | Our total | Theirs |
|---|---|---|---|---|---|---|
| Option 4 in the actuaries' [January 13, 2010 memo](https://www.ssa.gov/OACT/solvency/NRCNAPA_20100113.pdf), page 6 | 0.83 | 0.69 | 0.05 | 0.06 | 1.57 | 1.58 |

- **The 1.58 is not printed as a sum.** It is the cap change alone (0.69) plus the actuaries' printed "incremental effect" of the rate change with only the cap change in place (0.89).
- **The whole test rests on this one pair,** from 2010. Its rate rises in steps over many years. We said before the run that the 75-year version comes out a little low in that case, and it did.
- **The extra is small here,** and rounding could move theirs by about 0.01 or more. Straight adding gives 1.52. It would have graded "close," not a pass, because it leaves out all of the 0.06.
- **It does not test our largest choices.** With 4 more points and no cap, the extra is many times larger.

### R4: more than 2 years apart, so we stop

| Change | Years added, our math | CBO |
|---|---|---|
| Remove the cap, without added benefits | 12 (2032 to 2044) | 6 |
| Remove the cap, with added benefits | 11 (2032 to 2043) | 5 |
| Slower price index | 1 (2032 to 2033) | 0 |

**What we found when we looked afterward,** changing nothing:

- **CBO's different projections likely explain a good part of the cap gap.** The actuaries and CBO disagree in the same way on both funds together, where we use no math of our own. Without added benefits, the actuaries' official date moves from 2034 to 2058, or 24 years. CBO's moves from 2033 to 2049, or 16. We have not proved that this explains all of our gap.
- **The slower price index is a near miss.** Our fund ends 2032 with 20 billion left, under 1 percent of the year's cost. Our math runs about 12 billion high by 2031, so the date could easily be 2032.
- **For readers, this matters.** CBO and our math would give very different dates for the same change. The page would have to show both.

### R5: the split

| Change alone | Middle | Earliest | Latest |
|---|---|---|---|
| Rate up 1 | 2034 | 2034 | 2034 |
| Rate up 2 | 2039 | 2039 | 2039 |
| Rate up 3 | 2049 | 2049 | 2049 |
| Rate up 4 | 2068 | 2068 | 2068 |
| Cap: 90 percent of pay | 2033 | 2033 | 2033 |
| Cap: tax pay above $250,000 | 2043 | 2043 | 2043 |
| Cap: remove | 2044 | 2044 | 2044 |
| Cap: remove, with added benefits | 2043 | 2043 | 2043 |
| Raises 1 point smaller | 2033 | 2033 | 2033 |
| Benefits 5 percent higher | 2031 | 2031 | 2031 |
| Benefits 10 percent lower (left out) | 2037 | 2036 | 2038 |
| Full retirement age to 69 (left out) | 2032 | 2032 | 2033 |

With other changes, the split matters more:

| Benefit choice | With rate up 4 | With the cap removed |
|---|---|---|
| Raises 1 point smaller | never | 2080 (2077 to 2087) |
| Benefits 5 percent higher | 2052 (2051 to 2053) | 2038 (2037 to 2038) |
| Benefits 10 percent lower (left out) | never | 2076 (2074 to 2080) |
| Full retirement age to 69 (left out) | never | 2058 (2058 to 2066) |

"Never" means not through 2100. **These dates are not for the page yet.** They come from math that has not cleared all its tests. The range covers only the split between the funds, not how uncertain the projections are.

## Mark's decision after seeing the results

**Made December 29, 2026, after the results above were known.** Mark's words: "Build it with clear notes."

- **R2 stays graded "close," and that is accepted.** The page says our dates can be off by a year or more.
- **R4 stays past its stop line, and that is accepted.** The page shows CBO's date beside ours where CBO has one for the same change.
- **R3 passed on one pair, and that is accepted.** When a rate change and a cap change are both picked, the page says the mix was checked against only one official example.
- **No grade, rule, number, or math changed.** The page switches the rate and cap pair on. The code still has it off unless asked.

## The new page, as built

Built December 29, 2026, and made public after Mark's yes that day. It was checked in a browser at phone and desktop width and by keyboard. Still to do: a real phone, a screen reader, and the "Copy link" button.

- **Three groups, one choice in each, any mix:** tax rate (4 choices), cap (3), and benefits (2). That makes 60 mixes, counting no change. A test checks the words for every one.
- **"Your plan so far"** sits under the result since December 30, 2026, with "Copy link" and "Start over." "Start over" clears the whole plan, not only this page.
- **The result box** shows our estimate, how far it is from 2032, and "Our dates can be off by a year or more."
- **CBO's date shows in two cases only:** today's law, and removing the cap by itself.
- **When the split between the funds moves the date by more than a year,** the page shows both years, such as "between 2077 and 2087." The share of benefits covered uses the middle year.
- **When a mix lasts past the data,** it says "through 2100" and that we can't say what comes after.
- **"Raise the cap partway" is E3.1,** which covers 90 percent of pay. Mark found "90% of pay" unclear, so the choice now explains it. The 82 percent under the cap is for 2022, from CBO's [2024 option](https://www.cbo.gov/budget-options/60955).
- **"Remove the cap" is the version without added benefits** (E2.1). Each cap choice says whether the newly taxed pay earns benefits.
- **Links** look like `#rate=2&cap=E2.1&benefits=A1`. Old links to E2.1, E3.1, A1, and B7.5 still open. Old links to choices that are gone show today's law and say so.
- **Dropped to keep it short:** the combined-fund dates, the 75-year gap for each change, the fund level chart, and CBO's list of changes.
- **The page's numbers** come from `data/build_social_security_page.py`. The dates are worked out in the browser.

## Files needed

All go in `data/raw/ssa/retirement/`. No commas inside a cell. Use `-` where nothing applies.

### Inputs, safe to open now

**1. `iv-a1-2026-intermediate.csv`,** from [table IV.A1](https://www.ssa.gov/OACT/TR/2026/IV_A_SRest.html), the retirement fund (OASI) by calendar year. Best estimate only. 2025 (actual) to 2031, seven rows. Billions, as printed, without commas. First line, exactly:

`year,payroll_tax,tax_on_benefits,interest,total_income,total_cost,reserves_end_of_year`

**2. The yearly table for E2.5,** as `run<NNN>.csv`, in the same format as the 14 tables for test 2.

**3. `input-runs.csv`,** one row for E2.5. First line, exactly:

`code,run,runs_out,effect_75,url,retrieved,usable,reason`

`run` is three digits. `runs_out` is the year, or `N/A` as printed. `effect_75` is the change in the 75-year balance. Use `yes` and `-` for the last two columns.

Also save E2.5's official description in `descriptions.csv`, with the same columns as the one in `provisions/`. We need to know if it adds benefits.

Also needed: a link to an official page that gives the 10.6 and 1.8 percent split for 2027 and later. Put it in `SOURCES.md`.

### Test tables, open only after this commit

**4. The yearly tables for E1.8 and E1.9,** as `run<NNN>.csv`, in the same format.

**5. `test-runs.csv`,** two rows, E1.8 and E1.9, with the same columns as `input-runs.csv`. If the official description changes anything besides the payroll tax rate on pay already taxed, put `no` and `not_only_rate`, put `-` for `runs_out` and `effect_75`, and do not save its yearly table. Add both descriptions to `descriptions.csv`.

**6. `rate-steps.csv`,** the points added to the 12.4 percent rate, from the official descriptions. First line, exactly:

`code,first_year,last_year,points_first,points_last`

Each row is a straight line between two years. The last row for each code must reach 2100. Years not listed are zero. These four rows are for the two we already have:

```
E1.4,2032,2051,0.1,2.0
E1.4,2052,2100,2.0,2.0
E1.10,2028,2037,0.1,1.0
E1.10,2038,2100,1.0,1.0
```

Add rows for E1.8 and E1.9 if they are usable.

**7. `pairs.csv`,** for R3. First line, exactly:

`pair,date,trustees_report,url,retrieved,page,rate_points,rate_alone,cap_alone,cap_credit,together,overlap`

| Column | What goes in it |
|---|---|
| `pair` | A short name, no two the same |
| `date`, `trustees_report`, `url`, `retrieved`, `page` | As in `letters.csv`. Use page 1 for a web page |
| `rate_points` | The points added to the rate, once fully in place |
| `rate_alone`, `cap_alone` | The 75-year effect of each alone, as printed |
| `cap_credit` | `none` if the newly taxed pay adds no benefits, `some` if it does |
| `together` | The effect of just those two together, if printed. If not, `-` |
| `overlap` | The overlap between just those two, if that is what is printed. If not, `-` |

**How to find pairs, so nobody can pick favorites:**

- Look first at the actuaries' [payroll tax changes](https://www.ssa.gov/OACT/solvency/provisions/payrolltax_summary.html) and their [explanation of overlap](https://www.ssa.gov/OACT/solvency/provisions/interaction.html). Then look at their [letters](https://www.ssa.gov/OACT/solvency/index.html), newest to oldest, back to 2010.
- **A pair is usable if** the rate change and the cap change are each measured alone against the law at that time, the cap change is measured at 12.4 percent, and the two together, or their overlap, is shown with nothing else mixed in.
- **An overlap number for a whole plan does not count.**
- Save every usable pair until there are five, then stop. Decide from how the table is built, never from the numbers.
- If none is usable, save only the first line, and list in `SOURCES.md` what was checked.
- If a pair comes from one of test 3's six letters, save that letter's test 3 numbers at the same time.

## What was seen before this was written

- Everything in Parts 1 to 3, including CBO's dates and the Trustees' retirement fund table.
- A few yearly rows of the saved tables for E1.1, E2.1, E2.2, E3.1, A1, A3, B7.5, and C1.4. They are inputs here.
- The actuaries' lists of benefit changes and yearly raise changes.
- **Not opened by the session that wrote this:** the lists of payroll tax and retirement age changes, the yearly tables for E1.8, E1.9, and E2.5, and all letters. The saved tables for E1.4 and E1.10 were not looked at while writing this, but their run-out years are on our page.
