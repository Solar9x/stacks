import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { badgeTier, ITEMS, RARITY } from '../../src/lib/shop';

// Profil-Badges: Die Seltenheit hängt am Preis, und jedes Badge im Shop hat ein eigenes Emblem (Material und Symbol).
const badges = ITEMS.filter((it) => it.k === 'badge');

describe('Seltenheit der Profil-Badges', () => {
  it('richtet sich nach dem Preis', () => {
    expect(badgeTier('star')).toBe(0); // 40 Münzen: Basis
    expect(badgeTier('bolt')).toBe(0); // 50
    expect(badgeTier('flame')).toBe(1); // 60: Selten
    expect(badgeTier('trophy')).toBe(2); // 80: Episch
    expect(badgeTier('crown')).toBe(2); // 100
    expect(badgeTier('diamond')).toBe(3); // 120: Legendär
  });

  it('ein teureres Badge ist nie weniger selten', () => {
    const sorted = [...badges].sort((a, b) => a.c - b.c);
    for (let i = 1; i < sorted.length; i++) expect(badgeTier(sorted[i].e)).toBeGreaterThanOrEqual(badgeTier(sorted[i - 1].e));
  });

  it('jede Stufe kommt vor und hat Name und Farbe', () => {
    expect([...new Set(badges.map((b) => badgeTier(b.e)))].sort()).toEqual([0, 1, 2, 3]);
    for (const r of RARITY) { expect(r.n).toBeTruthy(); expect(r.c).toMatch(/^#[0-9A-F]{6}$/i); }
  });

  it('unbekannte oder alte Badges gelten als Basis', () => expect(badgeTier('gibt-es-nicht')).toBe(0));
});

describe('Embleme', () => {
  const art = readFileSync(new URL('../../src/components/BadgeArt.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  it('jedes Badge im Shop hat ein Material und ein selbst gezeichnetes Symbol', () => {
    const missing = badges.filter((b) => !art.includes('\n  ' + b.e + ': { hi:') || !art.includes('\n  ' + b.e + ': (m, g, sh)'));
    expect(missing.map((b) => b.e)).toEqual([]);
  });
});
