import type { DB } from '../db';
import type { SearchResult } from './types';

// Identity only: ticker, listing, share class and ISIN. No holdings, costs, supply or company figures.
// An ISIN is set only when an issuer page or a fund document named that exact share class.
export type CatalogAsset = {
  key: string;
  name: string;
  kind: 'stock' | 'etf' | 'crypto';
  group: 'popular' | 'etf' | 'crypto';
  currency: string;
  isin: string | null;
  network: string | null;
  shareClass: string | null;
  instrumentType: 'Common Stock' | 'ETF' | 'American Depositary Receipt' | 'Preferred Stock' | 'Crypto';
  sourceUrl: string | null;
  // Structural lines copied from the linked issuer page. No costs, holdings, assets or supply.
  identity: { label: string; value: string }[];
};

export const CATALOG: CatalogAsset[] = [
  { key: 'AAPL:NASDAQ', name: 'Apple', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'MSFT:NASDAQ', name: 'Microsoft', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'NVDA:NASDAQ', name: 'NVIDIA', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'AMZN:NASDAQ', name: 'Amazon', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'GOOGL:NASDAQ', name: 'Alphabet (Class A)', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: 'Class A', instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'META:NASDAQ', name: 'Meta Platforms', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'TSLA:NASDAQ', name: 'Tesla', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'AMD:NASDAQ', name: 'AMD', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'INTC:NASDAQ', name: 'Intel', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'NFLX:NASDAQ', name: 'Netflix', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'KO:NYSE', name: 'Coca-Cola', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'MCD:NYSE', name: "McDonald's", kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'DIS:NYSE', name: 'Walt Disney', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'JPM:NYSE', name: 'JPMorgan Chase', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'BRK.B:NYSE', name: 'Berkshire Hathaway (Class B)', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: 'Class B', instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: '005930:KRX', name: 'Samsung Electronics', kind: 'stock', group: 'popular', currency: 'KRW', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'SAP:NYSE', name: 'SAP (ADR)', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: 'ADR', instrumentType: 'American Depositary Receipt', sourceUrl: null, identity: [] },
  { key: 'SIE:XETR', name: 'Siemens', kind: 'stock', group: 'popular', currency: 'EUR', isin: null, network: null, shareClass: null, instrumentType: 'Common Stock', sourceUrl: null, identity: [] },
  { key: 'VOW3:XETR', name: 'Volkswagen Vorzugsaktie', kind: 'stock', group: 'popular', currency: 'EUR', isin: null, network: null, shareClass: 'Vorzugsaktie', instrumentType: 'Preferred Stock', sourceUrl: null, identity: [] },
  { key: 'NVO:NYSE', name: 'Novo Nordisk (ADR)', kind: 'stock', group: 'popular', currency: 'USD', isin: null, network: null, shareClass: 'ADR', instrumentType: 'American Depositary Receipt', sourceUrl: null, identity: [] },

  { key: 'VOO:NYSE ARCA', name: 'Vanguard S&P 500 ETF', kind: 'etf', group: 'etf', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'ETF', sourceUrl: null, identity: [{ label: 'Börse', value: 'NYSE Arca' }, { label: 'Ticker', value: 'VOO' }] },
  { key: 'EUNL:XETR', name: 'iShares Core MSCI World UCITS ETF USD (Acc)', kind: 'etf', group: 'etf', currency: 'EUR', isin: 'IE00B4L5Y983', network: null, shareClass: 'USD Acc', instrumentType: 'ETF', sourceUrl: 'https://www.ishares.com/de/privatanleger/de/produkte/251882', identity: [{ label: 'Xetra-Ticker', value: 'EUNL' }, { label: 'Handelswährung', value: 'EUR' }, { label: 'Währung der Anteilsklasse', value: 'USD' }, { label: 'Ertragsverwendung', value: 'thesaurierend' }, { label: 'Vergleichsindex', value: 'MSCI World Index (Net)' }, { label: 'Domizil', value: 'Irland' }] },
  { key: 'VWCE:XETR', name: 'Vanguard FTSE All-World UCITS ETF USD Accumulating', kind: 'etf', group: 'etf', currency: 'EUR', isin: 'IE00BK5BQT80', network: null, shareClass: 'USD Accumulating', instrumentType: 'ETF', sourceUrl: 'https://www.de.vanguard/private-anleger/anlageprodukte/etf/aktien/9679/ftse-all-world-ucits-etf-usd-accumulating', identity: [{ label: 'Xetra-Ticker', value: 'VWCE' }, { label: 'Ertragsverwendung', value: 'thesaurierend' }] },
  { key: 'QQQ:NASDAQ', name: 'Invesco QQQ Trust', kind: 'etf', group: 'etf', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'ETF', sourceUrl: null, identity: [{ label: 'Börse', value: 'NASDAQ' }, { label: 'Ticker', value: 'QQQ' }] },
  { key: 'SXR8:XETR', name: 'iShares Core S&P 500 UCITS ETF USD (Acc)', kind: 'etf', group: 'etf', currency: 'EUR', isin: 'IE00B5BMR087', network: null, shareClass: 'USD Acc', instrumentType: 'ETF', sourceUrl: 'https://www.ishares.com/de/privatanleger/de/produkte/253743', identity: [{ label: 'Xetra-Ticker', value: 'SXR8' }, { label: 'Handelswährung', value: 'EUR' }, { label: 'Währung der Anteilsklasse', value: 'USD' }, { label: 'Ertragsverwendung', value: 'thesaurierend' }, { label: 'Vergleichsindex', value: 'S&P 500 Index' }, { label: 'Domizil', value: 'Irland' }] },
  { key: 'VWO:NYSE ARCA', name: 'Vanguard FTSE Emerging Markets ETF', kind: 'etf', group: 'etf', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'ETF', sourceUrl: 'https://investor.vanguard.com/investment-products/etfs/profile/vwo', identity: [{ label: 'Börse', value: 'NYSE Arca' }, { label: 'Ticker', value: 'VWO' }, { label: 'Vergleichsindex', value: 'FTSE Emerging Markets All Cap China A Inclusion Index' }, { label: 'Auflegung', value: '4. März 2005' }] },
  { key: 'SXRV:XETR', name: 'iShares NASDAQ 100 UCITS ETF USD (Acc)', kind: 'etf', group: 'etf', currency: 'EUR', isin: 'IE00B53SZB19', network: null, shareClass: 'USD Acc', instrumentType: 'ETF', sourceUrl: 'https://www.ishares.com/uk/individual/en/products/253741/ishares-nasdaq-100-ucits-etf', identity: [{ label: 'Xetra-Ticker', value: 'SXRV' }, { label: 'Ertragsverwendung', value: 'thesaurierend' }] },
  { key: 'SPY:NYSE', name: 'SPDR S&P 500 ETF Trust', kind: 'etf', group: 'etf', currency: 'USD', isin: null, network: null, shareClass: null, instrumentType: 'ETF', sourceUrl: null, identity: [{ label: 'Börse', value: 'NYSE' }, { label: 'Ticker', value: 'SPY' }] },
  { key: 'EUNK:XETR', name: 'iShares Core MSCI Europe UCITS ETF EUR (Acc)', kind: 'etf', group: 'etf', currency: 'EUR', isin: 'IE00B4K48X80', network: null, shareClass: 'EUR Acc', instrumentType: 'ETF', sourceUrl: 'https://www.ishares.com/de/privatanleger/de/produkte/251861/ishares-msci-europe-ucits-etf-acc-fun_9', identity: [{ label: 'Xetra-Ticker', value: 'EUNK' }, { label: 'Handelswährung', value: 'EUR' }, { label: 'Ertragsverwendung', value: 'thesaurierend' }, { label: 'Vergleichsindex', value: 'MSCI Europe Index' }, { label: 'Domizil', value: 'Irland' }] },
  { key: 'VGVF:XETR', name: 'Vanguard FTSE Developed World UCITS ETF USD Accumulating', kind: 'etf', group: 'etf', currency: 'EUR', isin: 'IE00BK5BQV03', network: null, shareClass: 'USD Accumulating', instrumentType: 'ETF', sourceUrl: 'https://global.vanguard.com/de-de/investment-products/etf/equities/9675/ftse-developed-world-ucits-etf-usd-accumulating', identity: [{ label: 'Xetra-Ticker', value: 'VGVF' }, { label: 'Ertragsverwendung', value: 'thesaurierend' }] },

  { key: 'BTC:CRYPTO', name: 'Bitcoin', kind: 'crypto', group: 'crypto', currency: 'USD', isin: null, network: 'Bitcoin', shareClass: null, instrumentType: 'Crypto', sourceUrl: null, identity: [] },
  { key: 'ETH:CRYPTO', name: 'Ethereum', kind: 'crypto', group: 'crypto', currency: 'USD', isin: null, network: 'Ethereum', shareClass: null, instrumentType: 'Crypto', sourceUrl: null, identity: [] },
  { key: 'SOL:CRYPTO', name: 'Solana', kind: 'crypto', group: 'crypto', currency: 'USD', isin: null, network: 'Solana', shareClass: null, instrumentType: 'Crypto', sourceUrl: null, identity: [] },
  { key: 'XRP:CRYPTO', name: 'XRP', kind: 'crypto', group: 'crypto', currency: 'USD', isin: null, network: 'XRP Ledger', shareClass: null, instrumentType: 'Crypto', sourceUrl: null, identity: [] },
  { key: 'DOGE:CRYPTO', name: 'Dogecoin', kind: 'crypto', group: 'crypto', currency: 'USD', isin: null, network: 'Dogecoin', shareClass: null, instrumentType: 'Crypto', sourceUrl: null, identity: [] },
  { key: 'BNB:CRYPTO', name: 'BNB', kind: 'crypto', group: 'crypto', currency: 'USD', isin: null, network: 'BNB Chain', shareClass: null, instrumentType: 'Crypto', sourceUrl: null, identity: [] },
  { key: 'ADA:CRYPTO', name: 'Cardano', kind: 'crypto', group: 'crypto', currency: 'USD', isin: null, network: 'Cardano', shareClass: null, instrumentType: 'Crypto', sourceUrl: null, identity: [] },
  { key: 'LINK:CRYPTO', name: 'Chainlink', kind: 'crypto', group: 'crypto', currency: 'USD', isin: null, network: 'Ethereum', shareClass: null, instrumentType: 'Crypto', sourceUrl: null, identity: [] },
  { key: 'AVAX:CRYPTO', name: 'Avalanche', kind: 'crypto', group: 'crypto', currency: 'USD', isin: null, network: 'Avalanche', shareClass: null, instrumentType: 'Crypto', sourceUrl: null, identity: [] },
  { key: 'DOT:CRYPTO', name: 'Polkadot', kind: 'crypto', group: 'crypto', currency: 'USD', isin: null, network: 'Polkadot', shareClass: null, instrumentType: 'Crypto', sourceUrl: null, identity: [] },
];

