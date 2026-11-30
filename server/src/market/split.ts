import { binanceSymbol, type BinanceProvider } from './binance';
import { FinnhubProvider, usStockSymbol } from './finnhub';
import { MarketDataError } from './types';
import type { CandleInterval, History, HistoryRange, InstrumentKey, MarketState, Quote, QuoteProvider, SearchResult } from './types';

// US stock prices come from Finnhub. Crypto comes from Binance. Every other instrument stays with the existing provider.
export class SplitQuotes implements QuoteProvider {
  readonly id: string;
  constructor(private base: QuoteProvider, private us: FinnhubProvider | null, private crypto: BinanceProvider | null = null) {
    this.id = base.id + (us ? '+finnhub' : '') + (crypto ? '+binance' : '');
  }

  billable(key: InstrumentKey) {
    return !(this.crypto && binanceSymbol(key));
  }

  cost(kind: 'quote' | 'history' | 'search' | 'marketState', n = 1) {
    return this.base.cost(kind, n);
  }

  async quotes(keys: InstrumentKey[]): Promise<Record<InstrumentKey, Quote | MarketDataError>> {
    const us: InstrumentKey[] = [];
    const crypto: InstrumentKey[] = [];
    const rest: InstrumentKey[] = [];
    for (const key of keys) {
      if (this.crypto && binanceSymbol(key)) crypto.push(key);
      else if (this.us && usStockSymbol(key)) us.push(key);
      else rest.push(key);
    }
    const [fromUs, fromCrypto, fromBase] = await Promise.all([
      us.length && this.us ? this.us.stockQuotes(us) : {},
      crypto.length && this.crypto ? this.crypto.quotes(crypto) : {},
      rest.length ? this.base.quotes(rest) : {},
    ]);
    return { ...fromBase, ...fromUs, ...fromCrypto };
  }

  history(key: InstrumentKey, range: HistoryRange): Promise<History> {
    if (this.crypto && binanceSymbol(key)) return this.crypto.history(key, range);
    return this.usOrBase(key, () => this.us!.stockHistory(key, range), () => this.base.history(key, range));
  }

  candles(key: InstrumentKey, interval: CandleInterval): Promise<History> {
    if (this.crypto && binanceSymbol(key)) return this.crypto.candles(key, interval);
    return this.usOrBase(key, () => this.us!.stockCandles(key, interval), () => this.base.candles(key, interval));
  }

  // Finnhub quotes stay in place. Candle history falls back when that plan does not include it.
  private async usOrBase<T>(key: InstrumentKey, primary: () => Promise<T>, fallback: () => Promise<T>): Promise<T> {
    if (!this.us || !usStockSymbol(key)) return fallback();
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
