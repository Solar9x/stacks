import { D } from '../money';
import { US_EXCHANGES } from './finnhub';
import { curated } from './universe';
import { MarketDataError, isFx, splitKey } from './types';
import { bucket4h } from './buckets';
import type { Candle, CandleInterval, History, HistoryRange, InstrumentKey, MarketState, Quote, QuoteProvider, SearchResult } from './types';

// Massive (https://massive.com/docs) REST API. This plan includes aggregates and reference data,
// not snapshot endpoints, so a price is the latest daily bar and a chart is an aggregate series.
const BASE = 'https://api.massive.com';
const ET = 'America/New_York';

const EXCHANGE_NAME: Record<string, string> = {
  XNAS: 'NASDAQ', XNYS: 'NYSE', ARCX: 'NYSE ARCA', BATS: 'BATS', BATY: 'BATS', XASE: 'AMEX',
};
const TYPE_NAME: Record<string, string> = {
  CS: 'Common Stock', ETF: 'ETF', ADRC: 'American Depositary Receipt', ADRP: 'American Depositary Receipt',
  ADRR: 'American Depositary Receipt', PFD: 'Preferred Stock',
};

type Bar = { o: string; h: string; l: string; c: string; v: string | null; t: number };

const num = (v: unknown): string | null => {
  if (v === null || v === undefined || v === '') return null;
  try {
    const n = new D(String(v));
    return n.isFinite() ? n.toFixed() : null;
  } catch {
    return null;
  }
};

// One grouped daily download prices a whole market. Crypto, forex and indices each have their own
// download. OTC aggregates are not in this plan, so those keys stay on a single previous-day bar.
const PAIR = /^([A-Z0-9]{1,12})-([A-Z0-9]{1,12}):(CRYPTO|FX)$/;

export function stockTicker(key: InstrumentKey): string | null {
  if (isFx(key)) return null;
  const { symbol, mic } = splitKey(key);
  if (!symbol) return null;
  if (mic && !US_EXCHANGES.has(mic.toUpperCase()) && mic !== 'US') return null;
  return /[a-z]/.test(symbol) && mic ? symbol : symbol.toUpperCase();
}

export function fxTicker(key: InstrumentKey): string | null {
  if (!isFx(key)) return null;
  const [base, quote] = key.split('/');
  if (!base || !quote) return null;
  return 'C:' + base.toUpperCase() + quote.toUpperCase();
}

export function singleTicker(key: InstrumentKey): string | null {
  const fx = fxTicker(key);
  if (fx) return fx;
  const p = PAIR.exec(key);
  if (p) return (p[3] === 'FX' ? 'C:' : 'X:') + p[1] + p[2];
  const legacyCrypto = /^([A-Z0-9]{2,10}):CRYPTO$/.exec(key);
  if (legacyCrypto) return 'X:' + legacyCrypto[1] + 'USD';
  const { symbol, mic } = splitKey(key);
  if (mic === 'INDEX' && symbol) return 'I:' + symbol;
  if (mic === 'OTC' && symbol) return symbol;
  return null;
}

export function keyCurrency(key: InstrumentKey): string {
  if (isFx(key)) return key.split('/')[1];
  const p = PAIR.exec(key);
  if (p) return p[2];
  if (key.endsWith(':INDEX')) return 'PTS';
  return 'USD';
}

export const isIndexKey = (key: InstrumentKey) => key.endsWith(':INDEX');
export const isFxKey = (key: InstrumentKey) => isFx(key) || /:FX$/.test(key);

