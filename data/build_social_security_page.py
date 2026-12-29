"""Builds data/social-security-page.json, every number on site/social-security.html.

Run: python -I data/build_social_security_page.py (nothing to install)
Yearly numbers are copied from data/raw/ssa. The facts at the end were read at the original pages.
Nothing is estimated or filled in here. The one thing worked out is today's fund level, which is
the fund at the end of the year before, divided by the year's cost.
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
SSA = HERE / "raw" / "ssa"
YEARS = range(2026, 2101)
TABLES = "https://www.ssa.gov/OACT/solvency/provisions/tables/table_run{}.html"
REPORT = "https://www.ssa.gov/OACT/TR/2026/"


def rows(name):
    with open(SSA / name, encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


# The words on the page. Groups and choices keep this order, which means nothing.
# slow: why the run-out year stays the same, for changes that leave it at 2034.
GROUPS = [
    ("Tax rate", "Workers and employers each pay half of this tax. The combined rate is 12.4% today.", [
        ("E1.10", "Raise the rate 0.1 point a year from 2028, to 13.4% in 2037", None),
        ("E1.4", "Raise the rate 0.1 point a year from 2032, to 14.4% in 2051", "The rate only starts to rise in 2032, and it takes until 2051 to finish."),
        ("E1.1", "Raise the rate to 17.0% in 2027", None),
    ]),
    ("Cap on taxed pay", "Pay above a yearly cap does not owe this tax. Benefits are based on pay up to the cap.", [
        ("E3.1", "Raise the cap until it covers 90% of pay, from 2027 to 2036, with added benefits", None),
        ("E2.2", "Remove the cap in 2027, with added benefits", None),
        ("E2.1", "Remove the cap in 2027, without added benefits", None),
    ]),
    ("Retirement age", "This is the full retirement age, when a person can get a full benefit. A 2026 law gives it a new name, “standard monthly benefit age.”", [
        ("C1.2", "Raise the full retirement age to 68, for people who turn 62 in 2032", "The age rises in steps, by the year people turn 62. So few people are affected by 2034."),
        ("C1.4", "Raise the full retirement age to 69 for people who turn 62 in 2038, then 1 month every 2 years", "The age rises in steps, by the year people turn 62. So few people are affected by 2034."),
    ]),
    ("Benefit formula", "A formula turns a person’s past pay into a monthly benefit.", [
        ("B7.2", "Lower benefits 5% for people newly eligible in 2027 or later", "The change affects only people who become eligible in 2027 or later. So the savings build up slowly."),
        ("B3.8", "Lower benefits mostly for the upper half of earners, phased in from 2033 to 2066", "The change starts with people newly eligible in 2033, and it takes until 2066 to finish."),
        ("B7.5", "Raise benefits 5% for everyone from 2027", None),
    ]),
    ("Yearly cost-of-living raise", "Benefits rise each year to keep up with prices.", [
        ("A3", "Use a slower price index, about 0.3 points less a year, from December 2027", "Each yearly raise is only a little smaller. So the savings build up slowly."),
        ("A1", "Make each yearly raise 1 point smaller, from December 2027", None),
        ("A6", "Use a price index for older people, about 0.15 points more a year, from December 2028", "Each yearly raise is only a little larger. So the added cost builds up slowly."),
    ]),
]

today = {int(r["year"]): r for r in rows("lr4b1-2026-intermediate.csv")}
dollars = {int(r["year"]): r for r in rows("lr6g2-2026-intermediate.csv")}
paid = {int(r["year"]): float(r["taxable_payroll"]) for r in rows("lr6g1-2026-intermediate.csv")}
summary = {r["code"]: r for r in rows("provisions/summary.csv")}
official = {r["code"]: r for r in rows("provisions/descriptions.csv")}
START = 2561.3  # the fund at the end of 2025, from the actual results in table VI.G2, which data/raw/ssa does not include

level = {}
for y in range(2026, 2035):
    fund = START if y == 2026 else float(dollars[y - 1]["reserves_end_of_year"])
    cost = float(dollars[y]["cost"]) if y in dollars else paid[y] * float(today[y]["oasdi_cost_rate"]) / 100
    level[y] = round(fund / cost * 100, 1)


def change(code, name, slow):
    s = summary[code]
    table = {int(r["year"]): r for r in rows(f"provisions/run{s['run']}.csv")}
    runs_out = None if s["runs_out"] == "N/A" else int(s["runs_out"])
    if (runs_out == 2034) != bool(slow):
        raise SystemExit(f"{code}: the words do not fit the run-out year")
    last = runs_out or YEARS[-1]
    return {
        "code": code, "name": name, **({"slow": slow} if slow else {}), "official": official[code]["official_description"],
        "url": TABLES.format(s["run"]), "runsOutIn": runs_out,
        "effect75": float(s["change_actuarial_balance"]), "gap2100": float(table[2100]["balance"]),
        "balance": [float(table[y]["balance"]) for y in YEARS],
        "moneyIn": [float(table[y]["income_rate"]) for y in YEARS],
        "moneyOut": [float(table[y]["cost_rate"]) for y in YEARS],
        "januaryLevel": [int(table[y]["fund_level"]) for y in YEARS if y <= last],
    }


READ = "2026-12-29"
trustees = lambda page: {"name": "Social Security Trustees", "year": "June 2026", "url": REPORT + page, "retrieved": READ}
cbo = lambda url, year="December 2026": {"name": "Congressional Budget Office", "year": year, "url": url, "retrieved": READ}
option = lambda n: f"https://www.cbo.gov/budget-options/{n}"
out = {
    "units": "Rates, gaps, and effects are percent of taxed pay under today's law. Levels are the fund on January 1 as a percent of the year's cost. Dollars are billions, calendar years",
    "firstYear": YEARS[0], "lastYear": YEARS[-1],
    "sources": {
        "rates": trustees("lr4b1.html"), "taxedPay": trustees("lr6g1.html"), "dollars": trustees("lr6g2.html"),
        "changes": {"name": "Social Security actuaries, single changes", "year": "2026 Trustees report", "url": "https://www.ssa.gov/OACT/solvency/provisions/index.html", "retrieved": READ},
    },
    "today": {
        "runsOutIn": 2034, "shortfall75": 4.42, "gap2100": float(today[2100]["oasdi_balance"]),
        "moneyIn": [float(today[y]["oasdi_income_rate"]) for y in YEARS],
        "moneyOut": [float(today[y]["oasdi_cost_rate"]) for y in YEARS],
        "balance": [float(today[y]["oasdi_balance"]) for y in YEARS],
        "januaryLevel": list(level.values()),
        "dollars": [{"year": y, "in": float(r["non_interest_income"]), "interest": float(r["interest_income"]), "out": float(r["cost"]), "left": float(r["reserves_end_of_year"])} for y, r in dollars.items()],
    },
    "groups": [{"name": n, "about": a, "changes": [change(*c) for c in changes]} for n, a, changes in GROUPS],
    "facts": {
        "trustees": {"source": trustees("II_A_highlights.html"), "retirementRunsOut": 2032, "combinedRunsOut": 2034,
                     "retirementPays": 78, "retirementPays2100": 62, "combinedPays": 83, "combinedPays2100": 65},
        "range": {"source": trustees("II_D_project.html"), "retirementLate": 2035, "retirementEarly": 2031, "combinedLate": 2048, "combinedEarly": 2032,
                  "simulatedEarly": 2032, "simulatedLate": 2039},
        "cbo": {"source": cbo("https://www.cbo.gov/publication/62890"), "retirementRunsOut": 2032, "combinedRunsOut": 2033,
                "retirementPays2033": 74, "retirementPays2100": 60, "shortfall75": 4.6, "gapBillions2026": 243, "gapBillions2036": 600},
        # Run-out years are as CBO prints them.
        "cboChanges": [
            {"name": "Lower benefits for the top 30 percent of earners", "effect75": 1.0, "retirement": "No change", "combined": "No change", "source": cbo(option(62964))},
            {"name": "Lower benefits for the top half of earners, over 9 years", "effect75": 2.0, "retirement": "No change", "combined": "No change", "source": cbo(option(62964))},
            {"name": "Give everyone newly eligible the same base benefit, 150 percent of the poverty guideline", "effect75": 4.8, "retirement": "No change", "combined": "No change", "source": cbo(option(62965))},
            {"name": "Raise the full retirement age to 70", "effect75": 1.5, "retirement": "No change", "combined": "No change", "source": cbo(option(62966))},
            {"name": "Use a slower price index for yearly raises", "effect75": 0.6, "retirement": "No change", "combined": "No change", "source": cbo(option(62969))},
            {"name": "Remove the cap, without added benefits", "effect75": 3.0, "retirement": "6 years later, 2038", "combined": "16 years later, 2049", "source": cbo(option(62996))},
            {"name": "Remove the cap, with added benefits", "effect75": 2.1, "retirement": "5 years later, 2037", "combined": "11 years later, 2044", "source": cbo(option(62996))},
        ],
    },
}
(HERE / "social-security-page.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace('{"code"', '\n{"code"') + "\n", encoding="utf-8", newline="\n")
print("wrote data/social-security-page.json", level)
