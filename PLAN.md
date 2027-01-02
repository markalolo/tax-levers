# Tax Policy Simulator: Build Plan

The site's name is **The Federal Gap**, and its address is https://thefederalgap.org. Mark chose both on December 30, 2026. `tax-levers` was the working name. The GitHub repo and the Cloudflare Worker keep it.

## Goal

A free public website where anyone can move federal tax levers and see, right away, the estimated change in federal revenue, the deficit, and what sample households pay. Every result shows a range, not just one number.

It is a teaching tool. It is not an official score, tax advice, or an argument for any policy.

## Ground rules

1. Runs entirely in the browser. No accounts or server code. **Changed by Mark on December 31, 2026:** Cloudflare Web Analytics stays on, so the site counts visits. Nothing else about visitors is collected. See "Counting visits" in docs/going-live.md.
2. Plain HTML, CSS, and JavaScript modules. No framework and no build step.
3. Nothing to install on Mark's laptop. Work happens in Claude Code cloud sessions connected to a GitHub repo. Tests run there.
4. Every input number is stored with its source link, year, and retrieval date.
5. Never invent or fill in a missing number. If a source can't be reached, stop and say so.
6. Plain language, no em-dashes. Neutral wording: say "raises" or "lowers," never "fair" or "unfair."
7. No pull requests. At the end of each stage, show Mark the result and stop. Work goes to the `dev` branch first, and to `main` only after he says yes.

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
  - **Replaced by Stage 5:** the 5 point limit and the fixed set of seven rates.
- Large result at the top: 10-year change in revenue, with its range.
- Side-by-side CBO comparison. When the sliders match a change CBO has scored, show CBO's 10-year number next to ours, with the percent difference, a link to CBO's page, and a plain reason for the gap. For any other setting, say that CBO has not published a matching estimate.
- Change in the deficit against CBO's baseline. Leave out interest savings at first and say so.
- Six sample households, with tax before and after. Vary income, filing status, and children.
- A shareable link that holds the slider settings.
- A reset button and a "How this works" page with sources, method, test results, and limits.
- Works well on a phone, by keyboard, and with a screen reader.

Household results must use current-year brackets and deductions from the IRS, not 2023 values.

**Done when:** Mark has tried it on his phone and a friend can use it without instructions.

## Stage 3: Moved

Putting the site online is now Stage 7, after the new home page.

## Stage 4: Add levers one at a time

Test every lever against a published estimate wherever one exists. Where none exists, the lever can still go live, but the page must say plainly that the number is our own estimate and show its range. A lever that fails a test it could have passed does not go live as is.

The last sentence keeps two decisions in place: the earnings cap and the corporate rate both scale CBO's own numbers, because our own math for each failed its test. The cap showed CBO's numbers for information only until December 29, 2026. See "The cap counts, and the rate goes up to 4 points" below.

| Order | Lever | Test against | Notes |
|---|---|---|---|
| 1 | Social Security payroll rate | CBO payroll options | **Built.** Slider from no change to 4 points higher. CBO's tests cover 1 and 2. Employers' share affects wages, which offsets some income tax |
| 2 | Social Security earnings cap | CBO option 49: 1,827 to 1,893 billion | **Built, and it counts in the balance.** Three choices that scale CBO's number, with no slider and no range. Our own math failed its test twice and is not used. 1,893 gives no added benefits; 1,827 is net of added benefits. See docs/combining.md and docs/social-security-cap.md |
| 3 | Corporate rate | CBO option 51: 310 billion | **Built.** Confirmed: 2 points, from 21 to 23 percent. **Decided: slider from 21 to 23 percent that scales CBO's own number.** Our math failed its test, 30 to 63 percent too high. Can't be calculated together with other levers, so the site must say so. See docs/corporate-rate.md |
| 4 | Standard deduction | Find a published score | Needs household-level data |
| 5 | Child tax credit | Find a published score | Needs household-level data |

### The cap counts, and the rate goes up to 4 points

**Asked for by Mark on December 29, 2026:** "I'd like the home page calculations to include cap changes on social security and also to accept [up] to 4% increases in the payroll tax rate." We read the second part as 4 percentage points, from 12.4 to 16.4 percent.

