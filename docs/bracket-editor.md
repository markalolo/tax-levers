# Bracket editor: method and results

**Where this stands:** **pass** on both graded rows, 3.6 percent below and 15.8 percent above Penn Wharton. But on the ungraded $2.5 million row we are **far too high**. See the results at the end. Mark approved the method on December 29, 2026, before any engine code.

This covers Stage 5, Parts 1 and 2. Interest savings (Part 3) will get its own page.

## Written before any run

**This is not a blind test.** We saw the 10-year totals while planning. We opened the full tables before writing this page. They are in [data/bracket-tests.json](../data/bracket-tests.json).

### What the editor does

People can set any rate from 0 to 70 percent, move where a bracket starts, remove a bracket, or add one. The engine turns that into added revenue for each year.

## What other groups say

All of these measure against extending the 2017 tax law. They cover 2026 to 2035, in billions of dollars. Penn Wharton uses fiscal years. The Tax Foundation's page does not say which kind of year it uses.

| Change | Penn Wharton | Tax Foundation | Role |
|---|---|---|---|
| 39.6% top rate, starting near $547,000 single, $615,000 married | 401.6 | 409.0 | **Test**, against Penn Wharton |
| New bracket over $1 million | 222.4, at 39.6% | 274.8, at 40% | **Test**, against Penn Wharton |
| New 39.6% bracket over $2.5 million single, $5 million married | 22.3 | 67.3 | Reported, not graded |

- **The $59 billion figure in the plan was wrong.** It came from a forum post. The Tax Foundation's own page says 67.3 billion.
- **On the last change, the two groups are three times apart.** That is worth showing readers.
- The Tax Foundation figures above leave out economic effects. With them, they fall to 187.5, 114.9, and 18.4 billion.
- Penn Wharton's page does not say whether its figures include economic effects. It also does not say how much it expects people to respond.

## The math

### Step 1: how income is spread inside a bracket

The IRS tables give the number of returns in each bracket and the income they have there, for each of the four filing statuses. They do not say where inside the bracket people sit. We need that to move or add a bracket start.

- **Every bracket but the top:** an exponential curve. It has one setting, picked so the curve matches the IRS count and income exactly. This is the same curve that `engine/older-law.js` already uses.
- **Top bracket:** a Pareto curve, matched to the same two numbers. The number of people above an amount x is `returns x (start / x)^a`, where `a = 1 + returns x start / income in the bracket`.

We looked at the IRS numbers to be sure these curves can be fitted. They can, for all 28 groups. In the top bracket, `a` comes out at 1.66 for joint filers, 1.34 for separate, 1.62 for heads of household, and 1.52 for single.

**Not the mockup's curve.** The mockup uses a different curve inside brackets. At a bracket's start, it can put no one there or an unlimited crowd. The exponential curve does neither.

### Step 2: match dollars from different years

The curves use 2023 brackets. Brackets move each year. So we match by position, not by dollars:

- **Inside a bracket:** a start 40 percent of the way through that year's bracket goes 40 percent of the way through the 2023 bracket.
- **In the top bracket:** a start at 1.5 times that year's top bracket start goes to 1.5 times the 2023 start.

### Step 3: scale to CBO

Cut the income range at every old and new bracket start. Each piece then has one old rate and one new rate.

- A piece's income is its share of the bracket on our curves, times CBO's projected income in that bracket for that year.
- The total income of the people who top out in a piece comes from the curves too. It is scaled by CBO's projected income in the bracket over the IRS 2023 income taxed at that rate.

The second scale is the one today's engine uses. Keeping it is what lets the match test below work.

### Step 4: added revenue for one year

For each piece, with rates written as decimals:

- **Before behavior:** (new rate - old rate) x income in the piece.
- **Behavior:** response x ln((1 - new rate) / (1 - old rate)) x all ordinary income of the people who top out in the piece x new rate.

