export type ChartInterval = '1m' | '5m' | '15m' | '1h' | '4h' | '1D' | '1W';

type ChartCandle = { t: number; o: string; h: string; l: string; c: string; v: string | null };

export type ChartTrade = { id: string; side: 'buy' | 'sell'; time: number; price: string };
export type ChartLevels = { avg: string | null; takeProfit: string | null; stopLoss: string | null; quantity: string | null };

export type LiveQuote = {
  price: string;
  asOf: number;
  bucket?: number;
  open?: string;
  high?: string;
  low?: string;
  volume?: string | null;
};

export type MarketChartProps = {
  candles: ChartCandle[];
  mode: 'candles' | 'line';
  interval: ChartInterval;
  currency: string;
  live: LiveQuote | null;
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

export type LivePoint = { price: number; asOf: number; bucket?: number; open?: number; high?: number; low?: number; volume?: number | null };

const finite = (v: number | undefined) => v !== undefined && Number.isFinite(v);

// Moves only the open candle, or appends the single next one. Older bars and gaps stay untouched.
export function applyLive(bars: Bar[], live: LivePoint | null, intervalMs: number): { bars: Bar[]; changed: 'none' | 'last' | 'append' } {
  if (!live || !bars.length || !Number.isFinite(live.price) || live.price <= 0 || !Number.isFinite(live.asOf)) return { bars, changed: 'none' };
  const last = bars[bars.length - 1];
  const lastMs = last.time * 1000;
  if (finite(live.bucket)) {
    const time = Math.floor(live.bucket! / 1000);
    const open = finite(live.open) ? live.open! : live.price;
    const high = finite(live.high) ? live.high! : live.price;
    const low = finite(live.low) ? live.low! : live.price;
    const volume = live.volume === undefined ? null : live.volume;
    const span = Math.floor(intervalMs / 1000);
    if (time === last.time) {
      const next = { ...last, open, high, low, close: live.price, volume: live.volume === undefined ? last.volume : volume };
      if (next.open === last.open && next.high === last.high && next.low === last.low && next.close === last.close && next.volume === last.volume) return { bars, changed: 'none' };
      return { bars: [...bars.slice(0, -1), next], changed: 'last' };
    }
    if (time > last.time && time <= last.time + span * 2) {
      return { bars: [...bars, { time, open, high, low, close: live.price, volume }], changed: 'append' };
    }
    return { bars, changed: 'none' };
  }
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

export function livePoint(live: LiveQuote | null): LivePoint | null {
  if (!live) return null;
  const price = Number(live.price);
  if (!Number.isFinite(price)) return null;
  const n = (v: string | null | undefined) => {
    if (v === undefined || v === null) return undefined;
    const x = Number(v);
    return Number.isFinite(x) ? x : undefined;
  };
  return { price, asOf: live.asOf, bucket: live.bucket, open: n(live.open), high: n(live.high), low: n(live.low), volume: live.volume === undefined ? undefined : n(live.volume) ?? null };
}
