import { Platform } from 'react-native';
import type { TradeStats } from './achievements';
import type { Profile } from './profile';
import { ApiError } from './apiError';
import { LOCAL_MODE } from './localMode';
import { localApi } from './localApi';
import { getToken, setToken } from './session';

export { ApiError };

// HTTP client for the divito API server. All financial state lives on the server; the app only renders it.
const fromEnv = process.env.EXPO_PUBLIC_API_URL;
function defaultApiUrl() {
  if (fromEnv) return fromEnv;
  if (Platform.OS === 'web' && typeof location !== 'undefined') {
    const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (local) return `${location.protocol}//${location.hostname}:8787`;
    return location.origin;
  }
  return 'http://localhost:8787';
}
export const API_URL = defaultApiUrl().replace(/\/$/, '');

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (f: (() => void) | null) => { onUnauthorized = f; };

export async function api<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  if (LOCAL_MODE) return localApi(method, path, body) as Promise<T>; // ohne Konto: lokaler Ersatz für den Server
  const token = await getToken();
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-TZ-Offset': String(new Date().getTimezoneOffset()),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'offline', 'Keine Verbindung zum Server. Prüfe deine Internetverbindung.');
  }
  let json: any = null;
  try {
    json = await res.json();
  } catch {}
  if (!res.ok) {
    if (res.status === 401 && token && path !== '/api/auth/login') {
      await setToken(null);
      onUnauthorized?.();
    }
    throw new ApiError(res.status, json?.error?.code ?? 'error', json?.error?.message ?? 'Unerwarteter Fehler (' + res.status + ').');
  }
  return json as T;
}

export const enc = (key: string) => encodeURIComponent(key);

// ---------- types returned by the server ----------
export type User = { id: string; username: string; displayName: string; createdAt?: number };
export type Events = { levelUp: { lv: number; lines: string[] } | null; achievements: string[]; goalReached: boolean; xp: number; coins: number; frozen?: number }; // frozen = so viele Streak-Freezes wurden eben eingesetzt
export type LearnResult = { profile: Profile; events: Events; tradeStats: TradeStats };
export type ServerConfig = {
  devTools: boolean;
  marketData: { configured: boolean; providers: { quotes: string | null; fundamentals: string | null } };
  trading: { currency: string; startingCash: string; fee: string; minOrderValue: string; maxQuoteAgeSec: number; orderExpiryDays: number; marketOrderReserveBuffer: string };
};

export type Freshness = 'realtime' | 'delayed' | 'stale' | 'closed';
export type Quote = {
  key: string; symbol: string; name: string; exchange: string; mic: string | null; currency: string; type: string | null;
  price: string; open: string | null; high: string | null; low: string | null; previousClose: string | null; change: string | null; changePercent: string | null;
  volume: string | null; averageVolume: string | null; fiftyTwoWeekLow: string | null; fiftyTwoWeekHigh: string | null; asOf: number; isMarketOpen: boolean | null; basis?: 'close' | 'trade'; source: string;
};
export type QuoteResult = { ok: true; quote: Quote; freshness: Freshness; fetchedAt: number; fallback: boolean } | { ok: false; code: string; message: string };
export type UniverseItem = { key: string; name: string; group: string; quote: QuoteResult };
export type KnowledgeView = {
  assetId: string;
  state: 'verified' | 'pending' | 'unavailable' | 'expired';
  headline: string;
  notice: string;
  updatedAt: number | null;
  pendingReview: boolean;
  statements: { id: string; text: string; factIds: string[]; period: string | null; method: string | null; facts: { id: string; label: string; value: string; currency: string | null; unit: string | null; period: string | null }[]; sources: { url: string; sourceLabel: string; publishedOn: string | null; retrievedAt: number }[] }[];
  unavailable: { field: string; label: string }[];
  expired: { field: string; label: string }[];
  disagreements: { field: string; label: string; resolution: 'unresolved' | 'preferred'; urls: string[]; preferredUrl: string | null }[];
};
export type SearchResult = { key: string; symbol: string; name: string; exchange: string; mic: string | null; currency: string | null; type: string | null; country: string | null };
export type Candle = { t: number; o: string; h: string; l: string; c: string; v: string | null };
export type History = { key: string; range: string; interval: string; currency: string | null; timezone: string | null; candles: Candle[]; source: string; fetchedAt: number; fallback: boolean };
export type CompanyProfile = { name: string | null; industry: string | null; website: string | null; logo: string | null; marketCap: string | null; marketCapCurrency: string | null; sharesOutstanding: string | null; ipo: string | null; country: string | null; source: string };
export type CatalogCard = {
  key: string; name: string; kind: 'stock' | 'etf' | 'crypto'; currency: string; isin: string | null; network: string | null;
  shareClass: string | null; instrumentType: string; sourceUrl: string | null; identity: { label: string; value: string }[];
  topics: { id: string; label: string; state: 'unavailable' }[];
};
export type Instrument = {
  key: string; name: string | null; about: string | null; catalog: CatalogCard | null; profile: CompanyProfile | null; quote: QuoteResult; watched: boolean; logo?: import('./logos').LogoMapping | null;
  universe?: { name: string; type: string | null; class: string; exchange: string | null; currency: string | null; active: boolean } | null;
};
export type NewsItem = { id: string; headline: string; summary: string; source: string; url: string; datetime: number; image: string | null };
export type Venue = { code: string; name: string; country: string; isOpen: boolean; timeToOpen: string | null; timeToClose: string | null; source: 'provider' | 'schedule' };

export type Holding = {
  key: string; name: string | null; exchange: string | null; instrumentType: string | null; currency: string; quantity: string; costBasis: string; avgCost: string;
  price: string | null; priceTime: number | null; priceSource: 'live' | 'last_trade'; freshness: Freshness | null; fxRate: string; value: string;
  unrealizedPnl: string; unrealizedPct: string; dayChange: string | null; weight: string;
  avgPrice: string | null; takeProfit: string | null; stopLoss: string | null;
};
export type Portfolio = {
  currency: string; cash: string; reservedCash: string; availableCash: string; invested: string; total: string; startingCash: string;
  totalPnl: string; totalPnlPct: string; unrealizedPnl: string; realizedPnl: string; feesPaid: string; dayChange: string; holdings: Holding[]; incomplete: boolean; asOf: number;
};
export type Order = {
  id: string; clientOrderId: string; key: string; name: string | null; exchange: string | null; instrumentType: string | null; currency: string;
  side: 'buy' | 'sell'; type: 'market' | 'limit'; quantity: string | null; notional: string | null; limitPrice: string | null;
  status: 'pending' | 'filled' | 'cancelled' | 'rejected' | 'expired'; reservedCash: string; createdAt: number; expiresAt: number | null; filledAt: number | null;
  filledQuantity: string | null; fillPrice: string | null; fxRate: string | null; grossAmount: string | null; fee: string | null; total: string | null;
  realizedPnl: string | null; quoteTime: number | null; rejectReason: string | null;
};
export type OrderHistory = { orders: Order[]; snapshots: { t: number; total: string; cash: string }[] };

export const getConfig = () => api<ServerConfig>('GET', '/api/config');
