// Lernhilfen für echte Kurse. Nur Rechnen und Texte, die Anzeige steht in components/MarketLearn.tsx und RealMarkets.tsx.
// Grundregel: Die App sagt, was passiert ist und ob das viel oder wenig ist. Den Grund für eine Bewegung kennt sie nicht,
// und das sagt sie auch. Keine Empfehlungen, keine Vorhersagen.
import type { TradeStats } from './achievements';
import type { Candle, QuoteResult } from './api';
import type { RealDepot } from './realMarket';
import { money, num, pct } from './format';
import { BITCOIN, STARTERS, WORLD, starter, type Starter } from './starters';

const DAY = 24 * 3600_000;
const WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const two = (x: number) => String(x).padStart(2, '0');
const p2 = (x: number) => pct(Math.abs(x), { fromPercent: true, sign: false }); // 0,34 %
const signed = (x: number) => pct(x, { fromPercent: true }); // +0,34 %
const p1 = (x: number) => num(x, 1) + ' %'; // 1,1 %
const p0 = (x: number) => Math.round(Math.abs(x)) + ' %';

type OkQuote = Extract<QuoteResult, { ok: true }>;
const changeOf = (r: QuoteResult | undefined): number | null => {
  if (!r || !r.ok || r.quote.changePercent === null || r.quote.changePercent === undefined) return null;
  const v = Number(r.quote.changePercent);
  return Number.isFinite(v) ? v : null;
};
// Der Börsentag, zu dem ein Kurs gehört. In UTC gelesen: New York schließt um 20 oder 21 Uhr UTC, Bitcoin-Tage enden um Mitternacht UTC.
const tradeDay = (ms: number) => { const a = new Date(ms); return Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate()); };

// „Heute“, „Gestern“, „Am Freitag“ oder „Am 03.12.“
export function dayWord(asOf: number, now = Date.now()): string {
  const n = new Date(now), a = new Date(asOf);
  const diff = Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - tradeDay(asOf)) / DAY);
  if (diff <= 0) return 'Heute';
  if (diff === 1) return 'Gestern';
  if (diff < 7) return 'Am ' + WD[a.getUTCDay()];
  return 'Am ' + two(a.getUTCDate()) + '.' + two(a.getUTCMonth() + 1) + '.';
}

// ---------- Wie viel ist viel? ----------
// Durchschnittlicher Schritt pro Tag in Prozent (ohne Vorzeichen) über die letzten n Tage, ohne den letzten Tag selbst
export function typicalMove(candles: Candle[], n = 20): number | null {
  const c = candles.map((k) => Number(k.c)).filter((v) => v > 0);
  const moves: number[] = [];
  for (let i = 1; i < c.length - 1; i++) moves.push(Math.abs(c[i] / c[i - 1] - 1) * 100);
  const last = moves.slice(-n);
  if (last.length < 5) return null; // zu wenig Tage für einen Durchschnitt
  return last.reduce((a, b) => a + b, 0) / last.length;
}

export type DaySize = 0 | 1 | 2 | 3; // wenig, normal, viel, sehr viel
export const SIZE_LABEL = ['wenig', 'normal', 'viel', 'sehr viel'];
export function daySize(change: number, typical: number | null): DaySize | null {
  if (typical === null || !(typical > 0)) return null;
  const r = Math.abs(change) / typical;
  return r < 0.5 ? 0 : r < 1.5 ? 1 : r < 3 ? 2 : 3;
}

const short = (x: Starter) => x.name.replace(' (A)', '');
const TITLE = ['Ein ruhiger Tag', 'Ein ganz normaler Tag', 'Mehr Bewegung als sonst', 'Viel mehr Bewegung als sonst'];

