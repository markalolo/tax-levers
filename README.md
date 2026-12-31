# The Federal Gap

**https://thefederalgap.org**

A free website that shows how much the United States federal government collects, how much it spends, and how much it borrows to cover the difference. Then it lets you try to close that gap yourself.

It is a teaching tool. It is not an official score, tax advice, or an argument for any policy.

## What you can do on the site

- **See the budget.** Where federal money comes from, where it goes, and the gap between the two, per $1,000 spent or in dollars.
- **Change the taxes.** Move income tax rates and brackets, raise the Social Security tax rate or its cap, or raise the corporate rate. The site shows how much of the gap you closed.
- **Change the spending.** Pick from changes the Congressional Budget Office (CBO) has estimated.
- **Look at Social Security by itself.** See when its retirement fund is projected to run out, and what would keep it going longer.
- **See what households pay.** Six sample households show their income tax before and after your changes.
- **Share a plan.** A link holds your choices, so someone else can open the same plan.

## Where the numbers come from

- **Budget figures** come from CBO and the Treasury. They are copied, not adjusted.
- **Spending changes, the corporate rate, and the Social Security cap** use CBO's own estimates, scaled where the site says so.
- **Income tax brackets, the Social Security rate, interest saved, and the dates on the Social Security page** use this project's own math.

That math was tested against published estimates where they exist. The rule is to write down the method and the pass mark first, run the test, and record the result. Some tests failed, and the site shows those too. Our own math for the corporate rate and the Social Security cap failed, so the site uses CBO's numbers instead.

Not every test was a clean one:

- **Social Security rate:** the first try missed its mark. The site uses a second try, made after seeing CBO's answers.
- **Income tax rates:** how strongly people respond was set by looking at CBO's December 2026 estimates. The real test is against CBO's older ones.
- **Social Security page:** its dates can be off by a year or more, and one test came out well past its limit. The page shows CBO's date beside ours where there is one.

Every estimate shows a range where one exists. Where no official estimate exists to check a number, the site says so plainly.

The method, the test results, and the sources are on the site under [How this works](https://thefederalgap.org/how-it-works) and [Research](https://thefederalgap.org/research/).

## How it is built

- Plain HTML, CSS, and JavaScript modules. No framework, no build step, and no added packages.
- All the math runs in the visitor's browser. There are no accounts and no server code.
- Visits are counted with Cloudflare Web Analytics, which uses no cookies. The choices a visitor makes are not reported. The site's privacy note has the details.
- Hosted on Cloudflare Workers as static files.

## What is in this repo

| Folder or file | What it holds |
|---|---|
| `site/` | The web pages and the code that runs them |
| `engine/` | The math, with no page code in it |
| `data/` | Cleaned data with its sources, and the scripts that build it |
| `data/raw/` | Source data, never edited: downloaded files, and tables copied from official web pages |
| `tests/` | Automatic checks, and comparisons with published estimates |
| `docs/` | The method and test results for each part |
| `assets/` | An early design mockup, for reference only |
| `PLAN.md` | The build plan and the decisions made along the way |
| `REFINEMENT-PLAN.md` | A later plan for wording, layout, and ease of use |
| `CLAUDE.md` | Working rules for Claude sessions |

## Run it on your own computer

Serve the top folder of the repo with any local web server, then open `/site/`. Opening the file directly will not load the data.

```bash
python -m http.server 8000
```

Then go to http://localhost:8000/site/

## Run the tests

You need Node.js.

```bash
npm test
```

`npm run compare` compares the income tax math with CBO's estimates.

## How changes reach the site

1. Work is pushed to the `dev` branch.
2. Cloudflare publishes `dev` to https://dev.thefederalgap.org for review.
3. After review, `dev` is merged into `main`, and Cloudflare publishes `main` to https://thefederalgap.org.

Only the files named in `.assetsignore` are published. A test fails if that list and the pages disagree. The steps for Cloudflare are in `docs/going-live.md`.

## What the site leaves out

Capital gains, wealth taxes, tariffs as a lever, state taxes, and effects on the size of the whole economy. The site lists the limits of its math under "What this leaves out" on the How this works page.

## Who made it

Mark Stedman built this as a personal project, with a lot of help from Claude, Anthropic's AI model. The plans, the test records, and the notes on what Claude decided alone are all in this repo.

Found a mistake or something confusing? Open an issue.

## License

You may fork and reuse this project, as long as you give credit.

- **Code and data files** (`engine/`, `tests/`, the build scripts and cleaned data files in `data/`, the mockup in `assets/`, and the JavaScript, CSS, and HTML structure in `site/`) are under the [MIT License](LICENSE). Keep the copyright line and the license text in any copy.
- **Words and pictures** (the text of the site, the research pages, everything in `docs/`, the plan files, and the pictures `site/icon.svg` and `site/preview.png`) are under [Creative Commons Attribution 4.0](LICENSE-CONTENT). Credit the source, link to it, and say if you changed it.

A credit line that works for both:

> Based on The Federal Gap by Mark Stedman, https://thefederalgap.org (https://github.com/markalolo/tax-levers)

Not covered by these licenses:

- The figures themselves, when they come from the Congressional Budget Office, the IRS, the Treasury, the Bureau of Labor Statistics, and the Social Security Administration. They are public. The files in `data/raw/` are their files, or tables copied from their pages.
- Titles and figures quoted from other groups, such as the Tax Foundation and the Penn Wharton Budget Model. Those stay under their owners' terms.
