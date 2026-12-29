"""Copies CBO's average interest rate and four spending scenarios from data/raw into data/interest-inputs.json.

Run: python -I data/build_interest.py (nothing to install)
Nothing is estimated or filled in here. A missing row stops the script.
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
CBO_COMMIT = "c22d416f24055a05cbdf0b49dde4b99f66be66e2"
SCENARIOS = {
    "freeze": "Discretionary spending frozen",
    "gdp_growth": "Discretionary spending grows with the economy",
    "emergency": "Emergency spending scenario",
    "no_iija_bsca": "Without infrastructure (IIJA) and safer communities (BSCA) funding",
}
cbo = {}
with open(HERE / "raw" / "cbo" / "ten_year_budget_annual_fy_2026-02.csv") as f:
    for row in csv.DictReader(f):
        cbo.setdefault(row["variable"], {})[int(row["date"][2:])] = float(row["value"])
years = range(2026, 2037)
pick = lambda name: {y: cbo[name][y] for y in years}

out = {
    "units": "billions of dollars, fiscal years. Rates are percent",
    "source": {
        "url": f"https://github.com/US-CBO/cbo-data/blob/{CBO_COMMIT}/data/budget/ten_year_budget/annual_fy_2026-02.csv",
        "year": "February 2026 projections",
        "retrieved": "2026-12-29",
    },
    "averageInterestRate": pick("proj_debt_avg_interest_rate"),
    "scenarios": {k: {"name": name, "cboVariable": f"scen_disc_{k}",
                      "changeInPrimaryDeficit": pick(f"scen_disc_{k}_primary_deficit"),
                      "debtService": pick(f"scen_disc_{k}_debt_service")} for k, name in SCENARIOS.items()},
}
(HERE / "interest-inputs.json").write_text(json.dumps(out, indent=1) + "\n")
print("wrote data/interest-inputs.json")
