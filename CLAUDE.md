# The Federal Gap

A free public website that teaches how federal income and spending work, and lets people change taxes to see what it takes to close the gap. It is a teaching tool, not an official score, tax advice, or an argument for any policy.

## Start here

1. Read `PLAN.md`. It has the stages, the decisions Mark has made, and what is out of scope.
2. Read the page in `docs/` for the part you are working on.
3. Work only on the stage or part Mark asked for.

## Testing the math

These rules matter more than speed.

- Before any run against a published estimate, write down and commit the method, the pass rule, and the math.
- After seeing the results, do not adjust the math to fit. Record the result, including a fail, and stop for Mark's review.
- If Mark approves another try, label it "second try, after seeing the answers."
- Say so when a test is not blind.
- Never invent or fill in a missing number. If a source can't be reached, stop and say so.
- Store every input number with its source link, year, and retrieval date. Never edit files in `data/raw/`.

## Getting sources

- CBO and SSA pages block automated reading. They open normally in Mark's Chrome. If a CAPTCHA appears, stop and let Mark do it.
- Ask Mark before downloading any file. Give its name, source, and size.
- Each CBO options report says which projections it used on its Notes page (PDF page 2). Check every time. The 2024 tax options used February 2024, not June.
- Look up other groups' estimates before building a lever, not after. For the earnings cap they were spread widely, with CBO the lowest.
- We don't have CBO's February 2024 corporate projections. With them, the 2024 corporate rate row could become a test.
- Do not put a figure on the site that was seen only in a search summary. Open the original first. The Tax Foundation and Treasury corporate rate figures were opened on December 30, 2026. See `docs/research-pages.md`.

## Decisions already made

Do not reopen these unless Mark asks.

- Income tax rates use version C. See `docs/math-update.md`.
- The Social Security rate uses version E. See `docs/social-security-rate.md`.
- The Social Security rate goes up to 4 points higher on the home page. CBO's tests stop at 2, so past that the page calls it a rough picture. It moves in whole points on both pages. Older links with a rate in between still work.
- The home page counts three Social Security cap choices, the same ones as the Social Security page. They scale CBO's December 2026 number, using `engine/cap-cbo.js`. There is no slider and no range. The one check came out "close," 12.0 percent above CBO. `engine/cap.js` failed its test twice and is not used on the site. See `docs/combining.md`.
- The Social Security benefit choices do not count on the home page.
- The corporate rate slider goes from 21 to 23 percent and scales CBO's number, using `engine/corporate-cbo.js`. `engine/corporate.js` failed its test and is not used on the site.
- The bracket editor uses `engine/brackets.js`. Brackets that start above $1 million are allowed, with a warning that we run high there. See `docs/bracket-editor.md`.
- Interest savings use `engine/interest.js`. See `docs/interest-savings.md`.
- Couples' brackets move in tandem with single ones.
- Spending has its own page with nine changes, using CBO's numbers with no range. The home page counts taxes and spending together. See `docs/spending.md`.
- Levers are put together by `engine/plan.js`. The corporate number is added, with no range. See `docs/combining.md`.
- Any amount of $1,000 billion or more reads in trillions with two decimals, whether it is a total or a part. Only tables whose caption says "billions of dollars" stay in billions. The rule is in `site/format.js`.
- The result shows the share of the 2028 gap closed, with its range. It comes from the same amounts as the result, not a new estimate.
- "How sure are we?" is one line, with the rest behind "Details." Keep each caution in one place and link to it.
- The home page has five examples, plus three in a row called "Rates from the past" (1975, 1988, and 1995). Those are for comparison only. See `docs/historical-examples.md`. Of the five, the one that reaches balance raises all seven income tax rates by 18 points. If the numbers change, a test checks that this is still the smallest equal rise that works. See `docs/combining.md`.

## Code

- Plain HTML, CSS, and JavaScript modules. No framework, no build step, and no added packages.
- Everything runs in the browser. No accounts or server code. The only visitor data is Cloudflare Web Analytics, which Mark chose to keep on. Do not add any other tracking. If it changes, update "Your privacy" in `site/how-it-works.html`. See `docs/going-live.md`.
- `engine/` holds the math, with no page code or file loading in it. `site/` holds the pages.
- `assets/budget-page-mockup.html` is a reference for Stages 5 and 6, not site code. Its math for moved, added, and removed brackets is untested.
- The site must work on a phone, by keyboard, and with a screen reader.
- `npm test` runs all the tests. Run it before every commit.
- On Mark's laptop, Node was not on the path as of December 2026, so `npm test` may not run. VS Code's built-in copy works, from Git Bash:

  ```bash
  export ELECTRON_RUN_AS_NODE=1
  "$LOCALAPPDATA/Programs/Microsoft VS Code/Code.exe" --test tests/*.test.js
  ```

- GitHub runs no automatic checks. Tests only run when someone runs them.
- `npm run compare` compares the income tax math with CBO.
- Cloudflare publishes only the files named in `.assetsignore`. When a page loads a new file, add it there. If the file is in `site/`, add it to `_redirects` too, which gives it an address without `/site/`. `npm test` checks both.
- To view the site, serve the repo's top folder with a local web server and open `/site/`. Opening the file directly won't load the data.

## Writing

This covers the site, the docs, and messages to Mark.

- Plain language and short sentences. No em-dashes.
- Neutral wording. Say "raises" or "lowers," never "fair" or "unfair."
- Say "deficit" for one year's gap and "debt" for the total owed.
- Show a range with every estimate, and say plainly when no official estimate exists.
- Exceptions: CBO gives no range for the corporate rate slider, the Social Security cap, or spending changes. Say so on the page. Do not make one up.

## Git

- Mark works alone, so don't open pull requests. Never force-push.
- **Work goes to `dev` first.** Start each piece of work from the latest `dev`. When it is done, run the tests, make one commit per piece of work, push `dev`, and tell Mark what to look at. He reviews it at dev.thefederalgap.org.
- **Push to `main` only after Mark says yes to that work.** `main` is the live site.
- If he says yes to everything on `dev`, move `main` up to `dev` with `git merge --ff-only`. If he says yes to only part of it, copy just those commits to `main` with `git cherry-pick`, run the tests again, then merge `main` back into `dev`.
- `npx wrangler deploy --env dev` deploys the dev site. Without `--env dev`, it deploys the live site. See `docs/going-live.md`.
- Mark is new to Git. When he needs to do something, give him the exact commands and say what he should see.
- When a decision is made, record it in `PLAN.md` or `docs/` in the same push, so a new session can pick it up.
