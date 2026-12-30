# Refinement plan

Written December 30, 2026, from a review of the live site that Mark asked for. Mark answered its open questions the same day, so the work can go on while he is away.

This file sits beside `PLAN.md`. It does not replace it or change it.

## What this is

`PLAN.md` is the build plan. It has the stages, the math, the tests, and the decisions that made the site.

This is a separate, smaller plan. It covers how the finished pages read and work for a first-time visitor: wording, layout, menus, and one bug.

- **No math changes.** Nothing here changes an engine, a test rule, a data file, or a number on the site.
- **No new levers.** Those stay in `PLAN.md`, Stage 4.
- **If the two plans disagree, `PLAN.md` and `CLAUDE.md` win.** The one exception is "While Mark is away" below. Mark set those rules for this plan on December 30, 2026.
- **Decisions already made stay made.** Where an item here touches one, Mark's answer is under "Decisions for Mark." Go no further than that answer.

## The goal

`PLAN.md`, Stage 6, says the home page is done when "a friend can balance the budget without instructions, and that friend can explain the difference between the deficit and the debt."

That is the test for this plan too. Every item is meant to make it easier to pass.

## Where it came from

A review of the live site, https://tax-levers.mark-db1.workers.dev, on December 30, 2026. The local copy of `main` was at commit `bb46324`.

- **Pages:** the home page, the spending page, the Social Security page, "How this works," the research overview, and one source page.
- **How:** in Chrome on Mark's laptop, in a window about 1,536 by 825 pixels. Phone width was a 390 pixel frame inside desktop Chrome. The home page was also checked in light colors.
- **Not checked:** a real phone, a screen reader, a full pass by keyboard, and the "Copy link" buttons. `PLAN.md` lists the same checks as still open. Do them alongside this work.
- The home page showed no errors in the browser console.

## How to work on it

1. Follow `CLAUDE.md`. While Mark is away, the next section changes where the work goes and when to stop.
2. Take one item at a time, or one small set that belongs together. Go in the order of the groups unless Mark says otherwise.
3. Where an item needed Mark's yes, build to his answer under "Decisions for Mark."
4. Many tests check the exact words on the pages. Changing words, units, or menus means changing those tests in the same commit. The main ones are `tests/home-spending.test.js`, `tests/spending-page.test.js`, `tests/page-links.test.js`, `tests/pages.test.js`, and `tests/research.test.js`.
5. Keep every caution the site makes. An item may move a caution or shorten it. None may drop one. The rules in `CLAUDE.md` still hold: a range with every estimate, and a plain statement when no official estimate exists.
6. After each item, look at the page at desktop and phone width. Then update the status table.

## While Mark is away

**Asked for by Mark on December 30, 2026.** He will be away from the computer for an extended time and wants this work to go on without him. He answered every open question first. See "Decisions for Mark."

This is the same kind of arrangement as the December 29 session recorded in `docs/away-log.md`. One thing is different. The site is public now, so nothing here goes to `main`.

These rules are for this plan only. They end when Mark is back.

### Where the work goes

- Use one work branch for all of it, started from the latest `main`. Call it `claude/refinement` if the session lets you choose the name.
- Commit each item by itself, after the tests pass. Put the item's ID at the start of the commit message, such as "R1."
- Push the branch after each commit, so nothing is lost if the session ends.
- **Never push to `main` and never merge into `main`.** Every push to `main` is public within minutes. Mark looks at the branch and merges it when he is back.
- Do not open a pull request.
- A branch has no public address. `wrangler.jsonc` turns off extra addresses, and `docs/going-live.md` has preview builds turned off. Do not change either.

### What to do, and in what order

- Group A, then B, then C, then D. Inside a group, go in number order.
- Leave L1 and L2 alone.
- Do not stop after each item to show Mark. Go on to the next one.
- If an item cannot be finished, undo its changes, set it to "Waiting for Mark" in the status table, say why in the away log, and go on. If a later item depends on it, skip that one too.

### Small choices

Mark's answer: decide, write it down, and go on.

- Take the smallest change that fits the item, this plan, and the "Writing" rules in `CLAUDE.md`.
- Write each choice under "Decided without Mark" in a new section of `docs/away-log.md`, with the date and this plan's name in its heading.
- Work can be undone with Git, so a small choice does not have to be perfect. It has to be written down.

