"""Copies the federal budget, 2025 to 2036, from CBO's file in data/raw into data/budget.json.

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

out = {
    "units": "billions of dollars, fiscal years. debtShareOfEconomy is a percent of GDP",
    "source": {
        "title": "CBO, 10-year budget projections",
        "url": f"https://github.com/US-CBO/cbo-data/blob/{CBO_COMMIT}/data/budget/ten_year_budget/annual_fy_2026-02.csv",
        "report": "https://www.cbo.gov/publication/61882",
        "year": "February 2026 projections",
        "retrieved": "2026-12-29",
    },
    "notes": {
        "status": "2025 ended before CBO published this file. Every later year is a projection, including 2026, which has since ended.",
        "actual2026": "CBO's actual results for 2026 are at https://www.cbo.gov/publication/61986. That page blocks automated reading, so they are not here yet.",
        "debt": "Debt held by the public at the end of the year.",
        "medicare": "Medicare benefits less premiums and other payments into the program.",
        "everythingElse": "CBO's total less every other row in moneyOut. It is net of money the government collects through its programs.",
        "paymentsMovedByCalendar": "Payments that land in this fiscal year instead of a neighboring one because of the calendar. CBO's deficit without them is the deficit less this amount.",
    },
    "cboVariables": {"moneyIn": MONEY_IN, "moneyOut": MONEY_OUT, "howDecided": HOW_DECIDED},
    "years": years,
}
(HERE / "budget.json").write_text(json.dumps(out, indent=1) + "\n", newline="\n")
print("wrote data/budget.json")
