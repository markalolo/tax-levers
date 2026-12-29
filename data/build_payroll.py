"""Turns CBO's payroll tax projections in data/raw into data/payroll-baselines.json.
Adds health insurance per dollar of wages, from data/payroll-benefit-shift.json.

Run: python -I data/build_payroll.py (nothing to install)
Nothing is estimated or filled in here. A missing or changed row stops the script.
"""
import csv, json, pathlib, zipfile
import xml.etree.ElementTree as ET

HERE = pathlib.Path(__file__).resolve().parent
RAW = HERE / "raw" / "cbo"
RETRIEVED = "2026-12-29"
CBO_COMMIT = "c22d416f24055a05cbdf0b49dde4b99f66be66e2"
GITHUB = f"https://github.com/US-CBO/cbo-data/blob/{CBO_COMMIT}/data/budget/"
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"


def sheet_rows(name, tab):
    """Every row of one tab, as {column letters: text}."""
    z = zipfile.ZipFile(RAW / name)
    xml = lambda path: ET.fromstring(z.read(path))
    text = lambda node: "".join(t.text or "" for t in node.iter(NS + "t"))
    strings = [text(s) for s in xml("xl/sharedStrings.xml")]
    targets = {r.get("Id"): r.get("Target") for r in xml("xl/_rels/workbook.xml.rels")}
    [target] = [targets[s.get(REL)] for s in xml("xl/workbook.xml").iter(NS + "sheet") if s.get("name").strip() == tab]
    out = []
    for row in xml("xl/" + target).iter(NS + "row"):
        cells = {}
        for c in row:
            v = c.find(NS + "v")
            if v is not None and v.text is not None:
                cells[c.get("r").rstrip("0123456789")] = strings[int(v.text)].strip() if c.get("t") == "s" else v.text
        out.append(cells)
    return out


def series(name, tab, unit, year_label, row_label, years):
    rows = sheet_rows(name, tab)
    assert any(r.get("A") == unit for r in rows), f"{name}: units are not {unit}"
    [header] = [r for r in rows if r.get("A") == year_label]
    [values] = [r for r in rows if r.get("A") == row_label]
    column = {}
    for letters, label in header.items():
        if label.isdigit():
            column.setdefault(int(label), letters)  # totals repeat a year further right
    return {y: float(values[column[y]]) for y in years}


def edition(revenue, tax, unit, both_label, years, projections, published):
    ss = series(revenue, "4. Payroll Tax Revenues", "Billions of Dollars", "Fiscal Year", "Social Security", years)
    rate = lambda label: series(tax, "2. EMTR on Labor", unit, "Tax Year", label, years)
    income, payroll, both = rate("Individual Income Tax"), rate("Payroll Tax"), rate(both_label)
    assert all(abs(income[y] + payroll[y] - both[y]) < 0.02 for y in years)
    source = lambda path: {"url": "https://www.cbo.gov" + path, "year": projections, "retrieved": RETRIEVED}
    return {
        "sources": {"socialSecurityTax": source(published[0]), "laborRates": source(published[1])},
        "firstYear": years[0], "lastYear": years[-1],
        "socialSecurityTax": ss, "incomeTaxRateOnLabor": income, "combinedRateOnLabor": both,
    }


def github_edition(years):
    def read(name):
        out = {}
        with open(RAW / name) as f:
            for row in csv.DictReader(f):
                out.setdefault(row["variable"], {})[int(row["date"][2:])] = float(row["value"])
        return out
    rev, tax = read("revenue_detail_annual_fy_2026-02.csv"), read("tax_parameters_annual_cy_2026-02.csv")
    pick = lambda d: {y: d[y] for y in years}
    source = lambda path: {"url": GITHUB + path, "year": "February 2026 projections", "retrieved": RETRIEVED}
    return {
        "sources": {"socialSecurityTax": source("revenue_detail/annual_fy_2026-02.csv"),
                    "laborRates": source("tax_parameters/annual_cy_2026-02.csv")},
        "firstYear": years[0], "lastYear": years[-1],
        "socialSecurityTax": pick(rev["rev_payroll_ss"]),
        "incomeTaxRateOnLabor": pick(tax["tp_emtr_labor_iit"]), "combinedRateOnLabor": pick(tax["tp_emtr_labor_combined"]),
    }


out = {
    "units": "Social Security tax in billions of dollars, fiscal years. Rates in percent, calendar years.",
    "editions": {
        "December 2018": edition(
            "51138-2018-04-revenueprojections.xlsx", "53724-2018-04-tax.xlsx", "Percentage Points",
            "Individual and Payroll Taxes", range(2019, 2029), "April 2018 projections",
            ["/system/files/2018-06/51138-2018-04-revenueprojections.xlsx", "/sites/default/files/recurringdata/53724-2018-04-tax.xlsx"]),
        "December 2020": edition(
            "51138-2020-09-revenueprojections.xlsx", "53724-2020-09-tax-parameters.xlsx", "Percent",
            "Individual Income and Payroll Taxes Combined", range(2021, 2031), "September 2020 projections",
            ["/system/files/2020-09/51138-2020-09-revenueprojections.xlsx", "/system/files/2020-09/53724-2020-09-tax-parameters.xlsx"]),
        "Current": github_edition(range(2027, 2037)),
    },
}
benefits = json.loads((HERE / "payroll-benefit-shift.json").read_text(encoding="utf-8"))["healthAndWages"]
for name, e in out["editions"].items():
    b = benefits[name]
    e["sources"]["healthPerWageDollar"] = {"file": "data/payroll-benefit-shift.json", "year": b["year"], "retrieved": RETRIEVED}
    e["healthPerWageDollar"] = round(b["health"] / b["wages"], 6)
(HERE / "payroll-baselines.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8", newline="\n")
print("wrote data/payroll-baselines.json")