### When to leave an item for Mark

Skip the item, as above, if doing it would mean any of these:

- Changing an engine, a data file, or a test's pass rule.
- Changing an amount the site shows. Writing the same amount a new way is fine, such as trillions under D2. So is the share of the gap closed under D5, which comes from amounts the page already has.
- Going past one of Mark's answers, or reopening anything else in `PLAN.md` or under "Decisions already made" in `CLAUDE.md`.
- Dropping a caution, as opposed to moving or shortening it.
- Needing a new source, a download, or a page that shows a bot check. Nothing in this plan should need one.

### Tests

- Run `npm test` before every commit.
- When an item changes words, units, or menus that a test checks, change that test in the same commit, and only to match the new words.
- Never loosen a test of the math.
- If the tests fail and the fix is not inside the item's own change, treat the item as one that cannot be finished.

### Checking the pages

- After each item, open the page at desktop width and at 390 pixels, if the session has a browser.
- If it has none, say so in the away log.
- A real phone, a screen reader, and the "Copy link" buttons stay on Mark's list.

### Keeping the record

- Keep the status table in this file up to date as you go.
- Record choices in this file and in `docs/away-log.md`. Do not edit `PLAN.md` for this work. If another page in `docs/` describes something an item changes, update that page in the same commit.
- When the work ends, the away log should have: the branch name, the last commit on `main` before the work began, each item done and its commit, each choice made without Mark, each item left waiting and why, and what was not checked.

### When Mark is back

- Show him the away log and the list of commits on the branch.
- Give him the exact commands to look at the branch on his laptop, and say what he should see.
- List anything in `PLAN.md` or `CLAUDE.md` that this work has made out of date, so he can decide whether to update them.
- Merge into `main` only after his yes. He may take some items and not others, which is why each one has its own commit.

## Status

Status lives in this table only. Use: Not started, In progress, Waiting for Mark, Done, or Dropped.

| ID | Item | Group | Decision | Status |
|---|---|---|---|---|
| R1 | "Your plan and link" erases the plan | A | None needed | Not started |
| R2 | One menu on every page | B | D1, settled | Not started |
| R3 | Two interest numbers on the home page | B | None needed | Not started |
| R4 | One rule for billions and trillions | B | D2, settled | Not started |
| R5 | One name for each thing | B | D3, settled | Not started |
| R6 | Social Security rate steps match on both pages | B | D4, settled | Not started |
| R7 | "Your plan so far" in one place | B | None needed | Not started |
| R8 | Two benefit choices that look alike | B | None needed | Not started |
| R9 | The Social Security page skips its own start | B | None needed | Not started |
| R10 | A shorter trip to the first control | C | None needed | Not started |
| R11 | Less text before the first number | C | None needed | Not started |
| R12 | Show how much of the gap is closed | C | D5, settled | Not started |
| R13 | A slimmer result box | C | D5, settled | Not started |
| R14 | One verdict in "How sure are we?" | C | D6, settled | Not started |
| R15 | Name brackets by income | C | None needed | Not started |
| R16 | Fewer examples, and one that reaches balance | C | D7, settled | Not started |
| R17 | Keep the households in view | C | None needed | Not started |
| R18 | A simpler key under the balance bars | C | None needed | Not started |
| R19 | A short version on "How this works" | D | None needed | Not started |
| R20 | Mark spending choices that raise borrowing | D | None needed | Not started |
| R21 | Small fixes | D | None needed | Not started |
| L1 | Research pages carry the plan | Later | D8, left for later | Not started |
| L2 | Addresses without `/site/`, and the site's name | Later | D9, left for later | Not started |

## Decisions for Mark

**All answered by Mark on December 30, 2026,** before he went away. He took the suggested answer on each of D1 to D7.

- **D1, the menu (R2): yes.** The spending page's menu goes on every page. Home, Change the taxes, Change the spending, Social Security, How this works, Research.
- **D2, units (R4): yes.** Totals of $1,000 billion or more read in trillions with two decimals, such as "$2.08 trillion." Parts and table cells stay in billions. This replaces the earlier choice to keep the result in billions.
- **D3, names (R5): yes.** Use the picks listed under R5.
- **D4, Social Security rate steps (R6): yes.** Whole points on the home slider, to match the Social Security page. The range of 4 points stays.
- **D5, the result box (R12 and R13): yes.** Add the share of the gap closed, with its range. Move the 2036 line to just under the box.
- **D6, "How sure are we?" (R14): yes.** One verdict line that is always shown, with the longer cautions behind "Details." No caution is removed.
- **D7, examples (R16): yes.** Four or five examples, with one that reaches balance and says it is beyond what we could check. Claude picks it from the engine and records how.
- **D8, research pages (L1): left as is.** Not part of this work.
- **D9, addresses and name (L2): left as is.** Not part of this work.

