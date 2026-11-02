import { D } from '../money';
import { MarketDataError, splitKey } from './types';
import type { CompanyProfile, FundamentalsProvider, InstrumentKey, NewsItem } from './types';

// Finnhub (https://finnhub.io/docs/api) for company profile, market cap and company news.
// The free plan covers US listings only, so other venues return null / [] instead of guessing a mapping.
const BASE = 'https://finnhub.io/api/v1';
export const US_EXCHANGES = new Set(['NASDAQ', 'NYSE', 'NYSE ARCA', 'NYSE MKT', 'NYSEARCA', 'AMEX', 'CBOE', 'BATS']);

const ymd = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export class FinnhubProvider implements FundamentalsProvider {
  readonly id = 'finnhub';
  constructor(private apiKey: string, private fetchImpl: typeof fetch = fetch) {}

  private usTicker(key: InstrumentKey): string | null {
    const { symbol, mic } = splitKey(key);
    return mic && US_EXCHANGES.has(mic.toUpperCase()) ? symbol : null;
  }

  private async get(path: string, params: Record<string, string>): Promise<any> {
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    let res: Response;
    try {
      res = await this.fetchImpl(url, { headers: { 'X-Finnhub-Token': this.apiKey }, signal: AbortSignal.timeout(10_000) });
    } catch {
      throw new MarketDataError('upstream', 'Finnhub ist gerade nicht erreichbar.');
    }
    if (res.status === 429) throw new MarketDataError('rate_limited', 'Das Abruflimit von Finnhub ist erreicht.');
    if (res.status === 401 || res.status === 403) throw new MarketDataError('not_configured', 'Der Finnhub-API-Schlüssel ist ungültig oder hat keinen Zugriff.');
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
}
