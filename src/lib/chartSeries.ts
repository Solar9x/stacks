export type ChartInterval = '1m' | '5m' | '15m' | '1h' | '4h' | '1D' | '1W';

type ChartCandle = { t: number; o: string; h: string; l: string; c: string; v: string | null };

export type ChartTrade = { id: string; side: 'buy' | 'sell'; time: number; price: string };
export type ChartLevels = { avg: string | null; takeProfit: string | null; stopLoss: string | null; quantity: string | null };

export type MarketChartProps = {
  candles: ChartCandle[];
  mode: 'candles' | 'line';
  interval: ChartInterval;
  currency: string;
  live: { price: string; asOf: number } | null;
  onCrosshair: (point: { t: number; c: number } | null) => void;
  height?: number;
  trades?: ChartTrade[];
  levels?: ChartLevels | null;
};

export const INTERVAL_MS: Record<ChartInterval, number> = {
  '1m': 60_000,
  '5m': 5 * 60_000,
  '15m': 15 * 60_000,
  '1h': 60 * 60_000,
  '4h': 4 * 60 * 60_000,
  '1D': 24 * 60 * 60_000,
  '1W': 7 * 24 * 60 * 60_000,
};

export type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number | null };

export function toBars(candles: ChartCandle[]): Bar[] {
  const byTime = new Map<number, Bar>();
  for (const candle of candles) {
    const time = Math.floor(candle.t / 1000);
    const open = Number(candle.o);
    const high = Number(candle.h);
    const low = Number(candle.l);
    const close = Number(candle.c);
    if (![time, open, high, low, close].every(Number.isFinite) || time <= 0) continue;
    const raw = candle.v === null ? null : Number(candle.v);
    byTime.set(time, { time, open, high, low, close, volume: raw !== null && Number.isFinite(raw) ? raw : null });
  }
  return [...byTime.values()].sort((a, b) => a.time - b.time);
}

// Moves only the open candle, or appends the single next one. Older bars and gaps stay untouched.
export function applyLive(bars: Bar[], live: { price: number; asOf: number } | null, intervalMs: number): { bars: Bar[]; changed: 'none' | 'last' | 'append' } {
  if (!live || !bars.length || !Number.isFinite(live.price) || live.price <= 0 || !Number.isFinite(live.asOf)) return { bars, changed: 'none' };
  const last = bars[bars.length - 1];
  const lastMs = last.time * 1000;
  if (live.asOf < lastMs) return { bars, changed: 'none' };
  if (live.asOf < lastMs + intervalMs) {
    const next = { ...last, close: live.price, high: Math.max(last.high, live.price), low: Math.min(last.low, live.price) };
    if (next.close === last.close && next.high === last.high && next.low === last.low) return { bars, changed: 'none' };
    return { bars: [...bars.slice(0, -1), next], changed: 'last' };
  }
  if (live.asOf < lastMs + intervalMs * 2) {
    const time = Math.floor((lastMs + intervalMs) / 1000);
    return { bars: [...bars, { time, open: live.price, high: live.price, low: live.price, close: live.price, volume: null }], changed: 'append' };
  }
  return { bars, changed: 'none' };
}
