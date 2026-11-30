import { D, type Dec } from '../money';
import { US_EXCHANGES } from './finnhub';
import { scheduleState, VENUES } from './hours';
import { MarketDataError, isFx } from './types';
import type { CandleInterval, CompanyProfile, FundamentalsProvider, History, HistoryRange, InstrumentKey, MarketState, NewsItem, Quote, QuoteProvider, SearchResult } from './types';
import { searchCatalog } from './catalog';
import { curatedType } from './universe';

// How current a price is, derived only from the provider's own timestamps:
//   realtime: market open, last update at most 2 minutes old
//   delayed:  market open, last update at most 20 minutes old (typical exchange delay)
//   stale:    market open, but the last update is older than that
//   closed:   venue closed; the price is the last traded / closing price
export type Freshness = 'realtime' | 'delayed' | 'stale' | 'closed';
export function freshness(q: Pick<Quote, 'asOf' | 'isMarketOpen'>, now: number): Freshness {
  if (q.isMarketOpen === false) return 'closed';
  const age = now - q.asOf;
  if (age <= 2 * 60_000) return 'realtime';
  if (age <= 20 * 60_000) return 'delayed';
  return 'stale';
}

export type QuoteOk = { ok: true; quote: Quote; freshness: Freshness; fetchedAt: number; fromCache: boolean; fallback: boolean };
export type QuoteErr = { ok: false; code: MarketDataError['code']; message: string };
export type QuoteResult = QuoteOk | QuoteErr;
export type Priority = 'high' | 'normal' | 'low';

type Entry<T> = { value: T; fetchedAt: number; expiresAt: number };

// Rolling one-minute + daily credit budget for the quote provider.
export class CreditLimiter {
  private window: { ts: number; n: number }[] = [];
  private day = '';
  private dayUsed = 0;
  constructor(private perMinute: number, private perDay: number, private now: () => number) {}
  private used(): number {
    const t = this.now();
    this.window = this.window.filter((w) => t - w.ts < 60_000);
    const today = new Date(t).toISOString().slice(0, 10);
    if (today !== this.day) { this.day = today; this.dayUsed = 0; }
    return this.window.reduce((a, w) => a + w.n, 0);
  }
  // Lower priorities leave a few credits free so order execution and detail pages are not starved.
  available(p: Priority): number {
    const reserve = p === 'high' ? 0 : p === 'normal' ? Math.min(1, this.perMinute - 1) : Math.min(3, Math.floor(this.perMinute / 2));
    return Math.max(0, Math.min(this.perMinute - this.used() - reserve, this.perDay - this.dayUsed));
  }
  take(n: number) {
    this.used();
    this.window.push({ ts: this.now(), n });
    this.dayUsed += n;
  }
}

const ALLOWED_CURRENCIES = new Set(['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CAD', 'AUD', 'SEK', 'DKK', 'NOK', 'HKD']);
const ALLOWED_TYPES = new Set(['Common Stock', 'ETF', 'American Depositary Receipt', 'Depositary Receipt', 'Preferred Stock']);
// Regional German venues and US consolidated duplicates only add noise to search results.
const HIDDEN_VENUES = new Set(['IEX', 'XSTU', 'FSX', 'Munich', 'XHAN', 'XDUS', 'XHAM', 'XBER', 'OTC']);

// listMaxAgeSec: low-priority list views may reuse a cached quote up to this age, so a small credit budget can still
// fill a whole list. Freshness is always derived from the quote's own timestamp, so the UI stays honest.
export type MarketServiceOptions = { quoteTtlOpenSec: number; quoteTtlClosedSec: number; historyTtlSec: number; creditsPerMinute: number; creditsPerDay: number; listMaxAgeSec?: number; now?: () => number };

export class MarketService {
  private quotes = new Map<InstrumentKey, Entry<Quote>>();
  private inflight = new Map<InstrumentKey, Promise<void>>();
  private misc = new Map<string, Entry<any>>();
  private types = new Map<InstrumentKey, string>(); // instrument type seen in search results
  private limiter: CreditLimiter;
  readonly now: () => number;

  constructor(private provider: QuoteProvider | null, private fundamentals: FundamentalsProvider | null, private opts: MarketServiceOptions) {
    this.now = opts.now ?? Date.now;
    this.limiter = new CreditLimiter(opts.creditsPerMinute, opts.creditsPerDay, this.now);
  }

  get configured() {
    return !!this.provider;
  }
  get providers() {
    return { quotes: this.provider?.id ?? null, fundamentals: this.fundamentals?.id ?? null };
  }

  private notConfigured(): QuoteErr {
    return { ok: false, code: 'not_configured', message: 'Es ist noch kein Marktdaten-Anbieter eingerichtet (MASSIVE_API_KEY oder TWELVE_DATA_API_KEY fehlt).' };
  }

  private ttlFor(q: Quote) {
    if (q.source === 'Binance') return 5_000;
    return (q.isMarketOpen === false ? this.opts.quoteTtlClosedSec : this.opts.quoteTtlOpenSec) * 1000;
  }

