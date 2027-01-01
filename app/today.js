// Calendar (from a private iCal link) and weather (Open-Meteo, no account).
const ical = require('node-ical');
const DAY = 864e5;
const text = v => String(v && typeof v === 'object' ? v.val ?? '' : v ?? '');
function calUrl(u) {
  u = String(u).trim().replace(/^webcals?:/i, 'https:');
  let p; try { p = new URL(u); } catch { }
  if (!p || p.protocol !== 'https:') throw new Error('Paste the full link. It starts with https://');
  return p.href;
}
async function get(url, max = 15e6) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(r.status === 404 ? 'The link was not found (404).' : 'The server answered ' + r.status + '.');
  if (+r.headers.get('content-length') > max) throw new Error('The answer is too large.');
  return r.text();
}
async function readCalendar(raw, now = new Date(), days = 7) {
  if (!/BEGIN:VCALENDAR/i.test(raw)) throw new Error('This link is not a calendar. In Google Calendar, copy "Secret address in iCal format".');
  const data = await ical.async.parseICS(raw), out = [];
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate()), to = new Date(+from + days * DAY);
  for (const e of Object.values(data)) {
    if (e?.type !== 'VEVENT' || !e.start || text(e.status) === 'CANCELLED') continue;
    let list; try { list = ical.expandRecurringEvent(e, { from, to, expandOngoing: true }); } catch { continue; }
    for (const i of list) out.push({ title: text(i.summary ?? e.summary) || 'No title', start: +i.start, end: +(i.end || i.start), allDay: !!i.isFullDay, link: (v => meetingLink(v.conference, v['GOOGLE-CONFERENCE'], v.location, v.url, v.description))(i.event || e), place: text((i.event || e).location).slice(0, 120) });
  }
  return out.filter(e => e.end > +now || (e.allDay && e.start >= +from)).sort((a, b) => a.start - b.start).slice(0, 60);
}
// The link of an online meeting, from the place or the description of the event. Only known meeting services.
function meetingLink(...parts) {
  for (const raw of parts) for (const m of text(raw).replace(/&amp;/g, '&').matchAll(/https:\/\/[^\s<>"'\\)\]]+/g)) {
    let u; try { u = new URL(m[0].replace(/[.,;]+$/, '')); } catch { continue; }
    const h = u.hostname, p = u.pathname;
    if (h === 'meet.google.com' && p.length > 5 || /(^|\.)zoom\.us$/.test(h) && /^\/(j|w|my|s)\//.test(p) || h === 'teams.microsoft.com' && /^\/(l\/meetup-join|meet)\//.test(p) || h === 'teams.live.com' && /^\/meet\//.test(p) || /(^|\.)webex\.com$/.test(h) && p.length > 1 || h === 'meet.jit.si' && p.length > 1) return u.href;
  }
  return '';
}
const loadCalendar = async url => readCalendar(await get(calUrl(url)));

const SKY = [[0, 'clear'], [2, 'some clouds'], [3, 'cloudy'], [48, 'fog'], [57, 'drizzle'], [67, 'rain'], [77, 'snow'], [82, 'rain showers'], [86, 'snow showers'], [99, 'thunderstorm']];
async function findCity(name) {
  const j = JSON.parse(await get('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=' + encodeURIComponent(name)));
  const c = j.results?.[0]; if (!c) throw new Error('This city was not found. Check the spelling.');
  return { name: c.name, lat: c.latitude, lon: c.longitude };
}
async function loadWeather(c) {
  const j = JSON.parse(await get(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=1&timezone=auto`));
  return { city: c.name, now: Math.round(j.current.temperature_2m), sky: SKY.find(([n]) => j.current.weather_code <= n)?.[1] || '', low: Math.round(j.daily.temperature_2m_min[0]), high: Math.round(j.daily.temperature_2m_max[0]), rain: j.daily.precipitation_probability_max[0] };
}
module.exports = { meetingLink, calUrl, readCalendar, loadCalendar, findCity, loadWeather };
