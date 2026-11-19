import { D } from '../money';
import { bucket4h } from './buckets';
import { MarketDataError, splitKey } from './types';
import type { Candle, CandleInterval, History, HistoryRange, InstrumentKey, MarketState, Quote, QuoteProvider, SearchResult } from './types';

// Twelve Data REST API (https://twelvedata.com/docs). Instrument keys are sent as "SYMBOL:EXCHANGE",
// which Twelve Data resolves to exactly one listing.
const BASE = 'https://api.twelvedata.com';

// Interval and number of candles per chart range. Every time_series call costs 1 credit regardless of size.
const RANGES: Record<HistoryRange, { interval: string; size: number }> = {
  '1D': { interval: '5min', size: 120 },
  '1W': { interval: '30min', size: 100 },
  '1M': { interval: '1day', size: 23 },
  '6M': { interval: '1day', size: 128 },
  '1Y': { interval: '1day', size: 252 },
  '5Y': { interval: '1week', size: 262 },
};

const INTERVALS: Record<CandleInterval, { interval: string; size: number; aggregate?: '4h' }> = {
  '1m': { interval: '1min', size: 500 },
  '5m': { interval: '5min', size: 500 },
  '15m': { interval: '15min', size: 500 },
  '1h': { interval: '1h', size: 500 },
  '4h': { interval: '1h', size: 3000, aggregate: '4h' },
  '1D': { interval: '1day', size: 252 },
  '1W': { interval: '1week', size: 260 },
};

// Venues sometimes quote in minor units (pence, cents). Everything leaving this module is in major units.
export function normalizeCurrency(c: string | null | undefined): { currency: string; scale: string } {
  if (!c) return { currency: 'USD', scale: '1' };
  if (c === 'GBX' || c === 'GBp') return { currency: 'GBP', scale: '0.01' };
  if (c === 'ILA') return { currency: 'ILS', scale: '0.01' };
  if (c === 'ZAc' || c === 'ZAC') return { currency: 'ZAR', scale: '0.01' };
  return { currency: c.toUpperCase(), scale: '1' };
}

const scaled = (v: unknown, scale: string): string | null => {
  if (v === null || v === undefined || v === '') return null;
  try {
    const n = new D(String(v));
    return n.isFinite() ? n.mul(scale).toFixed() : null;
  } catch {
    return null;
  }
};
const plain = (v: unknown): string | null => scaled(v, '1');

function toError(body: any, httpStatus: number): MarketDataError {
  const code = Number(body?.code ?? httpStatus);
  const msg = String(body?.message ?? 'Unbekannter Fehler des Datenanbieters');
  if (code === 429) return new MarketDataError('rate_limited', 'Das Abruflimit des Datenanbieters ist erreicht. Bitte gleich nochmal versuchen.');
  if (code === 401) return new MarketDataError('not_configured', 'Der API-Schlüssel für Twelve Data ist ungültig.');
  if (code === 403 || /plan|upgrade|pro|grow|venture/i.test(msg)) return new MarketDataError('plan_restricted', 'Für diese Börse oder diesen Datentyp reicht der aktuelle Datentarif nicht aus.');
  if (code === 400 || code === 404) return new MarketDataError('not_found', 'Dieses Wertpapier wurde beim Datenanbieter nicht gefunden.');
  return new MarketDataError('upstream', 'Der Datenanbieter hat einen Fehler gemeldet: ' + msg);
}

export function parseQuote(key: InstrumentKey, q: any): Quote {
  const { currency, scale } = normalizeCurrency(q.currency);
  const price = scaled(q.close, scale);
  if (!price) throw new MarketDataError('upstream', 'Der Datenanbieter hat keinen Preis geliefert.');
  const asOfSec = Number(q.last_quote_at || q.timestamp);
  return {
    key,
    symbol: String(q.symbol),
    name: String(q.name ?? q.symbol),
    exchange: String(q.exchange ?? ''),
    mic: q.mic_code ? String(q.mic_code) : null,
    currency,
    type: q.type ? String(q.type) : null,
    price,
    open: scaled(q.open, scale),
    high: scaled(q.high, scale),
    low: scaled(q.low, scale),
    previousClose: scaled(q.previous_close, scale),
    change: scaled(q.change, scale),
    changePercent: plain(q.percent_change),
    volume: plain(q.volume),
    averageVolume: plain(q.average_volume),
    fiftyTwoWeekLow: scaled(q.fifty_two_week?.low, scale),
    fiftyTwoWeekHigh: scaled(q.fifty_two_week?.high, scale),
    asOf: Number.isFinite(asOfSec) && asOfSec > 0 ? asOfSec * 1000 : Date.now(),
    isMarketOpen: typeof q.is_market_open === 'boolean' ? q.is_market_open : null,
    basis: 'trade',
    source: 'Twelve Data',
  };
}

// "2026-11-02 11:45:00" in the venue's timezone -> epoch ms
export function venueTimeToMs(local: string, timeZone: string | null): number {
  const [datePart, timePart = '00:00:00'] = local.split(' ');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm, ss] = timePart.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm, ss || 0);
  if (!timeZone) return guess;
  // Offset of the venue timezone at that moment (handles daylight saving time).
  const f = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
  return guess - (asUtc - guess);
}

