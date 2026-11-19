import { D } from '../money';
import { bucket4h } from './buckets';
import { curated, curatedType } from './universe';
import { MarketDataError, isFx, splitKey } from './types';
import type { Candle, CandleInterval, CompanyProfile, FundamentalsProvider, History, HistoryRange, InstrumentKey, NewsItem, Quote } from './types';

// Finnhub (https://finnhub.io/docs/api). US stock prices, company profile, market cap and company news.
// Other venues are not mapped: the free plan does not cover them, and guessing a ticker would show the wrong price.
const BASE = 'https://finnhub.io/api/v1';
const ET = 'America/New_York';
export const US_EXCHANGES = new Set(['NASDAQ', 'NYSE', 'NYSE ARCA', 'NYSE MKT', 'NYSEARCA', 'AMEX', 'CBOE', 'BATS']);

const CHART: Record<HistoryRange, { resolution: string; back: number; interval: string }> = {
  '1D': { resolution: '5', back: 3 * 86400, interval: '5min' },
  '1W': { resolution: '30', back: 10 * 86400, interval: '30min' },
  '1M': { resolution: 'D', back: 40 * 86400, interval: '1day' },
  '6M': { resolution: 'D', back: 200 * 86400, interval: '1day' },
  '1Y': { resolution: 'D', back: 380 * 86400, interval: '1day' },
  '5Y': { resolution: 'W', back: 2000 * 86400, interval: '1week' },
};

const INTERVALS: Record<CandleInterval, { resolution: string; back: number; interval: string; aggregate?: '4h' }> = {
  '1m': { resolution: '1', back: 86400, interval: '1min' },
  '5m': { resolution: '5', back: 5 * 86400, interval: '5min' },
  '15m': { resolution: '15', back: 10 * 86400, interval: '15min' },
  '1h': { resolution: '60', back: 60 * 86400, interval: '1h' },
  '4h': { resolution: '60', back: 120 * 86400, interval: '4h', aggregate: '4h' },
  '1D': { resolution: 'D', back: 370 * 86400, interval: '1day' },
  '1W': { resolution: 'W', back: 5 * 366 * 86400, interval: '1week' },
};

const dec = (v: unknown): string | null => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  try {
    const n = new D(String(v));
    return n.isFinite() ? n.toFixed() : null;
  } catch {
    return null;
  }
};

const etDay = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: ET, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));

// A US listing. Crypto, forex, indices and other countries stay with the other provider.
export function usStockSymbol(key: InstrumentKey): string | null {
  if (isFx(key) || /:(CRYPTO|FX|INDEX|OTC)$/.test(key)) return null;
  const { symbol, mic } = splitKey(key);
  if (!symbol || !mic || (!US_EXCHANGES.has(mic.toUpperCase()) && mic.toUpperCase() !== 'US')) return null;
  return /[a-z]/.test(symbol) ? symbol : symbol.toUpperCase();
}

