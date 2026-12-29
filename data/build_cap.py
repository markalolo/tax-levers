"""Checks the copied wage and earnings tables, then works out the inputs for the earnings cap lever.
Writes data/cap-inputs.json. Compares nothing with CBO's estimates.

Run: python -I data/build_cap.py (nothing to install)
"""
import csv, json, math, pathlib

HERE = pathlib.Path(__file__).resolve().parent
RETRIEVED = "2026-12-29"
WAGES_URL = "https://www.ssa.gov/cgi-bin/netcomp.cgi?year="

# Copied from SSA. Each row: where the pay group starts, workers, total pay in dollars.
TABLES = {
    2018: """125000 893730 113899350244.55
130000 795949 105394346162.49
135000 704467 96825136762.18
140000 632559 90103990021.70
145000 568126 83773312894.63
150000 514078 78345402361.02
155000 457177 71980277465.39
160000 413863 67227968053.70
165000 369549 61877593240.22
170000 327834 56534539025.14
175000 297171 52729141686.28
180000 275711 50292801283.59
185000 246893 46281835141.84
190000 227017 43688908036.57
195000 213964 42253967707.90
200000 1422744 315840558223.01
250000 770463 210183088243.46
300000 465576 150344927027.33
350000 301514 112548961845.06
400000 207014 87659845451.61
450000 145935 69122112993.00
500000 446625 296291408374.06
1000000 79292 95099320931.96
1500000 28756 49367971329.43
2000000 14321 31866540833.10
2500000 8173 22303744889.78
3000000 5302 17132086593.98
3500000 3634 13569833052.39
4000000 2719 11502119789.27
4500000 2024 9581300012.15
5000000 7861 53257917392.30
10000000 2684 36478246019.07
20000000 963 27613022901.01
50000000 211 20201257572.92""",
    2025: """175000 626376 111142434069.50
180000 583291 106408192203.44
185000 531681 99663873241.58
190000 482188 92797214950.36
195000 445344 87945450298.07
200000 2935628 651586991787.76
250000 1537701 419206624032.81
300000 929210 300176192541.71
350000 618259 230745137016.13
400000 419921 177801281554.15
450000 303357 143735977525.39
500000 951531 630380452571.44
1000000 164140 196790339735.54
1500000 59167 101581201624.78
2000000 28647 63596824784.87
2500000 16413 44812905512.17
3000000 10702 34570628507.42
3500000 7243 27061711002.53
4000000 5317 22513904797.48
4500000 3808 18055132060.73
5000000 14844 100616292751.53
10000000 5220 70625212081.37
20000000 1975 57893416155.26
50000000 490 53186623954.95""",
}
WORKERS_2025 = (175588374, 164905921)  # all workers, and the running count just below the first row
SUM_FROM_125K_2018 = (10853899, 2691172833562.09)  # added up by the browser on SSA's page

# SSA Annual Statistical Supplement 2025, Tables 4.B1 and 4.B2, millions of dollars:
# all covered, all taxed, wages covered, wages taxed, self-employment covered, self-employment taxed
COVERED = {
    2016: (8019440, 6663400, 7438540, 6307200, 580900, 356200),
    2017: (8393946, 7005500, 7791146, 6634100, 602800, 371400),
    2018: (8818503, 7338200, 8190203, 6950700, 628300, 387500),
    2022: (11137959, 9186239, 10346774, 8708959, 791185, 477280),
    2023: (11755901, 9838972, 10962889, 9350365, 793012, 488607),
    2024: (12306805, 10170185, 11493249, 9666458, 813556, 503727),
}
CAP = {2018: 128400, 2025: 176100}
CAP_2019, NEW_CAP_2019 = 132900, 285000  # CBO tax parameters, September 2020; https://www.cbo.gov/budget-options/54806
AVERAGE_PAY = {2018: 8383540628515.51 / (156815427 + 10853899), 2025: 69861.77}  # same SSA pages


def table(year):
    rows = [(int(a), int(b), float(c)) for a, b, c in (l.split() for l in TABLES[year].splitlines())]
    for (start, n, total), nxt in zip(rows, rows[1:] + [(float("inf"), 0, 0)]):
        assert start <= total / n < nxt[0], f"{year} row {start}: average pay is outside the row"
    return rows


for year, row in COVERED.items():
    assert abs(row[2] + row[4] - row[0]) <= 1 and abs(row[3] + row[5] - row[1]) <= 100, year
rows18, rows25 = table(2018), table(2025)
assert sum(r[1] for r in rows18) == SUM_FROM_125K_2018[0] and abs(sum(r[2] for r in rows18) - SUM_FROM_125K_2018[1]) < 1
assert WORKERS_2025[0] - WORKERS_2025[1] == sum(r[1] for r in rows25)