The exact words, sizes, and placement inside each answer are small choices. See "While Mark is away."

## Group A: Fix what is broken

### R1. "Your plan and link" erases the plan

- **What we saw:** on the home page, with any change set, the "Your plan and link" link in the "Go to" row jumps to the top. The page then says "We could not read the settings in that link, so this page shows today's law," and the taxes go back to today's law. Seen twice. In one try, 2028 borrowing went from $1,401 billion back to $2,080 billion.
- **Cause:** the link goes to `#plan-end`. `isSettingsHash` in `site/state.js` treats any address ending that starts with `#plan-` as a share link.
- **Do:** rename the id to one that cannot look like a share link, such as `your-plan`. It is in `site/index.html` (the link and the block it points to) and in `site/style.css`.
- **Add a test:** no `id` on a main page may pass `isSettingsHash` or `isPlanLink`.
- **Done when:** with a plan set, the link lands on the plan box and the plan is unchanged.

## Group B: Make the site consistent

### R2. One menu on every page

**What we saw:** every page has a different menu.

| Page | Menu now |
|---|---|
| Home | Money in, Money out, The gap, Change the taxes, Change the spending, Social Security, How this works, Research |
| Spending | Home page, Change the taxes, Change the spending, Social Security, How this works, Research |
| Social Security | Home page, Change the spending, Try changes, When it runs out, How we got this, Research |
| How this works | Back to the home page, Change the spending, Balancing Social Security by itself, Research |
| Research pages | Home page, All research, How this works |

- The same page has three names: "Social Security," "Balancing Social Security by itself," and no entry at all on the research pages.
- "How this works" and the research pages do not show the "Tax levers" name at the top.
- The footer link reads "Sources, method, and limits" on two pages and "How the rest of this site works" on one. Two kinds of page have no footer link.
- On a 390 pixel phone, the home menu takes three rows, about 200 pixels, before the headline.

**Do:**

- One menu, with the same names in the same order, on every page. See D1.
- Mark the current page with `aria-current="page"`. The research pages already do this.
- Move links to parts of a page into a second row, "On this page."
- Show the "Tax levers" name and the same footer on every page.

**Where:** every `.html` file in `site/` and `site/research/`. `carryPlan` in `site/link.js` rewrites menu links so they carry the plan, and it must keep working. `tests/research.test.js` checks the menu.

**Done when:** the menu reads the same everywhere, and it fits in two rows on a 390 pixel phone.

### R3. Two interest numbers on the home page

- **What we saw:** in the 2026 view, "Interest on the debt" is $154 of every $1,000, or 15%. A few lines down, "Who decides" shows Interest at $138, or 14%, and says it is for 2025. With both set to 2025 they still differ: $1,028 billion and $970 billion.
- **Why:** "How this works" explains it. The report on actual results counts a little more interest than CBO's projections, which subtract some interest the government receives. The home page does not say so, and it reads as a mistake.
- **Do:** say it where the numbers are. Give the second one a name that shows the difference, and add one sentence to its note. Check `data/budget.json` and its source for the right name first. Do not change either number.
- **Where:** `site/overview.js`, in the "Who decides" part.
- **Done when:** a reader can tell from the home page why the two differ.

### R4. One rule for billions and trillions

- **What we saw:** the home page uses three ways of writing money. Per $1,000 at the top. Trillions in "The gap" and its chart. Billions with four or five digits in the result: "$2,080 billion" and "$24,406 billion."
- **Note:** billions in the result were chosen on purpose. `wholeBillions` in `site/format.js` says "Always in billions, so amounts on a budget bar can be compared at a glance." Mark changed that in D2.
- **Do:** update that comment, write one rule in `site/format.js` and follow it on every page. `billions()` in that file already turns large amounts into trillions.
- **Where:** `site/format.js`, `site/balance.js`, `site/app.js`, and the tests that check the words.
- **Done when:** the same amount is never written two ways on one page.

