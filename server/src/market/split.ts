import { FinnhubProvider, usStockSymbol } from './finnhub';
import { MarketDataError } from './types';
import type { CandleInterval, History, HistoryRange, InstrumentKey, MarketState, Quote, QuoteProvider, SearchResult } from './types';

// US stock prices come from Finnhub. Every other instrument stays with the existing provider.
export class SplitQuotes implements QuoteProvider {
  readonly id: string;
  constructor(private base: QuoteProvider, private us: FinnhubProvider) {
    this.id = base.id + '+finnhub';
  }

  cost(kind: 'quote' | 'history' | 'search' | 'marketState', n = 1) {
    return this.base.cost(kind, n);
  }

  async quotes(keys: InstrumentKey[]): Promise<Record<InstrumentKey, Quote | MarketDataError>> {
    const us: InstrumentKey[] = [];
    const rest: InstrumentKey[] = [];
    for (const key of keys) (usStockSymbol(key) ? us : rest).push(key);
    const [fromUs, fromBase] = await Promise.all([
      us.length ? this.us.stockQuotes(us) : {},
      rest.length ? this.base.quotes(rest) : {},
    ]);
    return { ...fromBase, ...fromUs };
  }

  history(key: InstrumentKey, range: HistoryRange): Promise<History> {
    return this.usOrBase(key, () => this.us.stockHistory(key, range), () => this.base.history(key, range));
  }

  candles(key: InstrumentKey, interval: CandleInterval): Promise<History> {
    return this.usOrBase(key, () => this.us.stockCandles(key, interval), () => this.base.candles(key, interval));
  }

  // Finnhub quotes stay in place. Candle history falls back when that plan does not include it.
  private async usOrBase<T>(key: InstrumentKey, primary: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
    if (!usStockSymbol(key)) return fallback();
    try {
      return await primary();
    } catch (e) {
      if (e instanceof MarketDataError && e.code === 'plan_restricted') return fallback();
      throw e;
    }
  }

  search(query: string): Promise<SearchResult[]> {
    return this.base.search(query);
  }

  marketState(): Promise<MarketState[]> {
    return this.base.marketState();
  }
}