// „Was bedeutet das?“ auf der Seite eines Werts. what = was passiert ist und ob das viel ist,
// why = bewegt sich nur diese Firma oder der ganze Markt?
export type DayNote = { title: string; what: string; why: string; size: DaySize | null };
export function explainDay(x: Starter, r: QuoteResult | undefined, typical: number | null, world?: QuoteResult, now = Date.now()): DayNote | null {
  const ch = changeOf(r);
  if (ch === null) return null;
  const q = (r as OkQuote).quote, open = q.isMarketOpen === true, when = dayWord(q.asOf, now);
  const size = daySize(ch, typical);
  const flat = Math.abs(ch) < 0.1;
  let what = flat
    ? when + (open ? ' bewegt sich ' : ' hat sich ') + (x.kind === 'etf' ? 'der ' : '') + short(x) + (open ? ' bisher fast gar nicht.' : ' fast gar nicht bewegt.')
    : when + (open ? ' geht es für ' : ' ging es für ') + (x.kind === 'etf' ? 'den ' : '') + short(x) + (open ? ' bisher' : '') + ' um ' + p2(ch) + ' nach ' + (ch > 0 ? 'oben' : 'unten') + '.';
  if (size !== null) what += ' Zuletzt waren es im Schnitt etwa ' + p1(typical!) + ' am Tag, mal rauf, mal runter.';

  let why = 'Den Grund verrät der Kurs nicht.';
  if (x.kind === 'etf') why = 'Im ETF stecken viele Firmen. Die Zahl zeigt, wie es ihnen zusammen ' + (open ? 'geht.' : 'ging.');
  else if (x.kind === 'crypto') why = 'Hinter ' + short(x) + ' steht keine Firma. Der Kurs hängt nur daran, was andere gerade dafür zahlen.';
  else if (size === 0 || flat) why = 'Für so einen kleinen Schritt braucht es keinen besonderen Grund.';
  else if (size === 1) why = 'So viel Auf und Ab gehört bei ' + short(x) + ' dazu.';
  else if (size !== null) {
    const m = changeOf(world);
    if (m !== null && tradeDay((world as OkQuote).quote.asOf) === tradeDay(q.asOf)) {
      const same = Math.sign(m) === Math.sign(ch) && Math.abs(m) >= 0.3;
      if (same && Math.abs(ch - m) <= Math.max(typical ?? 0, Math.abs(m))) {
        why = 'Auch der Welt-ETF mit über tausend Firmen ' + (open ? 'geht' : 'ging') + ' in diese Richtung (' + signed(m) + '). Dann bewegt sich meist der ganze Markt.';
      } else {
        why = 'Der Welt-ETF mit über tausend Firmen ' + (open ? 'steht' : 'stand') + ' bei ' + signed(m) + '. ' + (same ? short(x) + ' hat sich viel stärker bewegt.' : short(x) + (open ? ' läuft' : ' lief') + ' also anders als der Rest.') + ' Der Grund liegt dann meist bei der Firma selbst.';
      }
    }
  }
  return { title: size === null ? 'Was ist passiert?' : TITLE[size], what, why, size };
}

// ---------- Der ganze Markt auf einen Blick ----------
export type Mood = { when: string; title: string; text: string; up: number; down: number; total: number; open: boolean };
export function marketMood(quotes: Record<string, QuoteResult>, now = Date.now()): Mood | null {
  const all = STARTERS.filter((x) => x.kind === 'stock').map((x) => quotes[x.key]).filter((r): r is OkQuote => changeOf(r) !== null);
  if (all.length < 4) return null;
  const day = Math.max(...all.map((r) => tradeDay(r.quote.asOf)));
  const list = all.filter((r) => tradeDay(r.quote.asOf) === day); // nur Kurse vom selben Börsentag vergleichen
  const total = list.length;
  const up = list.filter((r) => changeOf(r)! > 0.05).length, down = list.filter((r) => changeOf(r)! < -0.05).length;
  const open = list.some((r) => r.quote.isMarketOpen === true);
  const w = quotes[WORLD], m = changeOf(w), world = m !== null && tradeDay((w as OkQuote).quote.asOf) === day ? m : null;
  const rises = (k: number) => (open ? (k === 1 ? 'steigt' : 'steigen') : k === 1 ? 'stieg' : 'stiegen');
  const falls = (k: number) => (open ? (k === 1 ? 'fällt' : 'fallen') : k === 1 ? 'fiel' : 'fielen');
  const most = up / total >= 0.7 ? 1 : down / total >= 0.7 ? -1 : 0; // geht es für die meisten in dieselbe Richtung?
  const agree = most !== 0 && world !== null && Math.sign(world) === most && Math.abs(world) > 0.1; // und auch für den Welt-ETF?

  const strong = most === 0 && world !== null && Math.abs(world) >= 1 ? Math.sign(world) : 0; // Firmen gemischt, aber der Welt-ETF macht einen großen Schritt

  const title = most > 0 ? 'Die meisten im Plus' : most < 0 ? 'Die meisten im Minus'
    : strong ? 'Der Markt ' + (strong > 0 ? (open ? 'steigt' : 'stieg') : open ? 'fällt' : 'fiel') + ' deutlich'
    : up || down ? 'Mal rauf, mal runter' : 'Fast keine Bewegung';
  const count = !up && !down ? 'Es hat sich kaum etwas bewegt.'
    : up === total ? 'Alle ' + total + ' Firmen ' + rises(up) + '.'
    : down === total ? 'Alle ' + total + ' Firmen ' + falls(down) + '.'
    : !down ? up + ' von ' + total + ' Firmen ' + rises(up) + '.'
    : !up ? down + ' von ' + total + ' Firmen ' + falls(down) + '.'
    : up + ' von ' + total + ' Firmen ' + rises(up) + ', ' + down + ' ' + falls(down) + '.';
  const etf = world === null ? '' : ' Der Welt-ETF mit über tausend Firmen ' + (open ? 'steht' : 'stand') + ' bei ' + signed(world) + '.';
  const lesson = agree ? ' Dann bewegt sich der ganze Markt, nicht nur eine Firma.'
    : most !== 0 ? (world === null ? '' : ' Diese ' + total + ' Firmen sind eben nicht der ganze Markt.')
    : strong ? ' Der ganze Markt ' + (open ? 'geht' : 'ging') + ' also nach ' + (strong > 0 ? 'oben' : 'unten') + ', aber nicht jede Firma ' + (open ? 'macht' : 'machte') + ' mit.'
    : up || down ? ' An so einem Tag hat meist jede Firma ihre eigenen Gründe.' : '';
  return { when: dayWord(Math.max(...list.map((r) => r.quote.asOf)), now), title, text: count + etf + lesson, up, down, total, open };
}

