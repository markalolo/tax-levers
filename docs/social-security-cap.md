# Social Security earnings cap lever

**Newer decision, December 29, 2026:** at Mark's request, the home page now counts three cap choices by scaling CBO's number. The method and its check are in [combining.md](combining.md), "The Social Security cap." The formula on this page failed twice and is still not used. This page is its record.

**Where this stands: fail, twice.** The 2026 row, which matters most, was **41 percent** above CBO on the first try and **21 percent** above on the second. The two older rows went from 11 or 12 percent high to 5 percent low. This lever is not used.

- **First run:** version D, as written. Fail by our own rule. Nothing was adjusted.
- **Cause of the 2026 miss:** about half is likely high earners changing how they are paid. Another part is timing. The rest is still unexplained. See the last section.
- **Second run:** version E adds the Tax Policy Center's published response, chosen after seeing CBO's answers. Closer, but still a fail.
- **Decision then, since replaced by the one above:** Mark chose to show CBO's published numbers only. The site gets no slider of ours for the cap. The math stays in the engine folder as a record and should not be used on the site.

## Written before any comparison with CBO

CBO's tables were read and copied first ([data/cbo-tests-cap.json](../data/cbo-tests-cap.json)). While planning, we made one rough guess in our heads for the 2026 row. It suggested this method may come out **well above CBO, perhaps by 20 to 30 percent**. We are saying so because it means this is not a fully blind test. We did not change the method to close that gap.

### What the lever does

Today, pay up to a cap is taxed at 12.4 percent, half from the worker and half from the employer. The cap is $184,500 in 2026. The lever taxes some or all of the pay above it.

### What CBO says

- **PLAN.md's question about 1,827 and 1,893 billion is answered.** Both remove the cap in 2027. In the 1,893 version, the newly taxed pay earns no added benefits. In the 1,827 version it does, and the added benefit spending is taken off. Our lever is about revenue, so we test against 1,893.
- Total pay is assumed to stay the same. Employers' added tax comes out of pay, which lowers income and payroll taxes.
- The 2018 and 2022 pages say the estimates also count pay shifting from taxed to untaxed forms.

### Rows used as tests

| Test | Change | CBO, 10 years | Projections |
|---|---|---|---|
| December 2026 | No cap, no added benefits | 1,893.3 | February 2026 |
| December 2020 | Also tax pay over $250,000 | 1,024.0 | September 2020 |
| December 2018 | Raise the cap to $285,000 | 804.9 | April 2018 |

The 2026 row matters most. It is the simplest, and it uses today's law.

The other seven rows are not graded:

- **2018, pay over $250,000:** CBO's April 2018 file does not list the cap by year.
- **2020, 90 percent of earnings taxed:** CBO did not say what cap that means. Our own rule for working it out gives about $230,000 for the 2018 edition, where CBO says $285,000, so we do not trust the rule.
- **2022 and 2024:** we do not have the projections they used. The 2024 tax options used February 2024, not June. Two of these four rows are also net of benefits.
- **2026, with added benefits:** net of benefits.

### Method

1. **Pay above the cap.** CBO's projected Social Security tax, divided by 12.4 percent, gives taxed pay. SSA's tables give the pay above the cap for each taxed dollar. We use the year each CBO page cites: 2024 for the 2026 edition, 2018 for 2020, and 2016 for 2018. That share is held steady.
2. **How much of it is taxed.** All of it with no cap. For the other two rows, the share comes from SSA's table of pay by size, scaled by the growth in the cap.
3. **Before the offset.** 12.4 percent of the newly taxed pay.
4. **Wage cut, employees only.** JCT's formula, as in the rate lever: 0.062 / (1 + 0.0145 + 0.17 + 0.062), or 4.97 percent of the newly taxed pay. Employers now pay only 1.45 percent above the cap.
5. **What the wage cut costs.** Income tax, 2.9 percent Medicare, the 0.9 percent added Medicare tax, and the new 12.4 percent. With a $285,000 cap, people above it do not lose the 12.4 percent, because their last dollar is still untaxed.
6. **Income tax rate for high earners.** Worked out from the brackets and SSA's pay table, once as if everyone were single and once as if everyone were a couple with one earner. We use the average of the two.
7. **Self-employed people.** They pay all 12.4 percent, with no wage cut. Half comes off their taxable income.
8. **Shift to untaxed health benefits.** The rate lever's version E, with the same 0.825 response and the same health data. It counts only people whose next dollar becomes taxed.
9. **First year.** Pay above the cap comes late in the year. If pay is even through the year, 55 to 58 percent of a year's new tax is owed by October 1, not 75 percent.