### R5. One name for each thing

**What we saw:**

| Said one way | Said another way |
|---|---|
| "Social Security cap" on the home page | "Cap on taxed pay" on the Social Security page and in the plan box |
| "Now: $2,080 billion" | "Today's law: $3,115 billion," in the same result box |
| "Lowers borrowing by $184 billion" in a cap choice | "Added revenue in 2028: $184 billion" just under the list |
| "Copy link to these settings" | "Copy link to your plan" and "Copy link to these choices" |
| "Range (the cap has none)" | "Range (taxes only, not the cap)" and "Range (corporate has none)" |
| "Reset the taxes to today's law" | "Back to today's law," "Start over," and "Remove the spending changes" |

One more: when the plan balances, the box says "2036: about $1,367 billion left over. Today's law: $3,115 billion." The second amount is borrowing, and the line does not say so. The 2028 line does.

**Picks, agreed by Mark in D3:**

- "Social Security cap" everywhere.
- "Today's law" for the comparison, with "borrowing" beside the amount whenever the plan has money left over.
- "Lowers borrowing by" or "Raises borrowing by" for what one choice does.
- "Copy link to your plan" everywhere.
- At most two clearing buttons on a page, named for what they clear: "Reset the taxes" and "Start over."
- One short way to say what a range leaves out, explained once in "How sure are we?"

**Where:** `site/index.html`, `site/spending.html`, `site/social-security.html`, `site/social-security-words.js`, `site/plan-box.js`, and `rangeName`, `resultWords`, and `laterWords` in `site/balance.js`.

**Done when:** each thing in the table has one name on every page.

### R6. Social Security rate steps match on both pages

- **What we saw:** the home slider moves in tenths, from 12.4% to 16.4%. The Social Security page has dates only for whole points. With 13.8% set on the home page, the Social Security page says "Tax rate: 13.8%. We have no date for this rate," and shows no date.
- **Choices that were offered. Mark picked the first, in D4:**
  - Whole points on the home slider. This also matches the 1 and 2 points CBO's estimates cover.
  - Keep tenths, and have the Social Security page offer the two nearest rates in one step.
  - Leave it.
- **Not a choice here:** dates for rates between whole points. That is new math and would need its own tests under `PLAN.md`.
- **Keep:** the range of 4 points, and links that already hold a rate in tenths. They must still open.
- **Where:** the `payroll` slider in `site/index.html`, `site/app.js`, `readLever` in `site/state.js`, and `usePlan` in `site/social-security.js`.

### R7. "Your plan so far" in one place

**What we saw:**

- The plan box is in three places. On the home page it is at the bottom of the tax controls, and only shows when the plan has choices from another page. On the spending page it is at the top right and scrolls away. On the Social Security page it is full width under the result.
- On the home page, "Reset the taxes to today's law" and "Copy link to these settings" are only at the bottom of the tax controls.
- When the box shows on the home page, three clearing buttons sit together.
- The home page says "This balance counts both," but a visitor has to leave the page to change spending.

**Do:**

- Put the box in the same place on every page, just under the result.
- Show it as soon as anything has changed.
- Put "Start over" and "Copy link" in it.
- On the home page, give spending a line even when it is empty: "Spending changes: none yet," with the link to the spending page. This stays inside the decision that spending has its own page.

**Where:** `site/plan-box.js`, the three pages, and `site/style.css`.

**Done when:** a visitor can see the whole plan, clear it, and copy it from the same spot on every page.

### R8. Two benefit choices that look alike

- **What we saw:** the spending page has "Make yearly benefit raises slightly smaller." It counts in the budget. The Social Security page has "Make each yearly raise 1 point smaller." It moves the fund's date but does not count in the budget. A visitor can pick both and not know they are different choices.
- **Keep:** the decision that the Social Security benefit choices do not count on the home page.
- **Do:** fix it with words. Beside each choice, say what it counts toward and what it does not, and point to the other page.
- **Where:** `site/spending-words.js` and `site/social-security-words.js`.
- **Done when:** a visitor who picks either one is told about the other.

### R9. The Social Security page skips its own start

