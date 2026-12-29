// Turns one official estimate into the words on the Social Security page. No page code in here.
// `today` and the changes come from data/social-security-page.json.
export const CHECK_YEAR = 2034;

export const allChanges = (data) => data.groups.flatMap((group) => group.changes);
export const findChange = (data, code) => allChanges(data).find((c) => c.code === code) ?? null;

export const codeLink = (code) => (code ? `#change=${code}` : "#changes");
export const isChangeHash = (hash) => hash.startsWith("#change=");
export const codeFromHash = (hash) => hash.slice("#change=".length);

export const levelIn = (data, change, year) => (change ?? data.today).januaryLevel[year - data.firstYear] ?? null;
export const shareClosed = (data, change) => (change ? Math.round((change.effect75 / data.today.shortfall75) * 100) : 0);
export const gapText = (balance) => `${Math.abs(balance).toFixed(2)}% of taxed pay`;

export function shareText(share) {
  if (share === 0) return "Closes 0% of the 75-year gap";
  if (share < 0) return `Makes the 75-year gap ${-share}% larger`;
  return share >= 100 ? `Closes all of the 75-year gap (${share}%)` : `Closes ${share}% of the 75-year gap`;
}

export function describe(data, change) {
  const { today } = data, year = change ? change.runsOutIn : today.runsOutIn;
  const level = levelIn(data, change, CHECK_YEAR), before = Math.round(levelIn(data, null, CHECK_YEAR));
  const now = level === null ? null : Math.round(level), share = shareText(shareClosed(data, change));
  const same = change && year === today.runsOutIn;

  const headline = !change ? `Today’s law: both funds together run out in ${year}`
    : year === null ? `Both funds together do not run out through ${data.lastYear}`
    : same ? `Still ${year}: both funds together run out the same year`
    : `Both funds together run out in ${year}, not ${today.runsOutIn}`;

  const compared = now === before ? "about as full as" : now > before ? "fuller than" : "less full than";
  const levels = !change ? `On January 1, ${CHECK_YEAR}, they hold ${now}% of a year’s cost.`
    : now === null ? `By January 1, ${CHECK_YEAR}, they have already run out. Under today’s law they hold ${before}% of a year’s cost.`
    : `On January 1, ${CHECK_YEAR}, they hold ${now}% of a year’s cost, ${compared} under today’s law (${before}%).`;

  const why = !change ? "Pick a change to compare it with today’s law."
    : !same ? (year === null ? "" : `That is ${Math.abs(year - today.runsOutIn)} ${Math.abs(year - today.runsOutIn) === 1 ? "year" : "years"} ${year > today.runsOutIn ? "later" : "sooner"} than under today’s law.`)
    : `The run-out year stays at ${year}. ${change.slow} More of its effect comes after the funds run out.`;
  return { headline, more: `${levels} ${share}.`, why, share, now, before };
}
