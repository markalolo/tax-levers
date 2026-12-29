"""Turns the untouched files in data/raw into data/inputs.json.

Run in a cloud session: pip install xlrd, then python3 data/build_data.py
Nothing is estimated or filled in here. A missing or changed row stops the script.
"""
import csv, json, pathlib
import xlrd

HERE = pathlib.Path(__file__).parent
RAW = HERE / "raw"
RATES = [10, 12, 22, 24, 32, 35, 37]
STATUSES = ["joint", "separate", "head", "single"]
CBO_STATUS = {"joint": "mfj", "separate": "mfs", "head": "hoh", "single": "single"}
RETRIEVED = "2026-12-29"
CBO_COMMIT = "c22d416f24055a05cbdf0b49dde4b99f66be66e2"


def sheet(name):
    return xlrd.open_workbook(RAW / "irs" / name).sheet_by_index(0)


def rows_by_label(s, start, end):
    out = {}
    for r in range(start, end):
        out[str(s.cell_value(r, 0)).strip()] = r
    return out


def read_cbo(name):
    out = {}
    with open(RAW / "cbo" / name) as f:
        for row in csv.DictReader(f):
            out.setdefault(row["variable"], {})[int(row["date"][2:])] = float(row["value"])
    return out


def billions(thousands):
    return round(thousands / 1e6, 6)


# Table 3.6: income taxed at each rate
t36 = sheet("23in36tr.xls")
assert "Tax Year 2023" in t36.cell_value(0, 0).replace("\n", " ")
lab = rows_by_label(t36, 9, 24)
income_at_rate, tax_at_rate = {}, {}
for rate in RATES:
    r = lab[f"{rate} percent"]
    income_at_rate[rate] = billions(t36.cell_value(r, 2))
    tax_at_rate[rate] = billions(t36.cell_value(r, 3))
gains = {k: billions(t36.cell_value(lab[f"{k} percent (capital gains)"], 2)) for k in (0, 15, 20, 25, 28)}

# Table 3.4: taxpayers sorted by their top bracket, by filing status
t34 = sheet("23in34tr.xls")
assert "Tax Year 2023" in t34.cell_value(0, 0).replace("\n", " ")
titles = ["Returns of married persons filing jointly and returns of surviving spouses",
          "Returns of married persons filing separately", "Returns of heads of households",
          "Returns of single persons"]
labels = [str(t34.cell_value(r, 0)).strip() for r in range(t34.nrows)]
starts = [labels.index(t) for t in titles]
params = read_cbo("tax_parameters_annual_cy_2026-02.csv")
top_bracket = {s: {} for s in STATUSES}
for status, start in zip(STATUSES, starts):
    lab = rows_by_label(t34, start + 1, start + 17)
    for i, rate in enumerate(RATES, 1):
        r = lab[f"{rate} percent"]
        top_bracket[status][rate] = {
            "returns": t34.cell_value(r, 1),
            "allTaxableIncome": billions(t34.cell_value(r, 3)),
            "incomeInTopBracket": billions(t34.cell_value(r, 4)),
            "bracketStart2023": params[f"tp_bracket_{i}_{CBO_STATUS[status]}"][2023],
        }

# June 2024 projections, used only to test the model against CBO's December 2024 options
old, oldp = read_cbo("revenue_detail_annual_cy_iit_2024-06.csv"), read_cbo("tax_parameters_annual_cy_2024-06.csv")
old_years = range(2023, 2035)
older = {
    "units": "billions of dollars; bracket starts in dollars",
    "sources": {k: {"url": f"https://github.com/US-CBO/cbo-data/blob/{CBO_COMMIT}/data/budget/{f}/annual_cy{x}_2024-06.csv", "year": "June 2024 projections", "retrieved": RETRIEVED}
                for k, f, x in (("incomeTax", "revenue_detail", "_iit"), ("taxParameters", "tax_parameters", ""))},
    "returnsMillions": {y: old["rev_iit_returns_total"][y] for y in old_years},
    "brackets": {rate: {y: {"income": old[f"rev_iit_bracket_{i}"][y],
                            # The rate in law that year, from CBO's tax divided by CBO's income
                            "rate": round(100 * old[f"rev_iit_tax_bracket_{i}"][y] / old[f"rev_iit_bracket_{i}"][y], 1),
                            "starts": {s: oldp[f"tp_bracket_{i}_{CBO_STATUS[s]}"][y] for s in STATUSES}}
                        for y in old_years} for i, rate in enumerate(RATES, 1)},
}
(HERE / "older-baseline-2024.json").write_text(json.dumps(older, indent=1) + "\n")

iit = read_cbo("revenue_detail_annual_cy_iit_2026-02.csv")
bud = read_cbo("ten_year_budget_annual_fy_2026-02.csv")
years = range(2023, 2037)
pick = lambda d, ys: {y: d[y] for y in ys}

IRS = "https://www.irs.gov/pub/irs-soi/"
CBO = f"https://github.com/US-CBO/cbo-data/blob/{CBO_COMMIT}/data/budget/"
out = {
    "units": "billions of dollars unless a field says otherwise",
    "sources": {
        "irsTable36": {"url": IRS + "23in36tr.xls", "year": 2023, "retrieved": RETRIEVED},
        "irsTable34": {"url": IRS + "23in34tr.xls", "year": 2023, "retrieved": RETRIEVED},
        "cboIncomeTax": {"url": CBO + "revenue_detail/annual_cy_iit_2026-02.csv", "year": "February 2026 projections, calendar years", "retrieved": RETRIEVED},
        "cboTaxParameters": {"url": CBO + "tax_parameters/annual_cy_2026-02.csv", "year": "2023 bracket starts, February 2026 file", "retrieved": RETRIEVED},
        "cboBudget": {"url": CBO + "ten_year_budget/annual_fy_2026-02.csv", "year": "February 2026 projections, fiscal years", "retrieved": RETRIEVED},
    },
    "irs2023": {"source": ["irsTable36", "irsTable34", "cboTaxParameters"], "incomeAtRate": income_at_rate, "taxAtRate": tax_at_rate,
                "capitalGainsIncomeAtRate": gains, "byTopBracket": top_bracket},
    "cboCalendarYear": {
        "source": "cboIncomeTax",
        "ordinaryTaxableIncome": pick(iit["rev_iit_taxable_ordinary"], years),
        "incomeInBracket": {rate: pick(iit[f"rev_iit_bracket_{i}"], years) for i, rate in enumerate(RATES, 1)},
    },
    "cboFiscalYear": {
        "source": ["cboIncomeTax", "cboBudget"],
        "individualIncomeTaxReceipts": pick(iit["rev_iit_receipts_fy"], range(2026, 2037)),
        "totalRevenue": pick(bud["proj_rev_total"], range(2026, 2037)),
        "deficit": pick(bud["proj_deficit_total"], range(2026, 2037)),
    },
}
(HERE / "inputs.json").write_text(json.dumps(out, indent=1) + "\n")
print("wrote data/inputs.json")
