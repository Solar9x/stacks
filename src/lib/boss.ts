// Boss-Fight: Fragen mischen und Schaden berechnen. Nur Rechnen, nichts Sichtbares.
import { GLOSSARY, linkify } from './glossary';
import type { Term } from './glossary';
import type { Fill, Lesson, MC, Question } from '../components/Lessons';

export const BOSS_HP = 100; // Lebenspunkte des Bosses
// Im Kampf zählen die normalen 5 Leben der App (lib/hearts.ts). Jedes übrige Leben erhöht die Belohnung.
export const BOSS_HEARTS = 5;
export const MIN_BOSS_QS = 8; // so viele gelernte Fragen braucht der Boss mindestens
export const BASE_DMG = 10; // Schaden einer richtigen Antwort ohne Combo
export const POOL = 20; // so viele Fragen werden gemischt bereitgelegt

// Combo-Bonus: 1 bis 2 richtige hintereinander = x1, 3 bis 4 = x2, ab 5 = x3
export const multiplier = (combo: number) => Math.min(3, 1 + Math.floor((Math.max(combo, 1) - 1) / 2));
export const damage = (combo: number) => BASE_DMG * multiplier(combo);

// Zeit pro Frage in Millisekunden. Lange Fragen brauchen mehr Lesezeit: 10 Sekunden zum Nachdenken,
// dazu 1 Sekunde je 12 Zeichen (so liest man mit 12 Jahren in Ruhe). Mindestens 20, höchstens 45 Sekunden.
// Beim Lückentext kommt das Antippen der Wörter dazu, darum mindestens 35.
export function timeFor(q: Question): number {
  const t = (q as any).type || 'mc';
  const read = t === 'fill' ? (q as Fill).text + (q as Fill).bank.join(' ') : t === 'mc' ? (q as MC).o.join(' ') : '';
  const sec = Math.round(10 + (q.q.length + read.length) / 12);
  return Math.min(45, Math.max(t === 'fill' ? 35 : 20, sec)) * 1000;
}

// Belohnung: Wer gewinnt, bekommt mehr, je mehr Herzen übrig sind. Wer verliert, bekommt für jeden Treffer etwas.
export const winReward = (hearts: number, best: number) => ({ xp: 25 + hearts * 5, coins: 20 + hearts * 5 + Math.min(best, 6) * 3 });
export const loseReward = (hits: number) => ({ xp: Math.min(hits, 7) * 2, coins: hits * 3 });

// Erklärung nach einem Fehler: dieselbe wie bei „Richtig!“, nur ohne ein Lob am Anfang („Genau: …“, „Richtig. …“)
export function whyAfterMiss(why: string): string {
  const s = why.replace(/^(Genau|Richtig|Stimmt)[.:,!]\s*/, '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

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
// ---------- Nur Gelerntes ----------
// Der Boss fragt nur ab, was du schon gelernt hast: die Quizfragen deiner abgeschlossenen Lektionen
// und die Kernbegriffe dieser Lektionen. Kernbegriff = steht in der Überschrift oder im Merksatz einer Lernkarte.
// Begriffe, die im Kartentext nur nebenbei vorkommen, fragt er nicht ab (zu schwer, weil nicht wirklich erklärt).
export type Learned = { qs: Question[]; terms: Term[]; lessons: number };

export function learned(done: Lesson[]): Learned {
  const qs = done.flatMap((l) => l.quiz).filter((q) => ((q as any).type || 'mc') !== 'match');
  const ids = new Set<string>();
  for (const l of done) for (const c of l.cards) for (const s of [c.t, c.fact]) for (const g of linkify(s)) if (g.id) ids.add(g.id);
  return { qs, terms: GLOSSARY.filter((t) => ids.has(t.id)), lessons: done.length };
}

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
  // term: der abgefragte Begriff. Er wird in der Frage nicht antippbar gemacht, sonst stünde die Lösung im Erklärfenster.
  if (r < 0.4) {
    const o = shuffle([t.short, w[0].short, w[1].short]);
    return { q: 'Was bedeutet „' + t.n + '“?', o, a: o.indexOf(t.short), why: t.n + ': ' + t.short, hint: t.ex, term: t.id } as Question;
  }
  if (r < 0.7) {
    const o = shuffle([t.n, w[0].n, w[1].n]);
    return { q: 'Welcher Begriff passt? „' + t.short + '“', o, a: o.indexOf(t.n), why: t.n + ': ' + t.short, hint: t.ex, term: t.id } as Question;
  }
  const yes = Math.random() < 0.5;
  return { type: 'tf', q: '„' + t.n + '“ bedeutet: ' + (yes ? t.short : w[0].short), a: yes, why: t.n + ' bedeutet: ' + t.short, hint: t.ex, term: t.id } as Question;
}

// Der Fragen-Stapel für einen Kampf: gemischt aus den gelernten Lektionen und den gelernten Glossar-Begriffen.
// lessonQs und terms kommen aus learned(). Bei jedem Start kommt eine neue Mischung heraus.
export function buildPool(lessonQs: Question[], size = POOL, terms: Term[] = GLOSSARY): Question[] {
  const out: Question[] = [];
  const seen = new Set<string>();
  const add = (q: Question) => {
    const k = q.q + ((q as any).text || '');
    if (seen.has(k)) return;
    seen.add(k);
    out.push(q);
  };
  const fromLessons = size - Math.round(size * 0.25); // etwa drei Viertel echte Lektionsfragen, der Rest Kernbegriffe aus dem Glossar
  shuffle(lessonQs).forEach((q) => {
    if (out.length >= fromLessons) return;
    const p = prep(q);
    if (p) add(p);
  });
  // Glossar-Fragen: jeder gelernte Begriff kommt erst einmal dran, bevor sich einer wiederholt.
  // Unter 3 Begriffen gibt es nicht genug falsche Antworten, dann bleibt es bei den Lektionsfragen.
  if (terms.length >= 3) {
    const order = shuffle(terms);
    for (let i = 0; out.length < size && i < 300; i++) add(glossaryQuestion(order[i % order.length], terms));
  }
  return shuffle(out);
}