- **What we saw:** with any plan set, the "Social Security" menu link lands on "What would keep it going longer?" The visitor misses the headline, the 2032 date, and the chart of the fund. The home page does the same and lands on "What would it take to stop borrowing?"
- **Cause:** `openSharedLink` in `site/social-security.js` and in `site/app.js` scrolls to the section the link names, or to the choices when it names none. Menu links carry the plan but name no section.
- **Do:** scroll only when the link names a section. Have each "Copy link" button name its section, so a shared link still opens on the choices.
- **Done when:** a menu link opens a page at the top, and a copied link opens on the choices.

## Group C: Make the first visit easier

### R10. A shorter trip to the first control

- **What we saw:** at 390 pixels wide the home page is about 12,200 pixels tall. "What would it take to stop borrowing?" starts about 4,600 pixels down. The first control is about 6,900 pixels down. Between the heading and that control are three paragraphs, the result, the bars, notes, "How sure are we?", ten examples, and the "Go to" row. That is nearly three screens.
- **Keep:** the order of the page in `PLAN.md`, Stage 6: the big picture, money in, money out, the gap, then the editor.
- **Do:**
  - Add a button under the opening bars, such as "Try closing the gap," that goes to the section.
  - Inside the section, use this order: one sentence, the result, the bars, a few examples, the controls.
  - Move "How sure are we?" below the controls, or shorten it as in R14.
- **Done when:** on a 390 pixel phone, the first control is within about a screen and a half of the section's heading.

### R11. Less text before the first number

- **What we saw:** three paragraphs come before the result. They cover why 2028, when spending changes start, and the trust funds. The note on the deficit chart is five sentences. The note under the opening bars covers how far CBO's projections missed.
- **Keep:** the "How we got this" link beside each result, as `PLAN.md` asks.
- **Do:** one sentence before the result. Put the rest behind a "Why 2028?" part that opens, or in "How this works" if it is not there already. Keep page notes to one short sentence each.
- **Done when:** nothing is lost from the site, and a visitor reaches the result without reading a caution first.

### R12. Show how much of the gap is closed

- **What we saw:** "Top two rates up 2 points" moves 2028 borrowing from $2,080 billion to $2,049 billion. The bars barely move. A visitor sees almost nothing happen, though the size of the change is the lesson.
- **Do, agreed by Mark in D5:** add the share of the gap closed to the result, with its range. For that example it is about 1.5%, with a range of 1.2% to 1.8%, worked from the amounts the page showed on December 30, 2026. A small progress bar could show the same thing.
- **Rule:** the share comes from the same low, middle, and high amounts the result already uses. It is not a new estimate.
- **Where:** `resultWords` in `site/balance.js`, and the tests that check its words.

### R13. A slimmer result box

- **What we saw:** the box that stays at the top of the screen has three lines and up to five dollar amounts. It also has asides such as "(the cap has none)."
- **Keep:** the range beside the estimate. Keep the statement that the cap, the corporate rate, and spending have no range. It must stay on the page. It does not have to be inside this box.
- **Do, agreed by Mark in D5:** keep the headline and one line with the range and today's law. Move the 2036 line to just under the box. Explain what the range leaves out once, in "How sure are we?"
- **Where:** `site/balance.js`, `site/index.html`, `site/spending.html`, and `site/style.css`.

### R14. One verdict in "How sure are we?"

- **What we saw:** with three taxes changed, the box runs to about ten short paragraphs. Much the same cautions also appear in the note under the result, in the key under the bars, in each "How far to trust" part, and in the 10-year section.
- **Keep:** the levels from `PLAN.md`, Stage 6: checked against CBO, near what CBO has tested, beyond the CBO estimates we use, or no CBO estimate. Keep every caution.
- **Do, agreed by Mark in D6:** one verdict line that is always shown and says plainly when no official estimate exists. Put the rest behind "Details." Where a caution appears in several places, keep it in one and link to it from the others.
- **Where:** the `sure` part of `site/app.js`, and `site/index.html`.

### R15. Name brackets by income

- **What we saw:** the rows read "Rate for bracket 1" through "Rate for bracket 7." The number means little to a visitor. "Taxable income, after deductions" is explained in one sentence with no example.
- **Do:** name each row by its income, such as "Income from $52,025 to $109,125." Keep clear labels for screen readers. Add one worked example of taxable income, using a sample household already in `data/households-2027.json`. Do not type a number by hand.
- **Where:** the code that builds the rows in `site/app.js`.

