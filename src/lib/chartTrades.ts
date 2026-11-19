import type { ChartTrade } from './chartSeries';

export type PlacedTrade = { id: string; side: 'buy' | 'sell'; time: number; price: number };

// Attaches a fill to the candle that contains it. Fills outside the loaded candles stay off the chart.
export function snapToBar(fillMs: number, barTimes: number[], intervalMs: number): number | null {
  if (!barTimes.length || !Number.isFinite(fillMs) || fillMs <= 0) return null;
  const sec = Math.floor(fillMs / 1000);
  let lo = 0;
  let hi = barTimes.length - 1;
  let idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (barTimes[mid] <= sec) { idx = mid; lo = mid + 1; }
    else hi = mid - 1;
  }
  if (idx < 0) return null;
  const start = barTimes[idx];
  const end = idx + 1 < barTimes.length ? barTimes[idx + 1] : start + Math.floor(intervalMs / 1000);
  if (sec >= end) return null;
  return start;
}

export function placedTrades(trades: ChartTrade[], barTimes: number[], intervalMs: number): PlacedTrade[] {
  const out: PlacedTrade[] = [];
  for (const trade of trades) {
    const price = Number(trade.price);
    const time = snapToBar(trade.time, barTimes, intervalMs);
    if (time === null || !Number.isFinite(price) || price <= 0) continue;
    out.push({ id: trade.id, side: trade.side, time, price });
  }
  return out.sort((a, b) => a.time - b.time || a.price - b.price);
}

export function openPnl(quantity: string | null | undefined, avg: string | null | undefined, price: number) {
  const qty = Number(quantity);
  const entry = Number(avg);
  if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(entry) || entry <= 0 || !Number.isFinite(price) || price <= 0) return null;
  return { amount: (price - entry) * qty, pct: (price - entry) / entry };
}