On accuracy, Mark said: "We are building a model, it has assumptions. It's OK if the numbers aren't perfect. We try to get them to match the CBO where the scenarios line up."

This replaces three decisions: the cap was information only, the rate slider stopped at 2 points, and a rate 3 or 4 points higher was carried but not counted.

- **Built and public.** The method, check, and amounts are in docs/combining.md.
- **The check:** taxing pay above $250,000 came out 12.0 percent above CBO's December 2024 number. By the rule set first, that is close, not a pass. It was not blind, and nothing was adjusted.
- **Not tested against any estimate:** raising the cap in steps, a cap change with a higher rate, and rates more than 2 points higher. The pages say so.
- **Still to do:** try it on a real phone and with a screen reader.

**When CBO publishes its next projections,** follow the checklist in docs/cbo-update.md.

### Come back to this: a Social Security cap formula that works

**Looked at again on December 29, 2026. Decided by Mark: no third try for now, and the site keeps CBO's numbers.** No source we found says how much pay CBO expects to move away from the tax, or what tax that pay still owes. Reopen this only if a source for those sizes turns up. The research is at the end of docs/social-security-cap.md. It also lists estimates we have kept unseen, so do not open those.

For now, the site scales CBO's number for the earnings cap. We still want our own formula that passes its test. This is about lever 2 only. The payroll rate lever (lever 1) keeps its formula.

What to work out next time, with details in docs/social-security-cap.md:

- **Why 2026 is different.** The same math missed the 2026 row by 21 percent but the 2018 and 2020 rows by only about 5 percent.
- **The first year.** Our first year came out far too high.
- **How much pay gets shifted.** We don't know the size of the response CBO uses. Other groups' estimates vary widely, and CBO's is the lowest we found.

Any new try is a "second try, after seeing the answers" and must say so.

CBO's list of options: https://www.cbo.gov/system/files/2026-12/62259-Summary-Table.pdf

Levers 4 and 5 can't be done well from IRS summary tables. Before starting them, look at PolicyEngine's data and license, and see whether results can be calculated ahead of time and shipped as small files.

Once two or more levers are live, calculate them together. Do not add separate estimates, because levers change each other's results.

**How it is done now:** docs/combining.md. The brackets and the Social Security rate are calculated together. The corporate number can't be, so it is added on its own line and has no range. Levers 1 to 3 are on the home page. What was checked, and what was not, is in docs/away-log.md.

## Stage 5: The bracket editor

**Goal:** people can redesign the income tax brackets and see whether money in matches money out.

**What people can do**

- Set any rate from 0 to 70 percent. This replaces the 5 point limit.
- Move where a bracket starts.
- Remove a bracket. Its income is then taxed at the rate just below.
- Add a bracket at any income.

**Not included:** new kinds of taxes, such as a sales tax or wealth tax.

The method is in docs/bracket-editor.md. **Approved by Mark on December 29, 2026,** before any engine code or run. The engine is built in engine/brackets.js and passes its own checks. **First run: pass,** 3.6 percent below and 15.8 percent above Penn Wharton on the two graded rows. On the ungraded $2.5 million row we are far too high, 4.6 times Penn Wharton. **Decided by Mark:** brackets can start above $1 million, but the page warns that we run high there and shows both groups' numbers. Details are in docs/bracket-editor.md.

Do Parts 1 and 2 before any page work. Commit the math before running the tests, then stop for Mark's review of the results.

### Part 1: the math

1. **How income is spread inside a bracket.** The IRS tables give the number of returns and the income in each bracket for each filing status. Fit a smooth curve that matches both exactly. Above the top bracket, use a Pareto curve that matches the IRS count and income there. The mockup (`assets/budget-page-mockup.html`) has a working version, not yet tested against published estimates.
2. **Scale to CBO.** Keep CBO's projected income in each current bracket, as version C does now.
3. **Must not change what works.** With only rates changed, results must equal the current engine to within 0.1 billion. Make this an automatic test. Run it with version C's responses passed in, because step 5 changes the low end.
4. **Behavior.** Keep version C's responses, assigned by the bracket people are in today.
5. **Fix the low end.** Version C assumes no response at all in the bottom three brackets. That is reasonable for 2 points and too generous for 18. Find published research for large changes, and write down the choice before running it.
6. **Filing status.** **Decided by Mark:** couples' brackets move in tandem with the single ones, and the page has no separate control for them. Single parents' brackets move the same way. Above today's top bracket, couples start at 1.2 times the single amount, the same ratio as today's top bracket. The Penn Wharton options set couples differently, so the engine must accept separate starting points for each filing status. Only the tests use that.

