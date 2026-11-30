// Provider-neutral market data types. Prices are decimal strings in the instrument's (major) currency.

// Instrument key: plain ticker for US listings ("AAPL"), "TICKER:MIC" for other venues ("ADS:XETR").
export type InstrumentKey = string;

export type Quote = {
  key: InstrumentKey;
  symbol: string;
  name: string;
  exchange: string;
  mic: string | null;
  currency: string;
  type: string | null;
  price: string;
  open: string | null;
  high: string | null;
  low: string | null;
  previousClose: string | null;
  change: string | null;
  changePercent: string | null;
  volume: string | null;
  averageVolume: string | null;
  fiftyTwoWeekLow: string | null;
  fiftyTwoWeekHigh: string | null;
  // Time of the last price update reported by the provider (ms since epoch).
  asOf: number;
  // Provider's own statement whether the venue is open right now (null = unknown).
  isMarketOpen: boolean | null;
  // close: the last completed session. trade: a price from the session itself.
  basis: 'close' | 'trade';
  source: string;
};

export type Candle = { t: number; o: string; h: string; l: string; c: string; v: string | null };
export type HistoryRange = '1D' | '1W' | '1M' | '6M' | '1Y' | '5Y';
export const HISTORY_RANGES: HistoryRange[] = ['1D', '1W', '1M', '6M', '1Y', '5Y'];
export type CandleInterval = '1m' | '5m' | '15m' | '1h' | '4h' | '1D' | '1W';
export const CANDLE_INTERVALS: CandleInterval[] = ['1m', '5m', '15m', '1h', '4h', '1D', '1W'];
export type History = { key: InstrumentKey; range: HistoryRange | CandleInterval; interval: string; currency: string | null; timezone: string | null; candles: Candle[]; source: string };

export type SearchResult = { key: InstrumentKey; symbol: string; name: string; exchange: string; mic: string | null; currency: string | null; type: string | null; country: string | null };

export type MarketState = { code: string; name: string; country: string; isOpen: boolean; timeToOpen: string | null; timeToClose: string | null };

export type CompanyProfile = {
  key: InstrumentKey;
  name: string | null;
  industry: string | null;
  website: string | null;
  logo: string | null;
  marketCap: string | null; // in marketCapCurrency, full units
  marketCapCurrency: string | null;
  sharesOutstanding: string | null;
  ipo: string | null;
  country: string | null;
  source: string;
};

export type NewsItem = { id: string; headline: string; summary: string; source: string; url: string; datetime: number; image: string | null };

export type ErrorCode = 'not_configured' | 'rate_limited' | 'not_found' | 'plan_restricted' | 'upstream' | 'invalid';

export class MarketDataError extends Error {
  constructor(public code: ErrorCode, message: string) {
    super(message);
  }
}

export interface QuoteProvider {
  readonly id: string;
  // Credits consumed by a request, so the service can budget the provider's rate limit.
  cost(kind: 'quote' | 'history' | 'search' | 'marketState', n?: number): number;
  // False for a provider that has its own limit, such as public Binance market data.
  billable?(key: InstrumentKey): boolean;
  quotes(keys: InstrumentKey[]): Promise<Record<InstrumentKey, Quote | MarketDataError>>;
  history(key: InstrumentKey, range: HistoryRange): Promise<History>;
  candles(key: InstrumentKey, interval: CandleInterval): Promise<History>;
  search(query: string): Promise<SearchResult[]>;
  marketState(): Promise<MarketState[]>;
}

export interface FundamentalsProvider {
  readonly id: string;
  profile(key: InstrumentKey): Promise<CompanyProfile | null>;
  news(key: InstrumentKey, days: number): Promise<NewsItem[]>;
}

export const splitKey = (key: InstrumentKey) => {
  const [symbol, mic] = key.split(':');
  return { symbol, mic: mic || null };
};
export const isFx = (key: InstrumentKey) => key.includes('/');