export function quoteFromBars(key: InstrumentKey, ticker: string, bar: Bar, prior: Bar | undefined, name: string): Quote {
  const price = new D(bar.c);
  const prev = prior ? new D(prior.c) : null;
  const change = prev && prev.gt(0) ? price.minus(prev) : null;
  const { mic } = splitKey(key);
  const exchange = isFxKey(key) ? 'Devisen' : mic === 'CRYPTO' ? 'Krypto' : mic === 'INDEX' ? 'Index' : mic === 'OTC' ? 'OTC' : (mic ?? 'US');
  const type = key.endsWith(':CRYPTO') ? 'Crypto' : isFxKey(key) ? 'Currency Pair' : isIndexKey(key) ? 'Index' : null;
  return {
    key,
    symbol: isFx(key) ? key : /^[XCI]:/.test(ticker) ? key.split(':')[0] : ticker,
    name,
    exchange,
    mic: mic,
    currency: keyCurrency(key),
    type,
    price: price.toFixed(),
    open: bar.o,
    high: bar.h,
    low: bar.l,
    previousClose: prior?.c ?? null,
    change: change ? change.toFixed() : null,
    changePercent: change && prev ? change.div(prev).mul(100).toDecimalPlaces(4).toFixed() : null,
    volume: bar.v,
    averageVolume: null,
    fiftyTwoWeekLow: null,
    fiftyTwoWeekHigh: null,
    asOf: bar.t,
    isMarketOpen: null,
    basis: 'close',
    source: 'Massive',
  };
}

function etDate(ms: number) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ET, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
}
function shiftDate(ymd: string, days: number) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
function isWeekend(ymd: string) {
  const dow = new Date(ymd + 'T12:00:00Z').getUTCDay();
  return dow === 0 || dow === 6;
}

// Regular US hours only. Holidays are not listed here; the provider's market status covers those when it answers.
function usSessionOpen(now: number) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: ET, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(now));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  if (get('weekday') === 'Sat' || get('weekday') === 'Sun') return false;
  const minutes = Number(get('hour')) * 60 + Number(get('minute'));
  return minutes >= 9 * 60 + 30 && minutes < 16 * 60;
}

// Crypto trades every day, so a daily window needs one bar per calendar day. Each limit covers the
// whole window, and charts are requested newest first: if the provider still cuts the list, it drops
// the oldest bars and the chart always reaches the latest price.
const RANGES: Record<HistoryRange, { mult: number; span: 'minute' | 'hour' | 'day' | 'week'; back: number; limit: number; interval: string; aggregate?: '4h' }> = {
  '1D': { mult: 5, span: 'minute', back: 3, limit: 8000, interval: '5min' },
  '1W': { mult: 30, span: 'minute', back: 10, limit: 20000, interval: '30min' },
  '1M': { mult: 1, span: 'day', back: 40, limit: 50, interval: '1day' },
  '6M': { mult: 1, span: 'day', back: 200, limit: 220, interval: '1day' },
  '1Y': { mult: 1, span: 'day', back: 380, limit: 400, interval: '1day' },
  '5Y': { mult: 1, span: 'week', back: 2000, limit: 300, interval: '1week' },
};

const INTERVALS: Record<CandleInterval, { mult: number; span: 'minute' | 'hour' | 'day' | 'week'; back: number; limit: number; interval: string; aggregate?: '4h' }> = {
  '1m': { mult: 1, span: 'minute', back: 1, limit: 2000, interval: '1min' },
  '5m': { mult: 5, span: 'minute', back: 5, limit: 5000, interval: '5min' },
  '15m': { mult: 15, span: 'minute', back: 10, limit: 5000, interval: '15min' },
  '1h': { mult: 1, span: 'hour', back: 60, limit: 2000, interval: '1h' },
  '4h': { mult: 1, span: 'hour', back: 120, limit: 4000, interval: '4h', aggregate: '4h' },
  '1D': { mult: 1, span: 'day', back: 370, limit: 400, interval: '1day' },
  '1W': { mult: 1, span: 'week', back: 2000, limit: 280, interval: '1week' },
};

type Book = 'stocks' | 'crypto' | 'fx' | 'indices';
const GROUPED_PATH: Record<Book, (date: string) => string> = {
  stocks: (date) => '/v2/aggs/grouped/locale/us/market/stocks/' + date,
  crypto: (date) => '/v2/aggs/grouped/locale/global/market/crypto/' + date,
  fx: (date) => '/v2/aggs/grouped/locale/global/market/fx/' + date,
  indices: (date) => '/v2/aggs/grouped/locale/us/market/indices/' + date,
};

