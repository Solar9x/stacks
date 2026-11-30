// Erfolge und Abzeichen. Nur Rechnen, nichts Sichtbares.
// Neues Abzeichen = unten in ACH einen Block anhängen:
//   prog(c) gibt [aktuell, Ziel] zurück. Ist aktuell >= Ziel, wird das Abzeichen freigeschaltet.
//   icon = Ionicons-Symbol, coins = Belohnung beim Freischalten.
import { ACH_COINS } from './gameConfig';
import { WEEKS, invested, total } from './market';
import type { Depot } from './market';

// Kennzahlen aus dem echten Paper-Trading (kommen vom Server)
export type TradeStats = { buys: number; sells: number; holdings: number; limitFilled: number; watchlist: number; profitableSells: number; hasEtf: boolean };
// Alles, was die Abzeichen zum Prüfen brauchen
export type AchCtx = { P: any; d: Depot | null | undefined; xp: number; lessonTotal: number; t?: TradeStats | null };
export type Ach = { id: string; cat: string; n: string; d: string; icon: string; color: string; coins: number; prog: (c: AchCtx) => [number, number] };

export const ACH_CATS = [
  { id: 'streak', n: 'Streak' },
  { id: 'lernen', n: 'Lernen' },
  { id: 'boerse', n: 'Börse' },
  { id: 'depot', n: 'Szenarien' },
  { id: 'extras', n: 'Extras' },
];

const len = (x: any) => (Array.isArray(x) ? x.length : 0);
const flag = (b: boolean): [number, number] => [b ? 1 : 0, 1];
const bought = (c: AchCtx) => !!c.d && c.d.tx.some((t) => t.t === 'buy');
const yearDone = (c: AchCtx) => !!c.d && c.d.w >= WEEKS;
// Krisen-Jahr überstanden: kaum Verlust UND noch investiert (wer nichts tut oder in Panik verkauft, bekommt es nicht)
const survived = (d: Depot) => d.sc === 'krise' && total(d) >= 0.9 * d.start && invested(d) >= 0.4 * total(d);

