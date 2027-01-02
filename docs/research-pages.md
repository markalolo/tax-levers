# The research section

**Where this stands:** built December 30, 2026. It has an overview and 12 pages about sources. It reports results we already had. No math, data, or test result changed, and no new comparison was run.

## How it is organized

The pages are in `site/research/`. They are plain HTML with no scripts, except `spending-history.html` and `debt-history.html`, which have charts.

| Page | Covers |
|---|---|
| `index.html` | The main findings by topic, where groups agree and differ, and what we set aside |
| `cbo.html` | CBO: projections, older options, Social Security, interest, budget requests |
| `cbo-options-2026.html` | CBO's December 2026 options report. It has its own page because most of the site's changes come from it |
| `actuaries.html` | Social Security's actuaries and Trustees |
| `jct.html` | Joint Committee on Taxation |
| `irs-treasury.html` | IRS and Treasury |
| `penn-wharton.html` | Penn Wharton Budget Model |
| `tax-foundation.html` | Tax Foundation |
| `tax-policy-center-yale.html` | Tax Policy Center and Yale Budget Lab, one source each |
| `crfb.html` | Committee for a Responsible Federal Budget |
| `medicaid-groups.html` | KFF, Urban Institute, and Paragon, because all three are about the same Medicaid change |
| `papers.html` | Academic papers |
| `other-sources.html` | Sources used for one number, date, or check |
| `spending-history.html` | Federal spending in eight groups since 1940, added January 2027. See [spending-history.md](spending-history.md) |
| `debt-history.html` | The debt and yearly borrowing since 1940, added January 2027. See [debt-history.md](debt-history.md) |

Each source has a title with a link, a line with the publisher, date, and when we read it, and then what it found and how the site used it. If we compared a number of ours, that is there too, including fails.

## Rules for changing these pages

- **Numbers come from `data/`, `docs/`, or an original we opened.** Leave out anything seen only in a search summary.
- **When a result or a CBO number changes, change it here too.** `tests/research.test.js` compares many of the typed numbers with the saved files. It does not check every one. Our own results, dates, and most numbers in sentences are typed by hand.
- **Adding a page:** put it in `site/research/`, link it from the list on the overview, link back, and add it to `.assetsignore`.
- **Titles go in `<cite>`.** They are the publisher's words, so the test for long dashes skips them. If we wrote the title, the page says "The title here is our description."
- **The menu and footer match the other pages.** Change them on every page at once. A test compares them.
- **Describe every group the same way:** what kind of group it is, and how it describes itself, linked to its own page. Leave out who funds it, for all of them.
- **Do not work out a percent gap between a new number and ours** just for these pages. That is a new comparison and needs its own rule first.
- **These pages do not carry the visitor's picks.** `site/link.js` only knows the four main pages. The overview tells people to use the back button.

## Figures opened on December 30, 2026

These are new to the project. They are context only. All were read on screen, and no file was downloaded. Amounts are billions of dollars.

| Source | What it says | Years |
|---|---|---|
| [Tax Foundation, Biden Budget Tax Proposals](https://taxfoundation.org/research/all/federal/biden-budget-2025-tax-proposals/), June 2024 model, page changed October 30, 2024 | 28 percent corporate rate: 935.8. With 2024 included: 1,023.5 | 2025 to 2034 |
| [Tax Foundation, Trump, Harris Corporate Tax Proposals](https://taxfoundation.org/blog/trump-harris-corporate-tax-proposals/), August 26, 2024, updated November 12, 2024 | Conventional, then with economic effects. 22 percent: 136 and 101. 23 percent: 277 and 201. 28 percent: 1,045 and 759 | 10 years. The table does not say which |
| [Tax Foundation, Harris tax plan](https://taxfoundation.org/research/all/federal/kamala-harris-tax-plan-2024/), page changed November 12, 2024 | 28 percent: 882.8 | 2025 to 2034 |
| [Tax Foundation, Option 49](https://taxfoundation.org/tax-reform-guide/option/raise-the-corporate-income-tax-rate-to-28/), no date seen | 28 percent, change in the deficit before interest: 1,410.0, or 1,006.3 with economic effects | 2027 to 2036 |
| [Treasury, General Explanations](https://home.treasury.gov/system/files/131/General-Explanations-FY2025.pdf), March 11, 2024, PDF page 247 | 28 percent: 1,349.9, plus 74.6 in 2024 | 2025 to 2034 |
| The same report, PDF page 10 | The proposal also raises the rate on some foreign profits (GILTI) | |
| [PwC tax summaries](https://taxsummaries.pwc.com/united-states/corporate/tax-administration), last reviewed December 17, 2026 | Calendar-year corporations pay by the 15th of April, June, September, and December | |

This settles the three items that [corporate-rate.md](corporate-rate.md) and `CLAUDE.md` list as seen only in search summaries. `corporate-rate.md` is updated.

## Left out

- **Seen only in a search summary or listing:** a 0.20 estimate of how corporations respond, CBO's 2019 estimate for dental, vision, and hearing benefits, and older Heritage and Cato figures on Medicare premiums.
- **Blocked by a check for robots, not passed:** Congress.gov on H.R. 1520, and the Congressional Research Service report RL33514.
- **Files not downloaded:** CBO's `62556` workbook (106.7 KB) and the Tax Policy Center's `T26-0069.xlsx` (51 KB). Neither is needed for these pages.
- **Held-out estimates** in [social-security-cap.md](social-security-cap.md) stayed closed. The pages say some were set aside, and give no numbers.

**One loss for future tests:** the page for the Tax Foundation's Option 49 also showed 10-year totals for options 1 to 22 of that guide, mostly income tax options. They are no longer blind. The guide's payroll options were not shown.
