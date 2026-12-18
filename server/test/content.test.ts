import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LESSONS } from '../../src/components/Lessons';
import { STORIES } from '../../src/content/stories';
import { timeFor } from '../../src/lib/boss';
import { buildChapters, buildNodes } from '../../src/lib/chapters';
import { CATS, GLOSSARY } from '../../src/lib/glossary';
import { resumeShort } from '../../src/lib/progress';
import { MISSIONS } from '../../src/lib/timetravel';

// Regeln für die Lerninhalte, damit sie einsteigertauglich und lösbar bleiben.
const icons = JSON.parse(readFileSync(resolve(__dirname, '../../node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json'), 'utf8')) as Record<string, number>;
const EMOJI = /\p{Extended_Pictographic}/u;
const PRAISE = /^(Genau|Richtig|Stimmt|Super)\b/; // Die Erklärung steht auch nach einem Fehler da
const kind = (q: any): string => q.type || 'mc';

describe('Lektionen', () => {
  it('haben 3 bis 5 Karten und 4 bis 5 Fragen mit mindestens zwei Fragetypen', () => {
    for (const l of LESSONS) {
      expect(l.cards.length, l.id).toBeGreaterThanOrEqual(3);
      expect(l.cards.length, l.id).toBeLessThanOrEqual(5);
      expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(4);
      expect(l.quiz.length, l.id).toBeLessThanOrEqual(5);
      expect(new Set(l.quiz.map(kind)).size, l.id).toBeGreaterThanOrEqual(2);
      expect(icons[l.icon], l.id + ' ' + l.icon).toBeDefined();
      for (const c of l.cards) {
        expect(icons[c.e], l.id + ' ' + c.e).toBeDefined();
        expect(c.x.length, l.id + ': ' + c.t).toBeLessThanOrEqual(240); // sonst wird die Karte zur Textwand
        expect(c.fact.length, l.id + ': ' + c.fact).toBeLessThanOrEqual(80);
      }
    }
  });

  it('jede Frage ist lösbar, eindeutig und passt auf kleine Handys', () => {
    for (const l of LESSONS) for (const q of l.quiz as any[]) {
      const at = l.id + ': ' + q.q;
      expect(q.why.length, at).toBeGreaterThan(10);
      expect(q.why, at).not.toMatch(PRAISE);
      expect(q.hint, at).toBeTruthy();
      if (kind(q) === 'mc') {
        expect(q.o.length, at).toBe(3);
        expect(new Set(q.o).size, at).toBe(3);
        expect(q.o[q.a], at).toBeDefined();
        for (const o of q.o) expect(o.length, at + ' / ' + o).toBeLessThanOrEqual(52);
      }
      if (kind(q) === 'fill') {
        expect(q.text.split('___').length - 1, at).toBe(q.answer.length);
        expect(new Set(q.bank).size, at).toBe(q.bank.length);
        for (const w of q.answer) expect(q.bank, at).toContain(w);
        for (const w of q.bank) expect(w.length, at + ' / ' + w).toBeLessThanOrEqual(15);
      }
      if (kind(q) === 'match') {
        expect(q.pairs.length, at).toBeGreaterThanOrEqual(3);
        expect(q.pairs.length, at).toBeLessThanOrEqual(4);
        expect(new Set(q.pairs.map((p: string[]) => p[0])).size, at).toBe(q.pairs.length);
        expect(new Set(q.pairs.map((p: string[]) => p[1])).size, at).toBe(q.pairs.length); // sonst wären zwei Zuordnungen richtig
        for (const p of q.pairs) expect(p[1].length, at + ' / ' + p[1]).toBeLessThanOrEqual(34);
      }
    }
  });

  it('die richtige Antwort lässt sich nicht erraten: Wahr und Falsch halten sich die Waage, der Platz wechselt', () => {
    const tf = LESSONS.flatMap((l) => l.quiz).filter((q) => kind(q) === 'tf') as any[];
    const yes = tf.filter((q) => q.a).length / tf.length;
    expect(yes).toBeGreaterThan(0.35);
    expect(yes).toBeLessThan(0.65);
    for (const l of LESSONS) {
      const at = (l.quiz as any[]).filter((q) => kind(q) === 'mc').map((q) => q.a);
      if (at.length > 1) expect(new Set(at).size, l.id).toBeGreaterThan(1);
    }
  });

  it('keine Frage kommt doppelt vor', () => {
    const all = LESSONS.flatMap((l) => l.quiz.map((q: any) => q.q + (q.text || '') + (q.pairs ? JSON.stringify(q.pairs) : '')));
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('Daily Stories', () => {
  it('haben 3 Karten und eine lösbare Frage', () => {
    expect(new Set(STORIES.map((s) => s.id)).size).toBe(STORIES.length);
    for (const s of STORIES) {
      expect(s.slides.length, s.id).toBe(3);
      expect(icons[s.icon], s.id).toBeDefined();
      const q = s.q as any;
      expect(q.why, s.id).not.toMatch(PRAISE);
      if (kind(q) === 'mc') { expect(new Set(q.o).size, s.id).toBe(3); expect(q.o[q.a], s.id).toBeDefined(); }
      else expect(typeof q.a, s.id).toBe('boolean');
    }
  });
});

describe('Lernpfad', () => {
  it('beschriftet jede Lektion so kurz, dass auf schmalen Handys nichts abgeschnitten wird', () => {
    const chapters = buildChapters(LESSONS.map((l) => l.id));
    const last = (k: number) => ({ text: '', prog: 0.5, short: resumeShort({ s: 'quiz', step: 0, qi: LESSONS[k].quiz.length - 1, m: 0 }, LESSONS[k].cards.length, LESSONS[k].quiz.length) });
    let seen = 0;
    for (const [open, saved] of [[false, false], [true, false], [true, true]]) {
      const ctx = { lessons: LESSONS, isOpen: () => open, isDone: () => false, nextK: 0, saved: saved ? last : () => null, claimed: [] };
      for (const c of chapters) for (const n of buildNodes(c, ctx)) if (n.kind === 'lesson') { seen++; expect((n.short ?? n.sub).length, n.title + ': ' + n.short).toBeLessThanOrEqual(18); }
    }
    expect(seen).toBe(LESSONS.length * 3);
  });
});

describe('Glossar', () => {
  it('erklärt jeden Begriff kurz und ohne tote Verweise', () => {
    const ids = new Set(GLOSSARY.map((t) => t.id));
    expect(ids.size).toBe(GLOSSARY.length);
    for (const t of GLOSSARY) {
      expect(CATS, t.id).toContain(t.cat);
      expect(t.short.length, t.id).toBeLessThanOrEqual(85); // steht so auch als Antwort im Boss-Fight
      for (const r of t.rel) expect(ids.has(r), t.id + ' -> ' + r).toBe(true);
    }
  });
});

describe('Boss-Fight', () => {
  it('lässt genug Zeit zum Lesen: lange Fragen bekommen mehr, höchstens 45 Sekunden', () => {
    const tf = { type: 'tf', q: 'Kurz?', a: true, why: '', hint: '' } as any;
    const long = { q: 'x'.repeat(120), o: ['y'.repeat(45), 'z'.repeat(45), 'w'.repeat(45)], a: 0, why: '', hint: '' } as any;
    expect(timeFor(tf)).toBe(20000);
    expect(timeFor(long)).toBeGreaterThan(25000);
    for (const q of LESSONS.flatMap((l) => l.quiz)) {
      const ms = timeFor(q);
      expect(ms).toBeGreaterThanOrEqual(kind(q) === 'fill' ? 35000 : 20000);
      expect(ms).toBeLessThanOrEqual(45000);
    }
  });
});

describe('Texte', () => {
  it('enthalten keine Emojis', () => {
    for (const src of [LESSONS, STORIES, GLOSSARY, MISSIONS]) expect(JSON.stringify(src)).not.toMatch(EMOJI);
  });

  it('verweisen nicht mehr auf das entfernte freie Börsenjahr', () => {
    for (const src of [LESSONS, STORIES]) expect(JSON.stringify(src)).not.toMatch(/freie[sn]? Börsenjahr|Übungs-Szenari|ausgedachte Kurse/);
  });
});