export const ACH: Ach[] = [
  // ---- Streak ----
  { id: 'streak3', cat: 'streak', n: '3-Tage-Streak', d: 'Lerne 3 Tage hintereinander.', icon: 'flame', color: '#FF7A1A', coins: ACH_COINS.streak3, prog: (c) => [c.P.streak || 0, 3] },
  { id: 'streak7', cat: 'streak', n: 'Wochen-Streak', d: 'Lerne 7 Tage hintereinander.', icon: 'flame', color: '#EF5A45', coins: ACH_COINS.streak7, prog: (c) => [c.P.streak || 0, 7] },
  { id: 'streak30', cat: 'streak', n: 'Monats-Streak', d: 'Lerne 30 Tage hintereinander.', icon: 'flame', color: '#D4A017', coins: ACH_COINS.streak30, prog: (c) => [c.P.streak || 0, 30] },

  // ---- Lernen ----
  { id: 'lesson1', cat: 'lernen', n: 'Erste Lektion', d: 'Schließe deine erste Lektion ab.', icon: 'school', color: '#2F80ED', coins: ACH_COINS.lesson1, prog: (c) => [len(c.P.lessons), 1] },
  { id: 'lesson5', cat: 'lernen', n: 'Wissensdurst', d: 'Schließe 5 Lektionen ab.', icon: 'book', color: '#8B5CF6', coins: ACH_COINS.lesson5, prog: (c) => [len(c.P.lessons), 5] },
  { id: 'lessonAll', cat: 'lernen', n: 'Alles gelernt', d: 'Schließe alle Lektionen ab.', icon: 'library', color: '#D4A017', coins: ACH_COINS.lessonAll, prog: (c) => [len(c.P.lessons), c.lessonTotal] },
  { id: 'perfect1', cat: 'lernen', n: 'Fehlerlos', d: 'Schließe eine Lektion beim ersten Mal ohne Fehler ab.', icon: 'checkmark-done', color: '#1F9D6B', coins: ACH_COINS.perfect1, prog: (c) => [c.P.perfect || 0, 1] },
  { id: 'perfect5', cat: 'lernen', n: 'Quiz-Profi', d: 'Schließe 5 Lektionen beim ersten Mal ohne Fehler ab.', icon: 'ribbon', color: '#EF5A45', coins: ACH_COINS.perfect5, prog: (c) => [c.P.perfect || 0, 5] },
  { id: 'xp100', cat: 'lernen', n: 'XP-Sammler', d: 'Sammle 100 XP.', icon: 'star', color: '#E8A100', coins: ACH_COINS.xp100, prog: (c) => [c.xp, 100] },
  { id: 'words5', cat: 'lernen', n: 'Wortschatz', d: 'Schlage 5 Begriffe im Glossar nach.', icon: 'bookmark', color: '#2F80ED', coins: ACH_COINS.words5, prog: (c) => [len(c.P.terms), 5] },

  // ---- Börse (echte Kurse, virtuelles Geld) ----
  { id: 'real1', cat: 'boerse', n: 'Echter Marktplatz', d: 'Kaufe zu einem echten Börsenkurs deine erste Aktie oder deinen ersten ETF.', icon: 'cart', color: '#0F5B43', coins: ACH_COINS.real1, prog: (c) => [c.t?.buys || 0, 1] },
  { id: 'realspread', cat: 'boerse', n: 'Breit aufgestellt', d: 'Halte 4 verschiedene Wertpapiere gleichzeitig in deinem Depot.', icon: 'pie-chart', color: '#8B5CF6', coins: ACH_COINS.realspread, prog: (c) => [c.t?.holdings || 0, 4] },
  { id: 'realetf', cat: 'boerse', n: 'Playlist statt Song', d: 'Kaufe einen ETF.', icon: 'layers', color: '#2F80ED', coins: ACH_COINS.realetf, prog: (c) => flag(!!c.t?.hasEtf) },
  { id: 'reallimit', cat: 'boerse', n: 'Geduldig mit Limit', d: 'Lass eine Limit-Order ausführen.', icon: 'options', color: '#E8A100', coins: ACH_COINS.reallimit, prog: (c) => [c.t?.limitFilled || 0, 1] },
  { id: 'realprofit', cat: 'boerse', n: 'Echter Kursgewinn', d: 'Verkaufe ein Wertpapier mit Gewinn (nach Gebühren).', icon: 'trending-up', color: '#1F9D6B', coins: ACH_COINS.realprofit, prog: (c) => [c.t?.profitableSells || 0, 1] },
  { id: 'realwatch', cat: 'boerse', n: 'Marktbeobachter', d: 'Setze 3 Wertpapiere auf deine Watchlist.', icon: 'eye', color: '#2F80ED', coins: ACH_COINS.realwatch, prog: (c) => [c.t?.watchlist || 0, 3] },

  // ---- Szenarien (simulierte Kurse) ----
  { id: 'buy1', cat: 'depot', n: 'Erste Aktie gekauft', d: 'Kaufe im Übungs-Szenario deine erste Aktie.', icon: 'cart', color: '#1F9D6B', coins: ACH_COINS.buy1, prog: (c) => flag(bought(c)) },
  { id: 'spread3', cat: 'depot', n: 'Streuer', d: 'Halte 3 verschiedene Firmen gleichzeitig im Depot.', icon: 'pie-chart', color: '#8B5CF6', coins: ACH_COINS.spread3, prog: (c) => [c.d ? Object.keys(c.d.pos).length : 0, 3] },
  { id: 'div1', cat: 'depot', n: 'Dividenden-Kassierer', d: 'Erhalte deine erste Dividende.', icon: 'gift', color: '#E8A100', coins: ACH_COINS.div1, prog: (c) => flag(!!c.d && c.d.divs > 0) },
  { id: 'profit1', cat: 'depot', n: 'Gewinn mitgenommen', d: 'Verkaufe Aktien mit Gewinn.', icon: 'cash', color: '#1F9D6B', coins: ACH_COINS.profit1, prog: (c) => flag(!!c.d && c.d.real > 0) },
  { id: 'year1', cat: 'depot', n: 'Jahr überstanden', d: 'Spiele ein komplettes Depot-Jahr durch (52 Wochen).', icon: 'calendar', color: '#2F80ED', coins: ACH_COINS.year1, prog: (c) => [c.d ? c.d.w : 0, WEEKS] },
  { id: 'plus1', cat: 'depot', n: 'Im Plus', d: 'Beende ein Depot-Jahr mit Gewinn.', icon: 'trending-up', color: '#1F9D6B', coins: ACH_COINS.plus1, prog: (c) => flag(yearDone(c) && total(c.d as Depot) > (c.d as Depot).start) },
  { id: 'krise1', cat: 'depot', n: 'Nerven aus Stahl', d: 'Behalte in der Börsen-Krise deine Aktien und beende das Jahr mit fast deinem ganzen Geld.', icon: 'shield-checkmark', color: '#EF5A45', coins: ACH_COINS.krise1, prog: (c) => flag(yearDone(c) && survived(c.d as Depot)) },

  // ---- Extras ----
  { id: 'savefox', cat: 'extras', n: 'Sparfuchs', d: 'Habe 100 Münzen gleichzeitig gespart.', icon: 'paw', color: '#F28C28', coins: ACH_COINS.savefox, prog: (c) => [c.P.coins || 0, 100] },
  { id: 'collect3', cat: 'extras', n: 'Sammler', d: 'Besitze 3 Items aus Shop oder Level-Belohnungen.', icon: 'bag-handle', color: '#8B5CF6', coins: ACH_COINS.collect3, prog: (c) => [len(c.P.owned), 3] },
];

// [aktuell, Ziel] mit aktuell höchstens beim Ziel (für Fortschrittsbalken)
export const progress = (a: Ach, c: AchCtx): [number, number] => {
  const [cur, max] = a.prog(c);
  return [Math.min(cur, max), max];
};

// Hat man das Abzeichen verdient?
export const isDone = (a: Ach, c: AchCtx) => {
  const [cur, max] = a.prog(c);
  return cur >= max;
};