const TOPICS: Record<CatalogAsset['kind'], { id: string; label: string }[]> = {
  stock: [
    { id: 'overview', label: 'Was die Firma macht' },
    { id: 'revenue', label: 'Wie sie Geld verdient' },
    { id: 'products', label: 'Produkte und Kunden' },
    { id: 'competitors', label: 'Wettbewerber' },
    { id: 'financials', label: 'Geschäftszahlen' },
    { id: 'risks', label: 'Risiken aus dem Bericht' },
  ],
  etf: [
    { id: 'objective', label: 'Anlageziel' },
    { id: 'index', label: 'Index' },
    { id: 'holdings', label: 'Größte Positionen' },
    { id: 'allocation', label: 'Länder und Branchen' },
    { id: 'costs', label: 'Laufende Kosten' },
    { id: 'replication', label: 'Art der Abbildung' },
    { id: 'domicile', label: 'Fondsdomizil' },
    { id: 'risks', label: 'Risiken des Fonds' },
  ],
  crypto: [
    { id: 'overview', label: 'Wozu das Netzwerk da ist' },
    { id: 'technology', label: 'Technik' },
    { id: 'utility', label: 'Wofür der Token genutzt wird' },
    { id: 'supply', label: 'Menge und Tokenomics' },
    { id: 'ecosystem', label: 'Anwendungen' },
    { id: 'risks', label: 'Spezielle Risiken' },
  ],
};

