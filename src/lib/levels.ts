// Alle Level und ihre Belohnungen. Nur Rechnen, nichts Sichtbares.
// Ein Level braucht zwei Dinge: genug XP (at) und echte Lernschritte (need), also abgeschlossene Kapitel,
// geschaffte Missionen und Sterne in der Zeitreise. Nur XP sammeln reicht ab Level 3 nicht mehr.
// Die Abstände wachsen nach oben, von 40 bis 950 XP pro Level. Der ganze Lernpfad mit Missionen, Übungen und Bossen bringt rund 3.100 XP:
// Level 10 gehört zum Ende des Lernpfads, 11 und 12 sind für alle, die danach weiter üben.
// Ein Level, das man einmal hat, bleibt (lvlPaid im Profil). Auch wer es noch nach den alten, leichteren Regeln bekommen hat, behält es.
// Neues Level: unten einen Block anhängen. server/test/levels.test.ts prüft Kurve, Lernschritte und Belohnungen.
import { CHAPTERS } from './chapters';
import { LOCAL_MODE } from './localMode';
import { ITEMS } from './shop';
import { MISSIONS } from './timetravel';

export type Need = { ch?: number; mi?: number; st?: number }; // ch = abgeschlossene Kapitel, mi = geschaffte Missionen, st = Sterne in der Zeitreise
export type Lvl = { n: string; at: number; icon: string; coins: number; need?: Need; item?: string }; // item = ID aus lib/shop.ts

export const LEVELS: Lvl[] = [
  { n: 'Börsen-Azubi', at: 0, icon: 'sprout', coins: 0 },
  { n: 'Aktien-Entdecker', at: 40, icon: 'compass', coins: 10 },
  { n: 'Markt-Talent', at: 140, icon: 'binoculars', coins: 15, need: { ch: 1 }, item: 'panda' },
  { n: 'Chart-Kenner', at: 300, icon: 'stats-chart', coins: 20, need: { ch: 2 }, item: 'nacht' },
  { n: 'Sparplan-Ass', at: 550, icon: 'layers', coins: 30, need: { ch: 3 }, item: 'rocket' },
  { n: 'Depot-Profi', at: 900, icon: 'briefcase', coins: 40, need: { ch: 4 }, item: 'cyber' },
  { n: 'Portfolio-Architekt', at: 1350, icon: 'pie-chart', coins: 60, need: { ch: 6, mi: 3 }, item: 'shield' },
  { n: 'Investment-Held', at: 1900, icon: 'shield-checkmark', coins: 80, need: { ch: 8, mi: 5 }, item: 'bulb' },
  { n: 'Finanz-Genie', at: 2550, icon: 'brain', coins: 110, need: { ch: 10, mi: 6 }, item: 'trophy' },
  { n: 'Börsen-Meister', at: 3300, icon: 'school', coins: 150, need: { ch: 13, mi: 7 }, item: 'crown' },
  { n: 'Markt-Ikone', at: 4150, icon: 'diamond', coins: 200, need: { ch: 13, mi: 7, st: 18 }, item: 'planet' },
  { n: 'Börsen-Legende', at: 5100, icon: 'crown', coins: 300, need: { ch: 13, mi: 7, st: 21 }, item: 'laurel' },
];
export const MAX_LEVEL = LEVELS.length;

// Was die Level über deinen Stand wissen müssen (ein Teil des Profils)
export type LevelP = { xp: number; lessons?: string[]; lessonDone?: boolean; missions?: Record<string, number>; lvlPaid?: number };

const chaptersDone = (p: LevelP) => {
  const ls = p.lessons || [], done = (id: string) => ls.includes(id) || (id === 'aktie' && !!p.lessonDone);
  return CHAPTERS.filter((c) => c.lessons.every(done)).length;
};
const starsOf = (p: LevelP) => MISSIONS.map((m) => Math.max(0, Math.min(3, Number((p.missions || {})[m.id]) || 0)));

// Was man für ein Level braucht und wie weit man damit ist. Die Reihenfolge ist die Reihenfolge in der Anzeige.
// trips = gibt es die Zeitreise? Mit Konto nicht, dann zählen nur XP und Kapitel (der Server gibt darum false mit).
export type Step = { k: 'xp' | 'ch' | 'mi' | 'st'; have: number; want: number; ok: boolean };
export function stepsTo(p: LevelP, lv: number, trips = LOCAL_MODE): Step[] {
  const l = LEVELS[lv - 1];
  if (!l) return [];
  const need = l.need || {}, st = starsOf(p), out: Step[] = [];
  const add = (k: Step['k'], have: number, want?: number) => { if (want !== undefined) out.push({ k, have, want, ok: have >= want }); };
  add('xp', p.xp || 0, l.at);
  add('ch', chaptersDone(p), need.ch);
  if (trips) { add('mi', st.filter((n) => n > 0).length, need.mi); add('st', st.reduce((t, n) => t + n, 0), need.st); }
  return out;
}

