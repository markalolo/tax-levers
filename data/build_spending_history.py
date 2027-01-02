"""Builds data/spending-history.json: federal spending in eight groups as a percent of GDP, 1940 to 2026.

Run: python -I data/build_spending_history.py (nothing to install)
The method and the checks are in docs/spending-history.md. Nothing is estimated or filled in. A failed check stops the script.
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
RAW = HERE / "raw"
GROUPS = {"military": "defense", "socialSecurity": "social_security", "medicare": "medicare", "medicaid": "medicaid", "interest": "net_interest", "veterans": "veterans", "food": "food_total"}
# The first year OMB lists an amount. Before it, the money is in everything else.
FIRST = {"medicare": 1966, "medicaid": 1961, "food": 1947}


def rows(path):
    with open(RAW / path, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def add_year(year, amounts, total, gdp):
    """Amounts are in billions. None means no amount is listed."""
    for k, v in amounts.items():
        if (v is None) != (year < FIRST.get(k, 1940)):
            raise SystemExit(f"{k} in {year}: {v}")
    amounts["everythingElse"] = total - sum(v for v in amounts.values() if v is not None)
    return {"gdp": round(gdp, 3), "billions": {k: None if v is None else round(v, 3) for k, v in amounts.items()}, "totalBillions": round(total, 3),
            "share": {k: None if v is None else round(v / gdp * 100, 4) for k, v in amounts.items()}, "totalShare": round(total / gdp * 100, 4)}


years, omb = {}, {r["year"]: r for r in rows("omb/historical-tables-fy2027.csv")}
for y in range(1940, 2026):
    r = omb[str(y)]
    amount = lambda c: None if set(r[c]) == {"."} else float(r[c]) / 1000
    years[y] = add_year(y, {k: amount(c) for k, c in GROUPS.items()}, amount("total"), float(r["gdp"]))

# 2026: final results from the Treasury, and Medicaid from CBO in whole billions.
new = {r["item"]: float(r["value"]) for r in rows("omb/treasury-and-gdp-2026.csv")}
cbo = {r["item"]: r for r in rows("cbo/61986-monthly-budget-review-fy2026.csv")}
quarters = [v for k, v in new.items() if k.startswith("Gross domestic product")]
if len(quarters) != 4:
    raise SystemExit("2026 GDP needs four quarters")
treasury = lambda name: new[name] / 1e9
years[2026] = add_year(2026, {"military": treasury("National Defense"), "socialSecurity": treasury("Social Security"), "medicare": treasury("Medicare"), "medicaid": float(cbo["Medicaid"]["fy2026"]),
                              "interest": treasury("Net Interest"), "veterans": treasury("Veterans Benefits and Services"), "food": treasury("Total--Food and Nutrition Service")},
                       treasury("Total net outlays"), sum(quarters) / 4)

# Check 1: OMB's own percents, which it prints to one decimal.
misses = []
for r in rows("omb/printed-shares-of-gdp-fy2027.csv"):
    if r["year"] == "TQ":
        continue
    y = years[int(r["year"])]
    for name, ours in [("defense", y["share"]["military"]), ("net_interest", y["share"]["interest"]), ("total", y["totalShare"])]:
        if abs(ours - float(r[name])) > 0.0501:
            misses.append(f"{r['year']} {name}: {ours} against {float(r[name]):.1f}")
# Check 2: the two groups whose 2026 number comes from a report that groups spending its own way.
for name, other in [("medicaid", "Medicaid"), ("food", "Food and Nutrition Administration")]:
    ours, theirs = years[2025]["billions"][name], float(cbo[other]["fy2025"])
    print(f"2025 {name}: OMB {ours}, the other report {theirs}, {(theirs / ours - 1) * 100:+.2f} percent")
    if abs(theirs / ours - 1) > 0.01:
        misses.append(f"2025 {name}")
if misses:
    raise SystemExit("Checks failed:\n" + "\n".join(misses))
print("All checks passed")

out = {
    "units": "share is a percent of GDP. Amounts are billions of dollars. Fiscal years. null means no amount is listed, and the money is in everythingElse.",
    "sources": {
        "history": {"title": "OMB, Historical Tables, fiscal year 2027 edition, Tables 3.1, 10.1, and 11.3", "url": "https://www.whitehouse.gov/omb/information-resources/budget/historical-tables/", "year": "April 2026", "retrieved": "2027-01-01"},
        "treasury2026": {"title": "U.S. Treasury, Monthly Treasury Statement", "url": "https://fiscaldata.treasury.gov/datasets/monthly-treasury-statement/", "year": "September 2026", "retrieved": "2027-01-01"},
        "medicaid2026": {"title": "CBO, Monthly Budget Review: Summary for Fiscal Year 2026", "url": "https://www.cbo.gov/publication/61986", "year": "November 2026", "retrieved": "2026-12-29"},
        "gdp2026": {"title": "Bureau of Economic Analysis GDP, through FRED", "url": "https://fred.stlouisfed.org/series/GDP", "year": "December 23, 2026 update", "retrieved": "2027-01-01"},
    },
    "firstListed": FIRST,
    "years": years,
}
(HERE / "spending-history.json").write_text(json.dumps(out, separators=(",", ":")).replace('"years":{', '"years":{\n').replace('},"19', '},\n"19').replace('},"20', '},\n"20') + "\n", newline="\n")
print("wrote data/spending-history.json")