export const catalogByKey = (key: string) => CATALOG.find((a) => a.key === key) ?? null;

export function catalogCard(key: string) {
  const item = catalogByKey(key);
  if (!item) return null;
  return {
    key: item.key,
    name: item.name,
    kind: item.kind,
    currency: item.currency,
    isin: item.isin,
    network: item.network,
    shareClass: item.shareClass,
    instrumentType: item.instrumentType,
    sourceUrl: item.sourceUrl,
    identity: item.identity,
    topics: catalogTopics(item.kind),
  };
}

export function catalogTopics(kind: CatalogAsset['kind']) {
  return TOPICS[kind].map((topic) => ({ ...topic, state: 'unavailable' as const }));
}

export function searchCatalog(query: string): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return CATALOG.filter((a) => {
    const symbol = a.key.split(':')[0].toLowerCase();
    return a.name.toLowerCase().includes(q) || symbol.includes(q) || a.key.toLowerCase().includes(q) || a.isin?.toLowerCase() === q;
  }).slice(0, 20).map((a) => ({
    key: a.key,
    symbol: a.key.split(':')[0],
    name: a.name,
    exchange: a.key.split(':').slice(1).join(':'),
    mic: null,
    currency: a.currency,
    type: a.instrumentType,
    country: null,
  }));
}

export function seedCatalog(db: DB, now: number) {
  const write = db.prepare('INSERT INTO knowledge_assets (id, kind, name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET kind = excluded.kind, name = excluded.name');
  for (const asset of CATALOG) write.run(asset.key, asset.kind, asset.name, now);
}