export class MassiveProvider implements QuoteProvider {
  readonly id = 'massive';
  private days = new Map<string, { exp: number; bars: Map<string, Bar> }>();
  private dayFlight = new Map<string, Promise<Map<string, Bar>>>();
  private bookFlight = new Map<Book, Promise<Map<string, Bar>[]>>();
  private fx = new Map<string, { exp: number; quote: Quote }>();

  constructor(private apiKey: string, private fetchImpl: typeof fetch = fetch, private now: () => number = Date.now) {}

  cost(kind: 'quote' | 'history' | 'search' | 'marketState', n = 1) {
    // One symbol is one credit. A longer list still shares two grouped-daily downloads.
    if (kind === 'quote') return n <= 1 ? 1 : 2;
    return 1;
  }

  private async get(path: string, params: Record<string, string> = {}): Promise<any> {
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    let res: Response;
    try {
      res = await this.fetchImpl(url, { headers: { Authorization: 'Bearer ' + this.apiKey }, signal: AbortSignal.timeout(20_000) });
    } catch {
      throw new MarketDataError('upstream', 'Der Datenanbieter ist gerade nicht erreichbar.');
    }
    let body: any = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    if (res.status === 429) throw new MarketDataError('rate_limited', 'Das Abruflimit von Massive ist erreicht. Bitte gleich nochmal versuchen.');
    if (res.status === 401 || res.status === 403) {
      const msg = String(body?.error ?? body?.message ?? '');
      if (/before end of day/i.test(msg)) throw new MarketDataError('not_found', msg);
      if (res.status === 403 || /plan|upgrade|not entitled|not included/i.test(msg)) {
        throw new MarketDataError('plan_restricted', 'Für diese Abfrage reicht der aktuelle Massive-Tarif nicht aus.');
      }
      throw new MarketDataError('not_configured', 'Der API-Schlüssel für Massive ist ungültig.');
    }
    if (!res.ok || body?.status === 'ERROR') {
      throw new MarketDataError('upstream', 'Massive hat einen Fehler gemeldet' + (body?.error ? ': ' + body.error : '.'));
    }
    return body;
  }

  private bar(r: any): Bar | null {
    const c = num(r.c ?? r.close);
    if (!c) return null;
    const t = Number(r.t);
    return { o: num(r.o) ?? c, h: num(r.h) ?? c, l: num(r.l) ?? c, c, v: num(r.v), t: Number.isFinite(t) ? t : this.now() };
  }

  private async grouped(book: Book, date: string): Promise<Map<string, Bar>> {
    const id = book + ':' + date;
    const hit = this.days.get(id);
    if (hit && this.now() < hit.exp) return hit.bars;
    const flight = this.dayFlight.get(id);
    if (flight) return flight;
    const job = this.loadGrouped(book, date).finally(() => this.dayFlight.delete(id));
    this.dayFlight.set(id, job);
    return job;
  }

  private async loadGrouped(book: Book, date: string): Promise<Map<string, Bar>> {
    const id = book + ':' + date;
    let body: any;
    try {
      body = await this.get(GROUPED_PATH[book](date), { adjusted: 'true' });
    } catch (e) {
      // This plan cannot read the session that is still open. Keep the last completed day.
      if (e instanceof MarketDataError && e.code === 'not_found') {
        const empty = new Map<string, Bar>();
        this.days.set(id, { exp: this.now() + 15 * 60_000, bars: empty });
        return empty;
      }
      throw e;
    }
    const bars = new Map<string, Bar>();
    for (const r of body?.results ?? []) {
      const b = this.bar(r);
      if (b && r.T) bars.set(String(r.T), b);
    }
    // A finished session does not change every minute. Re-downloading a whole market blocks the server.
    this.days.set(id, { exp: this.now() + (bars.size ? 15 * 60_000 : 5 * 60_000), bars });
    return bars;
  }

  private async recentDays(book: Book) {
    const flight = this.bookFlight.get(book);
    if (flight) return flight;
    const job = this.loadRecent(book).finally(() => this.bookFlight.delete(book));
    this.bookFlight.set(book, job);
    return job;
  }

