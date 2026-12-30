"""Builds data/social-security-page.json, every number on site/social-security.html.

Run: python -I data/build_social_security_page.py (nothing to install)
Yearly numbers are copied from data/raw/ssa. The facts at the end were read at the original pages.
Nothing is estimated or filled in here. The page works out the dates itself, with engine/retirement-fund.js.
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
SSA = HERE / "raw" / "ssa"
YEARS = range(2026, 2101)
READ = "2026-12-29"
TABLES = "https://www.ssa.gov/OACT/solvency/provisions/tables/table_run{}.html"
REPORT = "https://www.ssa.gov/OACT/TR/2026/"


def rows(name):
    with open(SSA / name, encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def yearly(name, column):
    table = {int(r["year"]): r for r in rows(name)}
    return [float(table[y][column]) for y in YEARS]


official = {r["code"]: r for r in rows("provisions/descriptions.csv") + rows("retirement/descriptions.csv")}


def table(code):
    run = official[code]["run"]
    folder = "retirement" if (SSA / "retirement" / f"run{run}.csv").exists() else "provisions"
    name = f"{folder}/run{run}.csv"
    return {
        "code": code, "official": official[code]["official_description"], "url": TABLES.format(run),
        "incomeRate": yearly(name, "change_income_rate"), "costRate": yearly(name, "change_cost_rate"),
    }


trustees = lambda page: {"name": "Social Security Trustees", "year": "June 2026", "url": REPORT + page, "retrieved": READ}
cbo = lambda url: {"name": "Congressional Budget Office", "year": "December 2026", "url": url, "retrieved": READ}
fund = rows("retirement/iv-a1-2026-intermediate.csv")
RATES, ECONOMY = "lr4b1-2026-intermediate.csv", "lr6g1-2026-intermediate.csv"

out = {
    "units": "The yearly changes are for both trust funds together, in percent of taxed pay under today's law. Fund and taxed pay are billions of dollars, calendar years",
    "firstYear": YEARS[0], "lastYear": YEARS[-1],
    "sources": {
        "rates": trustees("lr4b1.html"), "economy": trustees("lr6g1.html"), "dollars": trustees("IV_A_SRest.html"),
        "split": {"name": "Social Security tax rates", "year": "2019 and later, read in 2026", "url": "https://www.ssa.gov/OACT/ProgData/oasdiRates.html", "retrieved": READ},
        "changes": {"name": "Social Security actuaries, single changes", "year": "2026 Trustees report", "url": "https://www.ssa.gov/OACT/solvency/provisions/index.html", "retrieved": READ},
        "pair": {"name": "Social Security actuaries, memo", "year": "January 2010, read in 2026", "url": "https://www.ssa.gov/OACT/solvency/NRCNAPA_20100113.pdf", "retrieved": READ},
    },
    # The retirement fund under today's law.
    "law": {
        "startingFund": float(fund[0]["reserves_end_of_year"]),
        "taxedPay": yearly(ECONOMY, "taxable_payroll"), "interestFactor": yearly(ECONOMY, "interest_factor"),
        "incomeRate": yearly(RATES, "oasi_income_rate"), "costRate": yearly(RATES, "oasi_cost_rate"),
        "disabilityCostRate": yearly(RATES, "di_cost_rate"),
    },
    "dollars": [{"year": int(r["year"]), "in": round(float(r["total_income"]) - float(r["interest"]), 1), "interest": float(r["interest"]),
                 "out": float(r["total_cost"]), "left": float(r["reserves_end_of_year"])} for r in fund],
    "rateTable": table("E1.1"),
    "changes": [table(code) for code in ("E3.1", "E2.5", "E2.1", "A1", "B7.5")],
    "facts": {
        "trustees": {"source": trustees("II_A_highlights.html"), "retirementRunsOut": 2032, "retirementPays": 78, "retirementPays2100": 62},
        "range": {"source": trustees("II_D_project.html"), "retirementLate": 2035, "retirementEarly": 2031},
        "cbo": {"source": cbo("https://www.cbo.gov/publication/62890"), "retirementRunsOut": 2032, "gapBillions2026": 243, "gapBillions2036": 600},
        # CBO's date for the retirement fund if the cap were removed without added benefits. It is a calendar year.
        "cboRemoveCap": {"source": cbo("https://www.cbo.gov/budget-options/62996"), "code": "E2.1", "retirementRunsOut": 2038},
        # The share of covered pay under the cap in 2022, from CBO's 2024 option to raise the cap.
        "cboCovered": {"source": {**cbo("https://www.cbo.gov/budget-options/60955"), "year": "December 2024, read in 2026"}, "year": 2022, "percentUnderCap": 82},
    },
}
(HERE / "social-security-page.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace('{"code"', '\n{"code"') + "\n", encoding="utf-8", newline="\n")
print("wrote data/social-security-page.json")
