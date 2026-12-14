// Echte Kurse ohne Konto (Lokal-Modus). Die App fragt nur die feste Startliste beim Server ab
// (/api/public/...). Gehandelt wird mit Spielgeld, und das Depot liegt auf dem Gerät.
// Ohne Verbindung zeigt die App die zuletzt gespeicherten Kurse mit Datum.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import type { Candle, QuoteResult } from './api';

export type Starter = {
  key: string;
  name: string;
  kind: 'stock' | 'etf' | 'crypto';
  icon: string; // Ionicons
  about: string; // Was die Firma oder der Fonds macht, ein bis zwei Sätze
  lesson: string; // passende Lektion (id aus Lessons.ts)
  link: string; // warum die Lektion passt
};

// Dieselben Schlüssel stehen auf dem Server in server/src/market/starter.ts.
export const STARTERS: Starter[] = [
  { key: 'AAPL:NASDAQ', name: 'Apple', kind: 'stock', icon: 'phone-portrait', lesson: 'rueckkauf', about: 'Apple baut iPhones, Macs und verdient an Diensten wie dem App Store.', link: 'Apple kauft regelmäßig eigene Aktien zurück. Wie das wirkt, lernst du hier.' },
  { key: 'SONY:NYSE', name: 'Sony', kind: 'stock', icon: 'game-controller', lesson: 'aktie', about: 'Sony aus Japan macht die PlayStation, Kameras, Musik und Filme.', link: 'Mit einer Aktie gehört dir ein winziges Stück der Firma, so wie bei Nintendo in der Lektion.' },
  { key: 'NKE:NYSE', name: 'Nike', kind: 'stock', icon: 'football', lesson: 'risiko', about: 'Nike verkauft Sportschuhe und Sportkleidung auf der ganzen Welt.', link: 'Hat eine einzelne Firma Pech, spürst du das voll. Das ist Firmen-Risiko.' },
  { key: 'SPOT:NYSE', name: 'Spotify', kind: 'stock', icon: 'musical-notes', lesson: 'wege', about: 'Spotify ist ein Musik- und Podcast-Dienst aus Schweden.', link: 'Spotify zahlt keine Dividende und steckt das Geld ins Wachstum.' },
  { key: 'KO:NYSE', name: 'Coca-Cola', kind: 'stock', icon: 'wine', lesson: 'wege', about: 'Coca-Cola verkauft Getränke in fast jedem Land der Welt.', link: 'Coca-Cola zahlt seit Jahrzehnten eine Dividende. Das ist der andere Weg zum Erfolg.' },
  { key: 'MCD:NYSE', name: "McDonald's", kind: 'stock', icon: 'fast-food', lesson: 'wechselkurs', about: "McDonald's betreibt Schnellrestaurants, die meisten davon über Franchise-Partner.", link: 'Die Aktie kostet Dollar. Was sie in Euro wert ist, hängt auch vom Wechselkurs ab.' },
  { key: 'DIS:NYSE', name: 'Disney', kind: 'stock', icon: 'film', lesson: 'schlagzeile', about: 'Disney macht Filme und Serien, betreibt Freizeitparks und den Dienst Disney+.', link: 'Ein Kinostart macht Schlagzeilen. Ob er den Kurs lange bewegt, ist eine andere Frage.' },
  { key: 'NFLX:NASDAQ', name: 'Netflix', kind: 'stock', icon: 'tv', lesson: 'kennzahlen', about: 'Netflix ist ein Streaming-Dienst für Filme und Serien.', link: 'Umsatz und Gewinn stehen im Quartalsbericht. Hier lernst du, sie zu lesen.' },
  { key: 'NVDA:NASDAQ', name: 'NVIDIA', kind: 'stock', icon: 'hardware-chip', lesson: 'chart', about: 'NVIDIA baut Grafikchips für Spiele und Rechenzentren.', link: 'Der Kurs schwankt stark. Am Chart siehst du, wie viel.' },
  { key: 'TSLA:NASDAQ', name: 'Tesla', kind: 'stock', icon: 'car-sport', lesson: 'fomo', about: 'Tesla baut Elektroautos und Batteriespeicher.', link: 'Über Tesla wird viel geredet. Die Angst, etwas zu verpassen, kann teuer werden.' },
  { key: 'GOOGL:NASDAQ', name: 'Alphabet (A)', kind: 'stock', icon: 'search', lesson: 'aktienarten', about: 'Alphabet ist die Firma hinter Google, YouTube und Android.', link: 'Alphabet hat mehrere Aktien-Gattungen. Die A-Aktie hat ein Stimmrecht.' },
  { key: 'SAP:NYSE', name: 'SAP', kind: 'stock', icon: 'business', lesson: 'waehrungsrisiko', about: 'SAP aus Deutschland macht Software für Firmen. Hier wird sie in New York in Dollar gehandelt.', link: 'Eine deutsche Firma, aber in Dollar gehandelt. Das bringt Währungsrisiko.' },
  { key: 'VOO:NYSE ARCA', name: 'S&P 500 ETF', kind: 'etf', icon: 'layers', lesson: 'index', about: 'Ein ETF von Vanguard, der dem S&P 500 folgt: 500 große US-Firmen in einem Kauf.', link: 'Der S&P 500 ist ein Index. Was ein Index misst, lernst du hier.' },
  { key: 'URTH:NYSE ARCA', name: 'MSCI World ETF', kind: 'etf', icon: 'globe', lesson: 'etf', about: 'Ein ETF von iShares, der dem MSCI World folgt: große Firmen aus vielen Industrieländern.', link: 'Ein ETF streut dein Geld auf viele Firmen auf einmal.' },
  { key: 'BTC:CRYPTO', name: 'Bitcoin', kind: 'crypto', icon: 'logo-bitcoin', lesson: 'kryptorisiko', about: 'Bitcoin ist eine Kryptowährung. Es gibt keine Firma, keinen Gewinn und keine Dividende dahinter.', link: 'Krypto schwankt sehr stark. Was das für dich heißt, lernst du hier.' },
];
export const starter = (key: string) => STARTERS.find((s) => s.key === key);

