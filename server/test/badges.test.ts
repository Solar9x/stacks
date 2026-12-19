import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LESSONS } from '../../src/components/Lessons';
import { ACH_HERE, type TradeStats } from '../../src/lib/achievements';
import { BOSS_HEARTS, winReward } from '../../src/lib/boss';
import { CHAPTERS } from '../../src/lib/chapters';
import { levelOf, levelPay } from '../../src/lib/levels';
import { badgeTier, ITEMS } from '../../src/lib/shop';
import { MISSIONS, missionReward } from '../../src/lib/timetravel';

// Profil-Badges: Die Seltenheit hängt am Preis, und jedes Badge im Shop hat ein eigenes Emblem (Material und Symbol).
// Was es nur für ein Level gibt (lvl), hat keinen Preis und zählt hier nicht mit.
const badges = ITEMS.filter((it) => it.k === 'badge' && !it.lvl);
const pricesOf = (tier: number) => badges.filter((b) => badgeTier(b.e) === tier).map((b) => b.c);

describe('Seltenheit der Profil-Badges', () => {
  it('richtet sich nach dem Preis', () => {
    expect(badgeTier('star')).toBe(0); // 80 Münzen: schlicht
    expect(badgeTier('bolt')).toBe(0); // 100
    expect(badgeTier('flame')).toBe(1); // 180: selten
    expect(badgeTier('bulb')).toBe(1); // 240
    expect(badgeTier('trophy')).toBe(2); // 600: episch
    expect(badgeTier('crown')).toBe(2); // 700
    expect(badgeTier('planet')).toBe(3); // 1000: legendär
    expect(badgeTier('diamond')).toBe(3); // 1200
    expect(badgeTier('laurel')).toBe(3); // nur für das höchste Level
  });

  it('ein teureres Badge ist nie weniger selten', () => {
    const sorted = [...badges].sort((a, b) => a.c - b.c);
    for (let i = 1; i < sorted.length; i++) expect(badgeTier(sorted[i].e)).toBeGreaterThanOrEqual(badgeTier(sorted[i - 1].e));
  });

  it('jede Stufe kommt vor', () => expect([...new Set(badges.map((b) => badgeTier(b.e)))].sort()).toEqual([0, 1, 2, 3]));

  it('unbekannte oder alte Badges gelten als schlicht', () => expect(badgeTier('gibt-es-nicht')).toBe(0));
});

// Story und Tagesziel: dieselben Zahlen wie in lib/localApi.ts
const api = readFileSync(new URL('../../src/lib/localApi.ts', import.meta.url), 'utf8');
const num = (re: RegExp) => Number(api.match(re)?.[1]);
const GOAL_COINS = num(/GOAL_BONUS_COINS = (\d+)/), STORY_XP = num(/STORY = \{ xp: (\d+)/), STORY_COINS = num(/STORY = \{ xp: \d+, coins: (\d+) \}/);

// Die meisten Münzen, die man nach n Kapiteln haben kann, wenn man nichts ausgibt: jede Lektion, jede Truhe,
// jeder Boss beim ersten Mal mit allen Leben, jede passende Zeitreise mit 3 Sternen, alle Level-Belohnungen,
// jedes Abzeichen, das bis dahin geht (auch alle Aufgaben unter „Märkte“ und 5 Begriffe im Glossar),
// und an jedem Tag Story und Tagesziel, bei einem Kapitel pro Tag.
// Nicht mitgezählt: denselben Boss noch einmal besiegen (Bosse gibt es erst ab Kapitel 3).
function maxCoinsAfter(n: number) {
  const byId = new Map(LESSONS.map((l) => [l.id, l]));
  const chs = CHAPTERS.slice(0, n), lessons = chs.flatMap((c) => c.lessons);
  let coins = 0, xp = 0;
  for (const id of lessons) { const L = byId.get(id)!; coins += L.coins; xp += L.xp; }
  for (const m of chs.flatMap((c) => c.miles)) {
    if (m.kind === 'chest') coins += m.coins || 0;
    else { const w = winReward(BOSS_HEARTS, 30); coins += w.coins; xp += w.xp; }
  }
  const missions = MISSIONS.filter((m) => lessons.includes(m.lesson));
  for (const _ of missions) { const r = missionReward(0, 3); coins += r.coins; xp += r.xp; }
  coins += n * (STORY_COINS + GOAL_COINS);
  xp += n * STORY_XP;
  const stars = Object.fromEntries(missions.map((m) => [m.id, 3]));
  const pay = levelPay(1, levelOf({ xp, lessons, missions: stars }), []);
  coins += pay.coins;
  const P = {
    lessons, perfect: lessons.length, streak: n, coins, terms: ['a', 'b', 'c', 'd', 'e'],
    owned: pay.items, missions: stars,
  };
  const t: TradeStats = { buys: 1, sells: 1, holdings: 4, limitFilled: 1, watchlist: 3, profitableSells: 1, hasEtf: true, tasks: 6 };
  const reached = ACH_HERE.filter((a) => !a.old && (([have, need]) => have >= need)(a.prog({ P, xp, lessonTotal: LESSONS.length, t })));
  return coins + reached.reduce((s, a) => s + a.coins, 0);
}

describe('Badge-Preise passen zu den Münzen aus dem Lernen', () => {
  it('nach Kapitel 1 reicht es für ein schlichtes Badge', () => {
    expect(maxCoinsAfter(1)).toBeGreaterThanOrEqual(Math.min(...pricesOf(0)));
  });

  it('epische und legendäre Badges kann man nach Kapitel 1 noch nicht kaufen', () => {
    expect(maxCoinsAfter(1)).toBeLessThan(Math.min(...pricesOf(2), ...pricesOf(3)));
  });

  it('legendäre Badges brauchen mehr als zwei Kapitel', () => {
    expect(maxCoinsAfter(2)).toBeLessThan(Math.min(...pricesOf(3)));
  });

  it('bis zum Ende des Lernpfads ist jedes Badge erreichbar', () => {
    expect(maxCoinsAfter(CHAPTERS.length)).toBeGreaterThanOrEqual(Math.max(...badges.map((b) => b.c)));
  });
});

describe('Embleme', () => {
  const art = readFileSync(new URL('../../src/components/BadgeArt.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  it('jedes Badge im Shop hat ein Material und ein selbst gezeichnetes Symbol', () => {
    const missing = ITEMS.filter((it) => it.k === 'badge').filter((b) => !art.includes('\n  ' + b.e + ': { hi:') || !art.includes('\n  ' + b.e + ': (m, g, sh)'));
    expect(missing.map((b) => b.e)).toEqual([]);
  });
});
