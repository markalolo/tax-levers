"""Checks the copied CBO corporate rate tables and builds corporate-inputs.json.
Reads only files already in data/. Does not compare our math with CBO.
Run: python -I data/build_corporate.py
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
RAW = HERE / "raw" / "cbo"

# Reuse the spreadsheet reader from build_payroll.py without running its build step.
ns = {"__file__": str(HERE / "build_payroll.py")}
exec((HERE / "build_payroll.py").read_text(encoding="utf-8").split("\nout = {")[0], ns)

tests = json.loads((HERE / "cbo-tests-corporate.json").read_text(encoding="utf-8"))
for e in tests["editions"]:
    v = [e["years"][y] for y in sorted(e["years"])]
    assert len(v) == 10, e["edition"]
    assert abs(sum(v[:5]) - e["firstFive"]) <= 0.31, (e["edition"], sum(v[:5]))
    assert abs(sum(v) - e["tenYear"]) <= 0.51, (e["edition"], sum(v))


def from_sheet(name, years):
    rows = [list(r.values()) for r in ns["sheet_rows"](name, "1. Revenue Projections")]
    head = next(r for r in rows if r and r[0].strip() == "Fiscal Year")
    row = next(r for r in rows if r and r[0].strip() == "Corporate Income Taxes")
    found = {}
    for h, x in zip(head[1:], row[1:]):
        found.setdefault(h.strip(), float(x))  # yearly columns come before the totals
    return {str(y): round(found[str(y)], 3) for y in years}


def from_csv(name, years):
    with open(RAW / name, encoding="utf-8-sig", newline="") as f:
        found = {r["date"].removeprefix("FY"): float(r["value"]) for r in csv.DictReader(f)
                 if r["variable"] == "rev_corporate_income"}
    return {str(y): round(found[str(y)], 3) for y in years}


R = "2026-12-29"
out = {
    "units": "billions of dollars, federal fiscal years, unless noted",
    "receipts": {
        "2026": {"values": from_csv("revenue_detail_annual_fy_2026-02.csv", range(2027, 2037)),
                 "source": "CBO, February 2026 projections, data/raw/cbo/revenue_detail_annual_fy_2026-02.csv"},
        "2020": {"values": from_sheet("51138-2020-09-revenueprojections.xlsx", range(2021, 2031)),
                 "source": "CBO, September 2020 projections, data/raw/cbo/51138-2020-09-revenueprojections.xlsx"},
        "2018": {"values": from_sheet("51138-2018-04-revenueprojections.xlsx", range(2019, 2029)),
                 "source": "CBO, April 2018 projections, data/raw/cbo/51138-2018-04-revenueprojections.xlsx"},
    },
    "currentRate": {"value": 0.21, "source": "https://www.cbo.gov/budget-options/62998", "retrieved": R},
    "credits2023": {"beforeCredits": 681.7, "afterCredits": 476.8, "year": 2023,
                    "source": "IRS Publication 16 (Rev. 9-2026), text on corporate returns, https://www.irs.gov/pub/irs-pdf/p16.pdf",
                    "retrieved": R},
    "incomeResponse": {"value": 0.46, "standardError": 0.11,
                       "meaning": "percent change in taxable profit for a 1 percent change in the share kept after tax (1 minus the rate)",
                       "year": 2024,
                       "source": "Kennedy, Dobridge, Landefeld and Mortenson, March 2024, https://conference.nber.org/conf_papers/f193670/f193670.pdf",
                       "retrieved": R},
    "otherTaxOffset": {"value": 0.13, "use": "low end of the range only", "year": 2026,
                       "source": "Yale Budget Lab, October 2026, https://budgetlab.yale.edu/research/revenue-potential-taxes-top",
                       "retrieved": R},
    "firstYearShare": {"value": 0.75,
                       "source": "Three of the four estimated payments for a calendar year (April 15, June 15, September 15) fall before October 1. https://taxsummaries.pwc.com/united-states/corporate/tax-administration",
                       "retrieved": R},
}
(HERE / "corporate-inputs.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8")
print("tables add up; receipts, 10 years:", {k: round(sum(v["values"].values()), 1) for k, v in out["receipts"].items()})
