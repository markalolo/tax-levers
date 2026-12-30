# Work done while Mark was away

On December 29, 2026, Mark asked Claude to keep working for 15 hours without checking in, accepted Claude's recommendations, and said work could be undone with Git. This log lists each piece, what Claude decided alone, and what is waiting for Mark.

**The last commit before this began is `b9233b1`.** The GitHub repo is private. Mark put the site online later that day. See docs/going-live.md.

## Done

| Piece | Commits | Result |
|---|---|---|
| Interest savings (Stage 5, Part 3) | `bb80cf5` and the one after it | Pass, within 2 percent of CBO on three blind scenarios |
| The new home page (Stage 6) | The commits after `000d995`, starting with `eb6b675` | Built and used in the browser at desktop and phone width. Not done until Mark and a friend try it |
| Social Security rate, corporate rate, and cap on the home page (Stage 4) | From `d0a50a7` | Built, tests pass, and checked in a browser by the coordinating session. See the limits below |
| Getting ready for Cloudflare (Stage 7) | The commits after that | Settings, publish list, tests, and steps written. Mark deployed it on December 29, 2026, and the live site passed its checks |

## Decided without Mark

- **Interest savings pass rule:** within 10 percent of CBO on each scenario.

For the home page:

- **2026 is shown as a projection.** CBO's page for the 2026 results showed a bot check, so we stopped there. The page says the real results are out and different, and links to them.
- **A button for 2025.** It is the latest actual year in our files. CBO's data file does not label it reliably. We call it actual because that year ended four months before CBO published the file.
- **Left off:** the mockup's numbers on replacing old debt (from GAO) and its 2026 actual results. Neither is in `data/`.
- **2028 uses CBO's spending as published.** It includes about 124 billion of payments that move into that year because of the calendar. The page says so.
- **"Balanced" counts interest saved.** Added revenue and interest are shown on separate lines.
- **A start can't pass its neighbors.** The page explains the limits instead of reordering brackets. The highest start is $100 million, and there can be up to 15 brackets.
- **A new bracket begins at the rate that income pays now,** so nothing changes until its rate moves.
- **Rates go in half points on the slider** and in tenths when typed.
- **The warning shows 103.5 billion, not 104.** The exact figure is 103.475.
- **"How sure are we" rules.** Any rate cut counts as beyond CBO's estimates, because CBO's are all increases. A "big change to the lower brackets" means more than 2 points on income below today's 24 percent bracket, or any bracket start changed there. The notice about untested interest shows when our 10-year interest is bigger than CBO's largest scenario, about 300 billion.
- **The high-bracket warning shows only above $1 million, not at exactly $1 million,** because that change was in the test. So the $1 million example shows no warning.
- **Spending groups.** Medicare is shown after premiums. "Everything else" is CBO's total less the other rows.
- **Link format:** `#brackets-2027-10_0-12_12800`, with each bracket as rate_start. The year says whose dollars the starts are in. The site writes it but does not use it yet.
- **Engine files.** `engine/budget.js` is new and only puts revenue and interest together. `engine/household.js` can now take any brackets. Its results for today's law and for rate changes are the same, and tests check that.
- **"The actual results are different."** The site says this about 2026 based on PLAN.md. We did not see CBO's page ourselves.
- **Seven examples.** Three are the changes CBO scored. The others are all rates down 2 points, a 39.6% bracket over $1 million, no 12% bracket, and one 22% rate.
- **The yearly chart is gone.** The yearly table is still there, with CBO's numbers when they match.
- **Old links open.** For the bottom three rates, changes past 2 points now give a slightly different answer than the old site did. That comes from the approved math in docs/bracket-editor.md.
- **`tests/bracket-rows.js` moved to `engine/`,** because the site uses it now. Nothing in it changed.

For the Social Security and corporate levers (method in docs/combining.md):

