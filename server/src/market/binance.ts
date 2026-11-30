import { D } from '../money';
import { curated } from './universe';
import { MarketDataError } from './types';
import type { Candle, CandleInterval, History, HistoryRange, InstrumentKey, Quote } from './types';

// Binance Spot public market data. No API key and no account access.
// https://developers.binance.com/docs/binance-spot-api-docs/rest-api
const REST = 'https://api.binance.com';
export const BINANCE_STREAM = 'wss://stream.binance.com:9443/stream';

const PAIR = /^([A-Z0-9]{2,12})-([A-Z0-9]{2,12}):CRYPTO$/;
const LEGACY = /^([A-Z0-9]{2,12}):CRYPTO$/;

const KLINE: Record<CandleInterval, string> = {
  '1m': '1m', '5m': '5m', '15m': '15m', '1h': '1h', '4h': '4h', '1D': '1d', '1W': '1w',
};

const WINDOWS: Record<CandleInterval, number> = {
  '1m': 86_400_000,
  '5m': 5 * 86_400_000,
  '15m': 10 * 86_400_000,
  '1h': 60 * 86_400_000,
  '4h': 120 * 86_400_000,
  '1D': 370 * 86_400_000,
  '1W': 5 * 366 * 86_400_000,
};

const RANGES: Record<HistoryRange, { interval: CandleInterval; back: number; label: string }> = {
  '1D': { interval: '5m', back: 86_400_000, label: '5min' },
  '1W': { interval: '15m', back: 7 * 86_400_000, label: '15min' },
  '1M': { interval: '1h', back: 31 * 86_400_000, label: '1h' },
  '6M': { interval: '1D', back: 200 * 86_400_000, label: '1day' },
  '1Y': { interval: '1D', back: 370 * 86_400_000, label: '1day' },
  '5Y': { interval: '1W', back: 5 * 366 * 86_400_000, label: '1week' },
};

export type BinancePair = { symbol: string; currency: string; base: string };

// App keys stay as they are. USD pairs use the USDT spot market; other quotes use that Binance quote asset.
export function binanceSymbol(key: InstrumentKey): BinancePair | null {
  const pair = PAIR.exec(key);
  const legacy = LEGACY.exec(key);
  const base = pair?.[1] ?? legacy?.[1];
  if (!base) return null;
  const quote = pair?.[2] ?? 'USD';
  const marketQuote = quote === 'USD' ? 'USDT' : quote;
  const currency = quote === 'USDT' ? 'USD' : quote;
  return { symbol: base + marketQuote, currency, base };
}

export function streamUrl(symbol: string, interval: CandleInterval) {
  const s = symbol.toLowerCase();
  return BINANCE_STREAM + '?streams=' + s + '@miniTicker/' + s + '@kline_' + KLINE[interval];
}

const dec = (v: unknown): InstanceType<typeof D> | null => {
  if (v === null || v === undefined || v === '') return null;
  try {
    const n = new D(String(v));
    return n.isFinite() ? n : null;
  } catch {
    return null;
  }
};
const num = (v: unknown): string | null => {
  const n = dec(v);
  return n ? n.toFixed() : null;
};
const positive = (v: unknown): string | null => {
  const n = dec(v);
  return n && n.gt(0) ? n.toFixed() : null;
};

type Ticker = {
  symbol: string; lastPrice: string; openPrice: string; highPrice: string; lowPrice: string;
  priceChange: string; priceChangePercent: string; volume: string; prevClosePrice: string; closeTime: number;
};

function candleFrom(row: unknown): Candle | null {
  if (!Array.isArray(row) || row.length < 6) return null;
  const t = Number(row[0]);
  const o = positive(row[1]);
  const h = positive(row[2]);
  const l = positive(row[3]);
  const c = positive(row[4]);
  if (!Number.isFinite(t) || t <= 0 || !o || !h || !l || !c) return null;
  return { t, o, h, l, c, v: num(row[5]) };
}

export class BinanceProvider {
  readonly id = 'binance';
  private used: { at: number; w: number }[] = [];
  private quotesCache = new Map<string, { exp: number; ticker: Ticker | null }>();

  constructor(private fetchImpl: typeof fetch = fetch, private now: () => number = Date.now) {}