export class TwelveDataProvider implements QuoteProvider {
  readonly id = 'twelvedata';
  constructor(private apiKey: string, private fetchImpl: typeof fetch = fetch) {}

  cost(kind: 'quote' | 'history' | 'search' | 'marketState', n = 1) {
    return kind === 'quote' ? n : 1;
  }

  private async get(path: string, params: Record<string, string>): Promise<any> {
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    url.searchParams.set('apikey', this.apiKey);
    let res: Response;
    try {
      res = await this.fetchImpl(url, { signal: AbortSignal.timeout(10_000) });
    } catch {
      throw new MarketDataError('upstream', 'Der Datenanbieter ist gerade nicht erreichbar.');
    }
    let body: any = null;
    try {
      body = await res.json();
    } catch {
      throw new MarketDataError('upstream', 'Der Datenanbieter hat eine unlesbare Antwort geschickt.');
    }
    if (!res.ok || body?.status === 'error') throw toError(body, res.status);
    return body;
  }

  async quotes(keys: InstrumentKey[]) {
    const out: Record<InstrumentKey, Quote | MarketDataError> = {};
    if (!keys.length) return out;
    const body = await this.get('/quote', { symbol: keys.join(',') });
    if (keys.length === 1) {
      out[keys[0]] = safe(() => parseQuote(keys[0], body));
      return out;
    }
    for (const key of keys) {
      const q = body[key] ?? body[splitKey(key).symbol];
      if (!q) out[key] = new MarketDataError('not_found', 'Keine Daten für ' + key);
      else if (q.status === 'error') out[key] = toError(q, 200);
      else out[key] = safe(() => parseQuote(key, q));
    }
    return out;
  }

  async history(key: InstrumentKey, range: HistoryRange): Promise<History> {
    const r = RANGES[range];
    const body = await this.get('/time_series', { symbol: key, interval: r.interval, outputsize: String(r.size), order: 'ASC' });
    const tz = body.meta?.exchange_timezone ?? null;
    const { currency, scale } = normalizeCurrency(body.meta?.currency);
    let candles: Candle[] = (body.values ?? [])
      .map((v: any) => ({ t: venueTimeToMs(v.datetime, tz), o: scaled(v.open, scale), h: scaled(v.high, scale), l: scaled(v.low, scale), c: scaled(v.close, scale), v: plain(v.volume) }))
      .filter((c: any) => c.o && c.h && c.l && c.c);
    candles.sort((a, b) => a.t - b.t);
    if (range === '1D' && candles.length) {
      // Only the most recent trading session.
      const lastDay = new Date(candles[candles.length - 1].t).toLocaleDateString('en-CA', { timeZone: tz ?? 'UTC' });
      candles = candles.filter((c) => new Date(c.t).toLocaleDateString('en-CA', { timeZone: tz ?? 'UTC' }) === lastDay);
    }
    return { key, range, interval: r.interval, currency, timezone: tz, candles, source: 'Twelve Data' };
  }

  async candles(key: InstrumentKey, interval: CandleInterval): Promise<History> {
    const spec = INTERVALS[interval];
    const body = await this.get('/time_series', { symbol: key, interval: spec.interval, outputsize: String(spec.size), order: 'ASC' });
    const tz = body.meta?.exchange_timezone ?? 'UTC';
    const { currency, scale } = normalizeCurrency(body.meta?.currency);
    let candles: Candle[] = (body.values ?? [])
      .map((v: any) => ({ t: venueTimeToMs(v.datetime, tz), o: scaled(v.open, scale), h: scaled(v.high, scale), l: scaled(v.low, scale), c: scaled(v.close, scale), v: plain(v.volume) }))
      .filter((c: any) => c.o && c.h && c.l && c.c);
    candles.sort((a, b) => a.t - b.t);
    if (spec.aggregate === '4h') candles = bucket4h(candles, tz);
    return { key, range: interval, interval: spec.aggregate === '4h' ? '4h' : spec.interval, currency, timezone: tz, candles, source: 'Twelve Data' };
  }

  async search(query: string): Promise<SearchResult[]> {
    const body = await this.get('/symbol_search', { symbol: query, outputsize: '30' });
    return (body.data ?? []).map((r: any) => {
      const { currency } = normalizeCurrency(r.currency);
      return {
        key: r.symbol + ':' + r.exchange,
        symbol: String(r.symbol),
        name: String(r.instrument_name ?? r.symbol),
        exchange: String(r.exchange),
        mic: r.mic_code ?? null,
        currency,
        type: r.instrument_type ?? null,
        country: r.country ?? null,
      };
    });
  }

  async marketState(): Promise<MarketState[]> {
    const body = await this.get('/market_state', {});
    return (Array.isArray(body) ? body : []).map((m: any) => ({
      code: String(m.code),
      name: String(m.name),
      country: String(m.country ?? ''),
      isOpen: !!m.is_market_open,
      timeToOpen: m.time_to_open ?? null,
      timeToClose: m.time_to_close ?? null,
    }));
  }
}

function safe(f: () => Quote): Quote | MarketDataError {
  try {
    return f();
  } catch (e) {
    return e instanceof MarketDataError ? e : new MarketDataError('upstream', String(e));
  }
}