- **How they combine.** The Social Security math uses CBO's income tax rate on pay, moved in proportion to how your brackets change the average rate. No published estimate can test this, and the page says so.
- **The range** pairs every bracket result with every Social Security result and shows the lowest and highest. The corporate number goes in as one fixed amount. When it is the only change, no range is shown.
- **The cap is information only.** It overlaps with the Social Security rate and the top brackets, and CBO's two numbers are not enough to work that out. **Replaced December 29, 2026, at Mark's request:** the home page now counts the cap by scaling CBO's number. See [combining.md](combining.md).
- **The sliders:** Social Security from 12.4 to 14.4 percent, corporate from 21 to 23, in tenths. Social Security cuts are not offered, because they were never tested.
- **Households** show the workers' half of a Social Security increase on its own line. For couples above the cap, it shows the lowest and highest, because it depends on who earns what. Employers' half and the corporate rate are not in these amounts, and the page says so.
- **A new number:** the 2027 cap, $192,300. We read it in the Federal Register notice and stored it in `data/households-2027.json`.
- **Links:** `#plan-2027-ss_13.4-corp_23-` and then the brackets. Links with only brackets look the same as before, and old links still open.
- **Examples start over from today's law.** Two were added: Social Security up 1 point, and corporate at 23%.
- **The failed tests are shown** on "How this works," with a test that keeps the written numbers equal to the math.
- **Your name was taken out of five data files** that will be public. They said who copied the CBO tables. No numbers changed.

For Cloudflare:

- **The publish list blocks everything, then names 32 files.** A new private file stays private unless someone adds it.
- **The site's folders stay as they are.** The main address sends people to `/site/`.
- **We read the source of Cloudflare's deploy tool** (commit `d60b13a`), because its documentation does not say if this kind of list works. The source shows that it does. Git's own matcher gave the same 32 files.
- **Extra public addresses for each version are turned off.**

## The browser check for the new levers

The session that built this could not open a browser, because the preview server needed an approval that timed out. It ran both pages' scripts against a stand-in page instead. **The coordinating Claude session then checked commit `a50d7ca` in a browser.** No page, engine, or data file has changed since. It reported:

- At 375 pixels wide, the page stayed 375 wide, with no console errors. It also looked at the levers at desktop width.
- Three plans matched `engine/plan.js` run directly: Social Security up 1 point, corporate at 23%, and all seven rates up 2 with Social Security up 2 points and corporate at 22%.
- An arrow key moved the Social Security slider and updated the result and the link. A rate outside the limits showed the error. An old `#rates-` link opened correctly.
- "How this works" loaded with no console errors.

**Not checked:** a real phone, a screen reader, a full pass by keyboard, opening a `#plan-` link fresh, a successful "Copy link," or a real Cloudflare deploy.

## Waiting for Mark


1. **Confirm a note added to your decision.** In docs/bracket-editor.md, your warning said to show 104 billion for our number. We added a note saying the page shows 103.5, and why.
2. **CBO's actual results for 2026.** Open https://www.cbo.gov/publication/61986 in Chrome. We need money in and money out by category, the deficit, and the debt. Then we can replace the projection.
3. **Try the page on a phone, and drag a slider.** We checked it at phone width in a desktop browser, not on a real phone. One mouse drag worked, but the test tool flagged it as unreliable.
4. **Have a friend balance the budget** without instructions, then explain the difference between the deficit and the debt.
5. **Try it with a screen reader.** We checked the labels, the keyboard, and the spoken result text, but did not run a screen reader.
6. **Click "Copy link" once.** Our test browser blocked copying, so we saw only the backup, which shows the link to copy by hand.
7. **Try the new sliders on a phone** (Social Security and corporate), and open a copied link there.
8. **Done: the site is online.** Every push to `main` is now public, so Claude waits for your yes before each one.

# Refinement plan work, December 30, 2026

Mark asked for the work in [REFINEMENT-PLAN.md](../REFINEMENT-PLAN.md) to go on while he was away, under its own rules. None of it went to `main` until he said yes.

- **Branch:** `claude/jolly-hopper-zyrt01`. The session set this name, so `claude/refinement` was not used.
- **The last commit on `main` before this began:** `83e6038`.
- **Tests:** `npm test` passed before every commit.

**All 21 items, R1 to R21, are done. Nothing is waiting for Mark's decision.** L1 and L2 were left alone, as he asked. No engine, data file, or pass rule changed. Mark said yes, and it was merged into `main` the same day.