### Part 2: the tests

CBO's current options only raise rates, so these come from other groups.

| Change | Estimate, 10 years | Source |
|---|---|---|
| 39.6% top rate, starting near $547,000 single, $615,000 married | $402 billion | Penn Wharton Budget Model, May 2025 |
| New 39.6% bracket over $1 million, all filers | $222 billion | Penn Wharton Budget Model, May 2025 |
| New 39.6% bracket over $2.5 million single, $5 million married | $22 billion | Penn Wharton Budget Model, May 2025 |
| The same change | $67 billion | Tax Foundation, April 2025. Replaces the $59 billion first seen in a forum post |

Sources: https://budgetmodel.wharton.upenn.edu/p/2025-05-05-raising-top-ordinary-rates-options-for-reform-under-tcja-extension/ and https://taxfoundation.org/blog/trump-millionaire-tax-raising-top-income-tax-rate/

- **These are not blind tests.** The numbers were seen while this plan was drafted. The mockup's math was not compared with them or adjusted to them.
- They measure against extending the 2017 tax law and start in 2026. Use matching projections and years, or say why that can't be done.
- **Pass rule, approved by Mark on December 29, 2026, before any run:** our 10-year total is within 20 percent of Penn Wharton's on both of the first two rows. That means 321 to 482 billion on the first and 178 to 267 billion on the second.
- **If either row misses:** do not adjust the math to fit. Report it and discuss with Mark.
- **The last change is reported, not graded.** Both figures are now confirmed at the source. The experts are three times apart. That is worth showing readers.

### Part 3: interest savings

Closing the gap lowers future interest. Leaving that out overstates what balance takes over ten years.

- Method: CBO's projected average interest rate times the borrowing avoided so far.
- First check: applied to CBO's own spending freeze scenario, this gives 303 billion in interest saved over 2027 to 2036. CBO's figure is 298 billion.
- **Done, December 29, 2026.** It also passed a blind test on three more CBO scenarios, within 2 percent on each. See docs/interest-savings.md.

## Stage 6: The home page

**Built December 29, 2026, and not done yet.** All ten points below are on the page, in `site/`. Still to do:

- Mark tries it on his phone.
- A friend tries it without instructions (see "Done when").

The Social Security and corporate levers were added later the same day. See Stage 4.

Mockup: `assets/budget-page-mockup.html`. Open it in any browser. It is a reference, not site code.

1. **Order:** the big picture, money in, money out, the gap, then the bracket editor.
2. **Main scale:** per $1,000 spent, with a switch to billions of dollars. **Changed December 30, 2026:** the switch now says "Total dollars." Any amount of $1,000 billion or more reads in trillions. Only tables whose caption says "billions of dollars" stay in billions. The rule is in `site/format.js`.
3. **Actual results for finished years.** Use CBO's summary for fiscal year 2026: https://www.cbo.gov/publication/61986. The February 2026 projection for that year missed by 139 billion on the deficit and 245 billion on tariffs. Update every projection when CBO's next baseline comes out. **Done December 29, 2026.** The page shows actual results for 2026 and 2025, both from that report so they can be compared, and actual debt from the Treasury. The report does not split spending into standing law and yearly votes, so that part shows 2025. The tax math still uses the February 2026 projections, kept apart in `data/budget.json`.
4. **One balance year:** 2028, the first full year after a January 2027 change.
5. **Say deficit, not debt.** Closing the yearly gap stops new borrowing. It does not pay off what is already owed.
6. **How sure are we:** one box that changes with the settings: checked against CBO, near what CBO has tested, beyond the CBO estimates we use, or no CBO estimate. For a bracket that starts above $1 million, it shows the warning in docs/bracket-editor.md. **Changed December 30, 2026:** one line is always shown once something has changed. The longer cautions are behind "Details."
7. **Households beside the editor,** so people see the cost along with the revenue.
8. **Say that this version changes taxes only** and that spending levers are planned. **Replaced December 29, 2026:** the balance counts spending changes too.
9. **A "How we got this" link beside each result,** pointing to sections of "How this works" for now and to research pages later.
10. **Share links must hold any set of brackets.** Old rate links should still open.

