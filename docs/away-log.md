# Work done while Mark was away

On December 29, 2026, Mark asked Claude to keep working for 15 hours without checking in, accepted Claude's recommendations, and said work could be undone with Git. This log lists each piece, what Claude decided alone, and what is waiting for Mark.

**The last commit before this began is `b9233b1`.** The site is not online, so none of this is public beyond the GitHub repo.

## Done

| Piece | Commits | Result |
|---|---|---|
| Interest savings (Stage 5, Part 3) | `bb80cf5` and the one after it | Pass, within 2 percent of CBO on three blind scenarios |
| The new home page (Stage 6) | Four commits after `000d995`, starting with "New home page" | Built and used in the browser at desktop and phone width. Not done until Mark and a friend try it |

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
- **Seven examples.** Three are the changes CBO scored. The others are all rates down 2 points, a 39.6% bracket over $1 million, no 12% bracket, and one 22% rate.
- **The yearly chart is gone.** The yearly table is still there, with CBO's numbers when they match.
- **Old links open.** For the bottom three rates, changes past 2 points now give a slightly different answer than the old site did. That comes from the approved math in docs/bracket-editor.md.
- **`tests/bracket-rows.js` moved to `engine/`,** because the site uses it now. Nothing in it changed.

## Waiting for Mark

1. **CBO's actual results for 2026.** Open https://www.cbo.gov/publication/61986 in Chrome. We need money in and money out by category, the deficit, and the debt. Then we can replace the projection.
2. **Try the page on a phone.** We checked it at phone width in a desktop browser, not on a real phone.
3. **Have a friend balance the budget** without instructions, then explain the difference between the deficit and the debt.
4. **Try it with a screen reader.** We checked the labels, the keyboard, and the spoken result text, but did not run a screen reader.
5. **Click "Copy link" once.** Our test browser blocked copying, so we saw only the backup, which shows the link to copy by hand.