| Input | 2026 | 2020 | 2018 |
|---|---|---|---|
| Pay above the cap, per taxed dollar | 0.210 | 0.202 | 0.204 |
| Share of it newly taxed | all | 59 to 76 percent | 51 percent |
| Self-employed share | 14.5 percent | 16.3 percent | 16.6 percent |
| Income tax rate through 2025 | none | 35.5 percent | 30.0 percent |
| Income tax rate after 2025 | 34.0 percent | 37.5 percent | 32.7 percent |
| First year share | 57.6 percent | 57.9 percent | 54.8 percent |

`python -I data/build_cap.py` checks the copied tables and rebuilds these.

### Versions

- **A.** No offset. Shows what the offset is worth.
- **C.** Steps 1 to 7 and 9.
- **D.** C plus the shift in step 8. **This is the one being tested.**

**Range for D:** the high end is A less JCT's older flat 10 percent offset. The low end adds a response of 0.15 to D, applied to all the pay of the people affected, as in the rate lever.

### Pass rule

- **Pass:** on all three rows, D is within 10 percent of CBO's 10-year total, and also within 10 percent without the first year. D is closer than A, and CBO is inside D's range.
- **Close:** within 20 percent on all three, but misses another part.
- **Fail:** more than 20 percent off on any row. Stop and discuss.

The rate lever used 5 and 10 percent. This one is looser because it also depends on how pay is spread among high earners. It is tighter than PLAN.md's 15 and 30 percent, so that leaving out the offset should not pass. Nothing will be adjusted after the run.

### Known weak spots

- **High earners may respond more than we count.** We include only health benefits. They may also change how or when they are paid. CBO does not publish the size it uses, and we have not found a source that sets it. This is the most likely reason to run high.
- SSA marks its 2024 figures as preliminary. The taxed share was 82.6 percent in 2024 and 83.7 in 2023, so the 2026 row depends on the year.
- SSA's pay table covers wages, not self-employment. We assume self-employment above the cap is spread the same way.
- No SSA pay table was available for 2024, so 2025 is used. The 2018 edition uses 2018 pay, which came out after its projections.
- The income tax rate leaves out other income, a second earner, and itemized deductions.
- Bonuses are often paid early in the year, which would raise the first year. Late payment would lower it.

### Sources