**Done when:** Mark has tried it on his phone, a friend can balance the budget without instructions, and that friend can explain the difference between the deficit and the debt.

**Later:** research pages with permanent addresses, one per lever, and spending levers on the same balance bar.

## Stage 7: Put it online

1. Connect the GitHub repo to Cloudflare as a static site.
2. Use the free Cloudflare address first. Buy a domain only if the site earns one.
3. Each approved change goes live automatically.

**Online at https://thefederalgap.org.** It first went online on December 29, 2026, at a free `workers.dev` address, which still works. Mark deployed it. Every push to `main` goes live, so work goes to `dev` first. See "The dev site" below. The settings are in `wrangler.jsonc`, `_redirects`, and `.assetsignore`, which lists every file that becomes public. When a page starts loading a new file, add it there. `npm test` fails if the list and the pages don't match. Mark's steps are in docs/going-live.md.

**The dev site.** Asked for by Mark on December 31, 2026. Work goes to the `dev` branch first. Mark reviews it at dev.thefederalgap.org, and it goes to `main` only after his yes. The dev site is its own Cloudflare Worker, `tax-levers-dev`, set up as the `dev` environment in `wrangler.jsonc`. The live site's settings did not change. Mark connected it in Cloudflare that day. The steps are in docs/going-live.md.

**Renamed December 30, 2026.** Mark changed the site's name from "Tax levers" to "The Federal Gap" and gave it the address thefederalgap.org. Every page has the new name at the top, in its title, and in its link preview. Research pages say "The Federal Gap research." Each page also names its thefederalgap.org address as its main one, so search engines know which address to list. A test checks that. **Do not rename the Worker or the repo.** "tax-levers" stays in `wrangler.jsonc`, and a build fails if it does not match Cloudflare. The tab icon and `assets/budget-page-mockup.html` did not change. The steps for the domain are in docs/going-live.md.

**Link-preview picture, December 30, 2026.** Mark supplied `site/preview.png`. Every page names it, with its size, a description, and the large card style. Its numbers, $731 collected and $269 borrowed for every $1,000 spent, are the 2026 results. If those numbers change, the picture and its description must change too. A test checks the tags, but it cannot read the picture.

**Addresses without `/site/`, December 30, 2026.** Mark asked for the home page to be at thefederalgap.org itself. `_redirects` now serves the pages at short addresses, such as thefederalgap.org/spending. The files did not move, so the docs and private files stay apart from the pages. Older links that have `/site/` in them go on to the short address, and keep the plan after the `#`. How it was tested is in docs/going-live.md.

## Next: a page about balancing Social Security by itself

Asked for by Mark on December 29, 2026. The research, Mark's decisions, method, and test results are in docs/social-security-balance.md.

- **Step 1: built December 29, 2026, public since Mark's yes that day.** The page is `site/social-security.html`. It shows official estimates for 14 changes, one at a time. It was checked in a browser at phone and desktop width, and every typed fact was compared with its original page. Still to do: try it on a real phone and with a screen reader.
- **Step 2: combining changes. Test 3 passed on December 29, 2026,** on all six letters. The largest miss was 7.0 percent. Not built, because the design changed. See the next point.
- **Design change, asked for by Mark on December 29, 2026:** the retirement fund only, with one date (2032), bigger changes, and a tax rate change that can be picked with a cap change. The math is in `engine/retirement-fund.js`. This replaces the earlier decision to keep the two apart.
- **Its tests were run once on December 29, 2026, and did not all pass.** Today's law passed (R1). The rate and cap pair passed on the one official pair we found (R3). The split between the funds is within 1 year for every choice we planned (R5). Scaled rates were only close: one of four dates was a year early (R2). Removing the cap adds 12 years in our math and 6 in CBO's, past our 2-year stop line (R4). Nothing was adjusted. See "Results" in Part 5 of docs/social-security-balance.md.
- **Mark's decision, December 29, 2026, after seeing those results:** "Build it with clear notes." The page says our dates can be off by a year or more, shows CBO's date beside ours where there is one, and says a rate and cap mix was checked against only one official example. The grades stay as they are.
- **The new page is built, December 29, 2026,** and public since Mark's yes that day. It replaced the first version. It was checked in a browser at phone and desktop width. Still to do: a real phone and a screen reader. "Copy link" was tried in Chromium on December 30, 2026, and works.
- **Not on the page:** CBO's yearly numbers, because its workbook is not saved.
- **To update it:** save the new Trustees and actuaries' tables, then run `python -I data/build_social_security_page.py`. The facts typed at the end of that script and the words on the page have to be checked by hand.

