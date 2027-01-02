# Spending history: a research page

**Asked for by Mark on January 1, 2027:** a research page with federal spending in the home page's eight groups, as a percent of GDP. He chose 1940 to today, approved this plan and the source files that day, and chose national defense for the military group.

## Groups

| Group | 1940 to 2025, OMB Historical Tables | 2026 |
|---|---|---|
| Social Security | Table 3.1, Social Security | Treasury, same function |
| Interest on the debt | Table 3.1, net interest | Treasury, same function |
| Medicare | Table 3.1, Medicare, which is after premiums | Treasury, same function |
| Military | Table 3.1, national defense | Treasury, same function |
| Veterans | Table 3.1, veterans benefits and services | Treasury, same function |
| Medicaid | Table 11.3, Medicaid, total | CBO's Monthly Budget Review |
| Food assistance | Table 11.3, food and nutrition assistance, total | Treasury, the food agency's total |
| Everything else | Total spending less the seven rows above | The same |

- Each share is the amount divided by GDP for the same fiscal year, from Table 10.1.
- **2026 GDP** is the average of the four quarters from October 2025 to September 2026. Each is already at an annual rate.
- **No amount listed** stays empty and is never turned into zero in the data. The money is in everything else.
- **July to September 1976** is left out. It belongs to no fiscal year.

## Why national defense

It is the only version that goes back to 1940. Defense Department spending alone starts in 1962. National defense also counts defense work elsewhere, such as nuclear weapons. So the page shows more for 2026 than the home page does, and says why.

## Checks, written before the build script was run

1. **Shares.** For 1940 to 2025, our shares for defense, net interest, and the total must match the percents OMB prints, to the one decimal it prints.
2. **2025, two sources.** The 2026 column uses different reports. For Medicaid and food, 2025 in those reports must be within 1 percent of OMB's 2025.
3. **Nothing missing.** Every group has a number in every year, except Medicare before 1966, Medicaid before 1961, and food before 1947.

**These are not blind.** We looked at the numbers while finding the tables, and had already seen that the totals lined up. They check copying and arithmetic, not a forecast.

## Results

Run January 1, 2027. **All three checks passed the first time.**

1. Defense, net interest, and the total matched OMB's printed percents in all 86 years.
2. For 2025, Medicaid was 0.02 percent below OMB, and food was 0.96 percent below. Food passed narrowly. The food agency's total leaves out a little that OMB counts.
3. Nothing was missing outside the years listed above.

## The page

- `site/research/spending-history.html` is the page, and `site/spending-history.js` draws the charts. It is the only research page with a script. The script is in `site/`, not `site/research/`, so it finds the data the same way on a computer and on Cloudflare.
- The large chart stacks all eight groups, for all years or since 1948. The second view keeps World War II from flattening the rest. The eight small charts each have their own scale.
- A slider picks the year for every chart at once. It works by keyboard, and it reads the year and total aloud. Every number is also in a table.
- The table of selected years is typed in the HTML, so it works without JavaScript. `tests/spending-history.test.js` compares it, and the numbers in the sentences, with the data.
- Veterans in 1944 is slightly below zero. The large chart draws it as zero. The table and the year's list show the real number.
- **COVID-19 note, asked for by Mark on January 1, 2027.** It is under the large chart, on the "Everything else" chart, and in "How to read this." It says "mostly," because CBO recorded 426 billion dollars of student loan relief in 2022. That is about 1.7 percent of GDP, close to half of that year's rise over 2019.
- **Not confirmed:** what the Medicaid line holds before the 1965 law. The page says we think it is the 1960 Kerr-Mills program, and that the tables do not say.

**To update it:** OMB's next Historical Tables will have final 2026 numbers. Save them in `data/raw/omb/`, change the years in `data/build_spending_history.py`, run it, and check the words by hand.

**Still to do:** a real phone and a screen reader.
