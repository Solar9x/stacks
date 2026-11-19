import { loadConfig } from '../src/config';
import { openDb } from '../src/db';
import { MarketService } from '../src/market/service';
import { MarketDataError, type CandleInterval, type History, type HistoryRange, type InstrumentKey, type MarketState, type Quote, type QuoteProvider, type SearchResult } from '../src/market/types';
import type { TradingDeps } from '../src/trading/engine';

// Deterministic provider for tests only. Each instrument's price, market state and timestamp are set by the test.
export class FakeProvider implements QuoteProvider {
  readonly id = 'fake';
  calls = 0;
  fail = false;
  state = new Map<string, { price: string; currency: string; open: boolean | null; asOf?: number; type?: string | null; change?: string; basis?: 'close' | 'trade' }>();
  constructor(private clock: () => number) {}
  set(key: string, price: string, o: { currency?: string; open?: boolean | null; asOf?: number; type?: string | null; change?: string; basis?: 'close' | 'trade' } = {}) {
    this.state.set(key, { price, currency: o.currency ?? this.state.get(key)?.currency ?? 'USD', open: o.open === undefined ? true : o.open, asOf: o.asOf, type: o.type, change: o.change, basis: o.basis ?? this.state.get(key)?.basis });
  }
  cost(kind: string, n = 1) {
    return kind === 'quote' ? n : 1;
  }
  async quotes(keys: InstrumentKey[]) {
    this.calls++;
    if (this.fail) throw new MarketDataError('upstream', 'down');
    const out: Record<string, Quote | MarketDataError> = {};
    for (const k of keys) {
      const s = this.state.get(k);
      if (!s) { out[k] = new MarketDataError('not_found', 'unknown ' + k); continue; }
      out[k] = {
        key: k, symbol: k.split(':')[0], name: 'Name ' + k, exchange: k.split(':')[1] ?? 'Forex', mic: null, currency: k.includes('/') ? k.split('/')[1] : s.currency, type: s.type === undefined ? 'Common Stock' : s.type,
        price: s.price, open: null, high: null, low: null, previousClose: null, change: s.change ?? null, changePercent: null, volume: null, averageVolume: null,
        fiftyTwoWeekLow: null, fiftyTwoWeekHigh: null, asOf: s.asOf ?? this.clock(), isMarketOpen: s.open, basis: s.basis ?? 'trade', source: 'fake',
      };
    }
    return out;
  }
  async history(key: InstrumentKey, range: HistoryRange): Promise<History> {
    return { key, range, interval: '1day', currency: 'USD', timezone: 'UTC', candles: [], source: 'fake' };
  }
  async candles(key: InstrumentKey, interval: CandleInterval): Promise<History> {
    return { key, range: interval, interval, currency: 'USD', timezone: 'UTC', candles: [], source: 'fake' };
  }
  async search(): Promise<SearchResult[]> {
    return [];
  }
  async marketState(): Promise<MarketState[]> {
    return [];
  }
}

export function setup(over: { fee?: string; startingCash?: string; credits?: number; listMaxAgeSec?: number } = {}) {
  let t = Date.UTC(2026, 10, 2, 15, 0, 0);
  const clock = { now: () => t, advance: (ms: number) => { t += ms; } };
  const cfg = loadConfig();
  cfg.trading.feePerTrade = over.fee ?? '1.00';
  cfg.trading.startingCash = over.startingCash ?? '10000.00';
  cfg.devTools = true;
  cfg.corsOrigins = ['*'];
  const provider = new FakeProvider(clock.now);
  provider.set('EUR/USD', '1.25', { open: true });
  const market = new MarketService(provider, null, { quoteTtlOpenSec: 60, quoteTtlClosedSec: 900, historyTtlSec: 600, creditsPerMinute: over.credits ?? 1000, creditsPerDay: 100000, listMaxAgeSec: over.listMaxAgeSec, now: clock.now });
  const db = openDb(':memory:');
  const trading: TradingDeps = { db, market, cfg: cfg.trading, now: clock.now };
  return { db, market, provider, cfg, trading, clock };
}

export const uid = (() => {
  let n = 0;
  return () => 'order-' + String(++n).padStart(6, '0');
})();