The response depends on the bracket people are in today. People respond only to the rate on their next dollar.

### Step 5: fiscal years

Same as today's engine. A fiscal year gets 75 percent of its own calendar year and 25 percent of the one before.

### Step 6: filing statuses

The page takes single starts only. Each one moves by position (Step 2) into the brackets for the other statuses. Above today's top bracket:

- Joint filers start at 1.2 times the single amount.
- Heads of household start at the same amount as single.
- Separate filers start at half the joint amount.

The engine also accepts a separate start for each status. Only the tests use that.

## How much people respond

### Today's brackets from 24 percent up

No change from version C. The middle is 0.15 for the 24 and 32 percent brackets and 0.35 for the top two.

### The bottom three brackets

Version C uses zero. That fits CBO's 2 point options but is too generous for a big change.

**What the research says:**

| Study | Finding |
|---|---|
| [Kleven and Schultz, 2014](https://researchonline.lse.ac.uk/id/eprint/66122/1/Kleven_Estimating%20taxable%20income_2016.pdf), Table 7, page 294 | Danish labor income. 0.10 to 0.11 for one large reform, and 0.02 to 0.04 for later, smaller ones |
| The same study, page 294 | 0.2 to 0.3 for the group with the very largest changes |
| [Gruber and Saez, 2000](https://eml.berkeley.edu/~saez/w7512.pdf), Table 8 | US taxable income. 0.18 for incomes of $10,000 to $50,000 and 0.11 for $50,000 to $100,000, in 1992 dollars. The error margins are large enough that neither is clearly different from zero |

In the large Danish reform, the share people kept of their next dollar changed by between -20 and +42 percent (page 285).

**The rule we picked:**

| Size of the change | Low | Middle | High |
|---|---|---|---|
| Up to 2 points | 0 | 0 | 0.15 |
| In between | 0 | Rises in a straight line | Rises in a straight line |
| Large | 0 | 0.11 | 0.25 |

- **"Large"** means the share people keep changes by 20 percent or more. That is 18 points for the 10 percent bracket, 17.6 for the 12, and 15.6 for the 22. The line is measured in points between 2 and that number.
- **Up to 2 points** nothing changes from version C.
- The rule is the same for raises and cuts.

**What is judgment here:** the straight line, the 20 percent mark, and the 0.25. The two studies support the general size, not the exact shape. No published estimate we have found tests it. The Danish figures also cover labor income only, and most people there faced higher tax rates.

**This does not affect the Penn Wharton rows.** They only change incomes in today's top two brackets.

## Checks before the Penn Wharton run

These must pass first. None of them uses Penn Wharton's numbers.

1. **Nothing that works may change.** With only rates changed, and version C's responses passed in, the new engine must match today's engine within 0.1 billion. That applies to every year and the 10-year total. We will check each rate alone, all seven, the top four, and the top two, up and down 2 and 5 points.
2. **The curves match the IRS.** Returns and income in all 28 groups, to within rounding.
3. **Splitting a bracket changes nothing.** Adding a start with the same rate on both sides gives zero.
4. **Removing a bracket equals setting its rate to the one below.**
5. **Worked by hand:** one new bracket in the top bracket, with no behavior.
6. **The low-end rule** gives version C's values at 2 points, the full values at the large mark, and no jumps in between.
7. **Bad input is refused:** rates outside 0 to 70, starts that repeat or run backward, and a schedule with no bracket at zero.

The current site allows 5 point changes. Past 2 points, the new low-end rule will give slightly different answers from today's site. That is intended. It is why the first check passes in version C's responses.

### Result of the checks

All seven pass. They are in [tests/brackets.test.js](../tests/brackets.test.js) and run with `npm test`. The engine is [engine/brackets.js](../engine/brackets.js).


**Changed on this page since Mark approved it,** all before the comparison. The math did not change.

- Where the yearly bracket starts are stored
- That the billion-dollar ranges decide a pass
- The starts used for the Tax Foundation's 40 percent option, which is not graded
- The weak spot about very high rates

## The test

### Setup

- **Income:** CBO's February 2026 projections, calendar years 2026 to 2035.
- **Years:** the change starts January 2026. The total covers fiscal years 2026 to 2035.
- **Responses:** version C, middle. The low and high ends give the range.

| Row | Single | Head of household | Joint | Separate |
|---|---|---|---|---|
| 1. Old top bracket, 2026 dollars | 546,750 | 580,950 | 615,100 | 307,550 |
| 2. Over $1 million, 2025 dollars | 1,000,000 | 1,000,000 | 1,000,000 | 500,000 |
| 3. Over $2.5 million, 2025 dollars | 2,500,000 | 2,500,000 | 5,000,000 | 2,500,000 |

- **Row 1:** the starts are CBO's June 2024 projections for 2026, when the old brackets were due to return. Penn Wharton prints $547,000 and $615,000, which match. It gives no figure for the other two statuses. The Tax Foundation uses 546,750 for heads of household. We use CBO's.
- **Row 3:** Penn Wharton names only married joint filers as different. We read that as 2.5 million for everyone else.
- **Moving starts from year to year:** every start, for every status, grows with the single filers' top bracket start in CBO's February 2026 tax parameters file (`tp_bracket_7_single`). Rows 2 and 3 grow from 2025, so their 2026 starts are already 2.3 percent higher. Row 1 grows from 2026. Results are rounded to the nearest dollar.
- **Where the yearly starts are:** `data/bracket-starts.json`, copied from the raw CBO file by `python -I data/build_brackets.py`.

### Pass rule

Approved by Mark on December 29, 2026, before any run. Copied from PLAN.md:

- **Pass:** our 10-year total is within 20 percent of Penn Wharton's on both of the first two rows. That means **321 to 482 billion** on the first and **178 to 267 billion** on the second.
- **The billion-dollar ranges decide it.** They are what Mark approved, and they are rounded.
- **If either row misses:** do not adjust the math to fit. Report it and discuss with Mark.
- **Row 3** is reported, not graded.

We will also report each year, our range, and how the Tax Foundation compares. Its $1 million option uses a 40 percent rate and the same start for every filing status, so it gets its own run. Its page doesn't say which year's dollars its starts are in, so we use 2025. None of that is graded.

### What a pass would and would not mean

- **It would** support adding a bracket or moving a start at high incomes.
- **It would not** support big changes lower down, such as one flat rate or removing the 12 percent bracket. No test here covers those. The site has to say so.

## Known weak spots

- **Different projections.** Penn Wharton used its own model in May 2025. We use CBO's from February 2026, after the 2025 tax law passed. Some of any miss may come from that, and we can't separate it out.
- **The very top rests on the Pareto curve.** It is fitted to two numbers for each filing status. Nothing in our files checks it at $1 million or $2.5 million. Row 3 depends on it most.
- **The first year.** We assume 75 percent of a full year. Penn Wharton's first year is a smaller share of its second year than that: 67 percent on row 1 and 62 percent on row 2. We expect to run high in 2026.
- **One response for everyone in a bracket.** People with $5 million may respond more than people with $700,000. If so, we run high on rows 2 and 3.
- **Bunching is left out.** Some people would keep income just under a new start.
- **The new rate applies to all the income people stop reporting.** With a big change, some of it would have been taxed in a lower bracket.
- **Very large changes.** The formula overstates the response when a rate moves a lot. Going from 37 to 70 percent, it takes away about 26 percent of income, where the exact form takes about 23. We keep it because today's engine uses it. It hardly matters for a 2.6 point change.
- **Very high rates.** At the high end of the range, raising the 22 percent rate past 66 percent starts to lower revenue. The middle estimate does not do this for any of the bottom three rates, up to 70 percent. We found this when checking the finished engine, after the method was approved.
- **2023 shape.** The spread of income inside each bracket, and the mix of filing statuses, stay as they were in 2023.
- **Other taxes and credits** are left out, including the alternative minimum tax and capital gains.

# Results of the first run: pass, with a problem at the very top

Run once, on December 29, 2026, after the engine was committed and pushed (`0f29049`). Nothing was adjusted. This is **not a blind test**. To repeat it: `node tests/compare-brackets.js`.

10-year totals in billions, 2026 to 2035:

| Change | Ours | Our range | Penn Wharton | Difference | Approved range | Result |
|---|---|---|---|---|---|---|
| Old top bracket at 39.6% | 387.0 | 289.1 to 471.8 | 401.6 | **-3.6%** | 321 to 482 | In range |
| New 39.6% bracket over $1 million | 257.5 | 194.1 to 312.4 | 222.4 | **+15.8%** | 178 to 267 | In range |
| New 39.6% bracket over $2.5 million | 103.5 | 78.4 to 125.2 | 22.3 | **+364%** | Not graded | Far too high |

Against the Tax Foundation, not graded:

| Change | Ours | Tax Foundation | Difference |
|---|---|---|---|
| Old top bracket at 39.6% | 387.0 | 409.0 | -5.4% |
| New 40% bracket over $1 million | 291.5 | 274.8 | +6.1% |
| New 39.6% bracket over $2.5 million | 103.5 | 67.3 | +53.8% |

## What the run shows

1. **Both graded rows are in range, so it passes.** The second one is not far from the edge.
2. **The higher the new bracket starts, the higher we run.** This holds against both groups. We go from slightly low, to somewhat high, to much too high.
3. **The $2.5 million row is not usable as is.** We are 4.6 times Penn Wharton and 1.5 times the Tax Foundation. Both of their numbers are below the bottom of our range. The two groups also disagree with each other, but we are outside both.
4. **The first year.** We expected to run high in 2026. On row 1 we did not: 23.5 against 23.6. On row 2 we did: 15.7 against 12.3.
5. **The yearly pattern** on row 1 stays within 2.1 billion of Penn Wharton every year. On row 2 our lead grows from 2.2 billion in 2027 to 4.5 billion in 2035.

**We have not tested any cause.** Two weak spots written down before the run point this way. The Pareto curve may put too much income at the very top, and people with the highest incomes may respond more than we assume.

**What this supports:** moving or adding a bracket at high incomes, up to about $1 million. It does not support our number for a bracket that starts at $2.5 million. Between those two we have no test.

# Decision: show it with a warning

Mark chose this on December 29, 2026, after seeing the results. The math stays as it is.

People can still start a bracket above $1 million for single filers. When they do, the page must:

- Say that our number runs high there, and that it runs higher the further up the bracket starts.
- Show both groups' numbers for a 39.6 percent bracket over $2.5 million single, $5 million married: 22 billion from Penn Wharton and 67 billion from the Tax Foundation. Show ours for the same change beside them: 104 billion. (The exact figure is 103.475, so the page shows 103.5. The 104 came from rounding twice.)
- Make clear those figures are for that one change, not for whatever the person has set.
- Say that both groups' numbers fall below our range, so our range does not cover the doubt here.

## Sources

- Penn Wharton: [Raising Top Ordinary Rates, May 5, 2025](https://budgetmodel.wharton.upenn.edu/p/2025-05-05-raising-top-ordinary-rates-options-for-reform-under-tcja-extension/), updated May 8
- Tax Foundation: [Raising the Top Income Tax Rate, April 28, 2025](https://taxfoundation.org/blog/trump-millionaire-tax-raising-top-income-tax-rate/)
- Income and brackets: IRS Tables 3.4 and 3.6 for 2023 and CBO's projections, listed in [data/inputs.json](../data/inputs.json) and [data/older-baseline-2024.json](../data/older-baseline-2024.json)
- All retrieved December 29, 2026
