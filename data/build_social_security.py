"""Copies the Trustees' long-range numbers from data/raw/ssa into data/social-security-inputs.json.

Run: python -I data/build_social_security.py (nothing to install)
Nothing is estimated or filled in here. A missing year stops the script.
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
YEARS = range(2026, 2101)
REPORT = "https://www.ssa.gov/OACT/TR/2026/"


def table(name):
    with open(HERE / "raw" / "ssa" / f"{name}-2026-intermediate.csv", encoding="utf-8-sig") as f:
        return {int(row["year"]): row for row in csv.DictReader(f)}


rates, economy = table("lr4b1"), table("lr6g1")
pick = lambda rows, column: {y: float(rows[y][column]) for y in YEARS}
income, cost, balance = (pick(rates, f"oasdi_{c}") for c in ("income_rate", "cost_rate", "balance"))
for y in YEARS:
    if abs(income[y] - cost[y] - balance[y]) > 0.0151:
        raise SystemExit(f"{y}: income less cost does not match the balance")

out = {
    "units": "both funds combined, calendar years. Fund and taxed pay in billions of dollars. Rates are percent of taxed pay",
    "source": {
        "name": "2026 Trustees report, best estimate",
        "year": "June 2026",
        "retrieved": "2026-12-29",
        "rates": REPORT + "lr4b1.html",
        "taxedPayAndInterest": REPORT + "lr6g1.html",
        "startingFund": REPORT + "lr6g2.html",
        "runsOutIn": REPORT + "II_A_highlights.html",
    },
    "firstYear": YEARS[0],
    "lastYear": YEARS[-1],
    "startingFund": 2561.3,  # end of 2025, from the actual results in table VI.G2, which data/raw/ssa does not include
    "published": {"runsOutIn": 2034},  # used only to grade, never in the math
    "taxedPay": pick(economy, "taxable_payroll"),
    "incomeRate": income,
    "costRate": cost,
    "interestFactor": pick(economy, "interest_factor"),
}
(HERE / "social-security-inputs.json").write_text(json.dumps(out, indent=1) + "\n")
print("wrote data/social-security-inputs.json")
