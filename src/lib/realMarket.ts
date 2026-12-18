// Echte Kurse ohne Konto (Lokal-Modus). Die App fragt nur die feste Startliste beim Server ab
// (/api/public/...). Gehandelt wird mit Spielgeld, und das Depot liegt auf dem Gerät.
// Ohne Verbindung zeigt die App die zuletzt gespeicherten Kurse mit Datum.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import type { Candle, QuoteResult } from './api';
import { STARTERS } from './starters';
import { emptyLearn, type LearnState } from './marketLearn';
import { CHAPTERS, type Chapter } from './chapters';

export * from './starters'; // die 15 Werte mit ihren Texten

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
const save = (key: string, v: unknown) => AsyncStorage.setItem(key, JSON.stringify(v)).catch(() => {});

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

// Immer das ganze Jahr in Tageskerzen. Kürzere Zeiträume schneidet die App selbst heraus (cut in lib/marketLearn.ts):
// Der Datenanbieter erlaubt nur wenige Abrufe pro Minute, und so klappt das Umschalten sofort und auch ohne Verbindung.
export type Hist = { candles: Candle[]; currency: string; savedAt: number };
const HIST_FRESH_MS = 15 * 60_000; // so lange gilt ein geladener Verlauf als frisch (der letzte Punkt kommt ohnehin vom Kurs)
export async function loadHistory(key: string): Promise<Loaded<Hist>> {
  const sk = 'divito:chart:v1:' + key + ':1Y';
  const old = await readSaved<Hist>(sk);
  if (old?.candles?.length && Date.now() - old.savedAt < HIST_FRESH_MS) return { data: old, source: 'live' };
  try {
    const j = await getJson('/api/public/history/' + encodeURIComponent(key) + '?range=1Y');
    if (!Array.isArray(j?.candles) || !j.candles.length) throw new Error('leer');
    const data: Hist = { candles: j.candles, currency: j.currency || 'USD', savedAt: Date.now() };
    save(sk, data);
    return { data, source: 'live' };
  } catch {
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
// Spielgeld gibt es fürs Lernen, nicht auf einmal: 250 € Startgeld zum Reinschnuppern, dazu 250 € für jedes geschaffte Kapitel.
// got = so viel Spielgeld wurde schon gutgeschrieben. Kommt ein Kapitel dazu, wächst das freie Spielgeld um den Unterschied.
export const BUDGET_START = 250;
export const BUDGET_STEP = 250;
const OLD_START = 10_000; // früher gab es pauschal 10.000 € auf einmal
export const MIN_ORDER = 1;
export type RealPos = { sh: number; cost: number }; // Stückzahl und bezahlte Euro
export type RealTx = { ts: number; side: 'buy' | 'sell'; key: string; eur: number; sh: number; px: number };
export type RealDepot = { cash: number; pos: Record<string, RealPos>; tx: RealTx[]; got?: number };
const DKEY = 'divito:echtdepot:v1';
export const emptyDepot = (): RealDepot => ({ cash: 0, pos: {}, tx: [], got: 0 }); // das Startgeld kommt mit syncBudget

// Wie viel Spielgeld man sich schon erlernt hat. done = ist diese Lektion geschafft?
export function playBudget(done: (id: string) => boolean): { target: number; chapters: number; next: Chapter | null } {
  const full = CHAPTERS.filter((c) => c.lessons.length > 0 && c.lessons.every(done)).length;
  const next = CHAPTERS.find((c) => !c.lessons.every(done)) ?? null;
  return { target: BUDGET_START + full * BUDGET_STEP, chapters: full, next };
}

// Bringt das Depot auf das erlernte Spielgeld. kind sagt, was die App kurz zeigen soll:
// first = erstes Startgeld, more = neues Spielgeld für ein Kapitel, rule = altes 10.000-€-Depot auf die neue Regel umgestellt.
// Beim Umstellen bleiben alle Käufe, Verkäufe und Gewinne oder Verluste. Nur freies Spielgeld über dem erlernten Betrag fällt weg.
export type BudgetNews = { kind: 'first' | 'more' | 'rule'; added: number; total: number };
export function syncBudget(d: RealDepot, target: number): { d: RealDepot; news: BudgetNews | null } {
  if (typeof d.got !== 'number') {
    const spent = OLD_START - d.cash; // was schon in Aktien steckt, Gewinne und Verluste aus Verkäufen eingerechnet
    return { d: { ...d, cash: round(Math.max(0, target - spent), 2), got: target }, news: { kind: 'rule', added: 0, total: target } };
  }
  if (target <= d.got) return { d, news: null };
  const added = target - d.got;
  return { d: { ...d, cash: round(d.cash + added, 2), got: target }, news: { kind: d.got === 0 ? 'first' : 'more', added, total: target } };
}

export async function loadDepot(): Promise<RealDepot> {
  const d = await readSaved<RealDepot>(DKEY);
  return d && typeof d.cash === 'number' && d.pos && Array.isArray(d.tx) ? d : emptyDepot();
}
export const saveDepot = (d: RealDepot) => save(DKEY, d);

// Was sich die App zum Lernen merkt: Erklärung gelesen, welche Werte geöffnet, welche Aufgaben geschafft
const LKEY = 'divito:marktlernen:v1';
export async function loadLearn(): Promise<LearnState> {
  const l = await readSaved<Partial<LearnState>>(LKEY);
  const e = emptyLearn();
  return l && typeof l === 'object' ? { intro: !!l.intro, year: !!l.year, hidden: !!l.hidden, seen: Array.isArray(l.seen) ? l.seen : e.seen, done: Array.isArray(l.done) ? l.done : e.done } : e;
}
export const saveLearn = (l: LearnState) => save(LKEY, l);

const round = (x: number, n: number) => Math.round(x * 10 ** n) / 10 ** n;
export type TradeRes = { ok: true; d: RealDepot } | { ok: false; err: string };

export function buy(d: RealDepot, key: string, eur: number, px: number): TradeRes {
  if (!(px > 0)) return { ok: false, err: 'Gerade gibt es keinen aktuellen Kurs.' };
  if (!(eur >= MIN_ORDER)) return { ok: false, err: 'Mindestens 1 €.' };
  if (eur > d.cash + 0.001) return { ok: false, err: 'So viel Spielgeld hast du nicht frei.' };
  const sh = round(eur / px, 6);
  const p = d.pos[key] ?? { sh: 0, cost: 0 };
  const tx: RealTx = { ts: Date.now(), side: 'buy', key, eur: round(eur, 2), sh, px };
  return { ok: true, d: { ...d, cash: round(d.cash - eur, 2), pos: { ...d.pos, [key]: { sh: round(p.sh + sh, 6), cost: round(p.cost + eur, 2) } }, tx: [...d.tx, tx].slice(-200) } };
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
  return { ok: true, d: { ...d, cash: round(d.cash + amount, 2), pos, tx: [...d.tx, tx].slice(-200) } };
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
