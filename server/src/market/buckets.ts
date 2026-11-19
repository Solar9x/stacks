import { D } from '../money';
import type { Candle } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

// Start of the 4-hour block that contains ms, in the given timezone. Empty blocks are never created.
export function floor4h(ms: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' }).formatToParts(new Date(ms));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  let hour = Number(get('hour'));
  if (!Number.isFinite(hour) || hour === 24) hour = 0;
  hour -= hour % 4;
  return zonedToMs(`${get('year')}-${get('month')}-${get('day')} ${pad(hour)}:00:00`, timeZone);
}

function zonedToMs(local: string, timeZone: string): number {
  const [datePart, timePart = '00:00:00'] = local.split(' ');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm, ss] = timePart.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm, ss || 0);
  const f = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
  let hour = Number(p.hour);
  if (hour === 24) hour = 0;
  const asUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), hour, Number(p.minute), Number(p.second));
  return guess - (asUtc - guess);
}

// Combines real hourly candles. Hours the provider did not return stay missing.
export function bucket4h(candles: Candle[], timeZone: string): Candle[] {
  const groups = new Map<number, Candle[]>();
  for (const candle of [...candles].sort((a, b) => a.t - b.t)) {
    const key = floor4h(candle.t, timeZone);
    const list = groups.get(key);
    if (list) list.push(candle);
    else groups.set(key, [candle]);
  }
  return [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([t, bars]) => {
    let high = bars[0].h;
    let low = bars[0].l;
    let volume: InstanceType<typeof D> | null = null;
    for (const bar of bars) {
      if (new D(bar.h).gt(high)) high = bar.h;
      if (new D(bar.l).lt(low)) low = bar.l;
      if (bar.v !== null) volume = (volume ?? new D(0)).plus(bar.v);
    }
    return { t, o: bars[0].o, h: high, l: low, c: bars[bars.length - 1].c, v: volume ? volume.toFixed() : null };
  });
}
