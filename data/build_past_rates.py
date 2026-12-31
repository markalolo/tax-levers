"""Builds data/past-rates.json: the 1975, 1988, and 1995 rates for single filers, in 2027 dollars.

Run: python -I data/build_past_rates.py (nothing to install)
The method is in docs/historical-examples.md. The numbers below were copied by hand from the pages named beside them.
"""
import json, pathlib
from decimal import ROUND_HALF_UP, Decimal as D

HERE = pathlib.Path(__file__).resolve().parent
RETRIEVED = "2026-12-31"
MAX_BRACKETS = 15
IRS = "https://www.irs.gov/pub/irs-prior/"
CBO_COPY = "https://github.com/US-CBO/cbo-data/blob/c22d416f24055a05cbdf0b49dde4b99f66be66e2/data/economic/historical_economic/annual_cy_2026-02.csv"

# ---- Prices: CPI-U, U.S. city average, all items, not seasonally adjusted. BLS series CUUR0000SA0 ----
BLS = {"series": "CUUR0000SA0", "url": "https://data.bls.gov/timeseries/CUUR0000SA0"}
FROM_REPORT = {**BLS, "openedAtSource": True, "retrieved": RETRIEVED, "note": "From the BLS series report.", "comparedWith": CBO_COPY}
AVERAGES = {
    "1975": {"value": "53.8", **FROM_REPORT, "cboCopy": 53.825},
    "1988": {"value": "118.3", **FROM_REPORT, "cboCopy": 118.275},
    "1995": {"value": "152.4", **FROM_REPORT, "cboCopy": 152.3833},
    "2025": {"value": "321.943", **BLS, "openedAtSource": True, "retrieved": RETRIEVED, "note": "BLS has no October 2025 figure."},
}
CHANGES = {"2026": "3.8", "2027": "2.4"}  # percent, fourth quarter to fourth quarter
CHANGES_SOURCE = {"url": "https://www.cbo.gov/publication/63032", "table": "Table 1, Consumer price index, change from fourth quarter to fourth quarter",
                  "year": "December 2026 projections", "retrieved": RETRIEVED}

# ---- The schedules for single filers: (rate, start), in that year's dollars ----
SCHEDULES = {
    "1975": {
        "name": "1975 rates, simplified", "url": IRS + "i1040--1975.pdf", "page": "35, Schedule X", "alsoSee": IRS + "f4726--1975.pdf",
        "brackets": [(14, 0), (15, 500), (16, 1000), (17, 1500), (19, 2000), (21, 4000), (24, 6000), (25, 8000), (27, 10000), (29, 12000),
                     (31, 14000), (34, 16000), (36, 18000), (38, 20000), (40, 22000), (45, 26000), (50, 32000), (55, 38000), (60, 44000),
                     (62, 50000), (64, 60000), (66, 70000), (68, 80000), (69, 90000), (70, 100000)],
        # The tax the IRS prints at the start of each bracket.
        "printedTax": [0, 70, 145, 225, 310, 690, 1110, 1590, 2090, 2630, 3210, 3830, 4510, 5230, 5990, 7590, 10290, 13290, 16590, 20190,
                       26390, 32790, 39390, 46190, 53090],
        # Where merged spans start and end. The list is in docs/historical-examples.md.
        "merge": [(500, 2000), (2000, 6000), (6000, 10000), (10000, 14000), (14000, 18000), (18000, 22000), (38000, 50000), (50000, 70000), (70000, 90000)],
    },
    "1988": {
        "name": "1988 rates", "url": IRS + "i1040--1988.pdf", "page": "51, Schedule X", "alsoSee": "https://www.irs.gov/pub/irs-soi/88-89inintxrts.pdf",
        "brackets": [(15, 0), (28, 17850), (33, 43150), (28, 89560)], "printedTax": [0, D("2677.50"), D("9761.50")], "merge": [],
    },
    "1995": {
        "name": "1995 rates", "url": IRS + "i1040--1995.pdf", "page": "53, Schedule X", "alsoSee": "https://taxfoundation.org/data/all/federal/historical-income-tax-rates-brackets/",
        "brackets": [(15, 0), (28, 23350), (31, 56550), (36, 117950), (D("39.6"), 256500)],
        "printedTax": [0, D("3502.50"), D("12798.50"), D("31832.50"), D("81710.50")], "merge": [],
    },
}


def tax(brackets, income):
    ends = [start for _, start in brackets[1:]] + [income]
    return sum(D(rate) * max(0, min(income, end) - start) / 100 for (rate, start), end in zip(brackets, ends))


def merge(brackets, spans):
    out = [b for b in brackets if not any(a <= b[1] < z for a, z in spans)]
    for a, z in spans:
        rate = (tax(brackets, z) - tax(brackets, a)) * 100 / (z - a)
        assert rate * 10 == int(rate * 10), (a, z, rate)  # exact to a tenth of a point
        out.append((rate, a))
    return sorted(out, key=lambda b: b[1])


number = lambda v: int(v) if v == int(v) else float(v)
as_list = lambda brackets: [{"rate": number(r), "start": s} for r, s in brackets]

level = D(AVERAGES["2025"]["value"])
for change in CHANGES.values():
    level *= 1 + D(change) / 100
level = level.quantize(D("0.001"), ROUND_HALF_UP)

years = {}
for year, s in SCHEDULES.items():
    old = s["brackets"]
    for (_, start), printed in zip(old, s["printedTax"]):
        assert tax(old, start) == printed, (year, start)
    short = merge(old, s["merge"])
    assert len(short) <= MAX_BRACKETS and short[0] == old[0] and short[-1] == old[-1], year
    for _, start in short:
        assert tax(short, start) == tax(old, start), (year, start)
    times = level / D(AVERAGES[year]["value"])
    years[year] = {
        "name": s["name"],
        "source": {"url": s["url"], "page": s["page"], "alsoSee": s["alsoSee"], "year": year, "retrieved": RETRIEVED},
        "original": as_list(old), "simplified": as_list(short), "multiplier": round(float(times), 4),
        "in2027": as_list([(r, int((start * times).quantize(D(1), ROUND_HALF_UP))) for r, start in short]),
    }

out = {
    "units": "rates in percent; starts in dollars of taxable income for single filers",
    "prices": {
        "averages": {y: {**a, "value": float(a["value"])} for y, a in AVERAGES.items()},
        "changes": {**{y: float(c) for y, c in CHANGES.items()}, "source": CHANGES_SOURCE},
        "level2027": {"value": float(level), "kind": "projection"},
    },
    "years": years,
}
(HERE / "past-rates.json").write_text(json.dumps(out, indent=1) + "\n")
print("wrote data/past-rates.json; 2027 prices", level)