def pay_above(rows, z):
    """Total pay above z for everyone paid more than z. Exact where a row starts; a smooth curve between."""
    at = lambda i: sum(t - rows[i][0] * n for _, n, t in rows[i:])
    for i in range(len(rows) - 1):
        lo, hi = rows[i][0], rows[i + 1][0]
        if lo <= z <= hi:
            share = math.log(z / lo) / math.log(hi / lo)
            return at(i) ** (1 - share) * at(i + 1) ** share
    raise ValueError(z)


def workers_above(rows, z):
    h = z * 1e-4
    return (pay_above(rows, z) - pay_above(rows, z + h)) / h


def new_cap(rows, cap, keep):
    """The cap that would tax `keep` of the pay now above the cap."""
    lo, hi = cap, 5e6
    while hi - lo > 1:
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if pay_above(rows, cap) - pay_above(rows, mid) < keep * pay_above(rows, cap) else (lo, mid)
    return round(lo)


def rates(rows, brackets, percents, deduction, extra_medicare, start, top=float("inf"), scale=1.0):
    """Income tax rate, and rate of the 0.9 percent Medicare tax, on the average newly taxed dollar."""
    weight = income = medicare = 0
    for low, n, total in rows:
        mean = total / n * scale
        w = n * max(0, min(mean, top * scale) - start * scale)
        weight += w
        income += w * max(p for b, p in zip(brackets, percents) if max(0, mean - deduction) >= b)
        medicare += w * (0.9 if mean > extra_medicare else 0)
    return round(income / weight, 2), round(medicare / weight, 3)


def xlsx_law(year):
    src = (HERE / "build_payroll.py").read_text(encoding="utf-8").split("\nout = {")[0]
    ns = {"__file__": str(HERE / "build_payroll.py")}
    exec(src, ns)
    rows = ns["sheet_rows"]("53724-2020-09-tax-parameters.xlsx", "1. Tax Parameters")
    label = lambda r: next(iter(r.values()), "").strip()
    [head] = [r for r in rows if label(r) == "Tax Year"][:1]
    [col] = [k for k, v in head.items() if v == str(year)][:1]
    pcts = [float(r[col]) for r in rows if "statutory rate is" in label(r).lower()]
    law, status = {}, None
    for r in rows:
        name = label(r)
        if name in ("Single Filers", "Married Filing Jointly"):
            status = name
            if col in r and status in law and "deduction" not in law[status]:
                law[status]["deduction"] = float(r[col])
        elif name in ("Head of Household", "Married Filing Separately"):
            status = None
        elif "rate begins at" in name.lower() and status:
            law.setdefault(status, {"b": []})["b"].append(float(r[col]))
    [cap] = [float(r[col]) for r in rows if label(r).startswith("Maximum Taxable Earnings")]
    return pcts, law["Single Filers"], law["Married Filing Jointly"], cap


def csv_law(year):
    v = {}
    with open(HERE / "raw/cbo/tax_parameters_annual_cy_2026-02.csv") as f:
        for r in csv.DictReader(f):
            if r["date"] == f"CY{year}":
                v[r["variable"]] = float(r["value"])
    side = lambda s: {"b": [v[f"tp_bracket_{i}_{s}"] for i in range(1, 8)], "deduction": v[f"tp_std_deduction_{s}"]}
    return [v[f"tp_rate_{i}"] for i in range(1, 8)], side("single"), side("mfj"), v["tp_ss_max_earnings"]


def cap_path():
    src = [(y, xlsx_law(y)[3]) for y in range(2021, 2031)]
    return dict(src)


LAWS = {"2018 to 2025 law": (2018, xlsx_law(2018), rows18), "law after 2025, as the older editions had it": (2026, xlsx_law(2026), rows18),
        "Current law": (2027, csv_law(2027), rows25)}


def rates_for(law, start, top=float("inf")):
    _, (pcts, single, joint, law_cap), rows = LAWS[law]
    data_cap = CAP[2018] if rows is rows18 else CAP[2025]
    scale = law_cap / data_cap
    one = lambda s, limit: rates(rows, s["b"], pcts, s["deduction"], limit, start, top, scale)
    a, b = one(single, 200000), one(joint, 250000)
    return {"single": a[0], "joint": b[0], "used": round((a[0] + b[0]) / 2, 2), "extraMedicare": round((a[1] + b[1]) / 2, 3)}


