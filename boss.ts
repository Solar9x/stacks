// Boss-Fight: Fragen mischen und Schaden berechnen. Nur Rechnen, nichts Sichtbares.
import { GLOSSARY } from './glossary';
import type { Term } from './glossary';
import type { Fill, MC, Question } from '../components/Lessons';

export const BOSS_HP = 100; // Lebenspunkte des Bosses
export const BOSS_HEARTS = 3; // Herzen des Spielers
export const BASE_DMG = 10; // Schaden einer richtigen Antwort ohne Combo
export const POOL = 20; // so viele Fragen werden gemischt bereitgelegt

// Combo-Bonus: 1 bis 2 richtige hintereinander = x1, 3 bis 4 = x2, ab 5 = x3
export const multiplier = (combo: number) => Math.min(3, 1 + Math.floor((Math.max(combo, 1) - 1) / 2));
export const damage = (combo: number) => BASE_DMG * multiplier(combo);

// Zeit pro Frage in Millisekunden (Lückentext braucht länger)
export const timeFor = (q: Question) => ((q as any).type === 'fill' ? 35000 : 20000);

// Belohnung: Wer gewinnt, bekommt mehr, je mehr Herzen übrig sind. Wer verliert, bekommt für jeden Treffer etwas.
export const winReward = (hearts: number, best: number) => ({ xp: 25 + hearts * 5, coins: 20 + hearts * 5 + Math.min(best, 6) * 3 });
export const loseReward = (hits: number) => ({ xp: Math.min(hits, 7) * 2, coins: hits * 3 });

// Die richtige Antwort als Text (für "Richtig war: ..." nach einem Fehler)
export function rightAnswer(q: Question): string {
  const t = (q as any).type || 'mc';
  if (t === 'tf') return (q as any).a ? 'Wahr' : 'Falsch';
  if (t === 'fill') return (q as Fill).answer.join(' und ');
  return (q as MC).o[(q as MC).a];
}

// ---------- Mischen ----------
function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

// ---------- Fragen vorbereiten ----------
// Lektionsfrage für den Boss: Antworten neu mischen. Zuordnen-Fragen dauern zu lange und fliegen raus.
function prep(q: Question): Question | null {
  const t = (q as any).type || 'mc';
  if (t === 'match') return null;
  if (t === 'mc') {
    const m = q as MC;
    const right = m.o[m.a];
    const o = shuffle(m.o);
    return { ...m, o, a: o.indexOf(right) };
  }
  if (t === 'fill') return { ...(q as Fill), bank: shuffle((q as Fill).bank) };
  return q;
}

// Eine Frage aus einem Glossar-Begriff bauen (jedes Mal neu gewürfelt).
// Falsche Antworten kommen nach Möglichkeit aus anderen Themen, damit nichts verwechselt wird.
export function glossaryQuestion(t: Term, all: Term[] = GLOSSARY): Question {
  const others = all.filter((x) => x.id !== t.id);
  const far = others.filter((x) => x.cat !== t.cat && !t.rel.includes(x.id) && !x.rel.includes(t.id));
  const near = others.filter((x) => !t.rel.includes(x.id) && !x.rel.includes(t.id));
  const w = shuffle(far.length >= 2 ? far : near.length >= 2 ? near : others);
  const r = Math.random();
  if (r < 0.4) {
    const o = shuffle([t.short, w[0].short, w[1].short]);
    return { q: 'Was bedeutet „' + t.n + '“?', o, a: o.indexOf(t.short), why: t.n + ': ' + t.short, hint: t.ex };
  }
  if (r < 0.7) {
    const o = shuffle([t.n, w[0].n, w[1].n]);
    return { q: 'Welcher Begriff passt? „' + t.short + '“', o, a: o.indexOf(t.n), why: t.n + ': ' + t.short, hint: t.ex };
  }
  const yes = Math.random() < 0.5;
  return { type: 'tf', q: '„' + t.n + '“ bedeutet: ' + (yes ? t.short : w[0].short), a: yes, why: t.n + ' bedeutet: ' + t.short, hint: t.ex };
}

// Der Fragen-Stapel für einen Kampf: gemischt aus allen freigeschalteten Lektionen und dem Glossar.
// lessonQs = alle Quizfragen der freigeschalteten Lektionen. Bei jedem Start kommt eine neue Mischung heraus.
export function buildPool(lessonQs: Question[], size = POOL, terms: Term[] = GLOSSARY): Question[] {
  const out: Question[] = [];
  const seen = new Set<string>();
  const add = (q: Question) => {
    const k = q.q + ((q as any).text || '');
    if (seen.has(k)) return;
    seen.add(k);
    out.push(q);
  };
  const fromLessons = size - Math.round(size * 0.4); // etwa 60 % aus Lektionen, der Rest aus dem Glossar
  shuffle(lessonQs).forEach((q) => {
    if (out.length >= fromLessons) return;
    const p = prep(q);
    if (p) add(p);
  });
  for (let guard = 0; out.length < size && guard < 300; guard++) add(glossaryQuestion(pick(terms), terms));
  return shuffle(out);
}
