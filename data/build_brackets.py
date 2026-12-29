"""Copies CBO's bracket starts for each year from data/raw into data/bracket-starts.json.

Run: python -I data/build_brackets.py (nothing to install)
Nothing is estimated or filled in here. A missing row stops the script.
"""
import csv, json, pathlib

HERE = pathlib.Path(__file__).resolve().parent
RETRIEVED = "2026-12-29"
CBO_COMMIT = "c22d416f24055a05cbdf0b49dde4b99f66be66e2"
CBO_STATUS = {"joint": "mfj", "separate": "mfs", "head": "hoh", "single": "single"}

cbo = {}
with open(HERE / "raw" / "cbo" / "tax_parameters_annual_cy_2026-02.csv") as f:
    for row in csv.DictReader(f):
        cbo.setdefault(row["variable"], {})[int(row["date"][2:])] = float(row["value"])

out = {
    "units": "dollars of taxable income where each bracket starts, calendar years",
    "source": {
        "url": f"https://github.com/US-CBO/cbo-data/blob/{CBO_COMMIT}/data/budget/tax_parameters/annual_cy_2026-02.csv",
        "year": "February 2026 projections",
        "retrieved": RETRIEVED,
    },
    "starts": {y: {s: [cbo[f"tp_bracket_{i}_{c}"][y] for i in range(1, 8)] for s, c in CBO_STATUS.items()}
               for y in range(2023, 2037)},
}
for year, statuses in out["starts"].items():
    for status, starts in statuses.items():
        assert starts[0] == 0 and starts == sorted(set(starts)), (year, status, starts)

(HERE / "bracket-starts.json").write_text(json.dumps(out, indent=1) + "\n")
print("wrote data/bracket-starts.json")
