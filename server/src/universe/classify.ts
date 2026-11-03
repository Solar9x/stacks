// Classification and identity rules for Massive reference data. Pure functions, no I/O.

export const MARKETS = ['stocks', 'otc', 'crypto', 'fx', 'indices'] as const;
export type Market = (typeof MARKETS)[number];

// Browse classes. A ticker type we have never seen still gets a class ('other'), never dropped.
export type AssetClass = 'equity' | 'fund' | 'otc' | 'crypto' | 'fx' | 'index' | 'other';
export const CLASSES: AssetClass[] = ['equity', 'fund', 'otc', 'crypto', 'fx', 'index', 'other'];

const EQUITY_TYPES = new Set(['CS', 'ADRC', 'ADRP', 'ADRR', 'ADRW', 'GDR', 'NYRS', 'OS', 'PFD']);
const FUND_TYPES = new Set(['ETF', 'ETN', 'ETV', 'ETS', 'FUND']);
export const KNOWN_TYPES = new Set([...EQUITY_TYPES, ...FUND_TYPES, 'WARRANT', 'RIGHT', 'BOND', 'SP', 'BASKET', 'UNIT', 'LT', 'OTHER', 'AGEN', 'EQLK', 'IX']);

export function classify(market: string, type: string | null): AssetClass {
  if (market === 'crypto') return 'crypto';
  if (market === 'fx') return 'fx';
  if (market === 'indices') return 'index';
  if (market === 'otc') return 'otc';
  if (market === 'stocks') {
    if (type && EQUITY_TYPES.has(type)) return 'equity';
    if (type && FUND_TYPES.has(type)) return 'fund';
  }
  return 'other';
}

export const isFundType = (type: string | null) => !!type && FUND_TYPES.has(type);

export function assetKind(cls: AssetClass, type: string | null): string {
  if (cls === 'equity') return 'company';
  if (cls === 'fund') return 'fund';
  if (cls === 'otc') return isFundType(type) ? 'fund' : 'company';
  if (cls === 'crypto') return 'crypto';
  if (cls === 'fx') return 'currency';
  if (cls === 'index') return 'index';
  return 'other';
}

// Display type used by the client (the app's existing English type names, translated there).
const TYPE_LABEL: Record<string, string> = {
  CS: 'Common Stock', ADRC: 'American Depositary Receipt', ADRP: 'American Depositary Receipt', ADRR: 'American Depositary Receipt', ADRW: 'American Depositary Receipt',
  GDR: 'Depositary Receipt', NYRS: 'Depositary Receipt', PFD: 'Preferred Stock', OS: 'Common Stock', ETF: 'ETF', ETN: 'ETN', ETV: 'ETV', ETS: 'ETF', FUND: 'Fund',
  WARRANT: 'Warrant', RIGHT: 'Right', BOND: 'Bond', UNIT: 'Unit', SP: 'Structured Product', BASKET: 'Basket', LT: 'Liquidating Trust', AGEN: 'Agency Bond', EQLK: 'Equity Linked Bond',
};
export function typeLabel(cls: string, type: string | null): string | null {
  if (cls === 'crypto') return 'Crypto';
  if (cls === 'fx') return 'Currency Pair';
  if (cls === 'index') return 'Index';
  return type ? TYPE_LABEL[type] ?? type : null;
}

// Same exchange names the quote provider and the order engine already use.
export const EXCHANGE_NAME: Record<string, string> = {
  XNAS: 'NASDAQ', XNYS: 'NYSE', ARCX: 'NYSE ARCA', BATS: 'BATS', BATY: 'BATS', XASE: 'AMEX',
};

export const APP_KEY = /^[A-Za-z0-9.\-]{1,24}:[A-Za-z0-9 .\-]{2,20}$/;

export function appKey(market: string, ticker: string, exchange: string | null, base: string | null, quote: string | null): string | null {
  let key: string | null = null;
  if (market === 'stocks') key = ticker + ':' + (exchange ? EXCHANGE_NAME[exchange] ?? 'US' : 'US');
  else if (market === 'otc') key = ticker + ':OTC';
  else if (market === 'crypto' && base && quote) key = base + '-' + quote + ':CRYPTO';
  else if (market === 'fx' && base && quote) key = base + '-' + quote + ':FX';
  else if (market === 'indices') key = ticker.replace(/^I:/, '') + ':INDEX';
  return key && APP_KEY.test(key) ? key : null;
}

