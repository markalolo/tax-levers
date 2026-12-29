# Corporate rate lever

**Where this stands: the method is written. It has not been built or compared with CBO.**

## Written before any comparison with CBO

**This is not a blind test.** We read CBO's tables first ([data/cbo-tests-corporate.json](../data/cbo-tests-corporate.json)). While planning, we also did some rough math:

- CBO's 10-year gain is about 3.1 percent of corporate tax receipts per point in the 2026 and 2020 editions, and about 2.5 percent in 2018.
- Plain arithmetic, one point out of 21, gives 4.8 percent.
- So version B below should land **about half again above CBO for 2026 and 2020, and nearly double for 2018**.
- The response in version C takes off only about an eighth. **We expect C to come out too high and fail.**

We did not change the method to close that gap. Every number in it comes from an outside source.

### What the lever does

Corporations pay 21 percent of taxable profit. The lever changes that rate.

### What CBO says

- **PLAN.md's question is answered.** The 310 billion is for a **2 point** increase, from 21 to 23 percent, starting January 2027. The older editions add 1 point.
- The estimates come from the staff of the Joint Committee on Taxation (JCT).
- The 2018 page gives two reasons the gain is smaller than plain arithmetic. Companies can use tax credits sooner, and they do more to lower their taxes.

| Edition | Change | CBO, 10 years | Projections | Role |
|---|---|---|---|---|
| December 2026 | 21 to 23 | 309.8 | February 2026 | Test |
| December 2024 | 21 to 22 | 135.7 | February 2024 | Context: we don't have those projections |
| December 2022 | 21 to 22 | 129.3 | May 2022, updated | Context: no single file shows the update |
| December 2020 | 21 to 22 | 99.3 | September 2020 | Test |
| December 2018 | 21 to 22 | 96.3 | April 2018 | Test |

### What other groups say

All of these are for raising the rate to 28 percent, on older projections. None matches a row we test.

| Group | 10-year gain, billions | Years | How we read it |
|---|---|---|---|
| JCT, shown by CBO | 881 | 2025 to 2034 | [CBO's page](https://www.cbo.gov/publication/60814), Table 1 |
| Tax Foundation | 935.8 | 2025 to 2034 | Search summary only |
| Treasury | About 1,350 | 10 years, 2025 budget | Search summary only. Also raises a tax on foreign income |

As with the earnings cap, CBO and JCT are the lowest. We found no 2026 estimate from another group.

### Steps

1. **Start with receipts.** CBO's projected corporate tax receipts for each year, from the edition's own projections.
2. **Raise the rate.** Multiply receipts by the new rate over the old rate.
3. **Credits.** Receipts are counted after credits. Step 2 therefore assumes credits grow in step with the tax, so they absorb the same share of the increase as they do of today's tax. In 2023 that share was 30 percent: 681.7 billion before credits, 476.8 billion after.
4. **Response.** Taxable profit falls as the rate rises. We use 0.46, from a 2024 study of tax records by authors at JCT, the Federal Reserve Board, and UCLA. Profit is multiplied by (share kept after the change / share kept before) to the power 0.46.
5. **First year.** 75 percent. Three of a calendar year's four estimated payments fall before October 1.

`python -I data/build_corporate.py` checks the copied tables and builds the inputs.

**Two choices we made:**

- **Why 0.46.** The study defines it clearly and gives the matching revenue formula. Another study of IRS records reports 9.1 percent less taxable income for a 10 percent higher rate. It covers private companies, and we could not confirm how its measure is defined. A third estimate, 0.20, was seen only in a search summary.
- **No offset to other taxes.** Lower profits also mean smaller dividends and stock gains, which are taxed. Yale's Budget Lab puts that at about 13 cents per dollar. CBO's page does not mention it, so we leave it out of the tested version and use it only for the range.

### Versions

- **A.** Steps 1, 2, and 5, with today's credits held fixed, so they absorb nothing. Shows what step 3 is worth.
- **B.** Steps 1, 2, 3, and 5.
- **C.** B plus the response. **This is the one being tested.**

**Range for C:** the high end is B. The low end is C less Yale's 13 percent.

### Pass rule

- **Pass:** on all three rows, C is within 10 percent of CBO's 10-year total, and also within 10 percent without the first year. C is closer than B, and CBO is inside C's range.
- **Close:** within 20 percent on all three, but misses another part.
- **Fail:** more than 20 percent off on any row. Stop and discuss.

These are the earnings cap's marks. PLAN.md's 15 percent is too loose here, because the response is worth less than that and leaving it out could still pass. We will report the first year and the yearly pattern separately. Nothing will be adjusted after the run.

Even a pass would cover only increases of 1 or 2 points. It would say nothing about cuts or a 28 percent rate.

### Known weak spots

- **Credits may absorb more than we count.** Many companies have unused credits saved up. A higher rate raises the limit on using them. This is a likely reason to run high, and we have not found a source that sets its size.
- **Not all receipts depend on the 21 percent rate.** They also include a minimum tax on large companies and, in the older editions, a one-time tax on past foreign profits. A higher regular rate can also shrink the minimum tax. All of this pushes us high.
- **Foreign profits** face different rates and credits. We treat them like the rest.
- **The yearly pattern won't match.** In the 2026 edition CBO's gain is nearly flat after 2029, while receipts keep growing.
- The response comes from a rate cut in 2018, and we apply it in full from the first year.
- The response was measured on profits before tax, which are not exactly taxable income.

### Sources

- CBO options: [2026](https://www.cbo.gov/budget-options/62998), [2024](https://www.cbo.gov/budget-options/60956), [2022](https://www.cbo.gov/budget-options/58701), [2020](https://www.cbo.gov/budget-options/56864), [2018](https://www.cbo.gov/budget-options/54810)
- Credits: [IRS Publication 16, tax year 2023](https://www.irs.gov/pub/irs-pdf/p16.pdf)
- Response: [Kennedy, Dobridge, Landefeld and Mortenson, 2024](https://conference.nber.org/conf_papers/f193670/f193670.pdf). The other study: [Coles, Patel, Seegert and Smith, 2022](https://econpapers.repec.org/RePEc:bla:joares:v:60:y:2022:i:3:p:965-1006)
- Offset to other taxes: [Yale Budget Lab, October 2026](https://budgetlab.yale.edu/research/revenue-potential-taxes-top)
- Payment dates: [PwC tax summaries](https://taxsummaries.pwc.com/united-states/corporate/tax-administration), seen in a search summary
- All retrieved December 29, 2026