| Item | What | Commits |
|---|---|---|
| R1 | "Your plan and link" erases the plan | `eba367c` |
| R2 | One menu on every page | `5852cf5` |
| R3 | Two interest numbers on the home page | `806b709` |
| R4 | One rule for billions and trillions | `488df04` |
| R5 | One name for each thing | `29935af` |
| R6 | Social Security rate steps match on both pages | `7ca0cb8` |
| R7 | "Your plan so far" in one place | `106fd2d`, `8a76805` |
| R8 | Two benefit choices that look alike | `5868d15` |
| R9 | The Social Security page skips its own start | `af19075` |
| R10 | A shorter trip to the first control | `2437eab`, `de05566` |
| R11 | Less text before the first number | `88a5042` |
| R12 | Show how much of the gap is closed | `fe8c858` |
| R13 | A slimmer result box | `aeed9c9` |
| R14 | One verdict in "How sure are we?" | `3ba2d3e` |
| R15 | Name brackets by income | `b6883a6` |
| R16 | Fewer examples, and one that reaches balance | `55fb25e` |
| R17 | Keep the households in view | `b519f57` |
| R18 | A simpler key under the balance bars | `4cd5355`, `153d9d3` |
| R19 | A short version on "How this works" | `d00abde` |
| R20 | Mark spending choices that raise borrowing | `66e0f0d` |
| R21 | Small fixes | `c2c38c2` |

- **R7 has two commits.** The first picked up some R8 edits by mistake, and the second takes them out. To take R7 alone, take both.
- **R10 and R18 have later commits** that finish them. R10's second one needs R13 to R18.

## Not checked, for the refinement plan

- A real phone. The phone size was a 390 pixel wide window in Chromium.
- A screen reader.
- Browsers other than Chromium, such as Safari and Firefox.
- The tab icon and a link preview in real use. A preview needs a public address, so it can only be seen after a merge.
- What was checked in Chromium: every page at 390 and 1280 pixels wide, in dark colors, with no page errors, dead links within a page, or sideways scrolling. The home page was also checked with the Tab key at both sizes, and nothing that had the focus was hidden under the result box. "Copy link" was checked with the clipboard.

## Out of date in PLAN.md and CLAUDE.md

**Updated December 30, 2026,** after Mark said yes. This list is what was out of date when the work ended.

The plan for this work said not to edit `PLAN.md`. `CLAUDE.md` was left alone too.

- **`PLAN.md`, Stage 6, point 2** says the switch goes to "billions of dollars." It now says "Dollars," and totals read in trillions.
- **`PLAN.md`, Stage 6, point 6** describes one "How sure are we" box. It is now one line with "Details" behind it, and it shows only after something has changed.
- **`PLAN.md`** still lists the "Copy link" button as not tried on the spending and Social Security pages. It now works in Chromium. A real phone is still to do.
- **`PLAN.md`** does not mention this work or `REFINEMENT-PLAN.md`.
- **`CLAUDE.md`, "Decisions already made,"** says the Social Security rate goes up to 4 points higher. That is still true, but it now moves in whole points. The rule for trillions, the share of the gap closed, and the five examples are not listed there.

## Decided without Mark, for the refinement plan

