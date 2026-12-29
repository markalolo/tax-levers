# Work done while Mark was away

On December 29, 2026, Mark asked Claude to keep working for 15 hours without checking in, accepted Claude's recommendations, and said work could be undone with Git. This log lists each piece, what Claude decided alone, and what is waiting for Mark.

**The last commit before this began is `b9233b1`.** The site is not online, so none of this is public beyond the GitHub repo.

## Done

| Piece | Commits | Result |
|---|---|---|
| Interest savings (Stage 5, Part 3) | `bb80cf5` and the one after it | Pass, within 2 percent of CBO on three blind scenarios |
| The new home page (Stage 6) | The commits after `000d995`, starting with `eb6b675` | Built and used in the browser at desktop and phone width. Not done until Mark and a friend try it |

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

## Waiting for Mark

1. **Confirm a note added to your decision.** In docs/bracket-editor.md, your warning said to show 104 billion for our number. We added a note saying the page shows 103.5, and why.
2. **CBO's actual results for 2026.** Open https://www.cbo.gov/publication/61986 in Chrome. We need money in and money out by category, the deficit, and the debt. Then we can replace the projection.
3. **Try the page on a phone, and drag a slider.** We checked it at phone width in a desktop browser, not on a real phone. One mouse drag worked, but the test tool flagged it as unreliable.
4. **Have a friend balance the budget** without instructions, then explain the difference between the deficit and the debt.
5. **Try it with a screen reader.** We checked the labels, the keyboard, and the spoken result text, but did not run a screen reader.
6. **Click "Copy link" once.** Our test browser blocked copying, so we saw only the backup, which shows the link to copy by hand.