  private billed(key: InstrumentKey) {
    return this.provider?.billable?.(key) !== false;
  }

  private result(e: Entry<Quote>, fromCache: boolean, fallback: boolean): QuoteOk {
    return { ok: true, quote: e.value, freshness: freshness(e.value, this.now()), fetchedAt: e.fetchedAt, fromCache, fallback };
  }

  // maxAgeMs: only accept cached values fetched within this window (orders use a short window).
  async getQuotes(keys: InstrumentKey[], o: { priority?: Priority; maxAgeMs?: number } = {}): Promise<Record<InstrumentKey, QuoteResult>> {
    const priority = o.priority ?? 'normal';
    const out: Record<InstrumentKey, QuoteResult> = {};
    const uniq = [...new Set(keys)];
    if (!this.provider) {
      for (const k of uniq) out[k] = this.notConfigured();
      return out;
    }
    const t = this.now();
    const listAge = priority === 'low' && o.maxAgeMs === undefined ? (this.opts.listMaxAgeSec ?? 0) * 1000 : 0;
    const fresh = (e: Entry<Quote>, at: number) => (at < e.expiresAt || at - e.fetchedAt < listAge) && (o.maxAgeMs === undefined || at - e.fetchedAt <= o.maxAgeMs);
    const usable = (e: Entry<Quote> | undefined) => !!e && fresh(e, t);
    const waits: Promise<void>[] = [];
    let missing: InstrumentKey[] = [];
    for (const k of uniq) {
      if (usable(this.quotes.get(k))) continue;
      const f = this.inflight.get(k);
      if (f) waits.push(f);
      else missing.push(k);
    }
    const errors: Record<InstrumentKey, QuoteErr> = {};
    const free = missing.filter((k) => !this.billed(k));
    let paid = missing.filter((k) => this.billed(k));
    if (paid.length) {
      const afford = this.limiter.available(priority);
      const n = Math.min(paid.length, Math.floor(afford / this.provider.cost('quote', 1)));
      for (const k of paid.slice(n)) errors[k] = { ok: false, code: 'rate_limited', message: 'Abruflimit des Datenanbieters erreicht. Neue Kurse gibt es in wenigen Sekunden.' };
      paid = paid.slice(0, n);
    }
    const batch = [...free, ...paid];
    if (batch.length) {
      if (paid.length) this.limiter.take(this.provider.cost('quote', paid.length));
      const p = this.provider
        .quotes(batch)
        .then((res) => {
          const at = this.now();
          for (const k of batch) {
            const r = res[k];
            if (r instanceof MarketDataError) errors[k] = { ok: false, code: r.code, message: r.message };
            else if (r) {
              const q = r.type ? r : { ...r, type: curatedType(k) ?? this.types.get(k) ?? null };
              this.quotes.set(k, { value: q, fetchedAt: at, expiresAt: at + this.ttlFor(q) });
            }
          }
        })
        .catch((e) => {
          const err = e instanceof MarketDataError ? e : new MarketDataError('upstream', 'Der Datenanbieter ist gerade nicht erreichbar.');
          for (const k of batch) errors[k] = { ok: false, code: err.code, message: err.message };
        })
        .finally(() => batch.forEach((k) => this.inflight.delete(k)));
      batch.forEach((k) => this.inflight.set(k, p));
      waits.push(p);
    }
    await Promise.all(waits);
    const t2 = this.now();
    for (const k of uniq) {
      const e = this.quotes.get(k);
      const valid = !!e && fresh(e, t2);
      if (e && valid && !errors[k]) out[k] = this.result(e, e.fetchedAt < t, false);
      // Provider failed or budget exhausted: the last known value is returned, explicitly flagged as fallback.
      else if (e && o.maxAgeMs === undefined) out[k] = this.result(e, true, true);
      else out[k] = errors[k] ?? { ok: false, code: 'upstream', message: 'Kein aktueller Kurs verfügbar.' };
    }
    return out;
  }

  async getQuote(key: InstrumentKey, o: { priority?: Priority; maxAgeMs?: number } = {}): Promise<QuoteResult> {
    return (await this.getQuotes([key], o))[key];
  }

  // EUR value of one unit of `currency`, from the live EUR/<currency> exchange rate.
  async fxToEur(currency: string, o: { priority?: Priority; maxAgeMs?: number } = {}): Promise<{ ok: true; rate: Dec; asOf: number; pair: string | null } | QuoteErr> {
    if (currency === 'EUR') return { ok: true, rate: new D(1), asOf: this.now(), pair: null };
    const pair = 'EUR/' + currency;
    const r = await this.getQuote(pair, o);
    if (!r.ok) return { ok: false, code: r.code, message: 'Kein Wechselkurs ' + pair + ' verfügbar: ' + r.message };
    const px = new D(r.quote.price);
    if (px.lte(0)) return { ok: false, code: 'upstream', message: 'Ungültiger Wechselkurs ' + pair };
    return { ok: true, rate: new D(1).div(px), asOf: r.quote.asOf, pair };
  }