  private cachedDays(book: Book) {
    const now = this.now();
    return [...this.days.entries()]
      .filter(([id, hit]) => id.startsWith(book + ':') && now < hit.exp && hit.bars.size > 0)
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .slice(0, 2)
      .map(([, hit]) => hit.bars);
  }

  private async loadRecent(book: Book) {
    const out: Map<string, Bar>[] = [];
    let date = etDate(this.now());
    // This plan rejects the US session that is still open. Start at the last completed day instead of spending that request.
    if (book !== 'crypto' && usSessionOpen(this.now())) date = shiftDate(date, -1);
    // Crypto trades through the weekend. The other books do not, so those days are not requested.
    for (let i = 0; i < 10 && out.length < 2; i++) {
      if (book === 'crypto' || !isWeekend(date)) {
        try {
          const bars = await this.grouped(book, date);
          if (bars.size) out.push(bars);
        } catch (e) {
          if (e instanceof MarketDataError && e.code === 'rate_limited') {
            const cached = this.cachedDays(book);
            if (cached.length) return cached;
          }
          throw e;
        }
      }
      date = shiftDate(date, -1);
    }
    return out;
  }

  private async fxQuote(key: InstrumentKey, ticker: string): Promise<Quote | MarketDataError> {
    const hit = this.fx.get(key);
    if (hit && this.now() < hit.exp) return hit.quote;
    const body = await this.get('/v2/aggs/ticker/' + encodeURIComponent(ticker) + '/prev', { adjusted: 'true' });
    const b = this.bar(body?.results?.[0]);
    if (!b) return new MarketDataError('not_found', (isFxKey(key) ? 'Kein Wechselkurs für ' : 'Keine Kursdaten für ') + key);
    const quote = quoteFromBars(key, ticker, b, undefined, key);
    this.fx.set(key, { exp: this.now() + 60_000, quote });
    return quote;
  }

  private bookOf(key: InstrumentKey): { book: Book; ticker: string } | { prev: string } | null {
    const stock = stockTicker(key);
    if (stock) return { book: 'stocks', ticker: stock };
    const single = singleTicker(key);
    if (!single) return null;
    if (single.startsWith('X:')) return { book: 'crypto', ticker: single };
    if (single.startsWith('C:')) return { book: 'fx', ticker: single };
    if (single.startsWith('I:')) return { book: 'indices', ticker: single };
    return { prev: single };
  }

  async quotes(keys: InstrumentKey[]) {
    const out: Record<InstrumentKey, Quote | MarketDataError> = {};
    const books: Record<Book, { key: InstrumentKey; ticker: string }[]> = { stocks: [], crypto: [], fx: [], indices: [] };
    const singles: { key: InstrumentKey; ticker: string }[] = [];
    for (const key of keys) {
      const mapped = this.bookOf(key);
      if (!mapped) out[key] = new MarketDataError('not_found', 'Massive liefert für diese Börse keinen Kurs.');
      else if ('prev' in mapped) singles.push({ key, ticker: mapped.prev });
      else books[mapped.book].push({ key, ticker: mapped.ticker });
    }
    for (const book of ['stocks', 'crypto', 'fx', 'indices'] as const) {
      const list = books[book];
      if (!list.length) continue;
      let days: Map<string, Bar>[];
      try {
        days = await this.recentDays(book);
      } catch (e) {
        if (!(e instanceof MarketDataError) || e.code === 'rate_limited' || e.code === 'not_configured') throw e;
        for (const s of list) out[s.key] = e;
        continue;
      }
      const [latest, older] = days;
      for (const s of list) {
        const bar = latest?.get(s.ticker) ?? older?.get(s.ticker);
        const prior = latest?.has(s.ticker) ? older?.get(s.ticker) : undefined;
        if (!bar) out[s.key] = new MarketDataError('not_found', 'Keine Daten für ' + s.ticker);
        else {
          const quote = quoteFromBars(s.key, s.ticker, bar, prior, curated(s.key)?.name ?? s.ticker);
          if (book === 'stocks' || book === 'indices') quote.isMarketOpen = usSessionOpen(this.now());
          out[s.key] = quote;
        }
      }
    }
    for (const f of singles) {
      try {
        out[f.key] = await this.fxQuote(f.key, f.ticker);
      } catch (e) {
        if (!(e instanceof MarketDataError) || e.code === 'rate_limited' || e.code === 'not_configured') throw e;
        out[f.key] = e;
      }
    }
    return out;
  }

