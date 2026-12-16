import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME, THEMES, chapterColor, contrast, legible, mix, themeColors, themeOf } from '../../src/lib/themes';
import { CHAPTERS } from '../../src/lib/chapters';
import { FREE, ITEMS } from '../../src/lib/shop';

// Jedes Theme muss hell und dunkel gut lesbar sein. Maß ist der Kontrast nach WCAG:
// ab 4,5 ist normaler Text gut lesbar, ab 3 große Schrift und Symbole.
const ids = Object.keys(THEMES);
const all = ids.flatMap((id) => [true, false].map((dark) => ({ id, dark, name: id + (dark ? ' dunkel' : ' hell'), c: themeColors(id, dark) })));

// Sammelt alle Verstöße, damit man nach einer Farbänderung sofort sieht, was nicht passt
const tooWeak = (pairs: [string, string, string, number][]) => pairs.filter(([, fg, bg, min]) => contrast(fg, bg) < min).map(([what, fg, bg, min]) => `${what}: ${fg} auf ${bg} hat ${contrast(fg, bg).toFixed(2)}, nötig sind ${min}`);

describe('Themes: Lesbarkeit', () => {
  it.each(all)('$name: Text auf allen Flächen', ({ c }) => {
    const glow = c.glow ? mix(c.bg, c.glow, c.glowA) : c.bg; // stärkste Stelle des Schimmers oben auf der Seite
    expect(tooWeak([
      ...['bg', 'card', 'tile', 'tile2', 'tint'].map((k) => ['Text auf ' + k, c.ink, c[k], 7] as [string, string, string, number]),
      ['Text auf dem Schimmer', c.ink, glow, 7],
      ...['bg', 'card', 'tile'].map((k) => ['Graue Schrift auf ' + k, c.mute, c[k], 4.5] as [string, string, string, number]),
      ['Graue Schrift auf dem Schimmer', c.mute, glow, 4.5],
      ...['bg', 'card', 'tile', 'tint'].map((k) => ['Theme-Farbe als Schrift auf ' + k, c.green, c[k], 4.5] as [string, string, string, number]),
      ...['bg', 'card'].map((k) => ['Zweite Farbe als Symbol auf ' + k, c.accent2, c[k], 3] as [string, string, string, number]),
    ])).toEqual([]);
  });

  it.each(all)('$name: Knöpfe und Markierungen', ({ c }) => {
    expect(tooWeak([
      ['Knopf', c.onAccent, c.accent, 4.5],
      ['Hauptfarbe', c.onLime, c.lime, 4.5],
      ['Großer Knopf links', c.onLime, c.cta[0], 4.5],
      ['Großer Knopf rechts', c.onLime, c.cta[1], 4.5],
      ['Knopf auf der Seite', c.accent, c.bg, 3],
      ['Aktiver Knopf in der Leiste', c.lime, c.pill, 3],
    ])).toEqual([]);
  });

  it.each(all)('$name: Karten, die immer dunkel sind', ({ c }) => {
    const grounds: [string, string][] = [['deep', c.deep], ['dark', c.dark], ['hero oben', c.hero[0]], ['hero unten', c.hero[1]], ['night oben', c.night[0]], ['night unten', c.night[1]]];
    expect(tooWeak(grounds.flatMap(([n, g]) => [
      ['Weiß auf ' + n, '#FFFFFF', g, 7],
      ['Hauptfarbe auf ' + n, c.lime, g, 4.5],
      ['Gewinn auf ' + n, c.up, g, 4.5],
    ] as [string, string, string, number][]))).toEqual([]);
  });

  it.each(all)('$name: Fortschrittsbalken heben sich von ihrer Rinne ab', ({ c }) => {
    // Der Anfang des Balkens ist die dunkelste Stelle im dunklen Design und die hellste im hellen
    expect(tooWeak([...c.bar.map((b: string, i: number) => ['Balken Stelle ' + i, b, c.line, 2] as [string, string, string, number])])).toEqual([]);
  });

  it.each(ids)('%s: Kapitelfarben', (id) => {
    const own = id === DEFAULT_THEME;
    expect(tooWeak(CHAPTERS.flatMap((ch, i) => {
      const p = chapterColor(id, i, CHAPTERS.length, ch);
      return [
        ['Schrift auf Kapitel ' + (i + 1), p.ink, p.color, own ? 3 : 4.5],
        ['Schrift am dunklen Rand von Kapitel ' + (i + 1), p.ink, p.edge, 3],
      ] as [string, string, string, number][];
    }))).toEqual([]);
  });

  it('legible macht jede Farbe auf jeder Fläche lesbar', () => {
    for (const { c, id } of all) for (const ch of CHAPTERS.map((x, i) => chapterColor(id, i, CHAPTERS.length, x))) for (const k of ['bg', 'card']) expect(contrast(legible(ch.color, c[k]), c[k])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Themes: Aufbau', () => {
  it('jedes Theme im Shop hat Farben und ein Bild, und jede Palette steht im Shop', () => {
    expect(ITEMS.filter((x) => x.k === 'theme').map((x) => x.id).sort()).toEqual([...ids].sort());
    const art = readFileSync(new URL('../../src/components/ThemeArt.tsx', import.meta.url), 'utf8');
    for (const id of ids) expect(art, 'Szene für ' + id).toMatch(new RegExp(`^  ${id}: \\(w, h, u\\) =>`, 'm'));
  });

  it('das Original ist frei und behält seine Farben', () => {
    expect(FREE.has(DEFAULT_THEME)).toBe(true);
    const c = themeColors(DEFAULT_THEME, true);
    expect([c.lime, c.accent, c.onAccent, c.bg, c.card, c.glow]).toEqual(['#D6F25A', '#D6F25A', '#101612', '#090C0B', '#121816', null]);
    CHAPTERS.forEach((ch, i) => expect(chapterColor(DEFAULT_THEME, i, CHAPTERS.length, ch)).toMatchObject({ color: ch.color, edge: ch.edge }));
  });

  it('kein oder ein unbekanntes Theme im Profil heißt: Original', () => {
    for (const x of [undefined, null, '', 'gibtesnicht']) expect(themeOf(x).id).toBe(DEFAULT_THEME);
  });

  it('richtig und falsch sehen in jedem Theme gleich aus', () => {
    for (const { c, dark } of all) {
      const o = themeColors(DEFAULT_THEME, dark);
      expect([c.mint, c.okBg, c.coral, c.badBg]).toEqual([o.mint, o.okBg, o.coral, o.badBg]);
    }
  });
});
