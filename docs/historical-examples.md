# Rates from the past: method

**Where this stands:** built December 31, 2026, and public since Mark's yes that day. The method was written and committed first. The results are at the end.

Mark asked for three historical examples under "Try an example" on the home page: 1975, 1988, and 1995. They sit in their own row, headed "Rates from the past."

**They are for comparison only.** They change no engine math. No published estimate covers them, so this is not a test and there is no pass rule. The home page must show them as beyond what we could check.

## Decided by Mark, December 31, 2026

- The years are 1975, 1988, and 1995.
- The 70 percent limit and the 15 bracket limit stay.
- Bracket starts are converted to 2027 dollars by prices, and the page says so.
- 1975 is a simplified version.

## The old schedules

All are for single filers, in the dollars of their own year. We opened each original on December 31, 2026.

| Year | Original | Second source |
|---|---|---|
| 1975 | [IRS, 1975 Form 1040 instructions](https://www.irs.gov/pub/irs-prior/i1040--1975.pdf), page 35, Schedule X | [IRS, 1975 Form 4726](https://www.irs.gov/pub/irs-prior/f4726--1975.pdf), line 16 |
| 1988 | [IRS, 1988 Form 1040 instructions](https://www.irs.gov/pub/irs-prior/i1040--1988.pdf), page 51, Schedule X | [IRS, Individual Income Tax Rates and Tax Shares, 1988-1989](https://www.irs.gov/pub/irs-soi/88-89inintxrts.pdf), Figure A |
| 1995 | [IRS, 1995 Form 1040 instructions](https://www.irs.gov/pub/irs-prior/i1040--1995.pdf), page 53, Schedule X | [Tax Foundation, historical rates](https://taxfoundation.org/data/all/federal/historical-income-tax-rates-brackets/) |

- **1995:** 15% from $0, 28% from $23,350, 31% from $56,550, 36% from $117,950, 39.6% from $256,500. Both sources agree.
- **1988:** 15% from $0, 28% from $17,850, 33% from $43,150, and 28% again from $89,560. Both IRS sources agree, and so does a note in the Tax Foundation table.
- **1975:** 25 brackets, from 14% to 70%. The 70% rate starts at $100,000 for single filers. The $200,000 start is for joint filers.

### How we checked 1975

The IRS file is a scan, so we read the page by eye. The schedule prints the tax owed at the start of each bracket. We worked out all 25 from the rates and starts, and they all match. At $38,000 the tax is **$13,290**, the same as Form 4726.

The Tax Foundation "single" column for 1975 does not match the IRS schedule. It repeats the column for married people filing separately. We do not use it.

### Why the end of the 1988 band is approximate

A 5 percent surtax on top of 28 percent made the 33 percent band. Up to $89,560, it took back the benefit of the 15 percent bracket. Past that, it went on to take back personal exemptions: $546 of tax for each one, which is 5 percent of $10,920. So the band ran $10,920 longer for each exemption. We stop at $89,560.

## Changing the amounts to 2027 dollars

Each start is multiplied by 2027 prices over that year's prices, then rounded to the nearest dollar. Prices are the Consumer Price Index for all urban consumers, CPI-U (BLS series CUUR0000SA0).

| Input | Value | Where it was confirmed |
|---|---|---|
| 1975 average | 53.8 | BLS series report, downloaded by Mark. CBO's copy gives 53.825 |
| 1988 average | 118.3 | The same. CBO's copy gives 118.275 |
| 1995 average | 152.4 | The same. CBO's copy gives 152.383 |
| 2025 average | 321.943 | BLS's data service. BLS has no October 2025 figure, because of the shutdown |
| 2026 change | 3.8 percent | [CBO, December 2026](https://www.cbo.gov/publication/63032), Table 1. Mark supplied the page as a PDF |
| 2027 change | 2.4 percent | The same |

CBO's copy is its [historical economic file](https://github.com/US-CBO/cbo-data/blob/c22d416f24055a05cbdf0b49dde4b99f66be66e2/data/economic/historical_economic/annual_cy_2026-02.csv). It is adjusted for the seasons, so it can differ slightly from the BLS series. BLS's site refused automated reading, so Mark downloaded the [BLS series report](https://data.bls.gov/timeseries/CUUR0000SA0) for 1975 to 1995 on December 31, 2026.

**2027 prices:** 321.943 x 1.038 x 1.024 = **342.197**. This is a projection. The multipliers are 6.3605, 2.8926, and 2.2454.

**A known shortcut.** CBO's 3.8 and 2.4 percent run from one fourth quarter to the next. They are not changes in the yearly average, and we apply them to a yearly average. As a check, we started from BLS's average for July to September 2026 and followed CBO's quarterly path in the same table. That gives a 2027 average of about 343.4, or 0.4 percent higher. That is small next to the other rough parts here, so we kept the simpler method.

**A different index would give lower amounts.** The IRS now adjusts brackets with a chained index, which rises more slowly.

## Fitting 1975 into 15 brackets

The rule:

1. Keep the lowest rate, 14 percent, and the top rate, 70 percent, as they are.
2. Merge only neighbors of the same width.
3. For each merged span, use the rate that gives the same tax at the end of the span.
4. The result must have 15 brackets or fewer, and each merged rate must come out exact to a tenth of a point, because our links hold one decimal.

More than one set of merges can fit that rule. We picked this one before any run:

| Span, 1975 dollars | Old rates | Merged rate |
|---|---|---|
| $500 to $2,000 | 15, 16, 17 | 16 |
| $2,000 to $6,000 | 19, 21 | 20 |
| $6,000 to $10,000 | 24, 25 | 24.5 |
| $10,000 to $14,000 | 27, 29 | 28 |
| $14,000 to $18,000 | 31, 34 | 32.5 |
| $18,000 to $22,000 | 36, 38 | 37 |
| $38,000 to $50,000 | 55, 60 | 57.5 |
| $50,000 to $70,000 | 62, 64 | 63 |
| $70,000 to $90,000 | 66, 68 | 67 |

Kept as they were: 14% from $0, 40% from $22,000, 45% from $26,000, 50% from $32,000, 69% from $90,000, and 70% from $100,000. That makes 15 brackets.

**What merging changes:** nothing at the start or end of any span. Inside a span, the tax is off by at most $150 in 1975 dollars, at $44,000. That is about $950 in 2027 dollars.

## What these leave out

- **Everything but the rates.** They use today's income, deductions, and credits. Deductions, capital gains rules, and tax shelters were different then.
- **The 1975 limit on wages.** In 1975, wages were taxed at no more than 50 percent. We can't build that in, so 1975 cannot match exactly.
- **Real joint schedules.** Our editor moves couples' brackets in tandem with single ones. The old joint schedules were not built that way, so couples' amounts are approximate.

## Can the engine do this?

Yes, with no change. It compares the old and new rate in each slice of income, so a rate that goes down, as in 1988, is handled like any other.

# Results

Run after the method was committed. Nothing was adjusted. There is no published estimate to compare these with.

| Example | Borrowed in 2028 | Range | Share of the gap closed |
|---|---|---|---|
| Today's law | $2.08 trillion | | |
| 1975 rates, simplified | $1.03 trillion | $707 billion to $1.41 trillion | 50.7% |
| 1988 rates | $1.72 trillion | $1.72 trillion to $1.73 trillion | 17.5% |
| 1995 rates | $1.56 trillion | $1.54 trillion to $1.59 trillion | 25.0% |

- **The narrow ranges for 1988 and 1995 do not mean we are sure.** The range covers only how much people respond. The page says this under "Details."
- **"How sure are we?"** says "No CBO estimate for this. We have no official estimate for this change." for all three. That is the site's wording when bracket starts move. The details add that the change has not been checked. For 1988 and 1995 they also say that we have not checked any rate cut.
- **Where it is:** the numbers are in `data/past-rates.json`, built by `data/build_past_rates.py`. The tests are in `tests/past-rates.test.js`.