// Warum bewegt sich gerade nichts? null = unbekannt (zum Beispiel ohne Verbindung)
export function openHint(quotes: Record<string, QuoteResult>): { open: boolean; text: string } | null {
  const list = STARTERS.filter((x) => x.kind !== 'crypto').map((x) => quotes[x.key]).filter((r): r is OkQuote => !!r && r.ok);
  if (list.some((r) => r.quote.isMarketOpen === true)) return { open: true, text: 'Die Börse in New York ist gerade offen. Lade in ein paar Minuten neu, dann siehst du, was sich bewegt hat.' };
  if (list.length && list.every((r) => r.quote.isMarketOpen === false)) return { open: false, text: 'Die Börse in New York hat gerade zu, darum stehen die Kurse still. Offen ist sie werktags meist von 15:30 bis 22:00 Uhr deutscher Zeit.' };
  return null;
}

// ---------- Den Chart in einem Satz ----------
export type Range = '1M' | '6M' | '1Y';
const DAYS: Record<Range, number> = { '1M': 31, '6M': 183, '1Y': 366 };
// Die App lädt immer das ganze Jahr und schneidet die kürzeren Zeiträume hier heraus
export function cut(candles: Candle[], range: Range): Candle[] {
  if (!candles.length) return candles;
  const from = candles[candles.length - 1].t - DAYS[range] * DAY;
  return candles.filter((k) => k.t >= from);
}
export type RangeStats = { change: number; drop: number };
export function rangeStats(candles: Candle[]): RangeStats | null {
  const c = candles.map((k) => Number(k.c)).filter((v) => v > 0);
  if (c.length < 2) return null;
  let top = c[0], drop = 0;
  for (const v of c) { top = Math.max(top, v); drop = Math.min(drop, v / top - 1); }
  return { change: (c[c.length - 1] / c[0] - 1) * 100, drop: drop * 100 };
}
const SPAN: Record<Range, string> = { '1M': 'einem Monat', '6M': 'einem halben Jahr', '1Y': 'einem Jahr' };
export function rangeText(candles: Candle[], range: Range, currency = 'USD'): string | null {
  const s = rangeStats(candles);
  if (!s) return null;
  const cur = currency === 'USD' ? 'Dollar' : currency === 'EUR' ? 'Euro' : currency;
  const t = 'Aus 100 ' + cur + ' wären in ' + SPAN[range] + ' ' + Math.round(100 + s.change) + ' ' + cur + ' geworden.';
  // Ging es nur bergab, ist der größte Rückgang dasselbe wie das Ergebnis: Dann würde der Satz nichts Neues sagen.
  const d = s.drop <= -2 && Math.round(-s.drop) > Math.round(-s.change) ? ' Vom höchsten Punkt aus ging es zwischendurch ' + (s.change < 0 ? 'sogar ' : 'auch mal ') + p0(s.drop) + ' runter.' : '';
  return t + d + ' Wie es weitergeht, zeigt der Chart nicht.';
}