// Welches Level hat jemand? Jedes Level setzt das davor voraus. Einmal erreichte Level (lvlPaid) bleiben immer.
export function levelOf(p: LevelP, trips = LOCAL_MODE): number {
  let l = 1;
  while (l < MAX_LEVEL && stepsTo(p, l + 1, trips).every((s) => s.ok)) l++;
  return Math.max(l, Math.min(MAX_LEVEL, p.lvlPaid || 1));
}

// Das Level für die Anzeige. Alte Profile haben ein Start-Level aus der früheren Einführung (level), darunter fällt niemand.
export const levelNow = (p: LevelP & { level?: number }) => Math.min(MAX_LEVEL, Math.max(p.level || 1, levelOf(p)));

// Balken bis zum nächsten Level, 0 bis 100: nur die XP, die Lernschritte stehen daneben.
// Wer sein Level nach den alten Regeln bekommen hat, hat weniger XP, als es heute braucht. Dann beginnt der Balken bei 0 XP, damit sich immer etwas bewegt.
export function levelPct(xp: number, lv: number): number {
  const a = LEVELS[lv - 1].at, b = LEVELS[lv]?.at;
  if (b === undefined) return 100;
  const from = xp < a ? 0 : a;
  return Math.max(0, Math.min(100, ((xp - from) / (b - from)) * 100));
}

// ---------- Texte ----------
export const nf = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); // 1350 wird zu 1.350
const WORD: Record<Step['k'], [string, string]> = { xp: ['XP', 'XP'], ch: ['Kapitel', 'Kapitel'], mi: ['Mission', 'Missionen'], st: ['Stern', 'Sterne'] };
const count = (k: Step['k'], n: number) => nf(n) + ' ' + WORD[k][n === 1 ? 0 : 1];
// „ab 1.350 XP · 6 Kapitel · 3 Missionen“
export const needText = (lv: number, trips = LOCAL_MODE) => stepsTo({ xp: 0 }, lv, trips).map((s) => (s.k === 'xp' ? 'ab ' : '') + count(s.k, s.want)).join(' · ');
// Was als Nächstes fehlt: „Noch 430 XP“, danach „Noch 2 Kapitel“. Leer, wenn nichts fehlt.
export const missing = (p: LevelP, lv: number, trips = LOCAL_MODE) => { const s = stepsTo(p, lv, trips).find((x) => !x.ok); return s ? 'Noch ' + count(s.k, s.want - s.have) : ''; };

// Unter dem Balken: „Noch 430 XP bis Level 7“. Das passt immer zum Balken, denn der beginnt mit jedem Level neu.
export const progressText = (p: LevelP, lv: number, trips = LOCAL_MODE) =>
  LEVELS[lv] ? missing(p, lv + 1, trips) + ' bis Level ' + (lv + 1) : nf(p.xp || 0) + ' XP · Höchstes Level';

// ---------- Belohnungen ----------
const KIND: Record<string, string> = { avatar: 'Avatar', theme: 'Theme', badge: 'Badge' };
// Der Shop-Artikel eines Levels: Name für die Anzeige und sein Preis. only = kann man nicht kaufen
export function rewardItem(l: Lvl) {
  const it = l.item ? ITEMS.find((x) => x.id === l.item) : undefined;
  return it ? { id: it.id, n: KIND[it.k] + ' ' + it.n, c: it.c, only: !!it.lvl } : null;
}
// Was es für alle Level nach from bis einschließlich to gibt. Wer einen Artikel schon gekauft hat, bekommt seinen Preis in Münzen:
// So bereut niemand einen Kauf, und doppelt gibt es nichts.
export function levelPay(from: number, to: number, owned: string[]) {
  let coins = 0;
  const items: string[] = [], lines: string[] = [];
  for (const l of LEVELS.slice(from, to)) {
    const it = rewardItem(l), has = !!it && (owned.includes(it.id) || items.includes(it.id));
    coins += l.coins;
    lines.push('+' + l.coins + ' Münzen' + (it && !has ? ' und ' + it.n : ''));
    if (!it) continue;
    if (has) { coins += it.c; lines.push('+' + it.c + ' Münzen, weil du das hast: ' + it.n); } else items.push(it.id);
  }
  return { coins, items, lines };
}
// Die Sachen aller Level, die man schon hat. Ändert sich eine Belohnung in der Liste oben, bekommt sie so auch, wer das Level längst erreicht hat.
export function withLevelItems(owned: string[], paid: number): string[] {
  const miss = LEVELS.slice(0, paid).flatMap((l) => (l.item && !owned.includes(l.item) ? [l.item] : []));
  return miss.length ? [...owned, ...miss] : owned;
}
