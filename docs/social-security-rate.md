# Social Security payroll rate lever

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
