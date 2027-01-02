"""Builds data/debt-history.json: what was collected, spent, and borrowed each year, and the debt, 1940 to 2026.

Run: python -I data/build_debt_history.py (nothing to install)
The method and the checks are in docs/debt-history.md. Nothing is estimated or filled in. A failed check stops the script.
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
RAW = HERE / "raw"
PERIODS = [(1940, 1946), (1946, 1974), (1974, 1993), (1993, 2001), (2001, 2007), (2007, 2019), (2019, 2026)]


def rows(path):
    with open(RAW / path, encoding="utf-8") as f:
        return list(csv.DictReader(f))


budget = json.loads((HERE / "budget.json").read_text(encoding="utf-8"))
spending = json.loads((HERE / "spending-history.json").read_text(encoding="utf-8"))["years"]
omb = {r["year"]: {k: float(v) for k, v in r.items() if k != "year"} for r in rows("omb/debt-history-fy2027.csv")}
saved_total = {r["year"]: float(r["total"]) for r in rows("omb/historical-tables-fy2027.csv") if r["year"].isdigit()}
misses = []

years = {}
for y in range(1940, 2026):
    r = omb[str(y)]
    # Check 1: the gap, in millions.
    if abs(r["outlays"] - r["receipts"] + r["surplus"]) > 2:
        misses.append(f"{y}: collected less spent is not OMB's deficit")
    if abs(r["outlays"] - saved_total[str(y)]) > 2:
        misses.append(f"{y}: spending is not the total in Table 3.1")
    years[y] = {"in": r["receipts"] / 1000, "out": r["outlays"] / 1000, "deficit": -r["surplus"] / 1000, "debt": r["public"] / 1000, "gross": r["gross"] / 1000, "gdp": spending[str(y)]["gdp"]}
home = budget["actuals"]["years"]
years[2026] = {"in": home["2026"]["totalIn"], "out": home["2026"]["totalOut"], "deficit": home["2026"]["deficit"], "debt": home["2026"]["debt"], "gross": None, "gdp": spending["2026"]["gdp"]}
for r in years.values():
    r["borrowedPerThousand"] = r["deficit"] / r["out"] * 1000
    r["debtShare"] = r["debt"] / r["gdp"] * 100

# Check 2: OMB's own percents, which it prints to one decimal.
for r in rows("omb/printed-debt-shares-fy2027.csv"):
    if r["year"] == "TQ":
        continue
    y = years[int(r["year"])]
    for name, ours in [("receipts", y["in"]), ("outlays", y["out"]), ("surplus", -y["deficit"]), ("public", y["debt"]), ("gross", y["gross"])]:
        if abs(ours / y["gdp"] * 100 - float(r[name])) > 0.0501:
            misses.append(f"{r['year']} {name}: {ours / y['gdp'] * 100:.3f} against {float(r[name]):.1f}")

# Check 3: other sources for 2025.
cbo, treasury = budget["years"]["2025"]["debt"], home["2025"]["debt"]
print(f"2025 debt: OMB {years[2025]['debt']:.1f}, CBO {cbo}, Treasury {treasury}")
if abs(cbo / years[2025]["debt"] - 1) > 0.001 or abs(treasury / years[2025]["debt"] - 1) > 0.01:
    misses.append("2025 debt")

# What moved the debt, one step at a time. July to September 1976 is a part of the 1977 step.
quarter = -omb["TQ"]["surplus"] / 1000
steps = {}
for y in range(1941, 2027):
    now, before = years[y], years[y - 1]
    deficit = now["deficit"] + (quarter if y == 1977 else 0)
    source = treasury - before["debt"] if y == 2026 else 0
    other = now["debt"] - before["debt"] - deficit - source
    steps[y] = {"deficit": deficit, "other": other, "source": source, "deficitPoints": deficit / now["gdp"] * 100, "otherPoints": (other + source) / now["gdp"] * 100,
                "growthPoints": before["debtShare"] * (before["gdp"] / now["gdp"] - 1)}


# For the year's sum on the page. 1977 starts from September 1976, and 2026 from Treasury's 2025 number.
for y in range(1941, 2027):
    years[y]["before"] = omb["TQ"]["public"] / 1000 if y == 1977 else treasury if y == 2026 else years[y - 1]["debt"]
    years[y]["other"] = years[y]["debt"] - years[y]["before"] - years[y]["deficit"]


def add_up(start, end):
    parts = {k: sum(steps[y][k] for y in range(start + 1, end + 1)) for k in steps[2026]}
    a, b = years[start], years[end]
    # Check 4: the parts add up.
    if abs(parts["deficitPoints"] + parts["otherPoints"] + parts["growthPoints"] - (b["debtShare"] - a["debtShare"])) > 0.001:
        misses.append(f"{start} to {end}: the points do not add up")
    if abs(parts["deficit"] + parts["other"] + parts["source"] - (b["debt"] - a["debt"])) > 0.001:
        misses.append(f"{start} to {end}: the dollars do not add up")
    return {"from": start, "to": end, **{k: round(v, 3) for k, v in parts.items()}}


periods = [add_up(a, b) for a, b in PERIODS]
whole = add_up(1940, 2026)
# Check 5: nothing missing.
for y, r in years.items():
    if [k for k, v in r.items() if v is None] not in ([], ["gross"] if y == 2026 else []):
        misses.append(f"{y}: a number is missing")
if misses:
    raise SystemExit("Checks failed:\n" + "\n".join(misses))
print("All checks passed")

out = {
    "units": "in, out, deficit, debt, gross, and gdp are billions of dollars. A deficit below zero is a surplus. before is the debt the year started with, and before plus deficit plus other is debt. Before 2026 comes from the Treasury and 1977 starts after September 1976. debtShare is a percent of GDP. Points are percentage points of GDP. Fiscal years.",
    "sources": {
        "history": {"title": "OMB, Historical Tables, fiscal year 2027 edition, Tables 1.1, 7.1, and 10.1", "url": "https://www.whitehouse.gov/omb/information-resources/budget/historical-tables/", "year": "April 2026", "retrieved": "2027-01-01"},
        "budget2026": budget["actuals"]["source"],
        "debt2026": budget["actuals"]["debtSource"],
    },
    "whole": whole,
    "periods": periods,
    "years": {y: {k: None if v is None else round(v, 4) for k, v in r.items()} for y, r in years.items()},
}
(HERE / "debt-history.json").write_text(json.dumps(out, separators=(",", ":")).replace('"years":{', '"years":{\n').replace('},"19', '},\n"19').replace('},"20', '},\n"20') + "\n", newline="\n")
print("wrote data/debt-history.json")
