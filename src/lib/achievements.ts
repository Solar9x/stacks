// Erfolge und Abzeichen. Nur Rechnen, nichts Sichtbares.
// Neues Abzeichen = unten in ACH einen Block anhängen:
//   prog(c) gibt [aktuell, Ziel] zurück. Ist aktuell >= Ziel, wird das Abzeichen freigeschaltet.
//   icon = Ionicons-Symbol, coins = Belohnung beim Freischalten.
//   only = gibt es nur im Lokal-Modus ('lokal') oder nur mit Konto ('konto'). Gezeigt wird ACH_HERE: nur, was man auch schaffen kann.
//   old = altes Abzeichen aus dem früheren freien Börsenjahr. Neu bekommen kann man es nicht mehr, wer es hat, behält es.
import { LOCAL_MODE } from './localMode';
import { MISSIONS, MAX_STARS } from './timetravel';

// Kennzahlen aus dem Üben mit echten Kursen: mit Konto vom Server, sonst aus dem Spielgeld-Depot auf dem Gerät (marketStats in marketLearn.ts).
// tasks = geschaffte Aufgaben unter „Märkte“, die gibt es nur im Lokal-Modus.
export type TradeStats = { buys: number; sells: number; holdings: number; limitFilled: number; watchlist: number; profitableSells: number; hasEtf: boolean; tasks?: number };
// Alles, was die Abzeichen zum Prüfen brauchen
export type AchCtx = { P: any; xp: number; lessonTotal: number; t?: TradeStats | null };
export type Ach = { id: string; cat: string; n: string; d: string; icon: string; color: string; coins: number; only?: 'lokal' | 'konto'; old?: boolean; prog: (c: AchCtx) => [number, number] };

export const ACH_CATS = [
  { id: 'streak', n: 'Streak' },
  { id: 'lernen', n: 'Lernen' },
  { id: 'boerse', n: 'Märkte' },
  { id: 'depot', n: 'Zeitreise' },
  { id: 'extras', n: 'Extras' },
];

const len = (x: any) => (Array.isArray(x) ? x.length : 0);
const flag = (b: boolean): [number, number] => [b ? 1 : 0, 1];
// Zeitreise: P.missions merkt sich den besten Stern-Wert pro Mission
const best = (c: AchCtx, id: string) => Math.min(3, Number((c.P.missions || {})[id]) || 0);
const trips = (c: AchCtx) => MISSIONS.filter((m) => best(c, m.id) > 0).length;
const starSum = (c: AchCtx) => MISSIONS.reduce((t, m) => t + best(c, m.id), 0);
const never = (): [number, number] => [0, 1];