- **R1, names.** The plan suggested `your-plan`, but the plan box already uses that name. The block is now `whole-plan`. Seven other names had the same problem, though nothing linked to them. They now start with `my-plan-`, and `brackets-done` is `editor-done`.
- **R2, the menu.** The link for the page you are on goes to the top of that page, so it always does something, even with a plan in the address. On the home page, "Change the taxes" goes down to the tax section. Research source pages mark nothing as current, because "Research" opens the overview.
- **R2, the second row.** The home, spending, and Social Security pages got an "On this page" row under the menu. "How this works" and the research pages keep the list they had.
- **R2, one more name.** On "How this works," the section called "Balancing Social Security by itself" is now "The Social Security page." That page also got a "Skip to the text" link, which it did not have.
- **R2, research pages.** Their menu links open the other pages at today's law, as before (D8).
- **R3, interest.** The second number is now "Net interest," CBO's name for it in the data file (`proj_outlays_net_interest`). The note gives both amounts, says why they differ, and says when the years differ too. Both amounts were already in `data/budget.json`.
- **R4, what counts as a total.** All the money in or out for a year, a year's deficit, what is still borrowed, the debt, and deficits added up over 10 years. These read in trillions from $1,000 billion up. Amounts for one kind of tax or spending, the size of one change (even over 10 years), and table cells stay in billions. The rule is written in `site/format.js`.
- **R4, the opening switch.** "Billions of dollars" is now "Dollars," because totals there read in trillions. The plan says to leave the opening section alone, but Mark's rule could not hold on one page without this.
- **R4, small changes.** With two decimals, both ends of a small range can read the same. The page then says, for example, "$2.07 trillion at both ends, after rounding."
- **R4, charts.** The deficit chart and the retirement fund chart now show two decimals and no "T," to match the text. The note above each says the bars are in trillions.
- **R4, left alone.** Numbers on "How this works" and the research pages stay as their sources print them.
- **R4, tests.** Words are now too rounded to check the math. So those tests compare the unrounded amounts with the engine, which is stricter than before, and then check that the page shows them.
- **R5, ranges.** When a range leaves something out, it is called a "Partial range." "How sure are we?" says what it leaves out. The spending page says it under "What to know before adding these up."
- **R5, what one choice does.** The lines under the Social Security rate, the cap, and the corporate rate now say "Lowers borrowing by," before interest. The amounts are the same. For "Raise the cap partway," the line leads with the amount after added benefits, which was already shown beside that choice, and then gives the two parts. "Added revenue" is still the name for all tax changes together.
- **R5, clearing buttons.** "Remove the spending changes" is gone. Each spending change still has its own "Remove" button. On the Social Security page, "Back to today's law" cleared only that page's choices. It is now "Start over" and clears the whole plan, as "Start over" does elsewhere.
- **R6, typed rates.** The box beside the slider takes only the five whole-point rates too, or the mismatch would have stayed. Any other rate gets a message that lists them.
- **R6, older links.** A link that holds a rate such as 13.9% still opens and still counts at 13.9%. The first move of the slider takes it to the nearest whole point. On the Social Security page, such a rate still shows no date, and the page now says it came from an older link.
- **R7, the box.** It is just under the result on the home, spending, and Social Security pages. It holds "Copy link to your plan" and "Start over," and on the home page "Reset the taxes." The list of choices is behind "See or remove your choices," so the box stays short. "How this works" has no result, so its box stays at the top. Its "Copy link" opens the home page.
- **R7, nothing moves under your finger.** `docs/spending.md` kept the box low so it would not push controls around. Now the page scrolls by the same amount when anything above a control changes size. We checked this in Chromium with the mouse and the keyboard, but not on a phone.
- **R7, a way back.** "Your plan and link" stays in the "Go to" row, and there is another link to the box after the last tax control.
- **R7, a note in the docs.** `docs/spending.md` and `docs/social-security-balance.md` say what was replaced.
- **R8, the two smaller raises.** Each choice has a line under it that says what it counts toward, what it does not, and how the other one differs. The benefits group on the Social Security page also says that neither of its choices counts in the budget.
- **R9, where links open.** A menu link opens a page at the top. "Copy link" adds the section, so a copied link opens on the choices. The address in the browser's bar does not name a section when it is in the long form, so copying it from there opens the page at the top.
- **R10, a shorter trip.** The button under the opening bars says "Try closing the gap." The steps drawing of the brackets moved from above the bracket rows to below them, so the first rate comes sooner. "How sure are we?" stays above the controls and gets short in R14, instead of moving below them, because it says how far to trust the result. The distance on a phone also depends on R11, R13, R14, R16, and R18, so it was measured again after those.
- **R11, less text first.** One sentence comes before the result. The rest went into parts that open: "Why 2028?" near the result, "More about these results" under the opening bars, and "About the projections" under the deficit chart. No words were dropped. The menu of taxes that used to be in the first paragraph is in the "Go to" row.
- **R12, the share of the gap closed.** It sits beside the headline, and its range is in the line below: "Gap closed: 1.1% to 1.8%." The plan expected 1.2% to 1.8% for that example. It was worked from rounded dollars. The unrounded low end is 1.13%, so the page says 1.1%. When borrowing rises, it says "the gap is 1.1% bigger." It shows one decimal, and never says 100% while something is still borrowed. No progress bar was added, because the striped part of the "Money in" bar already shows what is left.
- **R13, the box.** It now holds the headline, the share of the gap closed, and one line with the ranges and today's law. The 2036 line is just under it, with its own range. The note on why 2036 is less certain is under "Why 2028, and what about 2036?" on the home page. On the spending page it stays in the list "What to know." On a 390 pixel phone the box is about 105 pixels tall, or 124 at most in the plans we tried.
- **R14, one verdict.** One line is always shown: what our number was checked against, or that we have no official estimate. A bracket that starts above $1 million adds its warning to that line, not only to "Details." The box stays between the bars and the examples.
- **R14, where each caution lives now.** Cautions on one tax are in that tax's "How far to trust" part. Cautions on adding things together, on what the range leaves out, on rate cuts, on big changes to low brackets, and on interest are under "Details" in the box. The notes under the bars and in the 10-year section link there. Every caution that was on the page before is still on it.
- **R15, bracket names.** Rows read "Income up to $12,800," "Income from $12,800 to $52,025," and "Income over $661,375." The names change when a start moves. The worked example uses the first sample household and its standard deduction from `data/households-2027.json`.
- **R16, examples.** Cut from ten to five: top two rates up 2, all seven rates up 2, Social Security rate up 1, remove the cap, and one that reaches balance.
- **R16, the one that reaches balance.** It raises all seven rates by 18 points, the smallest equal rise in whole points that balances 2028 in our math. The plan's own try, 25 to 60 percent, also works, but its rates would have been our choice. Equal points are not a choice about who pays more. A test proves 17 is not enough and 18 is. The button says it goes beyond what we could check. `docs/combining.md` records how each example was picked.
- **R17, households.** Now a table with one row for each household. The words that apply to all of them are in one note and one part that opens, and none were dropped. On a wide screen the table stays in view when the window is at least 600 pixels tall. If it is taller than the space, it scrolls by itself and can take the keyboard focus. On a phone, a link in the "Go to" row and one under the bracket buttons go to it.
- **R18, the sum.** The plan's words started at "Collected," but that does not add up to what is borrowed. So the sum starts with money out under today's law, then takes off what is collected, the tax changes, the spending changes, and the interest saved. A change that raises borrowing gets a plus sign. The spending row is net of the small tax change CBO lists with Medicaid, and a line says so. The sum is in billions, like other tables. Where the amounts come from, and the calendar note, moved to "Why 2028, and what about 2036?" just below.
- **R10, measured again after R18.** At first, on a 390 by 844 pixel screen, the first rate was about 2,770 pixels below the top of the section, or more than three screens. It is now about 1,310, or a little over one and a half. To get there, "How sure are we?" and "Your plan and link" show only after something has changed, the definition of taxable income is in a part that opens, and the example buttons sit two to a row on a phone. With a plan already set, the plan box and "How sure are we?" make it longer again.
- **R15, moved.** The worked example of taxable income is in that part, "What is taxable income?"
- **R19, the short version.** Seven short sentences in two paragraphs, all from what the page already says.
- **R20, the mark.** The two spending choices that raise borrowing have a small outlined tag, "More borrowing," before the amount. The other seven have no tag.
- **R21, small fixes.** The tab icon is a drawing of the two bars, in `site/icon.svg`, now in `.assetsignore`. Link previews use each page's own title and description. There is no preview picture and nothing that tracks visitors. "How this works" had no description, so it got one.

