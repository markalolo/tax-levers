// The top of the page: the big picture, money in, money out, and the gap.
// Every number comes from data/budget.json.
import { bigDollars, dollars, inTrillions, share, wholeBillions } from "./format.js";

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
  defense: ["Military", "Defense Department pay, equipment, and operations."],
  medicaid: ["Medicaid", "The federal share of health care for people with low incomes."],
  veterans: ["Veterans", "Disability payments, health care, education, and other benefits."],
  food: ["Food assistance", "Help buying groceries, school meals, and similar programs."],
  everythingElse: ["Everything else", "Education, transportation, housing, science, courts, federal retirement, payments from tax credits, health insurance subsidies, and more, less money that federal programs take in."],
};

export function bar(parts, scale) {
  return `<div class="bar" aria-hidden="true">${parts.filter((p) => p.v > 0).map((p) => `<span class="${p.kind}" style="width:${((p.v / scale) * 100).toFixed(2)}%"></span>`).join("")}</div>`;
}
export const key = (parts) => `<ul class="key">${parts.map((p) => `<li class="${p.kind}">${p.name}: <b>${p.text}</b></li>`).join("")}</ul>`;

export function showOverview(budget, { year, unit }) {
  const y = budget.actuals.years[year];
  const money = (v) => (unit === "thousand" ? dollars((v / y.totalOut) * 1000) : wholeBillions(v));
  const whole = (v) => (unit === "thousand" ? money(v) : bigDollars(v)); // for totals
  const per = (v) => dollars((v / y.totalOut) * 1000);

  $("big-words").innerHTML = `For every $1,000 it spent in ${year}, it collected <b>${per(y.totalIn)}</b> and borrowed <b>${per(y.deficit)}</b>.`;
  const inParts = [{ kind: "in", name: "Collected", v: y.totalIn, text: whole(y.totalIn) }, { kind: "gap", name: "Borrowed", v: y.deficit, text: whole(y.deficit) }];
  $("big-bars").innerHTML = `
    <p class="bar-title"><b>Money out</b> <span>${unit === "thousand" ? "$1,000" : whole(y.totalOut)}</span></p>${bar([{ kind: "out", v: y.totalOut }], y.totalOut)}
    <p class="bar-title"><b>Money in</b> <span>${whole(y.totalIn)}, and the rest is borrowed</span></p>${bar(inParts, y.totalOut)}${key(inParts)}`;
  const last = Object.keys(budget.actuals.years).at(-1), expected = budget.years[last];
  $("year-note").innerHTML = `These are actual results, <a href="${budget.actuals.source.url}">reported by the Congressional Budget Office (CBO)</a>. The government’s year runs October to September.${year === last
    ? ` The deficit was about ${wholeBillions(Math.round((y.deficit - expected.deficit) / 10) * 10)} larger than CBO projected in February ${year}. Tariffs brought in ${wholeBillions(y.moneyIn.customs)}, and CBO had projected ${wholeBillions(expected.moneyIn.customs)}.` : ""}`;

  const list = (rows, parts, total, kind) => {
    const sorted = Object.entries(parts).sort((a, b) => (a[0] === "other" || a[0] === "everythingElse") - (b[0] === "other" || b[0] === "everythingElse") || b[1] - a[1]);
    const most = Math.max(...Object.values(parts));
    return sorted.map(([id, v]) => `<li><div><p class="bar-title"><b>${rows[id][0]}</b> <span>${money(v)}, ${share(v, total)}</span></p>${bar([{ kind, v }], most)}</div><p>${rows[id][1]}</p></li>`).join("");
  };
  const label = `${year}, actual`;
  const two = y.moneyIn.individual + y.moneyIn.payroll;
  $("in-title").textContent = `Money in: ${whole(y.totalIn)}`;
  $("in-words").textContent = `Individual income tax and payroll taxes bring in ${share(two, y.totalIn)} of what the government collects. (${label}. The percents are shares of money in.)`;
  $("in-rows").innerHTML = list(IN, y.moneyIn, y.totalIn, "in");
  $("out-title").textContent = `Money out: ${unit === "thousand" ? "$1,000" : whole(y.totalOut)}`;
  $("out-words").textContent = `Where the money goes. (${label}. The percents are shares of money out.) Amounts may not add up exactly because of rounding.`;
  $("out-rows").innerHTML = list(OUT, y.moneyOut, y.totalOut, "out");

  // The report on actual results does not split spending this way, so this part always shows the latest year that has the split.
  const split = Object.keys(budget.years).filter((k) => budget.years[k].status === "actual").at(-1), d = budget.years[split].howDecided, all = budget.years[split].totalOut;
  const decided = [
    { kind: "law", name: "Set by laws already in place", v: d.standingLaw }, { kind: "vote", name: "Voted on each year", v: d.yearlyVote }, { kind: "interest", name: "Net interest", v: d.interest },
  ].map((p) => ({ ...p, text: `${unit === "thousand" ? dollars((p.v / all) * 1000) : wholeBillions(p.v)}, ${share(p.v, all)}` }));
  $("decided").innerHTML = `${bar(decided, all)}${key(decided)}<p class="note">These are actual results for ${split}.${year === split ? "" : ` CBO’s report on ${year} does not split spending this way.`}</p>
    <p class="note">Net interest is ${wholeBillions(d.interest)} here, and “Interest on the debt” above is ${wholeBillions(y.moneyOut.interest)}. This one subtracts some interest the government receives${year === split ? "" : `, and it is for ${split}, not ${year}`}.</p>`;

  $("gap-deficit").innerHTML = `<b>${bigDollars(y.deficit)}</b> in ${year}`;
  $("gap-debt").innerHTML = `<b>${bigDollars(y.debt)}</b> at the end of ${year}. That is about ${Math.round(y.debtShareOfEconomy)}% of what the whole country produces in a year.`;
}

export function showGapYears(budget) {
  const years = Object.entries({ ...budget.years, ...budget.actuals.years }), most = Math.max(...years.map(([, y]) => y.deficit));
  $("gap-chart").innerHTML = years.map(([year, y]) => `<div><span>${inTrillions(y.deficit)}</span><i class="${y.status}" style="height:${((y.deficit / most) * 180).toFixed(0)}px"></i><span>’${year.slice(2)}</span></div>`).join("");
  $("gap-table").innerHTML = `<table><caption>Billions of dollars, fiscal years. The debt is what is owed to the public at the end of the year. Actual debt is from the Treasury, which counts it a little differently from CBO.</caption>
    <thead><tr><th scope="col">Year</th><th scope="col">Deficit</th><th scope="col">Debt</th><th scope="col">Debt, share of the economy</th></tr></thead>
    <tbody>${years.map(([year, y]) => `<tr><th scope="row">${year} ${y.status}</th><td>${wholeBillions(y.deficit).replace(" billion", "")}</td><td>${wholeBillions(y.debt).replace(" billion", "")}</td><td>${Math.round(y.debtShareOfEconomy)}%</td></tr>`).join("")}</tbody></table>`;
}