  private async cached<T>(key: string, ttlMs: number, kind: 'history' | 'search' | 'marketState' | null, load: () => Promise<T>, priority: Priority = 'normal'): Promise<{ value: T; fetchedAt: number; stale: boolean }> {
    const t = this.now();
    const e = this.misc.get(key) as Entry<T> | undefined;
    if (e && t < e.expiresAt) return { value: e.value, fetchedAt: e.fetchedAt, stale: false };
    if (kind && this.provider) {
      const c = this.provider.cost(kind);
      if (this.limiter.available(priority) < c) {
        if (e) return { value: e.value, fetchedAt: e.fetchedAt, stale: true };
        throw new MarketDataError('rate_limited', 'Abruflimit des Datenanbieters erreicht. Bitte in einer Minute nochmal versuchen.');
      }
      this.limiter.take(c);
    }
    try {
      const value = await load();
      this.misc.set(key, { value, fetchedAt: this.now(), expiresAt: this.now() + ttlMs });
      return { value, fetchedAt: this.now(), stale: false };
    } catch (err) {
      if (e) return { value: e.value, fetchedAt: e.fetchedAt, stale: true };
      throw err;
    }
  }

  async history(key: InstrumentKey, range: HistoryRange) {
    if (!this.provider) throw new MarketDataError('not_configured', this.notConfigured().message);
    const ttl = (range === '1D' ? 120 : range === '1W' ? 600 : this.opts.historyTtlSec) * 1000;
    return this.cached<History>('h:' + key + ':' + range, ttl, this.billed(key) ? 'history' : null, () => this.provider!.history(key, range));
  }

  async candles(key: InstrumentKey, interval: CandleInterval) {
    if (!this.provider) throw new MarketDataError('not_configured', this.notConfigured().message);
    const intraday = interval === '1m' || interval === '5m' || interval === '15m' || interval === '1h' || interval === '4h';
    const ttl = (intraday ? 60 : this.opts.historyTtlSec) * 1000;
    return this.cached<History>('c:' + key + ':' + interval, ttl, this.billed(key) ? 'history' : null, () => this.provider!.candles(key, interval));
  }

  async search(query: string): Promise<SearchResult[]> {
    const q = query.trim().slice(0, 40);
    if (q.length < 1) return [];
    const local = searchCatalog(q);
    if (!this.provider) return local;
    try {
      const r = await this.cached<SearchResult[]>('s:' + q.toLowerCase(), 3600_000, 'search', () => this.provider!.search(q));
      const rank = (x: SearchResult) => (US_EXCHANGES.has(x.exchange.toUpperCase()) ? 0 : x.exchange === 'XETR' ? 1 : 2);
      for (const x of r.value) if (x.type && this.types.size < 5000) this.types.set(x.key, x.type);
      const remote = r.value
        .filter((x) => !isFx(x.key) && !HIDDEN_VENUES.has(x.exchange) && (!x.currency || ALLOWED_CURRENCIES.has(x.currency)) && (!x.type || ALLOWED_TYPES.has(x.type)))
        .sort((a, b) => rank(a) - rank(b));
      const seen = new Set(local.map((x) => x.key));
      return [...local, ...remote.filter((x) => !seen.has(x.key))].slice(0, 20);
    } catch {
      return local;
    }
  }

  async marketStatus(): Promise<{ venues: (MarketState & { source: 'provider' | 'schedule' })[]; fetchedAt: number }> {
    const fallback = () => ({ venues: VENUES.map((v) => ({ ...scheduleState(v, this.now()), source: 'schedule' as const })), fetchedAt: this.now() });
    if (!this.provider) return fallback();
    try {
      const r = await this.cached<MarketState[]>('mstate', 120_000, 'marketState', () => this.provider!.marketState(), 'low');
      const venues = VENUES.map((v) => {
        const m = r.value.find((x) => x.code === v.mic);
        return m ? { ...m, name: v.name, source: 'provider' as const } : { ...scheduleState(v, this.now()), source: 'schedule' as const };
      });
      return { venues, fetchedAt: r.fetchedAt };
    } catch {
      return fallback();
    }
  }

  async profile(key: InstrumentKey): Promise<{ profile: CompanyProfile | null; about: string | null }> {
    const about = null;
    if (!this.fundamentals) return { profile: null, about };
    try {
      const r = await this.cached<CompanyProfile | null>('p:' + key, 24 * 3600_000, null, () => this.fundamentals!.profile(key));
      return { profile: r.value, about };
    } catch {
      return { profile: null, about };
    }
  }

  async news(key: InstrumentKey): Promise<NewsItem[] | null> {
    if (!this.fundamentals) return null;
    try {
      return (await this.cached<NewsItem[]>('n:' + key, 30 * 60_000, null, () => this.fundamentals!.news(key, 7))).value;
    } catch {
      return null;
    }
  }
}