// ISO 4217 currency -> issuing country or union (ISO 3166 code used by the flag source).
// Currencies shared by several states without one issuer (XAF, XOF, XCD, XPF, ANG) and metals have no flag.
export const CURRENCY_FLAG: Record<string, string> = {
  AED: 'ae', AFN: 'af', ALL: 'al', AMD: 'am', AOA: 'ao', ARS: 'ar', AUD: 'au', AWG: 'aw', AZN: 'az', BAM: 'ba',
  BBD: 'bb', BDT: 'bd', BGN: 'bg', BHD: 'bh', BIF: 'bi', BMD: 'bm', BND: 'bn', BOB: 'bo', BRL: 'br', BSD: 'bs',
  BTN: 'bt', BWP: 'bw', BYN: 'by', BZD: 'bz', CAD: 'ca', CDF: 'cd', CHF: 'ch', CLP: 'cl', CNY: 'cn', COP: 'co',
  CRC: 'cr', CUP: 'cu', CVE: 'cv', CZK: 'cz', DJF: 'dj', DKK: 'dk', DOP: 'do', DZD: 'dz', EGP: 'eg', ERN: 'er',
  ETB: 'et', EUR: 'eu', FJD: 'fj', FKP: 'fk', GBP: 'gb', GEL: 'ge', GHS: 'gh', GIP: 'gi', GMD: 'gm', GNF: 'gn',
  GTQ: 'gt', GYD: 'gy', HKD: 'hk', HNL: 'hn', HRK: 'hr', HTG: 'ht', HUF: 'hu', IDR: 'id', ILS: 'il', INR: 'in',
  IQD: 'iq', IRR: 'ir', ISK: 'is', JMD: 'jm', JOD: 'jo', JPY: 'jp', KES: 'ke', KGS: 'kg', KHR: 'kh', KMF: 'km',
  KPW: 'kp', KRW: 'kr', KWD: 'kw', KYD: 'ky', KZT: 'kz', LAK: 'la', LBP: 'lb', LKR: 'lk', LRD: 'lr', LSL: 'ls',
  LYD: 'ly', MAD: 'ma', MDL: 'md', MGA: 'mg', MKD: 'mk', MMK: 'mm', MNT: 'mn', MOP: 'mo', MRU: 'mr', MUR: 'mu',
  MVR: 'mv', MWK: 'mw', MXN: 'mx', MYR: 'my', MZN: 'mz', NAD: 'na', NGN: 'ng', NIO: 'ni', NOK: 'no', NPR: 'np',
  NZD: 'nz', OMR: 'om', PAB: 'pa', PEN: 'pe', PGK: 'pg', PHP: 'ph', PKR: 'pk', PLN: 'pl', PYG: 'py', QAR: 'qa',
  RON: 'ro', RSD: 'rs', RUB: 'ru', RWF: 'rw', SAR: 'sa', SBD: 'sb', SCR: 'sc', SDG: 'sd', SEK: 'se', SGD: 'sg',
  SHP: 'sh', SLE: 'sl', SLL: 'sl', SOS: 'so', SRD: 'sr', SSP: 'ss', STN: 'st', SYP: 'sy', SZL: 'sz', THB: 'th',
  TJS: 'tj', TMT: 'tm', TND: 'tn', TOP: 'to', TRY: 'tr', TTD: 'tt', TWD: 'tw', TZS: 'tz', UAH: 'ua', UGX: 'ug',
  USD: 'us', UYU: 'uy', UZS: 'uz', VES: 've', VND: 'vn', VUV: 'vu', WST: 'ws', YER: 'ye', ZAR: 'za', ZMW: 'zm', ZWL: 'zw',
};

const FIAT_NO_FLAG = new Set(['XAF', 'XOF', 'XCD', 'XPF', 'ANG', 'XAU', 'XAG', 'XPT', 'XPD', 'XDR']);
export const isFiat = (symbol: string) => symbol in CURRENCY_FLAG || FIAT_NO_FLAG.has(symbol);