// ---------- Kerzen ----------
// Bei langen Zeiträumen wären Tageskerzen nur noch Striche. Darum steht dort eine Kerze für eine ganze Woche.
export function toWeeks(candles: Candle[]): Candle[] {
  const out: Candle[] = [];
  let week = -1;
  for (const k of candles) {
    const w = Math.floor((tradeDay(k.t) / DAY + 3) / 7); // Wochen beginnen am Montag (der 1.1.1970 war ein Donnerstag)
    const last = out[out.length - 1];
    if (last && w === week) {
      last.c = k.c;
      last.t = k.t; // der Schlusskurs gehört zum letzten Tag der Woche
      if (Number(k.h) > Number(last.h)) last.h = k.h;
      if (Number(k.l) < Number(last.l)) last.l = k.l;
    } else { out.push({ ...k }); week = w; }
  }
  return out;
}
export function candleText(candles: Candle[], weekly: boolean): string {
  const up = candles.filter((k) => Number(k.c) >= Number(k.o)).length, down = candles.length - up;
  const one = weekly ? 'Woche' : 'Tag', many = weekly ? 'Wochen' : 'Tage';
  const n = (k: number) => k + ' ' + (k === 1 ? one : many);
  return 'Jede Kerze ist ' + (weekly ? 'eine Woche' : 'ein Tag') + '. Grün: Der Kurs ist gestiegen (' + n(up) + '). Rot: Er ist gefallen (' + n(down) + '). Die dünnen Striche zeigen, wie hoch und wie tief es zwischendurch ging.';
}

// ---------- Das Übungsdepot einordnen ----------
export function depotTip(d: RealDepot, px: (key: string) => number | null): string | null {
  const list = Object.entries(d.pos).map(([key, p]) => ({ x: starter(key), v: p.sh * (px(key) ?? p.cost / (p.sh || 1)) })).filter((e): e is { x: Starter; v: number } => !!e.x).sort((a, b) => b.v - a.v);
  if (!list.length) return null;
  const sum = list.reduce((t, e) => t + e.v, 0), top = list[0].x, share = sum > 0 ? list[0].v / sum : 1;
  const stocks = list.filter((e) => e.x.kind === 'stock');
  if (list.length === 1) {
    if (top.kind === 'etf') return 'Dein Spielgeld steckt in einem ETF, also in vielen Firmen auf einmal. Fällt der ganze Markt, fällt er aber mit.';
    if (top.kind === 'crypto') return 'Alles, was du angelegt hast, steckt in ' + top.name + '. Krypto schwankt meist viel stärker als Aktien.';
    return 'Alles, was du angelegt hast, steckt in einer Firma. Hat ' + short(top) + ' Pech, trifft es dein ganzes angelegtes Spielgeld.';
  }
  if (share > 0.6 && top.kind !== 'etf') return 'Das meiste steckt in ' + short(top) + '. Fällt dieser eine Kurs, spürst du das deutlich.';
  if (stocks.length >= 2 && stocks.length === list.length && new Set(stocks.map((e) => e.x.tag)).size === 1) {
    return stocks.length === 2 ? 'Deine beiden Firmen gehören zur selben Branche: ' + top.tag + '. Läuft es dort schlecht, trifft es beide.'
      : 'Deine ' + stocks.length + ' Firmen gehören alle zur selben Branche: ' + top.tag + '. Läuft es dort schlecht, trifft es alle zusammen.';
  }
  return 'Dein Spielgeld ist auf ' + (list.length === 2 ? 'zwei' : list.length) + ' Werte verteilt. Läuft einer davon schlecht, trifft es nur einen Teil.';
}