  private async get(path: string, params: Record<string, string>, weight: number): Promise<any> {
    const t = this.now();
    this.used = this.used.filter((row) => t - row.at < 60_000);
    if (this.used.reduce((sum, row) => sum + row.w, 0) + weight > 1100) {
      throw new MarketDataError('rate_limited', 'Das Abruflimit von Binance ist erreicht.');
    }
    this.used.push({ at: t, w: weight });
    const url = new URL(REST + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    let res: Response;
    try {
      res = await this.fetchImpl(url, { signal: AbortSignal.timeout(12_000) });
    } catch {
      throw new MarketDataError('upstream', 'Binance ist gerade nicht erreichbar.');
    }
    if (res.status === 429 || res.status === 418) throw new MarketDataError('rate_limited', 'Das Abruflimit von Binance ist erreicht.');
    let body: any = null;
    try { body = await res.json(); } catch { body = null; }
    if (body && typeof body.code === 'number') {
      if (body.code === -1121) return null;
      throw new MarketDataError('upstream', 'Binance hat die Abfrage abgelehnt.');
    }
    if (!res.ok) throw new MarketDataError('upstream', 'Binance ist gerade nicht erreichbar.');
    return body;
  }

  private async ticker(symbol: string): Promise<Ticker | null> {
    const hit = this.quotesCache.get(symbol);
    if (hit && hit.exp > this.now()) return hit.ticker;
    const body = await this.get('/api/v3/ticker/24hr', { symbol }, 2);
    const ticker = body && body.symbol === symbol && positive(body.lastPrice) ? body as Ticker : null;
    this.quotesCache.set(symbol, { exp: this.now() + (ticker ? 5_000 : 10 * 60_000), ticker });
    return ticker;
  }

  private toQuote(key: InstrumentKey, pair: BinancePair, ticker: Ticker): Quote {
    const price = new D(ticker.lastPrice);
    const prev = num(ticker.prevClosePrice) ? new D(ticker.prevClosePrice) : null;
    const change = num(ticker.priceChange) ? new D(ticker.priceChange) : null;
    return {
      key,
      symbol: pair.base,
      name: curated(key)?.name ?? pair.base,
      exchange: 'Binance',
      mic: 'CRYPTO',
      currency: pair.currency,
      type: 'Crypto',
      price: price.toFixed(),
      open: positive(ticker.openPrice),
      high: positive(ticker.highPrice),
      low: positive(ticker.lowPrice),
      previousClose: prev && prev.gt(0) ? prev.toFixed() : null,
      change: change ? change.toFixed() : null,
      changePercent: dec(ticker.priceChangePercent) ? new D(ticker.priceChangePercent).toDecimalPlaces(4).toFixed() : null,
      volume: positive(ticker.volume),
      averageVolume: null,
      fiftyTwoWeekLow: null,
      fiftyTwoWeekHigh: null,
      asOf: Number(ticker.closeTime) || this.now(),
      isMarketOpen: true,
      basis: 'trade',
      source: 'Binance',
    };
  }

  async quotes(keys: InstrumentKey[]): Promise<Record<InstrumentKey, Quote | MarketDataError>> {
    const out: Record<InstrumentKey, Quote | MarketDataError> = {};
    await Promise.all(keys.map(async (key) => {
      const pair = binanceSymbol(key);
      if (!pair) {
        out[key] = new MarketDataError('not_found', 'Für dieses Kürzel gibt es kein Binance-Handelspaar.');
        return;
      }
      try {
        const ticker = await this.ticker(pair.symbol);
        out[key] = ticker
          ? this.toQuote(key, pair, ticker)
          : new MarketDataError('not_found', 'Für diese Kryptowährung gibt es bei Binance kein passendes Handelspaar.');
      } catch (e) {
        out[key] = e instanceof MarketDataError ? e : new MarketDataError('upstream', 'Binance ist gerade nicht erreichbar.');
      }
    }));
    return out;
  }

  private async klines(symbol: string, interval: CandleInterval, start: number, end: number): Promise<Candle[]> {
    const byTime = new Map<number, Candle>();
    let cursor = start;
    for (let page = 0; page < 6 && cursor < end; page++) {
      const rows = await this.get('/api/v3/klines', {
        symbol, interval: KLINE[interval], startTime: String(cursor), endTime: String(end), limit: '1000',
      }, 2);
      if (!Array.isArray(rows) || rows.length === 0) break;
      for (const row of rows) {
        const candle = candleFrom(row);
        if (candle) byTime.set(candle.t, candle);
      }
      const last = Number(rows[rows.length - 1]?.[0]);
      if (!Number.isFinite(last) || last < cursor) break;
      cursor = last + 1;
      if (rows.length < 1000) break;
    }
    return [...byTime.values()].sort((a, b) => a.t - b.t);
  }

  private async series(key: InstrumentKey, interval: CandleInterval, back: number, label: string): Promise<History> {
    const pair = binanceSymbol(key);
    if (!pair) throw new MarketDataError('not_found', 'Für dieses Kürzel gibt es kein Binance-Handelspaar.');
    const listed = await this.ticker(pair.symbol);
    if (!listed) throw new MarketDataError('not_found', 'Für diese Kryptowährung gibt es bei Binance kein passendes Handelspaar.');
    const end = this.now();
    const candles = await this.klines(pair.symbol, interval, end - back, end);
    return { key, range: interval, interval: label, currency: pair.currency, timezone: 'UTC', candles, source: 'Binance' };
  }

  candles(key: InstrumentKey, interval: CandleInterval) {
    return this.series(key, interval, WINDOWS[interval], KLINE[interval]);
  }

  history(key: InstrumentKey, range: HistoryRange) {
    const spec = RANGES[range];
    return this.series(key, spec.interval, spec.back, spec.label);
  }
}
