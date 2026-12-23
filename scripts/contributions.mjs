export const DAY = 86400000;
const dateOnly = n => new Date(n).toISOString().slice(0, 10);
const parseDate = s => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw Error('Invalid calendar date');
  const n = Date.parse(s + 'T00:00:00Z');
  if (!Number.isFinite(n) || dateOnly(n) !== s) throw Error('Invalid calendar date');
  return n;
};
const levels = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

export function normalize(days, source, fetchedAt = new Date().toISOString()) {
  if (!Array.isArray(days) || days.length < 365) throw Error('Calendar is incomplete');
  const map = new Map();
  for (const d of days) {
    parseDate(d.date);
    if (map.has(d.date) || !Number.isSafeInteger(d.count) || d.count < 0 || !Number.isInteger(d.level) || d.level < 0 || d.level > 4 || (d.count === 0) !== (d.level === 0)) {
      throw Error('Invalid calendar day: ' + d.date);
    }
    map.set(d.date, { date: d.date, count: d.count, level: d.level });
  }
  const end = [...map.keys()].sort().at(-1);
  const endMs = parseDate(end);
  const startMs = endMs - 364 * DAY;
  const ordered = Array.from({length:365}, (_, i) => {
    const date = dateOnly(startMs + i * DAY);
    if (!map.has(date)) throw Error('Missing calendar day: ' + date);
    return map.get(date);
  });
  return {source, fetchedAt, start: ordered[0].date, end, days: ordered};
}

function attr(tag, key) {
  return tag.match(new RegExp('(?:^|\\s)' + key + '="([^"]*)"'))?.[1];
}

// Public profile calendar is GitHub-rendered HTML, not a documented API.
// Fail closed if HTML changes, rather than substituting made-up or zero counts.
export function parsePublicCalendar(html, fetchedAt) {
  const tips = new Map();
  for (const match of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/gi)) {
    const id = attr(match[1], 'for');
    const label = match[2].trim();
    const counts = label.match(/^(No|[\d,]+) contributions? on\s/i);
    if (id && counts) tips.set(id, counts[1] === 'No' ? 0 : Number(counts[1].replace(/,/g,'')));
  }
  const days = [];
  for (const match of html.matchAll(/<td\b[^>]*>/gi)) {
    const tag = match[0];
    const date = attr(tag, 'data-date');
    if (!date || !tag.includes('ContributionCalendar-day')) continue;
    const id = attr(tag, 'id');
    const level = attr(tag, 'data-level');
    if (!tips.has(id) || level === undefined) throw Error('Missing contribution tooltip or level: ' + date);
    days.push({date,count:tips.get(id),level:Number(level)});
  }
  return normalize(days, 'GitHub public contribution calendar', fetchedAt);
}

async function request(url, options) {
  const response = await fetch(url, {...options, signal:AbortSignal.timeout(25000)});
  if (!response.ok) throw Error('GitHub returned HTTP ' + response.status);
  return response;
}

function requireFresh(calendar) {
  const today = Math.floor(Date.now()/DAY)*DAY;
  const ageDays = (today - parseDate(calendar.end))/DAY;
  if (ageDays > 2 || ageDays < -1) throw Error('GitHub calendar date is unexpectedly stale or in the future');
  return calendar;
}

export async function fetchCalendar(username, token) {
  if (token) {
    const query = `query($login:String!) {
      user(login:$login) {
        contributionsCollection {
          contributionCalendar {
            weeks { contributionDays { date contributionCount contributionLevel } }
          }
        }
      }
    }`;
    const response = await request('https://api.github.com/graphql', {
      method:'POST',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','User-Agent':'manoj-profile-cards'},
      body:JSON.stringify({query,variables:{login:username}})
    });
    const json = await response.json();
    if (json.errors?.length) throw Error('GitHub GraphQL error: ' + json.errors.map(e=>e.message).join('; '));
    const weeks = json.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
    if (!weeks) throw Error('GitHub GraphQL did not return a calendar');
    return requireFresh(normalize(weeks.flatMap(w=>w.contributionDays.map(d=>({date:d.date,count:d.contributionCount,level:levels[d.contributionLevel]}))), 'GitHub GraphQL contribution calendar'));
  }
  const response = await request('https://github.com/users/'+encodeURIComponent(username)+'/contributions',{
    headers:{'Accept':'text/html','Accept-Language':'en-US','User-Agent':'manoj-profile-cards'}
  });
  return requireFresh(parsePublicCalendar(await response.text()));
}

export function summarize(calendar) {
  const days = calendar.days;
  let longest = 0, run = 0, total = 0, active = 0, busiest = days[0];
  for (const day of days) {
    total += day.count;
    if (day.count) { active++; run++; longest = Math.max(longest,run); } else run=0;
    if (day.count > busiest.count) busiest=day;
  }
  let i=days.length-1;
  // A zero on the final day does not break the ongoing streak until tomorrow.
  if (!days[i].count) i--;
  let current=0;
  while(i>=0 && days[i].count>0){current++;i--;}
  return {total,active,longest,current,busiest:busiest.count ? busiest : null};
}