## Ten fixes, December 30, 2026

Mark tried the site and listed ten things to fix. Where these differ from the notes above, these are current.

1. **Net interest note.** It now follows the switch. Per $1,000, it says $138 and $154, the same as the bars.
2. **Spending page, right column.** "What to know before adding these up" moved there from below the choices. It stays in view and scrolls by itself. On a phone it still comes after the choices.
3. **Trillions.** Any amount of $1,000 billion or more now reads in trillions, whether it is a total or a part. Tables whose caption says "billions of dollars" stay in billions, so their columns line up. This replaces the R4 note on what counts as a total. The tests compare the same saved amounts, written the new way.
4. **A shorter trip on a phone.** With a plan, at 390 by 844 pixels, the first slider is about 1,290 pixels below the section heading, or about one and a half screens. It was about 1,900. With a plan, "Try an example" folds. On a phone, the sum under the bars folds too, under "How this adds up." The list of what your changes are made of, and the note on rounding, moved into "More about this balance, and why 2028." "What is taxable income?" moved below the bracket rows. On the home page, the plan box no longer repeats what is borrowed, because the result just above says it.
5. **Bracket drawing.** It is shorter, and it stays at the bottom of the screen while the bracket rows are in view. On a window less than 600 pixels tall it stays below the rows instead.
6. **Households heading.** It no longer slides under the result box. The 10-year section now sits beside the households, and the households panel is a little shorter, so it scrolls by itself more often.
7. **Research menu.** All 12 source pages now mark "Research." They use `aria-current="true"`, because the page is inside Research but is not the Research page itself.
8. **"Billions of dollars" on "How this works."** No change. Those words are table captions, and those tables are in billions. No text there names the button.
9. **The switch** says "Total dollars."
10. **The tag.** "Raises borrowing" is now the tag itself, followed by "by" and the amount. This replaces the R20 note.