  async history(key: InstrumentKey, range: HistoryRange): Promise<History> {
    const ticker = singleTicker(key) ?? stockTicker(key);
    if (!ticker) throw new MarketDataError('not_found', 'Massive liefert für diese Börse keinen Chart.');
    const spec = RANGES[range];
    const to = etDate(this.now());
    const from = shiftDate(to, -spec.back);
    const body = await this.get(`/v2/aggs/ticker/${encodeURIComponent(ticker)}/range/${spec.mult}/${spec.span}/${from}/${to}`, {
      adjusted: 'true', sort: 'desc', limit: String(spec.limit),
    });
    let candles: Candle[] = (body?.results ?? [])
      .map((r: any) => {
        const b = this.bar(r);
        return b ? { t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v } : null;
      })
      .filter((c: Candle | null): c is Candle => !!c);
    candles.sort((a, b) => a.t - b.t);
    if (range === '1D' && candles.length) {
      const lastDay = etDate(candles[candles.length - 1].t);
      candles = candles.filter((c) => etDate(c.t) === lastDay);
    }
    return { key, range, interval: spec.interval, currency: keyCurrency(key), timezone: ET, candles, source: 'Massive' };
  }

  async candles(key: InstrumentKey, interval: CandleInterval): Promise<History> {
    const ticker = singleTicker(key) ?? stockTicker(key);
    if (!ticker) throw new MarketDataError('not_found', 'Massive liefert für diese Börse keinen Chart.');
    const spec = INTERVALS[interval];
    const to = etDate(this.now());
    const from = shiftDate(to, -spec.back);
    const body = await this.get(`/v2/aggs/ticker/${encodeURIComponent(ticker)}/range/${spec.mult}/${spec.span}/${from}/${to}`, {
      adjusted: 'true', sort: 'desc', limit: String(spec.limit),
    });
    let candles: Candle[] = (body?.results ?? [])
      .map((r: any) => {
        const b = this.bar(r);
        return b ? { t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v } : null;
      })
      .filter((c: Candle | null): c is Candle => !!c);
    candles.sort((a, b) => a.t - b.t);
    if (spec.aggregate === '4h') candles = bucket4h(candles, ET);
    return { key, range: interval, interval: spec.interval, currency: keyCurrency(key), timezone: ET, candles, source: 'Massive' };
  }

  async search(query: string): Promise<SearchResult[]> {
    const body = await this.get('/v3/reference/tickers', { search: query, market: 'stocks', active: 'true', limit: '30' });
    const out: SearchResult[] = [];
    for (const r of body?.results ?? []) {
      const type = TYPE_NAME[String(r.type)] ?? null;
      if (!type) continue;
      const exchange = EXCHANGE_NAME[String(r.primary_exchange)] ?? null;
      if (!exchange) continue;
      const currency = r.currency_name ? String(r.currency_name).toUpperCase() : null;
      out.push({
        key: String(r.ticker) + ':' + exchange,
        symbol: String(r.ticker),
        name: String(r.name ?? r.ticker),
        exchange,
        mic: r.primary_exchange ? String(r.primary_exchange) : null,
        currency,
        type,
        country: r.locale === 'us' ? 'United States' : null,
      });
    }
    return out;
  }

  async marketState(): Promise<MarketState[]> {
    const body = await this.get('/v1/marketstatus/now');
    const ex = body?.exchanges ?? {};
    const row = (code: string, name: string, state: unknown): MarketState => ({
      code, name, country: 'United States', isOpen: state === 'open', timeToOpen: null, timeToClose: null,
    });
    return [row('XNYS', 'NYSE', ex.nyse), row('XNGS', 'NASDAQ', ex.nasdaq)];
  }
}
