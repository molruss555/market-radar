// Regular NYSE/Nasdaq sessions. Extend the published exchange calendars before 2029.
const HOLIDAYS = {
  2026: '01-01 01-19 02-16 04-03 05-25 06-19 07-03 09-07 11-26 12-25',
  2027: '01-01 01-18 02-15 03-26 05-31 06-18 07-05 09-06 11-25 12-24',
  2028: '01-17 02-21 04-14 05-29 06-19 07-04 09-04 11-23 12-25',
};
const EARLY = {2026: '11-27 12-24', 2027: '11-26', 2028: '07-03 11-24'};
const eastern = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

function closeTime(day) {
  const year = day.getUTCFullYear();
  if (!HOLIDAYS[year]) return null;
  const date = day.toISOString().slice(5, 10);
  if ([0, 6].includes(day.getUTCDay()) || HOLIDAYS[year].includes(date)) return '';
  return EARLY[year].includes(date) ? '13:00' : '16:00';
}

export function marketAt(now = new Date()) {
  const {year, month, day, hour, minute, second} = Object.fromEntries(
    eastern.formatToParts(now).map(({type, value}) => [type, value]),
  );
  const clock = `${hour}:${minute}:${second}`;
  const today = new Date(`${year}-${month}-${day}T00:00:00Z`);
  const close = closeTime(today);
  if (close === null) return {clock, state: 'unknown'};
  if (close && clock < '09:30') return {clock, state: 'closed', date: today.toISOString().slice(0, 10), time: '09:30'};
  if (close && clock < close) return {clock, state: 'open', date: today.toISOString().slice(0, 10), time: close};
  const next = new Date(today);
  do {
    next.setUTCDate(next.getUTCDate() + 1);
    const nextClose = closeTime(next);
    if (nextClose === null) return {clock, state: 'closed'};
    if (nextClose) return {clock, state: 'closed', date: next.toISOString().slice(0, 10), time: '09:30'};
  } while (true);
}