- CBO options: [2026](https://www.cbo.gov/budget-options/62996), [2024](https://www.cbo.gov/budget-options/60955), [2022](https://www.cbo.gov/budget-options/58630), [2020](https://www.cbo.gov/budget-options/56862), [2018](https://www.cbo.gov/budget-options/54806)
- SSA pay by size: [2018](https://www.ssa.gov/cgi-bin/netcomp.cgi?year=2018), [2025](https://www.ssa.gov/cgi-bin/netcomp.cgi?year=2025)
- SSA covered and taxed earnings: [Annual Statistical Supplement 2025, Tables 4.B1 and 4.B2](https://www.ssa.gov/policy/docs/statcomps/supplement/2025/4b.html)
- Wage cut formula: [JCX-89-16](https://www.jct.gov/publications/2016/jcx-89-16/)
- All retrieved December 29, 2026

# Results of the first run: fail

Run once, after the math was committed (`1b223ec`). Nothing was adjusted. To repeat it: `node tests/compare-cap.js`.

10-year totals in billions, with the miss against CBO:

| Test | CBO | A. No offset | C. Offset | **D. Tested** | D without the first year | Range for D |
|---|---|---|---|---|---|---|
| 2026, no cap | 1,893.3 | 3,389.9 (+79.0%) | 2,723.5 (+43.8%) | **2,677.4 (+41.4%)** | +38.3% | 1,789.6 to 3,050.9 |
| 2020, over $250,000 | 1,024.0 | 1,459.3 (+42.5%) | 1,156.6 (+13.0%) | **1,141.7 (+11.5%)** | +9.6% | 720.9 to 1,313.3 |
| 2018, cap of $285,000 | 804.9 | 1,092.1 (+35.7%) | 913.2 (+13.5%) | **890.1 (+10.6%)** | +8.6% | 612.9 to 982.9 |

By the rule:

- **Within 10 percent on all three: no.** Without the first year, the two older rows are inside 10 percent. The 2026 row is not close.
- **More than 20 percent off on any row: yes.** That makes it a **fail**.
- **Closer than A: yes**, on all three.
- **CBO inside the range: yes**, on all three. The ranges are very wide, so this says little.

The rough guess before the run was 20 to 30 percent high on the 2026 row. It was worse than that.

## What the misses look like

Found after the run, by looking at CBO's answers. Any fix built from these numbers would be tuning.

1. **The first year is far too high in all three, by 76 to 147 percent.** CBO's first year is 29 to 31 percent of its second year in every edition. Ours is 55 to 58 percent. This looks like a real timing gap, but it is a small part of the 10-year miss in 2026.
2. **The misses grow over time.** The 2026 row goes from 31 percent high in 2028 to 44 percent in 2036. CBO's answer grows 2.6 percent a year, while its Social Security tax grows 3.8. We hold pay above the cap at a steady share of taxed pay. CBO may expect that share to shrink, or may count a response that builds up.
3. **The 2026 row starts high.** Even in 2028 it is 31 percent over, while the older rows start within 5 percent in their second year. We do not know why. It is the only row with no cap at all, so it reaches the highest-paid people and the most self-employment income. It also uses the newest pay data, and today's Social Security tax is high for each dollar of wages, as the rate lever found.

## Limits

- We have not shown which of these causes the 2026 miss, or how much each one adds.
- The older rows look better, but errors may be canceling. They depend on more of our own assumptions than the 2026 row does.
- Three rows is a small test.

# Looking for the cause of the 2026 miss

Done after the results, using outside sources. The engine did not change. To repeat the sizes: `node tests/diagnose-cap.js`.

**Answer: the likely main cause is that high earners shift pay away from the tax, which we barely count.** It could explain about half of the 784 billion miss. Even with it, we would still be about 21 percent high.

## Checked and probably not the cause: the amount of pay above the cap

- Social Security's actuaries say removing the cap raises 2.55 percent of taxed pay over 75 years ([E2.1](https://www.ssa.gov/oact/solvency/provisions/payrolltax_summary.html), 2026). Ours before the offset is 2.61.
- We wondered if CBO expects pay above the cap to shrink. Its own files point the other way. Medicare tax has no cap, and CBO projects it to grow faster than Social Security tax.
- The choice of year still matters. With SSA's 2023 share in place of 2024, our total would be 2,483 billion, or 31 percent high. Both years are preliminary.

## Likely main cause: shifting pay

- The [Tax Policy Center](https://taxpolicycenter.org/tax-model-analysis/revenue-option-subject-all-earnings-social-security-payroll-taxes) (July 2026) publishes the size it uses. Taxed earnings fall 0.4 percent for each point added to the gap between the tax on earnings and the tax on other income. Here the gap grows by about 12.4 points.
- It counts shifts to business profits as well as benefits. We count only health benefits.
- CBO says its older estimates count a shift too, but does not publish the size.

With that response in place of our health shift, and shifted pay still under the income tax:

| Test | D, as tested | With the Tax Policy Center's response |
|---|---|---|
| 2026, no cap | +41.4% | +21.3% |
| 2020, over $250,000 | +11.5% | -4.9% |
| 2018, cap of $285,000 | +10.6% | -5.0% |

The result depends heavily on where the pay goes. If all of it escaped income tax as well, the 2026 row would be 26 percent **low**.

## Smaller cause: the first year

CBO's first year is about 30 percent of its second. Ours is 58 percent. Using CBO's share would take 65 billion off the 2026 row. We found no outside source for it.

## Still unexplained

About a fifth of CBO's figure. CBO is also lower than the other groups we found:

| Source | 10-year estimate | Notes |
|---|---|---|
| CBO | 1.9 trillion | 2027 to 2036 |
| Tax Policy Center | about 2.5 trillion | 2026 to 2036, so a longer window |
| **Ours, D** | **2.7 trillion** | 2027 to 2036 |
| [Tax Foundation](https://taxfoundation.org/blog/save-social-security-payroll-tax-cap-proposal/) | 3.2 trillion | 2027 to 2036, before economic effects |

So our method is within the spread of outside estimates, but not close to CBO.

## What this means

- Adding the Tax Policy Center's response would be a second try, chosen after seeing CBO's answers. It has an outside source, but the choice of where the pay goes would be ours.
- **It would still fail our rule**, because 21 percent is over the 20 percent limit.
- We have not shown that CBO uses a response of this size.

# Second try

## Written before the second run

**This is not a fresh test.** Mark asked us to add the Tax Policy Center's response after seeing CBO's answers. We already worked out its size in the section above, so we know roughly what will come out: about 21 percent high on the 2026 row and about 5 percent low on the other two. **We expect it to fail.**

**Version E** is version C plus one change:

- Taxed pay of the people affected falls by 0.4 percent for each of the 12.4 points added, or about 5 percent.
- This replaces D's shift to health benefits, because the Tax Policy Center's figure already counts benefits.
- Moved pay stops owing Social Security and Medicare tax. We assume it **still owes income tax**, as business profits do. That choice is ours, not the Tax Policy Center's.
- Nothing else changes. The first year stays as it was, because we have no outside source for a slower start.

**Range for E:** the high end is the same as D's. The low end assumes none of the moved pay owes income tax.

**Not included:** the Tax Policy Center also uses a general response of taxable income. It does not give the size on that page, so we leave it out.

**Pass rule:** the same as the first try, applied to E. Even if E met the marks, it would be "on a second try, after seeing the answers", not a pass.

## Results of the second run: closer, still a fail

Run once, after the method and code were committed (`2103d02`). Nothing was adjusted. D came out the same as before.

| Test | CBO | D. First try | **E. Second try** | E without the first year | Range for E |
|---|---|---|---|---|---|
| 2026, no cap | 1,893.3 | 2,677.4 (+41.4%) | **2,297.4 (+21.3%)** | +18.7% | 1,401.6 to 3,050.9 |
| 2020, over $250,000 | 1,024.0 | 1,141.7 (+11.5%) | **974.3 (-4.9%)** | -6.5% | 561.3 to 1,313.3 |
| 2018, cap of $285,000 | 804.9 | 890.1 (+10.6%) | **765.0 (-5.0%)** | -6.7% | 477.1 to 982.9 |

By the rule:

- **Within 10 percent on all three: no.** The two older rows are. The 2026 row is not.
- **More than 20 percent off on any row: yes**, by a little. That makes it a **fail**.
- **Closer than A: yes**, on all three.
- **CBO inside the range: yes**, on all three. The range is even wider than before, about 1.4 to 3.1 trillion on the 2026 row.

What this shows:

- E is closer on all three rows, but it misses in both directions. A bigger response would fix 2026 and break the other two. So the size of the response is not the whole story.
- The first year is still 52 to 112 percent high. In the older rows this hides some of the miss: later years run from 1 to 17 percent low.
- The 2026 miss still grows, from 13 percent in 2028 to 24 percent in 2036.
- Something about the 2026 row is different, and we have not found it.

The engine has both versions. D is still the default, because neither one is ready to use.

# Should we try a third time? Research, December 29, 2026

Mark reopened this question for research. Nothing in the engine changed. All sources here were read on December 29, 2026. No new or changed version was run against CBO's numbers, with one slip that is described under "What we have seen."

**Recommendation: do not try a third time now. Keep CBO's published numbers on the site.** Mark agreed on December 29, 2026.

- The biggest missing pieces are how much pay moves away from the tax and what tax the moved pay still owes. No source we found gives the sizes CBO and the Joint Committee on Taxation (JCT) use. We would have to guess, and we already know which guess brings us closer.
- The good match on the two older rows is weaker proof than it looked. See finding 1.

## What we found

### 1. The older rows are weaker proof than they looked

**What CBO says.** Several editions include the same change: raise the cap until 90 percent of earnings are taxed. Each says what cap that takes.

| Edition | Share taxed before the change | Cap needed for 90 percent | Times the cap it is compared with |
|---|---|---|---|
| [2018](https://www.cbo.gov/budget-options/54806) | about 83 percent (2016) | $285,000 in 2019 | 2.14 |
| [2022](https://www.cbo.gov/budget-options/58630) | about 83 percent (2020) | $300,000 in 2023 | 1.87 |
| [2024](https://www.cbo.gov/budget-options/60955) | about 82 percent (2022) | $305,100 in 2024 | 1.81 |

For 2024, CBO's page says "in 2024," though the change starts in 2025. Against the 2025 cap it is 1.73 times.

Our arithmetic from CBO's tables, comparing CBO only with itself:

| CBO's number for the first full year, as a share of all wages it projected | 2018 | 2020 | 2024 |
|---|---|---|---|
| 90 percent of earnings taxed | 0.87 percent | 0.70 | 0.61 |
| Pay over $250,000 taxed | 1.18 percent | 1.02 | 1.03 |

The years are 2020, 2022, and 2026. The 2024 column uses wages from June 2024. That edition used February 2024, which we do not have. Its 90 percent row also takes off a small amount of added benefits.

**What we infer.** The same change raises less for each dollar of wages in the later editions. From 2018 to 2020 the drop is about 20 percent for the first row and 14 percent for the second. That is bigger than our 10 percent pass mark. Part of it could be the September 2020 projections, which include the pandemic. The falling caps suggest JCT's picture of pay above the cap changed too. CBO does not say so.

**Why it matters.** Our 2018 row uses CBO's $285,000 cap with Social Security's pay tables. On our own inputs, that taxes about 92 percent of earnings, not 90. So JCT and our tables do not agree about pay above the cap in that edition. Our 5 percent miss there may be two errors canceling out. This covers the 2018 row only. We have no such evidence for the 2020 row.

### 2. "No cap at all" is probably not the reason for the 2026 miss

- In the 2024 edition, taxing pay over $250,000 raises 192.0 billion in 2034. By then CBO's cap is about $242,000, so almost all pay is taxed.
- In the 2026 edition, having no cap raises 213.4 billion in 2034, with nearly the same wages and cap.
- The 2024 number is about 10 percent lower. Some of that gap is expected, because it leaves a little pay untaxed. Our 2026 miss is 21 percent high, in the other direction. **We infer** that CBO's numbers were already this low in 2024, so a new method in 2026 is not needed to explain it.
- The miss also grows by about 1 to 2 points a year in all three rows, not just 2026. What is special about 2026 is that it starts so high.
- The 2018 and 2022 pages describe a shift to untaxed pay. The 2020, 2024, and 2026 pages mention only the offset. They are shorter pages, so this does not show that the method changed.

### 3. CBO's own page shows a much bigger gain for Social Security alone

The [2026 page](https://www.cbo.gov/budget-options/62996) has a second table we had not used. It covers Social Security's finances only.

- Revenue for Social Security rises by **0.9 percent of GDP** in 2056. Over 75 years the gain is 3.0 percent of taxed pay.
- CBO says this leaves out "significant on-budget effects, such as reducing individual income tax revenues."
- The budget table's 225.6 billion in 2036 is about **0.48 percent of GDP** (our arithmetic).
- The 2024 page shows a similar gap for its 90 percent change: 0.4 percent of GDP for Social Security in 2054. Its budget table shows 83.6 billion in 2034, or about 0.19 percent of GDP, using CBO's February 2026 GDP.

**What we infer.** Much of the difference between our high number and CBO's could be income tax lost elsewhere in the budget, not a smaller amount of pay above the cap. **This is not proof.** The years are 20 apart, the figures are rounded, and the two tables may come from different models.

JCT's published offset is far too small to explain such a gap alone. See finding 5.

### 4. Does CBO publish the share of earnings that is taxed?

- **Not in the files we have.** We checked everything in `data/raw/cbo/`.
- In [March 2026 testimony](https://www.cbo.gov/publication/62271), CBO said earnings grow faster for higher earners, so earnings below the cap decline as a share of GDP over 30 years. It gave no yearly share.
- That points to **more** pay above the cap over time. We hold it steady. Fixing this would move us further from CBO, not closer.
- The 2018 page says the share above the cap was expected to rise until 2019 and then hold steady. CBO's 90 percent row in that edition still grows more slowly than wages. So something other than the share must slow it. We do not know what.
- A correction to an earlier note: we said Medicare tax growing faster shows that pay above the cap is not shrinking. That is weak evidence. Medicare covers more workers and may include the added 0.9 percent tax. The testimony is the better source.
- CBO's [2026 long-term Social Security workbook](https://www.cbo.gov/publication/62556) may have the yearly share. It is a download, so we did not open it.

### 5. JCT worked an example of raising the cap

We had used [JCX-89-16](https://www.jct.gov/publications/2016/jcx-89-16/) for the wage cut formula, but had missed two parts on PDF pages 15 and 16 (printed 13 and 14).

| Raise the cap from $118,500 to $200,000 in 2016 | Billions |
|---|---|
| Before the offset | 59.2 |
| After the offset | 50.6 |
| Offset | 14.5 percent |
| Part of the offset in Social Security | 2.5 percent |
| Part in the rest of the budget | 12.0 percent |

- JCT says these figures leave out any response other than the wage cut. So its revenue estimates can include more, but it does not say how much.
- JCT says workers above the cap get untaxed benefits worth **10 percent** of wages. We use 17 percent, which is the average for all workers. The 10 percent figure is the better one for this lever. It makes the wage cut slightly larger.
- Only the employers' half has an offset, as we already assume.

### 6. How pay shifts, and what it still owes

| Source | What it says | Size given? |
|---|---|---|
| CBO [2018](https://www.cbo.gov/budget-options/54806) and [2022](https://www.cbo.gov/budget-options/58630) | Pay shifts to **untaxed** pay, such as health insurance | No |
| [Tax Policy Center](https://taxpolicycenter.org/tax-model-analysis/revenue-option-subject-all-earnings-social-security-payroll-taxes), July 2026 | Pay shifts to profits, benefits, and other income. It also uses a general response | 0.4 percent for each point. Not where it goes, and not the general response |
| Social Security's actuaries, [2016 method page](https://www.ssa.gov/oact/solvency/provisions_tr2016/updatedEstimates.html) | No shift below 10 percent of the cap. A growing share above it | No |
| [Treasury paper 107](https://home.treasury.gov/system/files/131/wp-107.pdf), 2016 | After Medicare's cap ended in 1994, some business owners appear to have taken less in wages and more in profits | No |

- Our version E assumed moved pay still owes income tax. The CBO pages describe the opposite: pay that owes no income tax.
- That one choice moves the 2026 row from 21 percent high to 26 percent low. CBO is between them. Picking a point in between would be tuning.
- **Benefits are separate.** Shifting changes revenue within the 10 years. Added benefits build up slowly, as people retire. They cost 66 billion over the 10 years, but 0.3 percent of GDP a year by 2056.

### 7. The first year

- CBO's first year is 29 to 31 percent of its second in **every row**, from 2018 to 2026. The kind of change does not matter.
- A cause tied to when high earners are paid should differ between rows. So we think it is a standard timing rule. **We did not find it written down.**
- Real effects do point to a low first year. Treasury paper 107 cites evidence that pay was moved from 1994 into 1993 to avoid the Medicare change. The paper gives no size we could use. Self-employed people may also pay much of a new tax the next April. We saw that rule only in search summaries.

## Does the evidence support a version F?

Each change needs an outside source that sets its size and leaves us nothing to pick.

| Possible change | Does a source set the size? | Direction |
|---|---|---|
| Use 10 percent for untaxed benefits, not 17 | **Yes**, JCT | A little closer to CBO |
| Let pay above the cap grow faster | CBO gives the direction, not the size | Further from CBO |
| Response beyond the wage cut, as JCT counts it | No | Closer |
| What moved pay still owes | No | Either way |
| A lower first year | No | Closer |

**One small change passes.** It cannot explain the miss. So we do not propose a version F.

## Other options we looked at

- **A slider only for caps near $285,000, or for pay over $250,000: not recommended.** Those rows came within 5 percent, but finding 1 suggests the 2018 match was partly luck. Both rows also use old projections and old tax law.
- **Show the spread between groups: possible.** The site could say that CBO's 1.9 trillion is the lowest of the estimates we found, and that others run to 3.2 trillion. The years covered differ, and the page would need to say so. This needs no formula.
- **Ask CBO.** One question would help most: for the 2026 change, how much is added Social Security tax, how much is lost income tax, and how much is the response? Mark would have to send it.

## If Mark wants to go on anyway

### First, a small check of half the math

JCT's 2016 example tests the starting pay and the wage cut with no guessing about shifting. **We have seen the answer, so it is not blind.** We have not run ours.

- **Method:** version C, for calendar 2016, with a cap of $200,000, 2016 tax brackets, and 10 percent for untaxed benefits. No first-year step. The remaining inputs would be written down and committed before the run.
- **Pass:** before the offset, within 5 percent of 59.2 billion. The offset is between 12.5 and 16.5 percent.
- **Fail:** anything else. Record it and stop.
- **What a pass allows:** nothing on the site. It would only show that the miss comes from the parts JCT does not publish.

### What a third try would need

- A published size for the response, and for what moved pay still owes.
- The label **"third try, after seeing the answers."**
- The same pass rule as before: within 10 percent on all three CBO rows, with and without the first year; closer than no offset; CBO inside the range. **None of those rows is blind.**
- Also within 10 percent on a held-out test, run once.
- A range narrow enough to mean something. Version E's was 1.4 to 3.1 trillion.

**Best held-out test:** JCT's [May 23, 2019 letter](https://republicans-waysandmeansforms.house.gov/UploadedFiles/JCT_05.23.19.pdf) on H.R. 860. It covers pay over $400,000, year by year for 2020 to 2029, and splits Social Security from the rest of the budget. Its limits: 2019 tax law, and the row is counted after another change in the same bill.

**What a pass would allow:** a lever for removing the cap only, at the 12.4 percent rate, with its range. Not a slider for other caps.

**How it would join the other levers in `engine/plan.js`:**

1. Brackets run first, as now.
2. The cap math uses the new bracket rates for people above the cap, not CBO's average for all workers.
3. The cap and the Social Security rate run together, so newly taxed pay owes the new rate. No published estimate tests that mix, and the page would say so.
4. The wage cut from both is counted once. Interest runs last, on the total.
5. With no change to the cap, the result must match today's exactly.

## What we have seen

**Not blind any more:**

- All CBO rows from 2018 to 2026, and both tables on the 2026 page.
- CBO's 692 billion for the 2022 edition's 90 percent row, before added benefits.
- JCT's 2016 example above.
- Totals from the Tax Policy Center and the Tax Foundation for removing the cap.
- The actuaries' 75-year figure for removing the cap, and some statements in search results about how much of the shortfall cap changes would close.

**A slip:** while weighing the 10 percent benefits figure, Claude worked out its rough size mentally. It would take about 1 to 2 points off the 2026 miss, which leaves it right around our 20 percent fail line. The rule was not to do this, even by hand. It did not change the recommendation. It does mean any later version with that change is not blind.

**Held out.** A separate helper found these and was told not to report any results. We have not seen the numbers:

- JCT's 2019 letter, above.
- CBO's [2016](https://www.cbo.gov/budget-options/2016/52266), [2014](https://www.cbo.gov/budget-options/2014/49592), and [2013](https://www.cbo.gov/budget-options/2013/44811) options. The helper saw only listings. We opened the 2016 page but read just one paragraph with no numbers.
- Penn Wharton, [cap of $300,000](https://budgetmodel.wharton.upenn.edu/issues/2019/12/17/policy-options-raising-the-social-security-taxable-maximum), December 2019.
- Tax Foundation, [pay over $400,000](https://taxfoundation.org/tax-reform-guide/option/apply-the-payroll-tax-to-earnings-above-400-000/) and [90 percent of wages](https://taxfoundation.org/tax-reform-guide/option/expand-the-payroll-tax-cap-to-cover-90-percent-of-wages/), 2026. We have seen this group's estimate for removing the cap.
- The actuaries' yearly tables for pay over [$250,000](https://www.ssa.gov/oact/solvency/provisions/tables/table_run214.pdf) and [$400,000](https://www.ssa.gov/OACT/solvency/provisions/tables/table_run426.pdf). These cover Social Security only.

**The limit:** we found no held-out JCT estimate under today's law. Passing any of these would not prove the 2026 number.

## What we could not reach

No page showed a bot check. These are downloads, so they wait for Mark's yes. None is needed if we stop here.

| File | Source | Size | What to look for |
|---|---|---|---|
| Projections Underlying Social Security Estimates | [CBO, September 2026](https://www.cbo.gov/publication/62556) | 106.7 KB | The share of earnings taxed, by year |
| T26-0069.xlsx | [Tax Policy Center, July 2026](https://taxpolicycenter.org/model-estimates/t26-0069) | 51 KB | The first year against the second |

CBO's December 2026 [report on Social Security](https://www.cbo.gov/publication/62890) opened, but Claude could read only its summary, not the PDF.

Yale Budget Lab's [Revenue Potential from Taxes at the Top](https://budgetlab.yale.edu/research/revenue-potential-taxes-top) would not load for the helper. A listing says it lets people change the cap. It might be a held-out test under today's law. If Mark opens it, please check only the settings and years, not the results.
