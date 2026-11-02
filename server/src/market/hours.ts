import type { MarketState } from './types';

// Regular trading hours of the venues shown in the app. Used only as a fallback when the provider's live
// market state is unavailable; holidays and half days are NOT covered, which the API response states.
export type Venue = { mic: string; name: string; country: string; tz: string; open: string; close: string; exchanges: string[] };

export const VENUES: Venue[] = [
  { mic: 'XNYS', name: 'NYSE', country: 'United States', tz: 'America/New_York', open: '09:30', close: '16:00', exchanges: ['NYSE'] },
  { mic: 'XNGS', name: 'NASDAQ', country: 'United States', tz: 'America/New_York', open: '09:30', close: '16:00', exchanges: ['NASDAQ'] },
  { mic: 'XETR', name: 'XETRA', country: 'Germany', tz: 'Europe/Berlin', open: '09:00', close: '17:30', exchanges: ['XETR'] },
  { mic: 'XLON', name: 'London', country: 'United Kingdom', tz: 'Europe/London', open: '08:00', close: '16:30', exchanges: ['LSE'] },
];

const mins = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const hms = (m: number) => {
  const h = Math.floor(m / 60), r = Math.round(m % 60);
  return String(h).padStart(2, '0') + ':' + String(r).padStart(2, '0') + ':00';
};

export function localClock(tz: string, now: number) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(new Date(now)).map((x) => [x.type, x.value]));
  return { weekday: p.weekday as string, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

export function scheduleState(v: Venue, now: number): MarketState {
  const { weekday, minutes } = localClock(v.tz, now);
  const o = mins(v.open), c = mins(v.close);
  const weekdayIdx = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(weekday);
  const tradingDay = weekdayIdx >= 0 && weekdayIdx <= 4;
  const isOpen = tradingDay && minutes >= o && minutes < c;
  let toOpen: number | null = null;
  if (!isOpen) {
    let days = 0;
    if (tradingDay && minutes < o) days = 0;
    else days = weekdayIdx === 4 ? 3 : weekdayIdx === 5 ? 2 : 1;
    if (!tradingDay && weekdayIdx === 6) days = 1;
    toOpen = days * 1440 + o - minutes;
  }
  return { code: v.mic, name: v.name, country: v.country, isOpen, timeToOpen: toOpen === null ? null : hms(toOpen), timeToClose: isOpen ? hms(c - minutes) : null };
}