## Next: a spending page that works with the home page

Asked for by Mark on December 29, 2026. **Mark approved the plan that day. Steps 1 to 5 are built and public.** The spending page has nine changes, using CBO's numbers, and the home page counts taxes and spending together. This replaces the earlier plan to change taxes only. Mark's decisions and the build steps are in docs/spending.md. Step 0, other groups' estimates and 2027 funding, was done that day. The interest math was also checked against CBO's own calculator, on amounts as large as 900 billion a year, and came within 2 percent. That check was only partly blind. Still to do: try it on a real phone and with a screen reader. "Copy link" was tried in Chromium on December 30, 2026, and works. Check the defense increase again after March 19, 2027, when short-term funding ends.

## Research pages

Asked for by Mark on December 30, 2026: a section of the site for the research, with one page of main findings and a page for each organization or report.

**Built and public that day.** There is an overview and 12 source pages in `site/research/`. How they are organized, and what was left out, is in docs/research-pages.md. Still to do: a real phone, a screen reader, and a full pass by keyboard.

**Spending since 1940.** Asked for by Mark on January 1, 2027. He approved the plan that day and chose 1940 to today, with national defense as the military group. He reviewed it on the dev site and approved it for the live site that day. It is a research page with charts. The sources, method, and checks are in docs/spending-history.md.

**The debt since 1940.** Asked for by Mark on January 1, 2027, as its own page. It shows the debt, how much was borrowed of every $1,000 spent, and what made the debt grow. Mark approved OMB Tables 1.1, 1.2, and 7.1 that day. He reviewed it on the dev site and approved it for the live site that day. See docs/debt-history.md.

## Refinement plan

Asked for by Mark on December 30, 2026: a review of the live site, and changes to make it easier for a first-time visitor. No math, data, or test rule changed.

**All 21 items are built, and public since Mark's yes that day.** The items and Mark's answers are in `REFINEMENT-PLAN.md`. The commits, the small choices made along the way, and what was not checked are in docs/away-log.md. Two ideas were left for later: research pages that carry a plan, and addresses without `/site/`, which were done later that day. Still to do: a real phone, a screen reader, Safari, and Firefox.

**Ten fixes after Mark tried the site, December 30, 2026.** Mark also opened the live site in Safari on a phone, and it worked. The fixes and the choices made are at the end of [docs/away-log.md](docs/away-log.md), under "Ten fixes." Still to do: a screen reader and Firefox.

## Rates from the past

**Decided by Mark on December 31, 2026:** three historical examples in their own row under "Try an example," headed "Rates from the past." The years are 1975, 1988, and 1995. The 70 percent limit and the 15 bracket limit stay, so 1975 is a simplified version. Bracket starts are converted to 2027 dollars by prices, and the page says so. They are for comparison only and change no engine math. The method and results are in docs/historical-examples.md. **Built that day, and public since Mark's yes on December 31, 2026.**

## Licenses and README

**Decided by Mark on December 31, 2026:** anyone may reuse this project if they give credit. The code is under the MIT License, in `LICENSE`. The words are under Creative Commons Attribution 4.0, in `LICENSE-CONTENT`. `README.md` says what each one covers and gives a credit line. Neither license file is published to the site. The Creative Commons text was copied from creativecommons.org that day. **Also decided that day:** the cleaned data files and the mockup in `assets/` are under MIT, and the two pictures in `site/` are under Creative Commons. The government's own figures are not covered by either.

## Not in this version

Capital gains, wealth tax, tariffs, state taxes, economic growth effects, accounts, and ads.

## Suggested folders

```
assets/          design mockups, for reference only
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