const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export class FinnhubProvider implements FundamentalsProvider {
  readonly id = 'finnhub';
  private calls: number[] = [];
  private quoteCache = new Map<string, { exp: number; quote: Quote }>();
  private openCache: { exp: number; open: boolean | null } | null = null;
  constructor(private apiKey: string, private fetchImpl: typeof fetch = fetch, private now: () => number = Date.now) {}

  private usTicker(key: InstrumentKey): string | null {
    const { symbol, mic } = splitKey(key);
    return mic && US_EXCHANGES.has(mic.toUpperCase()) ? symbol : null;
  }

  private async get(path: string, params: Record<string, string>): Promise<any> {
    const t = this.now();
    this.calls = this.calls.filter((at) => t - at < 60_000);
    if (this.calls.length >= 50) throw new MarketDataError('rate_limited', 'Das Abruflimit von Finnhub ist erreicht.');
    this.calls.push(t);
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    let res: Response;
    try {
      res = await this.fetchImpl(url, { headers: { 'X-Finnhub-Token': this.apiKey }, signal: AbortSignal.timeout(10_000) });
    } catch {
      throw new MarketDataError('upstream', 'Finnhub ist gerade nicht erreichbar.');
    }
    if (res.status === 429) throw new MarketDataError('rate_limited', 'Das Abruflimit von Finnhub ist erreicht.');
    if (res.status === 401) throw new MarketDataError('not_configured', 'Der Finnhub-API-Schlüssel ist ungültig oder hat keinen Zugriff.');
    if (res.status === 403) throw new MarketDataError('plan_restricted', 'Dieser Finnhub-Tarif enthält diese Abfrage nicht.');
    if (!res.ok) throw new MarketDataError('upstream', 'Finnhub hat einen Fehler gemeldet (' + res.status + ').');
    return res.json();
  }

  async profile(key: InstrumentKey): Promise<CompanyProfile | null> {
    const ticker = this.usTicker(key);
    if (!ticker) return null;
    const p = await this.get('/stock/profile2', { symbol: ticker });
    if (!p || !p.name) return null;
    const million = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? new D(v).mul(1_000_000).toFixed(0) : null);
    return {
      key,
      name: p.name ?? null,
      industry: p.finnhubIndustry || null,
      website: p.weburl || null,
      logo: p.logo || null,
      marketCap: million(p.marketCapitalization),
      marketCapCurrency: p.currency || null,
      sharesOutstanding: million(p.shareOutstanding),
      ipo: p.ipo || null,
      country: p.country || null,
      source: 'Finnhub',
    };
  }

  async news(key: InstrumentKey, days: number): Promise<NewsItem[]> {
    const ticker = this.usTicker(key);
    if (!ticker) return [];
    const now = Date.now();
    const list = await this.get('/company-news', { symbol: ticker, from: ymd(now - days * 864e5), to: ymd(now) });
    return (Array.isArray(list) ? list : [])
      .filter((n: any) => n.headline && n.url)
      .slice(0, 12)
      .map((n: any) => ({ id: String(n.id), headline: String(n.headline), summary: String(n.summary ?? ''), source: String(n.source ?? ''), url: String(n.url), datetime: Number(n.datetime) * 1000, image: n.image || null }));
  }

  private async marketOpen(): Promise<boolean | null> {
    if (this.openCache && this.now() < this.openCache.exp) return this.openCache.open;
    try {
      const body = await this.get('/stock/market-status', { exchange: 'US' });
      const open = typeof body?.isOpen === 'boolean' ? body.isOpen : null;
      this.openCache = { exp: this.now() + 60_000, open };
      return open;
    } catch {
      return this.openCache?.open ?? null;
    }
  }

  // Last trade for one US listing. Cached briefly so a list and the detail page share one request.
  async stockQuotes(keys: InstrumentKey[]): Promise<Record<InstrumentKey, Quote | MarketDataError>> {
    const open = await this.marketOpen();
    const out: Record<InstrumentKey, Quote | MarketDataError> = {};
    await Promise.all(keys.map(async (key) => {
      const symbol = usStockSymbol(key);
      if (!symbol) {
        out[key] = new MarketDataError('not_found', 'Finnhub liefert nur Kurse für US-Aktien.');
        return;
      }
      const hit = this.quoteCache.get(symbol);
      if (hit && this.now() < hit.exp) {
        out[key] = { ...hit.quote, key };
        return;
      }
      try {
        const q = await this.get('/quote', { symbol });
        const price = dec(q?.c);
        const asOf = Number(q?.t);
        if (!price || new D(price).lte(0) || !Number.isFinite(asOf) || asOf <= 0) {
          out[key] = new MarketDataError('not_found', 'Keine Kursdaten für ' + symbol);
          return;
        }
        const { mic } = splitKey(key);
        const quote: Quote = {
          key, symbol, name: curated(key)?.name ?? symbol, exchange: mic ?? 'US', mic, currency: 'USD', type: curatedType(key),
          price, open: dec(q.o), high: dec(q.h), low: dec(q.l), previousClose: dec(q.pc),
          change: dec(q.d), changePercent: dec(q.dp), volume: null, averageVolume: null,
          fiftyTwoWeekLow: null, fiftyTwoWeekHigh: null, asOf: asOf * 1000, isMarketOpen: open, basis: 'trade', source: 'Finnhub',
        };
        this.quoteCache.set(symbol, { exp: this.now() + 20_000, quote });
        out[key] = quote;
      } catch (e) {
        out[key] = e instanceof MarketDataError ? e : new MarketDataError('upstream', 'Finnhub ist gerade nicht erreichbar.');
      }
    }));
    return out;
  }

  private readCandles(body: any): Candle[] {
    if (body?.s === 'no_data') return [];
    const times: number[] = Array.isArray(body?.t) ? body.t : [];
    return times.map((t, i) => {
      const c = dec(body.c?.[i]);
      return c ? { t: t * 1000, o: dec(body.o?.[i]) ?? c, h: dec(body.h?.[i]) ?? c, l: dec(body.l?.[i]) ?? c, c, v: dec(body.v?.[i]) } : null;
    }).filter((c): c is Candle => !!c).sort((a, b) => a.t - b.t);
  }

  async stockHistory(key: InstrumentKey, range: HistoryRange): Promise<History> {
    const symbol = usStockSymbol(key);
    if (!symbol) throw new MarketDataError('not_found', 'Finnhub liefert nur Charts für US-Aktien.');
    const spec = CHART[range];
    const to = Math.floor(this.now() / 1000);
    const body = await this.get('/stock/candle', { symbol, resolution: spec.resolution, from: String(to - spec.back), to: String(to) });
    let candles = this.readCandles(body);
    if (!candles.length) throw new MarketDataError('not_found', 'Keine Chartdaten für ' + symbol);
    if (range === '1D') {
      const last = etDay(candles[candles.length - 1].t);
      candles = candles.filter((c) => etDay(c.t) === last);
    }
    return { key, range, interval: spec.interval, currency: 'USD', timezone: ET, candles, source: 'Finnhub' };
  }

  async stockCandles(key: InstrumentKey, interval: CandleInterval): Promise<History> {
    const symbol = usStockSymbol(key);
    if (!symbol) throw new MarketDataError('not_found', 'Finnhub liefert nur Charts für US-Aktien.');
    const spec = INTERVALS[interval];
    const to = Math.floor(this.now() / 1000);
    const body = await this.get('/stock/candle', { symbol, resolution: spec.resolution, from: String(to - spec.back), to: String(to) });
    let candles = this.readCandles(body);
    if (spec.aggregate === '4h') candles = bucket4h(candles, ET);
    return { key, range: interval, interval: spec.interval, currency: 'USD', timezone: ET, candles, source: 'Finnhub' };
  }
}
