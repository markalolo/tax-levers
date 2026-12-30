# Social Security payroll rate lever

**Newer decision, December 29, 2026:** at Mark's request, the slider now goes to 4 points, not 2. The math on this page does not change. CBO's tests cover 1 and 2 points only. See [combining.md](combining.md), "The Social Security cap, and a rate up to 4 points higher."

**Where this stands:** the model is now within 2.4 percent of CBO on all four rows, but we reached that on a second try, after seeing CBO's answers. The first try's grade is **close**, and that is the fair one.

- **First try, version C:** 3.6 to 7.1 percent above CBO on the 10-year totals. Mark reviewed it and kept it.
- **Second try, version D:** adds two self-employment rules from the tax code. 2.4 to 5.8 percent above CBO. One of four rows still misses the 5 percent mark. Mark reviewed it and chose to add version E's shift.
- **Now, version E:** D plus a shift toward untaxed health benefits, at the middle of a published range. 0.7 percent below to 2.4 percent above CBO. Mark reviewed it and kept it.
- **Starting amount:** checked again and left as is. The 2016 gap was mostly about 2016. The 2020 edition's extra miss traces to CBO's own projections. See the last section.

## Written before any comparison with CBO

CBO's tables were read and copied first. No result of ours has been compared with them, and no ratio between them and any projection has been worked out.

### What CBO and JCT say

- The staff of the Joint Committee on Taxation (JCT) made these estimates. The increase is split evenly between employers and employees. Self-employed people pay all of it. Benefits do not change.
- Total pay is assumed to stay the same. When employers owe more payroll tax, wages and benefits fall by that amount. That lowers income tax and payroll tax. CBO calls this the offset.
- Only the employers' half has an offset (JCT, [JCX-89-16](https://www.jct.gov/publications/2016/jcx-89-16/), November 2016, page 4).
- JCT ran this exact change for 2016: 64.7 billion before the offset and 55.4 after. The offset was 14.3 percent (page 13). That was before the 2017 tax law. JCT had long used a flat 10 percent (page 4).

### Method

