import { describe, expect, it } from 'vitest';
import { SR, VARIANTS, hasSound, renderSound, toWav } from '../../src/lib/sfx';

const peak = (s: Float32Array) => s.reduce((m, x) => Math.max(m, Math.abs(x)), 0);

describe('Sounds der App', () => {
  it('hat alle Sounds, die die App abspielt, jeweils mit Varianten', () => {
    for (const n of ['ok', 'bad', 'nope', 'hit', 'hitBig', 'coin', 'chest', 'done']) {
      expect(hasSound(n)).toBe(true);
      expect(VARIANTS[n]).toBeGreaterThanOrEqual(2);
    }
    expect(hasSound('gibtsnicht')).toBe(false);
  });

  it('erzeugt saubere Töne: ohne Übersteuern, ohne Knacksen am Ende, kurz genug', () => {
    for (const n of Object.keys(VARIANTS)) {
      for (let i = 0; i < VARIANTS[n]; i++) {
        const s = renderSound(n, i);
        expect(s.length).toBeGreaterThan(SR * 0.1);
        expect(s.length).toBeLessThanOrEqual(SR * 2);
        expect(s.every(Number.isFinite)).toBe(true);
        const p = peak(s);
        expect(p).toBeGreaterThan(0.2);
        expect(p).toBeLessThanOrEqual(0.75);
        expect(Math.abs(s[s.length - 1])).toBeLessThan(0.001);
      }
    }
  });

  it('macht „Falsch“ und „Geht nicht“ leiser als „Richtig“', () => {
    expect(peak(renderSound('bad'))).toBeLessThan(peak(renderSound('ok')));
    expect(peak(renderSound('nope'))).toBeLessThan(peak(renderSound('bad')));
  });

  it('klingt bei jeder Variante etwas anders, bei derselben Variante aber immer gleich', () => {
    expect(renderSound('ok', 0)).toEqual(renderSound('ok', 0));
    expect(renderSound('ok', 0)).not.toEqual(renderSound('ok', 1));
    expect(renderSound('chest', 1)).not.toEqual(renderSound('chest', 2));
  });

  it('schreibt eine gültige WAV-Datei für das Handy', () => {
    const s = renderSound('coin', 0), w = toWav(s);
    expect(String.fromCharCode(...w.slice(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...w.slice(8, 12))).toBe('WAVE');
    expect(w.length).toBe(44 + s.length * 2);
  });
});
