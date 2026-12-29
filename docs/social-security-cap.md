# Social Security earnings cap lever

**Where this stands: fail, twice.** The 2026 row, which matters most, was **41 percent** above CBO on the first try and **21 percent** above on the second. The two older rows went from 11 or 12 percent high to 5 percent low. This lever is not used.

- **First run:** version D, as written. Fail by our own rule. Nothing was adjusted.
- **Cause of the 2026 miss:** about half is likely high earners changing how they are paid. Another part is timing. The rest is still unexplained. See the last section.
- **Second run:** version E adds the Tax Policy Center's published response, chosen after seeing CBO's answers. Closer, but still a fail.
- **Decision:** Mark chose to show CBO's published numbers only. The site gets no slider of ours for the cap. The math stays in the engine folder as a record and should not be used on the site.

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