### R16. Fewer examples, and one that reaches balance

- **What we saw:** there are ten examples. Most are small changes. None shows what it takes to reach balance, which is the question the section asks.
- **One thing we tried:** rates of 25, 30, 40, 45, 50, 55, and 60 percent gave "2028: balanced, with $0.7 billion left over." The range ran from $267 billion left over to borrowing $314 billion. The page marked it "Beyond the CBO estimates we use."
- **Do, agreed by Mark in D7:** cut to four or five. Add one or two that reach balance.
- **Rules:** every number in an example comes from the engine. An example beyond what we could check says so. The name is neutral, such as "One way to reach balance with income tax rates alone." It must not read as advice, because the site is not an argument for any policy. Record how each example was picked.
- **Where:** `examples()` in `site/app.js`.

### R17. Keep the households in view

- **What we saw:** on a desktop the six households sit beside the bracket editor. They stay in view only when the window is at least 960 pixels tall. On a shorter laptop screen they scroll away, and the right side is empty while a visitor changes brackets 5 to 7, the Social Security levers, and the corporate rate. On a 390 pixel phone they are about 4,000 pixels below the bracket editor.
- **Why it is that way:** `site/style.css` pins them "only where all six households fit on the screen."
- **Do:** make a compact form, one row for each household with now, after, and the difference, so it fits on a shorter screen and can stay in view. On a phone, add a link near the controls that goes to the households, as the Social Security page does for its charts.
- **Where:** `.beside` and `.homes` in `site/style.css`, and the households part of `site/app.js`.

### R18. A simpler key under the balance bars

- **What we saw:** with spending changes in the plan, the key under the bars has six entries. Two are full sentences with no color beside them: "Less spending, already taken off money out" and "Less tax that CBO expects from the spending changes, already in money in."
- **Do:** show it as a short sum. Collected under today's law, plus your tax changes, minus your spending changes, minus interest saved, equals borrowed.
- **Where:** the balance part of `site/app.js`. `tests/home-spending.test.js` reads these words.

## Group D: Smaller polish

### R19. A short version on "How this works"

- **What we saw:** the page is about 5,000 words, with a list of 14 parts at the top.
- **Do:** add about five plain sentences above the list. Say where the numbers come from, which are CBO's and which are ours, how they were tested, and what is left out. Use only what the page already says.

### R20. Mark spending choices that raise borrowing

- **What we saw:** two of the nine spending choices raise borrowing. They look the same as the seven that lower it.
- **Do:** add a small word or sign beside the amount. Use neutral wording.

### R21. Small fixes

- On the spending page, the point that starts "2036 is less certain than 2028" has no bold lead-in. The other six do.
- In the 10-year section on the home page, the table touches the paragraph under it.
- The deficit chart is narrower than the bars above it.
- The site has no icon for the browser tab. A request for `/favicon.ico` is not found. A new icon file must be added to `.assetsignore`.
- The pages have no tags for link previews, so a shared link shows only the address. Add a title and a description. Do not add anything that tracks visitors.

## Later

### L1. Research pages carry the plan

- **What we saw:** from a research page, "Home page" opens today's law. The overview tells people to use the back button.
- **Recorded choice:** `docs/research-pages.md` says these pages are plain HTML with no scripts, and do not carry picks. Mark left it as is in D8.

### L2. Addresses without `/site/`, and the site's name

- **What we saw:** the main address sends visitors to `/site/`, and every link has `/site/` in it. `docs/going-live.md` expects this.
- **What it would take:** the pages load `../engine/` and `../data/`, so moving them means changing what Cloudflare publishes and checking the private files again.
- **The name:** `PLAN.md` calls "tax-levers" a working name. The site now covers spending and Social Security too.
- Look at both again if the site gets its own domain.

## What already works

Leave these as they are.

- The opening section: the headline, the two bars, and the switch between per $1,000 and billions.
- The messages when a typed amount is out of range. They say what to type.
- Share links, including old ones.
- The phone layout. Nothing scrolls sideways at 390 pixels.
- Plain wording, and saying where our math missed.

## Not in this plan

- Any change to the math, the tests' pass rules, or the data.
- New levers, such as the standard deduction or the child tax credit.
- Anything in "Not in this version" in `PLAN.md`.