1. **Before the offset:** projected Social Security payroll tax, divided by 12.4, times the points added.
2. **Wage cut:** JCT's formula (page 8). Wages fall by E / (1 + 0.0765 + 0.17 + E). E is the employers' increase, half the total. 0.0765 is the employers' rate now. 0.17 is untaxed benefits for each dollar of wages (JCT, page 13).
3. **Who it applies to:** 94.8 percent of the taxed earnings. The other 5.2 percent is self-employment: 44.2 of 850.6 billion in 2017 ([CBO](https://www.cbo.gov/budget-options/54805)).
4. **What the wage cut costs:** Social Security tax at the new rate, Medicare tax at 2.9 percent, and income tax at CBO's projected marginal rate on labor income for that year.
5. **Timing:** a January start gives 9 of 12 months in the first fiscal year and full years after that.

Three versions will be run:

- **A.** No offset. This shows what the offset is worth.
- **B.** A flat 14.3 percent offset.
- **C.** The formula above. **This is the one being tested.**

**Range for C:** the high end uses JCT's older flat 10 percent offset. The low end adds a response of 0.15 to C, the same value the income tax lever uses at the end of its range for the bottom three brackets.

### Projections for each test

Each edition runs on the projections CBO says it used: September 2020 for the 2020 edition, April 2018 for the 2018 edition. If CBO did not publish Social Security separately for one, that edition is not used. We will not estimate a share.

### Pass rule

The 1 point and 2 point rows are nearly the same test, so this is two tests, one for each edition.

- **Pass:** C is within 5 percent of CBO on all four 10-year totals, closer than A on all four, and CBO is inside C's range on all four.
- **Close:** C is within 10 percent on all four but misses another part. Find the reason and discuss.
- **Fail:** C is more than 10 percent off on any row. Stop and discuss.

Other levers use 15 percent. That is too loose here, because leaving the offset out entirely could still pass. Nothing will be adjusted after the run.

### Expected before running

- C may run a little high. JCT also counts pay shifting toward untaxed benefits, which C leaves out.
- The first year may run high, because some tax is paid after the year it is owed.
- The 2020 edition may miss more in the early years. Its projections include the pandemic, when tax receipts and earnings may not have moved together.
- CBO's marginal rate covers all workers, including those above the earnings cap. C also takes Social Security tax off every worker's wage cut, though people above the cap would lose none.

### Limits

- No current estimate exists to test against. CBO's December 2026 edition does not include raising the existing rate.
- CBO's new payroll tax option (62995) is context only. Employees pay all of it, so it cannot test the offset, and it has no earnings cap.
- In CBO's 2018 table, the 1 point row prints 74.8 for 2026. The years then add to 710.4, not the printed 715.5. CBO's PDF has the same number. We keep it as printed and test on the printed total.

## Details settled before the run

The data and code were committed together with this section, before any comparison. These choices were made after opening CBO's projection files.

- Both older projections list Social Security separately, so both editions are tested. CBO's files are in `data/raw/cbo`, and `data/build_payroll.py` turns them into `data/payroll-baselines.json`.
- Social Security tax is by fiscal year and CBO's marginal rates are by calendar year. Each fiscal year uses the rate for the same-numbered calendar year.
- The flat offsets (14.3 and 10 percent) come off the whole increase, because JCT's 14.3 percent is measured that way.
- For the low end, the share of an extra dollar that workers keep falls by the full points added. The 0.15 response applies to all taxed earnings, and the income lost is taxed as in step 4.
- The September 2020 projection has Social Security tax falling from 965.4 billion in 2020 to 898.3 in 2021. We use it as published.
- The unit tests check the wage formula against JCT's own worked example for a $10,000 worker.

## Results: close, not a pass

Run once, after the data and code were committed (`fd83a28`). Nothing was adjusted. To repeat it: `node tests/compare-payroll.js`.

10-year totals in billions, with the miss against CBO:

| Test | CBO | A. No offset | B. Flat 14.3% | **C. Formula (tested)** | Range for C |
|---|---|---|---|---|---|
| 2020 edition, 1 point | 711.9 | 877.1 (+23.2%) | 751.7 (+5.6%) | **755.4 (+6.1%)** | 686.9 to 789.4 |
| 2020 edition, 2 points | 1,406.0 | 1,754.2 (+24.8%) | 1,503.4 (+6.9%) | **1,505.2 (+7.1%)** | 1,363.3 to 1,578.8 |
| 2018 edition, 1 point | 715.5 | 860.0 (+20.2%) | 737.0 (+3.0%) | **741.0 (+3.6%)** | 674.2 to 774.0 |
| 2018 edition, 2 points | 1,422.1 | 1,720.0 (+20.9%) | 1,474.0 (+3.6%) | **1,476.4 (+3.8%)** | 1,338.1 to 1,548.0 |

- **Within 5 percent on all four: no.** Both 2018 rows are. Both 2020 rows are not.
- **Closer than A on all four: yes.**
- **CBO inside the range on all four: yes.**
- **Within 10 percent on all four: yes.** By the rule above, the result is **close**.

C by year, against CBO:

| Test | Yr 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| 2020, 1 point | +5.1% | +2.5% | +5.3% | +5.5% | +5.6% | +6.0% | +7.2% | +7.4% | +7.4% | +7.6% |
| 2020, 2 points | +5.9% | +3.4% | +6.2% | +6.4% | +6.5% | +6.9% | +8.2% | +8.4% | +8.5% | +8.6% |
| 2018, 1 point | +5.5% | +3.1% | +3.2% | +3.2% | +3.3% | +3.2% | +3.1% | +10.2% | +4.1% | +4.3% |
| 2018, 2 points | +5.9% | +3.4% | +3.4% | +3.4% | +3.5% | +3.5% | +3.4% | +3.5% | +4.4% | +4.5% |

The +10.2 percent is the year CBO prints as 74.8, which does not fit its own total.

### What the misses show

- C is high in every row and every year, so it leans one way.
- The miss grows after 2025 in both editions: from 5.6 to 7.2 percent by 2027 in the 2020 edition's 1 point row, and from 3.1 to 4.1 in the 2018 edition's. CBO's income tax rate on labor jumps in 2026, when parts of the 2017 tax law were set to end. That points to the income tax part or its timing for some of the miss.
- C's offset is 13.8 to 14.2 percent. If our starting amounts are right, matching CBO exactly would take 16.8 to 17.3 percent for 2018 and 18.8 to 19.9 percent for 2020. These figures come from CBO's answers, so using them would be tuning.
- The flat 14.3 percent (B) was slightly closer than C on all four.
- We expected the 2020 edition to miss more in its early years. It missed more in its later years instead, so the pandemic explanation is not supported.

### Possible reasons, not proven

- Pay may shift toward untaxed benefits. C leaves this out, and including it would lower C.
- C takes Social Security tax off wage cuts for people above the earnings cap, who would lose none. Fixing this would raise C and widen the miss.
- JCT's starting earnings may differ from Social Security tax divided by 12.4. C's offset is already close to JCT's own 14.3 percent, so this is as likely as the offset.

The published pages do not let us tell these apart.

## Checking the starting amount against JCT's 2016 figure

Mark asked for this after seeing the results. It has no pass rule, and it changes nothing in the engine or in the "close" result. The published figures were read before this section was written. Inputs and sources are in `data/payroll-start-2016.json`. To repeat it: `node tests/check-start-2016.js`.

**Answer: our starting amount is about 2 percent too high for 2016. That is part of the miss, not all of it.** (Later work, in the last section, found this applies to 2016 only.)

For 1 added point in calendar 2016, before the offset, in billions:

| Starting amount | Amount | Against JCT's 64.7 |
|---|---|---|
| **Our step 1, using CBO's definition of the tax** | **66.1** | **+2.1%** |
| 1 percent of Social Security's published taxable earnings | 66.6 | +3.0% |
| Our step 1, with tax federal agencies pay on their own workers | 67.4 | +4.2% |

The first row is the closest match to our method. CBO counts revenue without the federal agencies' share, which was 16.9 billion in fiscal 2016. The first row takes that fiscal year amount off a calendar year total, so it is approximate.

### Where the 2.1 percent comes from

The split below was replaced later. See the last section.

- **About 0.5 points: a piece we leave out.** Self-employed people deduct half of their payroll tax, so a higher rate lowers their income tax. JCT counts a loss of 0.3 billion, and says the deduction is part of the reason, which is why its 65.0 of added Social Security tax becomes 64.7.
- **About 1.6 points: more taxed earnings than JCT has.** Tax collected in a year includes corrections for earlier years. Those were 8.8 billion in fiscal 2016, or 1.0 percent of the tax, and may explain some of this. JCT also used a model of 2016, not final figures.

### What it says about the offset

The Social Security part of our offset is 5.1 percent, and JCT's is 5.2. That part of the formula holds up. The income tax part was not checked, because we have no CBO marginal rate for 2016.

### What it does not settle

- If the same 2.1 percent applied in every year, C would still be about 1.5 to 5 percent high. This is arithmetic, not a new grade.
- One year cannot show that the gap stays at 2.1 percent. The corrections for earlier years change from year to year.
- It does not explain why the 2020 edition misses by more than the 2018 edition, or why the misses grow after 2025.

# Second try

## Written before the second run

**This is not a fresh test.** Mark asked us to get closer after seeing the first results, so these changes were chosen knowing the four CBO answers and how far off we were. A better match here is weaker proof than a first try. We have not run the new versions against CBO, but we made a rough guess at their size: about 1 point for D and 2 to 3 more for E.

A piece goes in the model only if a source sets its size and leaves us nothing to pick.

### Version D is the model: C plus self-employment

Both parts are in the tax code, and no new numbers were chosen:

1. **Smaller base.** Self-employed people are taxed on their earnings minus half the combined rate ([section 1402(a)(12)](https://www.law.cornell.edu/uscode/text/26/1402)). That is 92.35 percent now, and 91.85 percent with 1 more point. This trims both Social Security and Medicare tax.
2. **Income tax deduction.** Half of their payroll tax comes off taxable income ([section 164(f)](https://www.law.cornell.edu/uscode/text/26/164)).

We treat all self-employed earnings as below the earnings cap, which overstates the first part a little. JCT's own 2016 figures are used as unit tests.

### Version E is shown, not used: D plus a shift toward benefits

CBO says its estimates count a shift from taxed pay to untaxed benefits when the rate rises. We leave that out. No one publishes the size JCT uses, so any number we picked would be tuning.

E shows what the shift might be worth, using health insurance only. The response comes from [Gruber and Lettau](https://www.nber.org/papers/w8021): 0.66 to 0.99 percent more employer health spending for each 1 percent drop in its after-tax price. We run both ends and pick neither. Limits: we read only the abstract, the paper is from 2000, it covers firms that already offer insurance, and some of the response is premiums moving between employers and workers.

### Checked against JCT's 2016 table and left out: the earnings cap

People above the cap lose no Social Security tax when their wages fall. We said earlier that fixing this would raise our estimate. JCT's 2016 split does not support the fix:

| Part of the offset, percent | JCT | Ours now | With the cap fix |
|---|---|---|---|
| Social Security | 5.2 | 5.1 | 4.0 |
| Income tax and Medicare | 9.0 | 8.9 | 8.9 |

The fix uses JCT's formula for people above the cap and SSA's count of people at it (19.7 percent of taxed earnings in 2016). It would break a match, so it stays out. The second row uses CBO's 2018 income tax rate under the law before the 2017 tax act (20.6 percent), because we have none for 2016. The income tax part of the offset, which we could not check before, holds up too.

Our starting amount is not scaled down to match JCT's 2016 figure. One year is not enough to go on.

### Rule

The same rule as the first try, applied to D: within 5 percent on all four, closer than A, and CBO inside the range. We will report E beside it. If only E gets within 5 percent, D still does not pass.

We expect D to miss the 5 percent mark on at least the 2020 edition's 2 point row.

## Results of the second run: closer, still not a pass

Run once, after the method and code were committed (`baba9fa`). Nothing was adjusted. Version C came out the same as before.

10-year totals in billions, with the miss against CBO:

| Test | CBO | C. First try | **D. The model** | E. Shift, low end | E. Shift, high end |
|---|---|---|---|---|---|
| 2020 edition, 1 point | 711.9 | 755.4 (+6.1%) | **747.2 (+5.0%)** | 728.5 (+2.3%) | 719.2 (+1.0%) |
| 2020 edition, 2 points | 1,406.0 | 1,505.2 (+7.1%) | **1,488.2 (+5.8%)** | 1,450.0 (+3.1%) | 1,430.6 (+1.8%) |
| 2018 edition, 1 point | 715.5 | 741.0 (+3.6%) | **732.9 (+2.4%)** | 714.9 (-0.1%) | 705.9 (-1.3%) |
| 2018 edition, 2 points | 1,422.1 | 1,476.4 (+3.8%) | **1,459.9 (+2.7%)** | 1,422.9 (+0.1%) | 1,404.1 (-1.3%) |

For D:

- **Within 5 percent on all four: no.** The 2020 edition's 2 point row is 5.8 percent high. Its 1 point row is only just inside, at 4.96.
- **Closer than A on all four: yes.**
- **CBO inside the range on all four: yes.** The narrowest is 678.6 to 781.2 around 711.9.
- By the rule, D is **close**, not a pass.

### What this shows

- The self-employment rules are worth about 1 point, as expected.
- E is within 5 percent on all four at both ends of the published response, so its grade does not depend on which value is picked. CBO is inside its range at both ends too.
- E fits CBO's own description of its estimates, but we knew the answers when we added it. It also covers health insurance only.
- The 2020 edition still runs about 2 to 3 points higher than the 2018 edition in every version. Nothing we tried explains that.
- Our estimates still drift up against CBO after 2025 in both editions.

# Version E becomes the model

## Written before the third run

**This is part of the second try, not a fresh test.** Mark saw the results above, then chose version E at the middle of its range, after a full reading of the study. We already know how it will come out: the second run tested both ends, and the middle must land between them. All four rows will be within 5 percent, and CBO will very likely be inside the range. This run fills in the exact numbers. It does not prove the model.

It also sets aside a rule we wrote for the second try, that a piece goes in only if a source leaves us nothing to pick. Here a source gives the range, and we pick the middle.

### What the study says

[Gruber and Lettau](https://www.nber.org/papers/w8021), November 2000. A government survey of what 48,605 workplaces paid for wages and benefits, 1983 to 1995. Page numbers are the ones printed on the pages.

- **The range is the authors' own conclusion** (page 23). It comes from three versions of their math, which give 0.66, 0.84, and 0.99 (page 42).
- **They do not name a best value.** The middle, 0.825, is our pick.
- **Each value is less certain than the range suggests.** The standard errors work out to about 0.25 to 0.31, so 95 percent ranges run from about 0.2 to 1.6.
- **Their after-tax price is built like ours** (page 13): payroll tax for workers and employers, plus income tax. Theirs also has state income tax. Ours does not, because we have no projection for it.

### Where the study does not fit well

- **It leaves out part of the response.** The range covers only firms that already offer insurance. Counting firms that start or stop offering it, their own example has total spending falling 3.3 to 4.7 percent for a 3.4 percent higher price (page 46). Using that would lower our estimate more. We leave it out, because adding it now would be another choice made knowing the answers.
- **Some of it may be premiums moving between employers and workers.** The authors argue most of it is not, but their data cannot separate the two (pages 23 and 24).
- **It varies by firm size** (page 43): 1.13 at large firms, 0.72 at medium ones, and 0.15 at small ones, which is too uncertain to tell from zero.
- **It is old, and covers full-time jobs only.**
- **It covers health insurance only.** Other untaxed benefits, such as retirement plans, could shift too.

None of this shows what JCT uses. JCT does not publish that.

### Method

1. Start from version D.
2. Work out how much a higher rate lowers the after-tax price of health benefits.
3. Health benefits rise 0.825 percent for each 1 percent drop in that price. Wages fall to pay for it.
4. The lost wages would have been taxed for Social Security, Medicare, and income tax. Take that off.

Health insurance for each dollar of wages comes from the Bureau of Economic Analysis, for the last full year before each projection: 2017, 2019, and 2025 (`data/payroll-benefit-shift.json`). The full response is counted from the first year.

The range works as before: its high end uses the flat 10 percent offset and its low end adds the 0.15 response, both on top of E. It does not include the uncertainty in 0.825.

### Rule

The same three checks as before. If E meets them all, we will say it **meets the marks on a second try, after seeing the answers**. We will not call it a pass. The first try's grade stays **close**.

## Results of the third run

Run once, after the method and code were committed (`b042bbf`). Nothing was adjusted. Versions C and D and both ends of E came out the same as before.

10-year totals in billions, with the miss against CBO:

| Test | CBO | C. First try | D | **E. The model** | Range for E |
|---|---|---|---|---|---|
| 2020 edition, 1 point | 711.9 | 755.4 (+6.1%) | 747.2 (+5.0%) | **723.9 (+1.7%)** | 655.3 to 757.9 |
| 2020 edition, 2 points | 1,406.0 | 1,505.2 (+7.1%) | 1,488.2 (+5.8%) | **1,440.3 (+2.4%)** | 1,298.5 to 1,514.0 |
| 2018 edition, 1 point | 715.5 | 741.0 (+3.6%) | 732.9 (+2.4%) | **710.4 (-0.7%)** | 643.6 to 743.4 |
| 2018 edition, 2 points | 1,422.1 | 1,476.4 (+3.8%) | 1,459.9 (+2.7%) | **1,413.5 (-0.6%)** | 1,275.2 to 1,485.0 |

E is within 5 percent on all four, closer than A on all four, and CBO is inside its range on all four. It **meets the marks on a second try, after seeing the answers**.

### Checking E against JCT's 2016 table

We ran this after the results, because the same table was our reason for leaving out the earnings cap fix. For 1 point in 2016, using `node tests/check-start-2016.js`:

| | Offset | After the offset, billions |
|---|---|---|
| JCT | 14.3% | 55.4 |
| D, no shift | 14.0% | 56.2 (+1.4%) |
| E, with the shift | 16.6% | 54.5 (-1.7%) |

**D is the version that should match this table, and it does.** JCT keeps benefits at a fixed share of wages for the offset (pages 6 and 7). It says the table leaves out all other changes in behavior, and so differs from its revenue estimates (page 13, footnote 16). CBO says its estimates do count the shift. So the shift belongs on top of D's offset. The table cannot tell us if E's size for it is right.

### The main doubt

**Later corrected:** the 2.1 percent does not carry into other years, and it counted self-employment twice. See "Why the starting amount was high in 2016" below.

Our starting amount was 2.1 percent above JCT's in 2016. If it is that much too high in every year, the results would be:

| Test | D | E |
|---|---|---|
| 2020 edition, 1 point | +2.8% | -0.4% |
| 2020 edition, 2 points | +3.7% | +0.3% |
| 2018 edition, 1 point | +0.3% | -2.8% |
| 2018 edition, 2 points | +0.5% | -2.7% |

D would then be within 5 percent on all four with no shift at all. E would be too, but would not be clearly better. So the four CBO rows do not prove that E's shift is the right size. This is arithmetic from one year, not a new version or a grade.

### Still not explained

- The 2020 edition runs about 2 to 3 points higher than the 2018 edition.
- Our estimates still rise a little against CBO after 2025 in the 2020 edition.

# Why the starting amount was high in 2016

Mark asked us to settle this before moving to other levers. **Answer: the 2016 gap came from things that apply to 2016, or that versions D and E already count. We found no reason to change the starting amount, so the engine stays as it is.** We also found where the 2020 edition's extra miss comes from. To repeat it: `node tests/check-start-2016.js`. Yearly figures and sources are in `data/payroll-start-years.json`.

We start from Social Security tax divided by 12.4 percent. That works only if the tax collected in a year matches that year's taxed earnings.

### What caused the 2016 gap

The 2.1 percent has two parts:

- **About 1 point was the self-employment rules.** Versions D and E already include them. Taking the full 2.1 percent off D and E, as the "main doubt" table did, counted them twice.
- **About 1.1 points was timing.** The 2016 tax included 8.8 billion of corrections for earlier years. That is a fiscal year figure set against a calendar year total, so it is approximate.

Version D for 1 point in 2016, using three starting amounts, in billions:

| Starting amount | Before the offset (JCT: 64.7) | After the offset (JCT: 55.4) |
|---|---|---|
| Tax collected, as we do it | 65.4 (+1.1%) | 56.2 (+1.4%) |
| Tax collected, less the corrections | 64.7 (+0.1%) | 55.6 (+0.4%) |
| Taxed earnings as reported, less the federal agencies' share | 64.6 (-0.1%) | 55.5 (+0.2%) |

The last two use separate sources and agree. Matches this close are partly luck, since JCT used a model of 2016 and the earnings figure was preliminary.

### Whether it carries into other years

- **In past years, no.** From 2008 to 2019, tax divided by 12.4 percent ran from 2.8 percent below taxed earnings to 2.1 percent above. Over all twelve years it was 0.7 percent below. Only 2009, 2016, and 2017 were above.
- **In the Trustees' projections, no.** In the 2018 Trustees Report, it is 0.2 to 0.3 percent below taxable payroll in every year from 2019 to 2027. The corrections show up only in the first year, 2018. Taxable payroll is adjusted to fit the tax rate, so this shows no corrections later on, but it does not test the level.
- **In CBO's projections, there is no sign of it.** Social Security tax for each dollar of wages stays nearly flat within each edition, apart from the pandemic years 2021 and 2022.

### Where the 2020 edition's extra miss comes from

For each $100 of wages CBO projected, leaving out the first, partial year:

| | 2018 edition | 2020 edition |
|---|---|---|
| Social Security tax CBO projected | 10.66 | 10.92 |
| CBO's answer for 1 point | 0.71 | 0.71 |
| CBO's answer for 2 points | 1.42 | 1.41 |

CBO's answers barely moved for each dollar of wages, but its projected tax was 2.4 percent higher, or 2.8 percent without 2022, a pandemic year. Our math starts from the tax, so it runs higher in the 2020 edition. That is about the size of the gap between the editions. We do not know why the answers did not rise with the tax.

We looked at CBO's answers to find this, so building a fix from it would be tuning. We did not.

### What this changes

- The doubt that E's shift was covering for a high starting amount is weaker. The 2016 figure no longer supports it.
- D has better support: with 2016 timing removed, it is within 0.4 percent of JCT's own figure.
- E's size is still not proven. We chose it after seeing the answers.

### Limits

- The past years leave out 2020 and 2021, which are preliminary. They had the largest gaps: 4.2 percent above and 5.8 percent below.
- CBO's wages include pay above the earnings cap, so they show the pattern, not whether the level is right.
- For today's projections, Social Security tax is 11.33 for each $100 of wages, higher than in either older edition. If CBO's answers follow wages and not the tax, our estimates for today could run high. No current CBO estimate exists to check this.