def first_year(rows, cap, start=None, top=None):
    """Share of a calendar year's new tax owed by October 1, with pay spread evenly through the year."""
    start = start or cap
    g = lambda z: pay_above(rows, z)
    if top:
        return round(0.75 * (g(start / 0.75) - g(top / 0.75)) / (g(start) - g(top)), 4)
    return round(0.75 * g(start / 0.75) / g(start), 4)


def health(rows, edition, start, top=None):
    """Employer health spending of the people whose next dollar becomes taxed, for each dollar of pay above the old cap."""
    hpw = json.loads((HERE / "payroll-baselines.json").read_text(encoding="utf-8"))["editions"][edition]["healthPerWageDollar"]
    year = 2018 if rows is rows18 else 2025
    people = workers_above(rows, start) - (workers_above(rows, top) if top else 0)
    return round(people * AVERAGE_PAY[year] * hpw / pay_above(rows, CAP[year]), 5)


def affected_pay(rows, start, top=None):
    """All the pay of those same people, for each dollar of pay above the old cap. Used only for the low end of the range."""
    everyone = lambda z: workers_above(rows, z) * z + pay_above(rows, z)
    cap = CAP[2018] if rows is rows18 else CAP[2025]
    return round((everyone(start) - (everyone(top) if top else 0)) / pay_above(rows, cap), 4)


def split(year):
    allc, allt, wc, wt, sc, st = COVERED[year]
    return {"sourceYear": year, "taxedShare": round(allt / allc, 5), "abovePerTaxedDollar": round((allc - allt) / allt, 5),
            "selfEmployedShareOfAbove": round((sc - st) / (allc - allt), 5)}


out = {
    "retrieved": RETRIEVED,
    "sources": {"wages": [WAGES_URL + "2018", WAGES_URL + "2025"], "coveredEarnings": "https://www.ssa.gov/policy/docs/statcomps/supplement/2025/4b.html, Tables 4.B1 and 4.B2",
                "taxLaw": "CBO tax parameters, September 2020 and February 2026, in data/raw/cbo"},
    "preliminary": "SSA marks 2021 to 2024 covered earnings as preliminary",
    "taxLawYear": "Old law uses 2018 brackets, later law uses 2026, current law uses 2027. Pay is scaled to that year by the growth in the cap",
    "tests": {},
}
G18 = pay_above(rows18, CAP[2018])
OLD, LATE, NOW = LAWS
s = split(2024)
out["tests"]["December 2026, no cap"] = {**s, "shareOfAboveTaxed": 1, "healthPerAboveDollar": health(rows25, "Current", CAP[2025]), "affectedPayPerAboveDollar": affected_pay(rows25, CAP[2025]),
    "firstYearShare": first_year(rows25, CAP[2025]), "rates": {"all years": rates_for(NOW, CAP[2025])}}
s = split(2016)
keep = (0.9 - s["taxedShare"]) / (1 - s["taxedShare"])
derived_cap = new_cap(rows18, CAP[2018], keep) * CAP_2019 / CAP[2018]
top = NEW_CAP_2019 / CAP_2019 * CAP[2018]
out["tests"]["December 2018, cap of $285,000"] = {**s, "shareOfAboveTaxed": round(1 - pay_above(rows18, top) / G18, 5),
    "capOurOwnRuleWouldGive": round(derived_cap, -3),
    "shareOfNewTaxFromPeopleAboveNewCap": round(workers_above(rows18, top) * (top - CAP[2018]) / (G18 - pay_above(rows18, top)), 4),
    "firstYearShare": first_year(rows18, CAP[2018], top=top), "healthPerAboveDollar": health(rows18, "December 2018", CAP[2018], top), "affectedPayPerAboveDollar": affected_pay(rows18, CAP[2018], top),
    "rates": {k: rates_for(k, CAP[2018], top) for k in (OLD, LATE)}}
caps = cap_path()
z = {y: 250000 / c * CAP[2018] for y, c in caps.items()}
out["tests"]["December 2020, over $250,000"] = {**split(2018), "shareOfAboveTaxed": {y: round(pay_above(rows18, z[y]) / G18, 4) for y in z},
    "firstYearShare": first_year(rows18, z[2021]), "healthPerAboveDollar": {y: health(rows18, "December 2020", z[y]) for y in z},
    "affectedPayPerAboveDollar": {y: affected_pay(rows18, z[y]) for y in z},
    "rates": {k: rates_for(k, z[y]) for k, y in ((OLD, 2023), (LATE, 2028))}}
(HERE / "cap-inputs.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8", newline="\n")
print(json.dumps(out["tests"], indent=1))
print("other years, taxed share:", {y: round(r[1] / r[0], 4) for y, r in COVERED.items()})