// Echte Kurse sind frei, sobald diese Lektion geschafft ist.
export const UNLOCK_LESSON = 'chart';

// ---------- Kurse laden ----------
function baseUrl() {
  const env = process.env.EXPO_PUBLIC_QUOTES_URL;
  if (env) return env.replace(/\/$/, '');
  if (Platform.OS === 'web' && typeof location !== 'undefined' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return location.origin;
  return 'https://divito.vercel.app';
}

async function getJson(path: string): Promise<any> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetch(baseUrl() + path, { signal: ctrl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export type Quotes = { quotes: Record<string, QuoteResult>; usdToEur: number | null; logos?: Record<string, string | null>; savedAt: number };
// Nur Logo-Adressen des eigenen Servers: geprüfte Datenbank-Logos oder geprüfte Ersatz-Logos der Startliste
export const logoUrl = (path: string | null | undefined) => (path && (path.startsWith('/api/logo/') || path.startsWith('/api/public/logo/')) ? baseUrl() + path : null);
export type Loaded<T> = { data: T | null; source: 'live' | 'saved' | 'none' };
const QKEY = 'divito:kurse:v1';

async function readSaved<T>(key: string): Promise<T | null> {
  try { const j = await AsyncStorage.getItem(key); return j ? (JSON.parse(j) as T) : null; } catch { return null; }
}
const save = (key: string, v: unknown) => { AsyncStorage.setItem(key, JSON.stringify(v)).catch(() => {}); };

export async function loadQuotes(): Promise<Loaded<Quotes>> {
  const old = await readSaved<Quotes>(QKEY);
  try {
    const j = await getJson('/api/public/quotes');
    const quotes: Record<string, QuoteResult> = {};
    for (const s of STARTERS) {
      const q: QuoteResult | undefined = j?.quotes?.[s.key];
      // Fehlt ein einzelner Kurs, bleibt der alte gespeicherte stehen
      quotes[s.key] = q && q.ok ? q : old?.quotes?.[s.key]?.ok ? old.quotes[s.key] : q ?? { ok: false, code: 'missing', message: 'Kein Kurs' };
    }
    const rate = Number(j?.usdToEur);
    const logos = j?.logos && typeof j.logos === 'object' ? (j.logos as Record<string, string | null>) : old?.logos;
    const data: Quotes = { quotes, usdToEur: rate > 0 ? rate : old?.usdToEur ?? null, logos, savedAt: Date.now() };
    save(QKEY, data);
    return { data, source: 'live' };
  } catch {
    return { data: old, source: old ? 'saved' : 'none' };
  }
}

export type Range = '1M' | '6M' | '1Y';
export type Hist = { candles: Candle[]; currency: string; savedAt: number };
export async function loadHistory(key: string, range: Range): Promise<Loaded<Hist>> {
  const sk = 'divito:chart:v1:' + key + ':' + range;
  try {
    const j = await getJson('/api/public/history/' + encodeURIComponent(key) + '?range=' + range);
    if (!Array.isArray(j?.candles) || !j.candles.length) throw new Error('leer');
    const data: Hist = { candles: j.candles, currency: j.currency || 'USD', savedAt: Date.now() };
    save(sk, data);
    return { data, source: 'live' };
  } catch {
    const old = await readSaved<Hist>(sk);
    return { data: old, source: old ? 'saved' : 'none' };
  }
}

// Der Verlauf endet genau beim angezeigten Kurs. Kurs und Verlauf kommen getrennt und werden
// unterschiedlich lange zwischengespeichert. Ist der Kurs neuer als die letzte Tageskerze, kommt
// er als letzter Punkt dazu. Gehört er zum selben Tag, ersetzt er dessen Schlusskurs. Kerzen nach
// dem Kurs-Zeitpunkt fallen weg, damit Chart und Anzeige denselben Stand zeigen.
const DAY_MS = 24 * 3600_000;
export function anchorToQuote(hist: Hist, q: QuoteResult | undefined): Candle[] {
  const list = hist.candles;
  if (!q || !q.ok || !list.length) return list;
  const price = Number(q.quote.price);
  const at = Number(q.quote.asOf);
  if (!(price > 0) || !(at > 0) || (q.quote.currency || 'USD') !== (hist.currency || 'USD')) return list;
  const out = list.filter((c) => c.t <= at);
  if (!out.length) return list;
  const last = out[out.length - 1];
  const px = q.quote.price;
  if (at - last.t < DAY_MS) {
    out[out.length - 1] = { ...last, c: px, h: String(Math.max(Number(last.h), price)), l: String(Math.min(Number(last.l), price)) };
  } else {
    // Neuer Tag: als Tagespunkt einordnen wie die übrigen Kerzen
    const t = Math.max(at - (at % DAY_MS), last.t + 1);
    out.push({ t, o: last.c, h: String(Math.max(Number(last.c), price)), l: String(Math.min(Number(last.c), price)), c: px, v: null });
  }
  return out;
}

// Kurs in Euro. Nur Dollar und Euro kommen in der Startliste vor.
export function priceEur(q: QuoteResult | undefined, usdToEur: number | null): number | null {
  if (!q || !q.ok) return null;
  const p = Number(q.quote.price);
  if (!(p > 0)) return null;
  if (q.quote.currency === 'EUR') return p;
  if (q.quote.currency === 'USD' && usdToEur) return p * usdToEur;
  return null;
}

// Handeln nur mit einem Kurs, der höchstens einen Tag alt abgerufen wurde.
export const TRADE_MAX_AGE_MS = 24 * 3600_000;

// ---------- Spielgeld-Depot auf dem Gerät ----------
export const START_CASH = 10_000;
export const MIN_ORDER = 1;
export type RealPos = { sh: number; cost: number }; // Stückzahl und bezahlte Euro
export type RealTx = { ts: number; side: 'buy' | 'sell'; key: string; eur: number; sh: number; px: number };
export type RealDepot = { cash: number; pos: Record<string, RealPos>; tx: RealTx[] };
const DKEY = 'divito:echtdepot:v1';
export const emptyDepot = (): RealDepot => ({ cash: START_CASH, pos: {}, tx: [] });

export async function loadDepot(): Promise<RealDepot> {
  const d = await readSaved<RealDepot>(DKEY);
  return d && typeof d.cash === 'number' && d.pos && Array.isArray(d.tx) ? d : emptyDepot();
}
export const saveDepot = (d: RealDepot) => save(DKEY, d);

const round = (x: number, n: number) => Math.round(x * 10 ** n) / 10 ** n;
export type TradeRes = { ok: true; d: RealDepot } | { ok: false; err: string };

export function buy(d: RealDepot, key: string, eur: number, px: number): TradeRes {
  if (!(px > 0)) return { ok: false, err: 'Gerade gibt es keinen aktuellen Kurs.' };
  if (!(eur >= MIN_ORDER)) return { ok: false, err: 'Mindestens 1 €.' };
  if (eur > d.cash + 0.001) return { ok: false, err: 'So viel Spielgeld hast du nicht frei.' };
  const sh = round(eur / px, 6);
  const p = d.pos[key] ?? { sh: 0, cost: 0 };
  const tx: RealTx = { ts: Date.now(), side: 'buy', key, eur: round(eur, 2), sh, px };
  return { ok: true, d: { cash: round(d.cash - eur, 2), pos: { ...d.pos, [key]: { sh: round(p.sh + sh, 6), cost: round(p.cost + eur, 2) } }, tx: [...d.tx, tx].slice(-200) } };
}

export function sell(d: RealDepot, key: string, eur: number | 'all', px: number): TradeRes {
  const p = d.pos[key];
  if (!p || p.sh <= 0) return { ok: false, err: 'Davon hast du nichts im Depot.' };
  if (!(px > 0)) return { ok: false, err: 'Gerade gibt es keinen aktuellen Kurs.' };
  const worth = p.sh * px;
  const all = eur === 'all' || eur >= worth - 0.01;
  const amount = all ? worth : (eur as number);
  if (!(amount >= MIN_ORDER) && !all) return { ok: false, err: 'Mindestens 1 €.' };
  const sh = all ? p.sh : round(amount / px, 6);
  const pos = { ...d.pos };
  if (all) delete pos[key];
  else pos[key] = { sh: round(p.sh - sh, 6), cost: round(p.cost * (1 - sh / p.sh), 2) };
  const tx: RealTx = { ts: Date.now(), side: 'sell', key, eur: round(amount, 2), sh, px };
  return { ok: true, d: { cash: round(d.cash + amount, 2), pos, tx: [...d.tx, tx].slice(-200) } };
}

export function depotValue(d: RealDepot, px: (key: string) => number | null) {
  let invested = 0, cost = 0;
  for (const [k, p] of Object.entries(d.pos)) {
    const v = px(k);
    invested += v === null ? p.cost : p.sh * v; // ohne Kurs: mit dem Kaufwert rechnen
    cost += p.cost;
  }
  return { invested, cost, total: d.cash + invested, gain: invested - cost };
}