const UNIT = { stock: ['Aktie', 'Aktien'], etf: ['Anteil', 'Anteile'], crypto: ['Bitcoin', 'Bitcoin'] };
// „0,16 Aktien“
export function pieces(x: Starter, sh: number): string {
  const t = num(sh, sh < 0.01 ? 6 : sh < 10 ? 2 : 1);
  return t + ' ' + UNIT[x.kind][t === '1' ? 0 : 1];
}
export function buyNote(x: Starter, eur: number, sh: number, open: boolean | null): { title: string; text: string } {
  const have = 'Das sind etwa ' + pieces(x, sh) + (x.kind === 'etf' ? ', also ein bisschen von jeder Firma im Paket.' : '.');
  return {
    title: 'Gekauft: ' + short(x) + ' für ' + money(eur),
    text: have + ' Ab jetzt geht dein Spielgeld mit dem Kurs mit, rauf und runter.' + (open === false ? ' In echt hätte dein Kauf gewartet, bis die Börse wieder öffnet.' : ''),
  };
}
export function sellNote(x: Starter, cost: number, got: number): { title: string; text: string } {
  const g = Math.round((got - cost) * 100) / 100;
  const t = Math.abs(g) < 0.01 ? 'Du hast genauso viel zurückbekommen, wie du bezahlt hast.'
    : 'Bezahlt hattest du ' + money(cost) + '. Das ' + (g > 0 ? 'Plus' : 'Minus') + ' von ' + money(Math.abs(g)) + ' ist jetzt endgültig, weil du verkauft hast.';
  return { title: 'Verkauft: ' + short(x) + ' für ' + money(got), text: t };
}

// ---------- Kleine Aufgaben ----------
// Immer nur eine auf einmal. Sie führen vom Schauen übers Vergleichen zum Üben. Münzen gibt es dafür nicht, die gibt es nur fürs Lernen.
export type TaskId = 'open' | 'year' | 'compare' | 'buy' | 'spread' | 'later';
export const TASKS: { id: TaskId; icon: string; t: string; x: string }[] = [
  { id: 'open', icon: 'search', t: 'Öffne eine Firma, die du kennst', x: 'Dort steht, ob der letzte Tag ruhig oder wild war.' },
  { id: 'year', icon: 'calendar', t: 'Schau dir ein ganzes Jahr an', x: 'Öffne eine Firma, tippe auf „1 Jahr“ und such den höchsten und den tiefsten Punkt.' },
  { id: 'compare', icon: 'swap-horizontal', t: 'Vergleiche Bitcoin mit dem MSCI World ETF', x: 'Öffne beide. Wer macht an einem normalen Tag die größeren Schritte?' },
  { id: 'buy', icon: 'cart', t: 'Kauf etwas für 50 € Spielgeld', x: 'Nimm etwas, das du jemandem erklären könntest.' },
  { id: 'spread', icon: 'pie-chart', t: 'Verteile dein Spielgeld auf 3 Werte', x: 'Am besten Firmen, die ganz verschiedene Sachen machen.' },
  { id: 'later', icon: 'time', t: 'Schau an einem anderen Tag wieder rein', x: 'Hat sich nur eine Firma bewegt oder fast alles?' },
];
// Was sich die App dazu merkt (AsyncStorage, siehe lib/realMarket.ts)
export type LearnState = { intro: boolean; seen: string[]; year: boolean; done: TaskId[]; hidden: boolean };
export const emptyLearn = (): LearnState => ({ intro: false, seen: [], year: false, done: [], hidden: false });

const localDay = (ms: number) => { const d = new Date(ms); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
// Zahlen für die Abzeichen (lib/achievements.ts)
export function marketStats(d: Pick<RealDepot, 'pos' | 'tx'>, done: string[]): TradeStats {
  const buys = d.tx.filter((t) => t.side === 'buy');
  return {
    buys: buys.length, sells: d.tx.length - buys.length, holdings: Object.keys(d.pos).length, limitFilled: 0, watchlist: 0, profitableSells: 0,
    hasEtf: buys.some((t) => starter(t.key)?.kind === 'etf'), tasks: done.length,
  };
}

// Geschaffte Aufgaben. Was einmal geschafft ist, bleibt geschafft, auch wenn man später alles verkauft.
export function tasksDone(l: LearnState, d: RealDepot, now = Date.now()): TaskId[] {
  const first = d.tx.find((t) => t.side === 'buy');
  const is: Record<TaskId, boolean> = {
    open: l.seen.length > 0,
    year: l.year,
    compare: l.seen.includes(BITCOIN) && l.seen.includes(WORLD),
    buy: !!first,
    spread: Object.keys(d.pos).length >= 3,
    later: !!first && localDay(first.ts) < localDay(now),
  };
  return TASKS.filter((t) => is[t.id] || l.done.includes(t.id)).map((t) => t.id);
}