export const ACH: Ach[] = [
  // ---- Streak ----
  { id: 'streak3', cat: 'streak', n: '3-Tage-Streak', d: 'Lerne 3 Tage hintereinander.', icon: 'flame', color: '#FF7A1A', coins: 10, prog: (c) => [c.P.streak || 0, 3] },
  { id: 'streak7', cat: 'streak', n: 'Wochen-Streak', d: 'Lerne 7 Tage hintereinander.', icon: 'flame', color: '#EF5A45', coins: 25, prog: (c) => [c.P.streak || 0, 7] },
  { id: 'streak30', cat: 'streak', n: 'Monats-Streak', d: 'Lerne 30 Tage hintereinander.', icon: 'flame', color: '#D4A017', coins: 100, prog: (c) => [c.P.streak || 0, 30] },

  // ---- Lernen ----
  { id: 'lesson1', cat: 'lernen', n: 'Erste Lektion', d: 'Schließe deine erste Lektion ab.', icon: 'school', color: '#2F80ED', coins: 10, prog: (c) => [len(c.P.lessons), 1] },
  { id: 'lesson5', cat: 'lernen', n: 'Wissensdurst', d: 'Schließe 5 Lektionen ab.', icon: 'book', color: '#8B5CF6', coins: 30, prog: (c) => [len(c.P.lessons), 5] },
  { id: 'lessonAll', cat: 'lernen', n: 'Alles gelernt', d: 'Schließe alle Lektionen ab.', icon: 'library', color: '#D4A017', coins: 80, prog: (c) => [len(c.P.lessons), c.lessonTotal] },
  { id: 'perfect1', cat: 'lernen', n: 'Fehlerlos', d: 'Schließe eine Lektion beim ersten Mal ohne Fehler ab.', icon: 'checkmark-done', color: '#1F9D6B', coins: 15, prog: (c) => [c.P.perfect || 0, 1] },
  { id: 'perfect5', cat: 'lernen', n: 'Quiz-Profi', d: 'Schließe 5 Lektionen beim ersten Mal ohne Fehler ab.', icon: 'ribbon', color: '#EF5A45', coins: 40, prog: (c) => [c.P.perfect || 0, 5] },
  { id: 'xp100', cat: 'lernen', n: 'XP-Sammler', d: 'Sammle 100 XP.', icon: 'star', color: '#E8A100', coins: 20, prog: (c) => [c.xp, 100] },
  { id: 'words5', cat: 'lernen', n: 'Wortschatz', d: 'Schlage 5 Begriffe im Glossar nach.', icon: 'bookmark', color: '#2F80ED', coins: 15, prog: (c) => [len(c.P.terms), 5] },

  // ---- Märkte (echte Kurse, Spielgeld) ----
  { id: 'real1', cat: 'boerse', n: 'Echter Marktplatz', d: 'Kaufe mit Spielgeld zum ersten Mal etwas zu einem echten Kurs.', icon: 'cart', color: '#0F5B43', coins: 20, prog: (c) => [c.t?.buys || 0, 1] },
  { id: 'realspread', cat: 'boerse', n: 'Breit aufgestellt', d: 'Habe unter „Märkte“ 4 verschiedene Werte gleichzeitig im Depot.', icon: 'pie-chart', color: '#8B5CF6', coins: 30, prog: (c) => [c.t?.holdings || 0, 4] },
  { id: 'realetf', cat: 'boerse', n: 'Playlist statt Song', d: 'Kaufe unter „Märkte“ einen ETF.', icon: 'layers', color: '#2F80ED', coins: 20, prog: (c) => flag(!!c.t?.hasEtf) },
  { id: 'realtasks', cat: 'boerse', n: 'Marktforscher', d: 'Schaffe alle 6 Aufgaben unter „Märkte“.', icon: 'telescope', color: '#E8A100', coins: 40, only: 'lokal', prog: (c) => [c.t?.tasks || 0, 6] },
  { id: 'reallimit', cat: 'boerse', n: 'Geduldig mit Limit', d: 'Lass eine Limit-Order ausführen.', icon: 'options', color: '#E8A100', coins: 25, only: 'konto', prog: (c) => [c.t?.limitFilled || 0, 1] },
  { id: 'realprofit', cat: 'boerse', n: 'Echter Kursgewinn', d: 'Verkaufe etwas mit Gewinn (nach Gebühren).', icon: 'trending-up', color: '#1F9D6B', coins: 30, only: 'konto', prog: (c) => [c.t?.profitableSells || 0, 1] },
  { id: 'realwatch', cat: 'boerse', n: 'Marktbeobachter', d: 'Setze 3 Werte auf deine Merkliste.', icon: 'eye', color: '#2F80ED', coins: 10, only: 'konto', prog: (c) => [c.t?.watchlist || 0, 3] },

  // ---- Zeitreise (Missionen im Zeitraffer, nur ohne Konto) ----
  { id: 'tt1', cat: 'depot', n: 'Erste Zeitreise', d: 'Schließe deine erste Zeitreise-Mission ab.', icon: 'hourglass', color: '#2F80ED', coins: 15, only: 'lokal', prog: (c) => [trips(c), 1] },
  { id: 'tt3', cat: 'depot', n: 'Drei Sterne', d: 'Hole in einer Mission alle 3 Sterne.', icon: 'star', color: '#E8A100', coins: 20, only: 'lokal', prog: (c) => flag(MISSIONS.some((m) => best(c, m.id) >= 3)) },
  { id: 'ttall', cat: 'depot', n: 'Zeitreise-Profi', d: 'Schließe alle ' + MISSIONS.length + ' Missionen ab.', icon: 'rocket', color: '#8B5CF6', coins: 40, only: 'lokal', prog: (c) => [trips(c), MISSIONS.length] },
  { id: 'ttstars', cat: 'depot', n: 'Sternensammler', d: 'Sammle alle ' + MAX_STARS + ' Sterne in der Zeitreise.', icon: 'sparkles', color: '#D4A017', coins: 60, only: 'lokal', prog: (c) => [starSum(c), MAX_STARS] },
  // Alte Abzeichen aus dem früheren freien Börsenjahr: Wer sie hat, behält sie. Neu bekommen kann man sie nicht mehr.
  { id: 'buy1', cat: 'depot', n: 'Erste Aktie gekauft', d: 'Du hast deine erste Aktie gekauft.', icon: 'cart', color: '#1F9D6B', coins: 15, old: true, prog: never },
  { id: 'spread3', cat: 'depot', n: 'Streuer', d: 'Du hattest Aktien von 3 Firmen gleichzeitig.', icon: 'pie-chart', color: '#8B5CF6', coins: 25, old: true, prog: never },
  { id: 'div1', cat: 'depot', n: 'Dividenden-Kassierer', d: 'Du hast deine erste Dividende bekommen.', icon: 'gift', color: '#E8A100', coins: 20, old: true, prog: never },
  { id: 'profit1', cat: 'depot', n: 'Gewinn mitgenommen', d: 'Du hast Aktien mit Gewinn verkauft.', icon: 'cash', color: '#1F9D6B', coins: 20, old: true, prog: never },
  { id: 'year1', cat: 'depot', n: 'Jahr überstanden', d: 'Du hast ein ganzes Börsenjahr durchgespielt.', icon: 'calendar', color: '#2F80ED', coins: 40, old: true, prog: never },
  { id: 'plus1', cat: 'depot', n: 'Im Plus', d: 'Du hast ein Börsenjahr im Plus beendet.', icon: 'trending-up', color: '#1F9D6B', coins: 50, old: true, prog: never },
  { id: 'krise1', cat: 'depot', n: 'Nerven aus Stahl', d: 'Du hast in einer Krise die Nerven behalten.', icon: 'shield-checkmark', color: '#EF5A45', coins: 60, old: true, prog: never },

  // ---- Extras ----
  { id: 'savefox', cat: 'extras', n: 'Sparfuchs', d: 'Habe 100 Münzen gleichzeitig gespart.', icon: 'paw', color: '#F28C28', coins: 20, prog: (c) => [c.P.coins || 0, 100] },
  { id: 'collect3', cat: 'extras', n: 'Sammler', d: 'Besitze 3 Dinge aus dem Shop oder aus Level-Belohnungen.', icon: 'bag-handle', color: '#8B5CF6', coins: 20, prog: (c) => [len(c.P.owned), 3] },
];

// Nur die Abzeichen, die man in dieser Version der App wirklich schaffen kann
export const ACH_HERE = ACH.filter((a) => !a.only || a.only === (LOCAL_MODE ? 'lokal' : 'konto'));
// Was die Erfolge-Seite zeigt: alte Abzeichen nur, wenn man sie schon hat
export const achShown = (unlocked: string[]) => ACH_HERE.filter((a) => !a.old || unlocked.includes(a.id));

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
