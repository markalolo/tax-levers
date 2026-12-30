"""Copies the federal budget, 2025 to 2036, from CBO's file in data/raw into data/budget.json.

The actual results for 2025 and 2026 are kept apart, in "actuals". The tax math uses only "years", CBO's February 2026 projections.

Run: python -I data/build_budget.py (nothing to install)
Nothing is estimated or filled in here. A missing row, or parts that don't add up, stops the script.
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
CBO_COMMIT = "c22d416f24055a05cbdf0b49dde4b99f66be66e2"
cbo = {}
with open(HERE / "raw" / "cbo" / "ten_year_budget_annual_fy_2026-02.csv") as f:
    for row in csv.DictReader(f):
        cbo.setdefault(row["variable"], {})[int(row["date"][2:])] = float(row["value"])
YEARS = range(2025, 2037)
# The last fiscal year that was over when CBO published this file.
LAST_ACTUAL = 2025

# id: CBO rows that are added together
MONEY_IN = {
    "individual": ["proj_rev_individual_income"],
    "payroll": ["proj_rev_payroll"],
    "corporate": ["proj_rev_corporate_income"],
    "customs": ["proj_rev_customs"],
    "other": ["proj_rev_other"],
}
MONEY_OUT = {
    "socialSecurity": ["proj_mand_social_security"],
    "medicare": ["proj_mand_medicare", "proj_offset_medicare"],
    "interest": ["proj_outlays_net_interest"],
    "nondefense": ["proj_disc_nondefense"],
    "defense": ["proj_disc_defense"],
    "medicaid": ["proj_mand_medicaid"],
    "incomeSupport": ["proj_mand_income_security"],
    "veterans": ["proj_mand_veterans"],
}
HOW_DECIDED = {
    "standingLaw": ["proj_outlays_mandatory"],
    "yearlyVote": ["proj_outlays_discretionary"],
    "interest": ["proj_outlays_net_interest"],
}


def add(names, year):
    return round(sum(cbo[n][year] for n in names), 3)


def check(what, year, parts, total):
    if abs(sum(parts) - total) > 0.01:
        raise SystemExit(f"{what} for {year}: parts add to {sum(parts)}, CBO's total is {total}")


years = {}
for y in YEARS:
    total_in, total_out = cbo["proj_rev_total"][y], cbo["proj_outlays_total"][y]
    deficit = round(-cbo["proj_deficit_total"][y], 3)
    money_in = {k: add(v, y) for k, v in MONEY_IN.items()}
    money_out = {k: add(v, y) for k, v in MONEY_OUT.items()}
    # Subtraction, not an estimate: CBO's total less the rows above.
    money_out["everythingElse"] = round(total_out - sum(money_out.values()), 3)
    decided = {k: add(v, y) for k, v in HOW_DECIDED.items()}
    check("Money in", y, money_in.values(), total_in)
    check("How spending is decided", y, decided.values(), total_out)
    check("The deficit", y, [total_out, -total_in], deficit)
    years[y] = {
        "status": "actual" if y <= LAST_ACTUAL else "projected",
        "totalIn": total_in,
        "totalOut": total_out,
        "deficit": deficit,
        "debt": cbo["proj_debt_held_by_public"][y],
        "debtShareOfEconomy": cbo["proj_debt_held_by_public_gdp_share"][y],
        "paymentsMovedByCalendar": round(0 - cbo["proj_timing_adjustment"][y], 3),
        "moneyIn": money_in,
        "moneyOut": money_out,
        "howDecided": decided,
    }

# Actual results, in whole billions, typed from the PDF of CBO's Monthly Budget Review for fiscal year 2026.
review = {"2025": {}, "2026": {}}
with open(HERE / "raw" / "cbo" / "61986-monthly-budget-review-fy2026.csv") as f:
    for row in csv.DictReader(f):
        for y in review:
            review[y][row["item"]] = float(row["fy" + y])
ACTUAL_IN = {"individual": "Individual Income Taxes", "payroll": "Payroll Taxes", "corporate": "Corporate Income Taxes", "customs": "Customs Duties (including tariffs)", "other": "Other Receipts"}
ACTUAL_OUT = {"socialSecurity": "Social Security Benefits", "medicare": "Medicare", "interest": "Net Interest on the Public Debt", "defense": "DoD-Military",
              "medicaid": "Medicaid", "veterans": "Department of Veterans Affairs", "food": "Food and Nutrition Administration"}
REST = ["Department of Education", "Environmental Protection Agency", "HUD", "Department of Commerce", "U.S. Coronavirus Refundable Credits", "Small Business Administration", "Other"]
# Treasury, Debt to the Penny, debt held by the public on the last day of each fiscal year. In billions.
DEBT = {"2025": 30277.766, "2026": 32425.013}
actuals = {}
for y, r in review.items():
    money_in = {k: r[v] for k, v in ACTUAL_IN.items()}
    money_out = {k: r[v] for k, v in ACTUAL_OUT.items()}
    money_out["everythingElse"] = r["Outlays"] - sum(money_out.values())
    # CBO's rows are rounded to whole billions, so they can miss a total by a few.
    for what, got, want in [("Money in", sum(money_in.values()), r["Receipts"]), ("Everything else", sum(r[k] for k in REST), money_out["everythingElse"]), ("The deficit", r["Outlays"] - r["Receipts"], r["Deficit"])]:
        if abs(got - want) > 2:
            raise SystemExit(f"{what} for {y}: {got} against {want}")
    actuals[y] = {"status": "actual", "totalIn": r["Receipts"], "totalOut": r["Outlays"], "deficit": r["Deficit"], "debt": DEBT[y],
                  "debtShareOfEconomy": r["Debt held by the public as a percent of GDP"], "moneyIn": money_in, "moneyOut": money_out}

out = {
    "units": "billions of dollars, fiscal years. debtShareOfEconomy is a percent of GDP",
    "source": {
        "title": "CBO, 10-year budget projections",
        "url": f"https://github.com/US-CBO/cbo-data/blob/{CBO_COMMIT}/data/budget/ten_year_budget/annual_fy_2026-02.csv",
        "year": "February 2026 projections",
        "retrieved": "2026-12-29",
    },
    "notes": {
        "status": "2025 ended before CBO published this file. Every later year in years is a projection, including 2026, which has since ended. Its results are in actuals.",
        "debt": "Debt held by the public at the end of the year.",
        "medicare": "Medicare benefits less premiums and other payments into the program.",
        "everythingElse": "CBO's total less every other row in moneyOut. It is net of money the government collects through its programs.",
        "paymentsMovedByCalendar": "Payments that land in this fiscal year instead of a neighboring one because of the calendar. CBO's deficit without them is the deficit less this amount.",
    },
    "cboVariables": {"moneyIn": MONEY_IN, "moneyOut": MONEY_OUT, "howDecided": HOW_DECIDED},
    "years": years,
    "actuals": {
        "source": {"title": "CBO, Monthly Budget Review: Summary for Fiscal Year 2026", "url": "https://www.cbo.gov/publication/61986", "year": "November 2026", "retrieved": "2026-12-29"},
        "debtSource": {"title": "U.S. Treasury, Debt to the Penny", "url": "https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/", "year": "September 30, 2025 and 2026", "retrieved": "2026-12-29"},
        "notes": {
            "groups": "This report groups spending differently from CBO's projections, so moneyOut here and in years can't be compared row by row. Interest is on the public debt only.",
            "debt": "Treasury counts the debt a little differently from CBO. For 2025 it is about 105 billion higher.",
            "howDecided": "The report does not split spending into laws already in place and yearly votes.",
        },
        "years": actuals,
    },
}
(HERE / "budget.json").write_text(json.dumps(out, indent=1) + "\n", newline="\n")
print("wrote data/budget.json")
