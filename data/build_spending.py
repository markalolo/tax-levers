"""Builds data/spending.json, the nine spending changes, from CBO's rows in data/raw/cbo.

Run: python -I data/build_spending.py (nothing to install)
Nothing is estimated or filled in here. What CBO does not give stays blank (null).
A missing row, or years that do not add to CBO's total within rounding, stops the script.
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
RAW = HERE / "raw" / "cbo"
YEARS = [str(y) for y in range(2027, 2037)]
RETRIEVED = "2026-12-29"
DECEMBER = {"edition": "December 10, 2026", "projections": "February 2026, updated for laws through June 10, 2026"}
FEBRUARY = {"edition": "February 11, 2026", "projections": "February 2026"}
NEW_PROJECTIONS = {"date": None, "why": "CBO plans to publish new projections early in 2027."}


def read(name):
    with open(RAW / name, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


printed = read("spending-options-2026-12.csv") + read("62546-table-1-defense-2026-06.csv")
number = lambda text: None if text == "*" else float(text.replace(",", ""))


# One row as CBO prints it. Very small amounts, printed as *, are left blank and listed by year.
def row(page, name, heading=None):
    [found] = [r for r in printed if r["page"] == page and r["row"] == name and heading in (None, r["table_heading"])]
    by_year = {y: number(found[y]) for y in YEARS}
    step = 0.1 if any("." in found[y] for y in YEARS) else 1
    for total, years in (("2027-2031", YEARS[:5]), ("2027-2036", YEARS)):
        gap = abs(sum(by_year[y] or 0 for y in years) - number(found[total]))
        # Each printed number can be off by half of its last digit. Zeros are exact.
        room = step / 2 * (1 + sum(1 for y in years if by_year[y] != 0))
        assert gap <= room + 1e-9, (page, name, total, gap, room)
    small = [y for y in YEARS if by_year[y] is None]
    return {"byYear": by_year, "fiveYear": number(found["2027-2031"]), "tenYear": number(found["2027-2036"]),
            **({"tooSmallToPrint": small} if small else {})}


scenarios = {}
for r in read("ten_year_budget_annual_fy_2026-02.csv"):
    scenarios.setdefault(r["variable"], {})[r["date"].removeprefix("FY")] = float(r["value"])


# CBO's file gives these two by year. CBO prints the 10-year totals only in trillions, so the totals are left blank.
def scenario(name, trillions):
    by_year = {y: scenarios[f"scen_disc_{name}_primary_deficit"][y] for y in YEARS}
    assert round(sum(by_year.values()) / 1000, 1) == trillions, name
    return {"byYear": by_year, "fiveYear": None, "tenYear": None, "tenYearInTrillions": trillions}


def change(number, id, group, name, cbo_name, starts, url, edition, use, outlays=None, revenues=None, deficit=None, check=NEW_PROJECTIONS, **more):
    rows = {"outlays": outlays, "revenues": revenues, "deficit": deficit}
    assert all(v is not None for v in rows[use]["byYear"].values()), id  # the row we count has every year
    if outlays and deficit:
        step = 0.1
        for y in YEARS:
            gap = abs(outlays["byYear"][y] - (revenues["byYear"][y] or 0) - deficit["byYear"][y])
            assert gap <= 1.5 * step + 1e-9, (id, y, gap)
    return {"id": id, "number": number, "group": group, "name": name, "cboName": cbo_name, "starts": starts, "url": url,
            **edition, "retrieved": RETRIEVED, "checkAgain": check, "use": use, "rows": rows, **more}


option = lambda page: f"https://www.cbo.gov/budget-options/{page}"
OUTLOOK = "https://www.cbo.gov/publication/62105"
ACA = "Reduce the matching rate for enrollees made eligible by the ACA"
csv_source = json.loads((HERE / "interest-inputs.json").read_text(encoding="utf-8"))["source"]["url"]

out = {
    "units": "billions of dollars, fiscal years",
    "sign": "In outlays, minus means less spending. In revenues, minus means less tax. In deficit, minus means less borrowing, before interest",
    "use": "Which row counts toward borrowing: deficit if CBO prints one, or outlays if CBO lists no change in revenues",
    "range": None,
    "rangeNote": "CBO gives no range for any of these.",
    "newestProjections": {"edition": "February 2026", "checked": RETRIEVED, "url": "https://www.cbo.gov/data/budget-economic-data"},
    "groups": [
        {"id": "socialSecurity", "name": "Social Security"},
        {"id": "medicare", "name": "Medicare"},
        {"id": "medicaid", "name": "Medicaid"},
        {"id": "veterans", "name": "Veterans"},
        {"id": "yearly", "name": "Yearly spending"},
    ],
    "changes": [
        change(1, "raises", "socialSecurity", "Make yearly benefit raises slightly smaller",
               "Use an Alternative Measure of Inflation to Index Social Security and Other Mandatory Programs",
               "January 2028", option(62969), DECEMBER, "deficit",
               row("62969", "Total"), row("62969", "Change in revenues"), row("62969", "Decrease (-) in the deficit")),
        change(2, "base", "socialSecurity", "Give everyone new to Social Security the same base benefit",
               "Establish a Uniform Social Security Benefit", "January 2028", option(62965), DECEMBER, "outlays",
               row("62965", "Set Social Security benefits to 125 percent of the federal poverty guidelines"),
               alternative="Second: 125 percent of the federal poverty guidelines"),
        change(3, "premiums", "medicare", "Raise Medicare premiums for doctor and outpatient care",
               "Increase the Premiums Paid for Medicare Part B", "January 2028", option(62957), DECEMBER, "outlays",
               row("62957", "Change in mandatory outlays")),
        change(5, "medicaid", "medicaid", "Pay states less for adults added to Medicaid by the Affordable Care Act",
               "Reduce Federal Matching Rates for Medicaid", "October 2027", option(62954), DECEMBER, "deficit",
               row("62954", "Change in mandatory outlays", ACA), row("62954", "Change in revenues", ACA),
               row("62954", "Decrease (-) in the deficit", ACA),
               alternative="Third: enrollees made eligible by the Affordable Care Act"),
        change(7, "veterans", "veterans", "Limit disability pay for veterans with higher household incomes",
               "Introduce Means-Testing for Eligibility for VA's Disability Compensation", "January 2028", option(62968), DECEMBER, "outlays",
               row("62968", "Change in mandatory outlays"),
               note={"text": "CBO made this estimate before a new veterans’ law was signed on December 28, 2026. That law affects some of the same people. We found no published estimate of how it changes this number.",
                     "url": "https://www.whitehouse.gov/briefings-statements/2026/12/congressional-bills-h-r-8481-and-h-r-9237-signed-into-law/", "retrieved": RETRIEVED}),
        change(8, "freeze", "yearly", "Freeze all yearly spending at the 2026 amount",
               "Discretionary Funding Is Frozen at the 2026 Amount Provided by P.L. 119-37", "After fiscal year 2026", OUTLOOK, FEBRUARY, "deficit",
               deficit=scenario("freeze", -2.2), table="Table 3-8", yearlySource=csv_source),
        change(9, "grow", "yearly", "Let all yearly spending grow as fast as the economy",
               "After 2026, Discretionary Funding Increases at the Growth Rate of Nominal GDP", "After fiscal year 2026", OUTLOOK, FEBRUARY, "deficit",
               deficit=scenario("gdp_growth", 1.5), table="Table 3-8", yearlySource=csv_source),
        change(10, "defensecut", "yearly", "Cut defense funding by $2 trillion over 10 years",
               "Reduce the Department of Defense's Annual Budget", "October 2027", option(62970), DECEMBER, "outlays",
               row("62970", "Outlays"),
               note={"text": "The $2 trillion is funding. Spending falls by less over the 10 years, because funding takes time to be spent.",
                     "url": option(62970), "retrieved": RETRIEVED}),
        change(11, "defenserequest", "yearly", "Raise defense funding to the level requested for 2027 and after",
               "An Analysis of Spending Proposals in the President’s 2027 Budget", "Fiscal year 2027", "https://www.cbo.gov/publication/62546",
               {"edition": "June 30, 2026", "projections": "February 2026, updated for laws through June 10, 2026"}, "outlays",
               row("62546", "Defense"), table="Table 1, defense row",
               check={"date": "2027-03-19", "why": "Short-term funding for most agencies ends then. If a full-year defense bill passes, this number is out of date."},
               note={"text": "This is the level the President requested in April 2026, as estimated by CBO in June 2026. It is a request, not a law. As of December 29, 2026, Congress had not passed the main 2027 defense bill. A small part of the request, military construction, now has its own full-year law. The number starts in fiscal year 2027, which began October 1, 2026. It leaves out a separate request for one-time defense money.",
                     "url": "https://www.cbo.gov/publication/63017", "retrieved": RETRIEVED}),
    ],
}
(HERE / "spending.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
print("wrote data/spending.json with", len(out["changes"]), "changes")
