// The top of the page: the big picture, money in, money out, and the gap.
// Every number comes from data/budget.json.
import { dollars, share, wholeBillions } from "./format.js";

const $ = (id) => document.getElementById(id);

const IN = {
  individual: ["Individual income tax", "Tax on wages, business income, investments, and other income."],
  payroll: ["Payroll taxes", "Mostly for Social Security and Medicare. Workers and employers each pay a share."],
  corporate: ["Corporate income tax", "Tax on the profits of corporations."],
  customs: ["Tariffs", "Taxes on goods brought into the country. Also called customs duties."],
  other: ["Everything else", "Taxes on things like fuel, alcohol, and tobacco, estate and gift taxes, and fees."],
};
const OUT = {
  socialSecurity: ["Social Security", "Payments to retired workers, people with disabilities, and their families."],
  medicare: ["Medicare", "Health care, mostly for people 65 and older. This is after premiums and other payments into the program."],
  interest: ["Interest on the debt", "What it costs to owe money from past years."],
  nondefense: ["Other programs voted on each year", "Things like education, transportation, science, courts, and national parks."],
  defense: ["Defense, voted on each year", "Military pay, equipment, and operations."],
  medicaid: ["Medicaid", "The federal share of health care for people with low incomes."],
  incomeSupport: ["Help with income and food", "Food assistance, unemployment benefits, payments from tax credits, and similar programs."],
  veterans: ["Veterans’ benefits set by law", "Disability payments, education, and similar benefits. Most veterans’ health care is counted in the programs voted on each year."],
  everythingElse: ["Everything else", "Federal retirement, health insurance subsidies, farm programs, and more, less money that federal programs take in."],
};

export function bar(parts, scale) {
  return `<div class="bar" aria-hidden="true">${parts.filter((p) => p.v > 0).map((p) => `<span class="${p.kind}" style="width:${((p.v / scale) * 100).toFixed(2)}%"></span>`).join("")}</div>`;
}
export const key = (parts) => `<ul class="key">${parts.map((p) => `<li class="${p.kind}">${p.name}: <b>${p.text}</b></li>`).join("")}</ul>`;

export function showOverview(budget, { year, unit }) {
  const y = budget.years[year];
  const money = (v) => (unit === "thousand" ? dollars((v / y.totalOut) * 1000) : wholeBillions(v));
  const projected = y.status === "projected";
  const per = (v) => dollars((v / y.totalOut) * 1000);

  $("big-words").innerHTML = `For every $1,000 it ${projected ? "was projected to spend" : "spent"} in ${year}, it ${projected ? "would collect" : "collected"} <b>${per(y.totalIn)}</b> and ${projected ? "borrow" : "borrowed"} <b>${per(y.deficit)}</b>.`;
  const inParts = [{ kind: "in", name: "Collected", v: y.totalIn, text: money(y.totalIn) }, { kind: "gap", name: "Borrowed", v: y.deficit, text: money(y.deficit) }];
  $("big-bars").innerHTML = `
    <p class="bar-title"><b>Money out</b> <span>${unit === "thousand" ? "$1,000" : money(y.totalOut)}</span></p>${bar([{ kind: "out", v: y.totalOut }], y.totalOut)}
    <p class="bar-title"><b>Money in</b> <span>${money(y.totalIn)}, and the rest is borrowed</span></p>${bar(inParts, y.totalOut)}${key(inParts)}`;
  $("year-note").innerHTML = projected
    ? `These ${year} numbers are a projection the Congressional Budget Office (CBO) made in February 2026. The year has since ended and the actual results are different. We have not added them yet. <a href="https://www.cbo.gov/publication/61986">See CBO’s actual results for 2026</a>. The government’s year runs October to September.`
    : `Fiscal year ${year} is the latest finished year we have in full. The government’s year runs October to September.`;

  const list = (rows, parts, total, kind) => {
    const sorted = Object.entries(parts).sort((a, b) => (a[0] === "other" || a[0] === "everythingElse") - (b[0] === "other" || b[0] === "everythingElse") || b[1] - a[1]);
    const most = Math.max(...Object.values(parts));
    return sorted.map(([id, v]) => `<li><div><p class="bar-title"><b>${rows[id][0]}</b> <span>${money(v)}, ${share(v, total)}</span></p>${bar([{ kind, v }], most)}</div><p>${rows[id][1]}</p></li>`).join("");
  };
  const label = `${year}, ${projected ? "projected" : "actual"}`;
  const two = y.moneyIn.individual + y.moneyIn.payroll;
  $("in-title").textContent = `Money in: ${money(y.totalIn)}`;
  $("in-words").textContent = `Individual income tax and payroll taxes bring in ${share(two, y.totalIn)} of what the government collects. (${label}. The percents are shares of money in.)`;
  $("in-rows").innerHTML = list(IN, y.moneyIn, y.totalIn, "in");
  $("out-title").textContent = `Money out: ${unit === "thousand" ? "$1,000" : money(y.totalOut)}`;
  $("out-words").textContent = `Where the money goes. (${label}. The percents are shares of money out.) Amounts may not add up exactly because of rounding.`;
  $("out-rows").innerHTML = list(OUT, y.moneyOut, y.totalOut, "out");

  const d = y.howDecided;
  const decided = [
    { kind: "law", name: "Set by laws already in place", v: d.standingLaw }, { kind: "vote", name: "Voted on each year", v: d.yearlyVote }, { kind: "interest", name: "Interest", v: d.interest },
  ].map((p) => ({ ...p, text: `${money(p.v)}, ${share(p.v, y.totalOut)}` }));
  $("decided").innerHTML = bar(decided, y.totalOut) + key(decided);

  const trillions = (v) => `$${(v / 1000).toFixed(1)} trillion`;
  $("gap-deficit").innerHTML = `<b>${trillions(y.deficit)}</b> ${projected ? "projected for" : "in"} ${year}`;
  $("gap-debt").innerHTML = `<b>${trillions(y.debt)}</b> at the end of ${year}${projected ? ", projected" : ""}. That is about ${Math.round(y.debtShareOfEconomy)}% of what the whole country produces in a year.`;
}

export function showGapYears(budget) {
  const years = Object.entries(budget.years), most = Math.max(...years.map(([, y]) => y.deficit));
  $("gap-chart").innerHTML = years.map(([year, y]) => `<div><span>${(y.deficit / 1000).toFixed(1)}T</span><i class="${y.status}" style="height:${((y.deficit / most) * 180).toFixed(0)}px"></i><span>’${year.slice(2)}</span></div>`).join("");
  $("gap-table").innerHTML = `<table><caption>Billions of dollars, fiscal years. The debt is what is owed to the public at the end of the year.</caption>
    <thead><tr><th scope="col">Year</th><th scope="col">Deficit</th><th scope="col">Debt</th><th scope="col">Debt, share of the economy</th></tr></thead>
    <tbody>${years.map(([year, y]) => `<tr><th scope="row">${year} ${y.status}</th><td>${wholeBillions(y.deficit).replace(" billion", "")}</td><td>${wholeBillions(y.debt).replace(" billion", "")}</td><td>${Math.round(y.debtShareOfEconomy)}%</td></tr>`).join("")}</tbody></table>`;
}
