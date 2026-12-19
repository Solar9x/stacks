import { beforeEach, describe, expect, it, vi } from 'vitest';

// Der Speicher des Handys liegt hier in einer Variablen, so lässt sich ein alter Lernstand laden
const disk = vi.hoisted(() => ({ v: {} as Record<string, string> }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async (k: string) => disk.v[k] ?? null, setItem: async (k: string, s: string) => { disk.v[k] = s; } } }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));

import { LESSONS } from '../../src/components/Lessons';
import { BOSS_HEARTS, winReward } from '../../src/lib/boss';
import { CHAPTERS } from '../../src/lib/chapters';
import { DRILL_XP } from '../../src/lib/drills';
import { LEVELS, levelNow, levelOf, levelPay, levelPct, MAX_LEVEL, missing, needText, nf, progressText, rewardItem, stepsTo, withLevelItems } from '../../src/lib/levels';
import { emptyProfile, type Profile } from '../../src/lib/profile';
import { FREE, ITEMS } from '../../src/lib/shop';
import { MISSIONS, missionReward } from '../../src/lib/timetravel';
import * as L from '../src/learning/service';
import { setup } from './helpers';

const byId = new Map(LESSONS.map((l) => [l.id, l]));
const lessonsOf = (n: number) => CHAPTERS.slice(0, n).flatMap((c) => c.lessons);
const missionsOf = (n: number) => MISSIONS.filter((m) => lessonsOf(n).includes(m.lesson));
// Stand nach n Kapiteln ohne Wiederholen: jede Lektion einmal, jede Übung in den Lektionen, jeder Boss einmal besiegt
// (ein Leben verloren) und jede passende Mission mit zwei Sternen
function after(n: number) {
  const ids = lessonsOf(n), chs = CHAPTERS.slice(0, n);
  let xp = 0;
  for (const id of ids) { const l = byId.get(id)!; xp += l.xp + l.quiz.filter((q) => q.drill).length * DRILL_XP; }
  for (const m of chs.flatMap((c) => c.miles)) if (m.kind === 'boss') xp += winReward(BOSS_HEARTS - 1, 5).xp;
  xp += missionsOf(n).length * missionReward(0, 2).xp;
  return { xp, lessons: ids, missions: Object.fromEntries(missionsOf(n).map((m) => [m.id, 2])) };
}

describe('Level-Kurve', () => {
  it('beginnt bei 0, und jeder Abstand ist größer als der davor', () => {
    expect(LEVELS[0].at).toBe(0);
    const gaps = LEVELS.slice(1).map((l, k) => l.at - LEVELS[k].at);
    for (let k = 1; k < gaps.length; k++) expect(gaps[k]).toBeGreaterThan(gaps[k - 1]);
    expect(gaps[gaps.length - 1]).toBeGreaterThanOrEqual(gaps[0] * 20);
  });

  it('die erste Lektion bringt das zweite Level, damit man sofort sieht, wie es geht', () => {
    const l = LESSONS[0];
    expect(levelOf({ xp: l.xp, lessons: [l.id] })).toBe(2);
  });

  it('am Anfang gibt es pro Kapitel höchstens ein Level und nach zwei Kapiteln ist noch lange nicht Schluss', () => {
    expect(levelOf(after(1))).toBe(3);
    expect(levelOf(after(2))).toBe(4);
    for (let n = 1; n <= CHAPTERS.length; n++) expect(levelOf(after(n))).toBeLessThanOrEqual(n + 2);
  });

  it('Level 10 gehört zum Ende des Lernpfads, die beiden letzten brauchen mehr als einmal durchlernen', () => {
    const end = after(CHAPTERS.length);
    expect(levelOf(end)).toBe(9);
    expect(LEVELS[9].at - end.xp).toBeLessThanOrEqual(250); // Es fehlt nur noch wenig: ein paar Storys und Wiederholungen
    expect(LEVELS[9].at - end.xp).toBeGreaterThan(0);
    expect(levelOf({ ...end, xp: LEVELS[9].at })).toBe(10);
    expect(levelOf({ ...end, xp: 99999 })).toBe(10); // ohne die Sterne geht es nicht weiter
    const st = (n: number) => Object.fromEntries(MISSIONS.map((m, k) => [m.id, k < n ? 3 : 2]));
    expect(levelOf({ ...end, xp: 99999, missions: st(4) })).toBe(11);
    expect(levelOf({ ...end, xp: 99999, missions: st(MISSIONS.length) })).toBe(MAX_LEVEL);
  });
});

describe('Lernschritte', () => {
  it('XP allein reichen nicht: Ohne abgeschlossenes Kapitel ist bei Level 2 Schluss', () => {
    expect(levelOf({ xp: 99999, lessons: [] })).toBe(2);
    expect(levelOf({ xp: 99999, lessons: lessonsOf(1) })).toBe(3);
    expect(levelOf({ xp: 99999, lessons: lessonsOf(13) })).toBe(6); // ohne Zeitreise
  });

  it('werden nie leichter und sind immer möglich', () => {
    for (let k = 1; k < LEVELS.length; k++) {
      const a = LEVELS[k - 1].need || {}, b = LEVELS[k].need || {};
      expect(b.ch || 0).toBeGreaterThanOrEqual(a.ch || 0);
      expect(b.mi || 0).toBeGreaterThanOrEqual(a.mi || 0);
      expect(b.st || 0).toBeGreaterThanOrEqual(a.st || 0);
      // Die Missionen sind nach den verlangten Kapiteln schon offen
      expect(missionsOf(b.ch || 0).length).toBeGreaterThanOrEqual(b.mi || 0);
      expect(b.ch || 0).toBeLessThanOrEqual(CHAPTERS.length);
      expect(b.st || 0).toBeLessThanOrEqual(MISSIONS.length * 3);
    }
  });

  it('zählen nur ganze Kapitel, auch im alten Format (lessonDone steht für „aktie“)', () => {
    const l = lessonsOf(1);
    expect(levelOf({ xp: 200, lessons: l.slice(0, 2) })).toBe(2);
    expect(levelOf({ xp: 200, lessons: l.filter((x) => x !== 'aktie') })).toBe(2);
    expect(levelOf({ xp: 200, lessons: l.filter((x) => x !== 'aktie'), lessonDone: true })).toBe(3);
  });

  it('mit Konto gibt es keine Zeitreise, dann zählen nur XP und Kapitel', () => {
    expect(levelOf({ xp: 99999, lessons: lessonsOf(13) }, false)).toBe(MAX_LEVEL);
    expect(stepsTo({ xp: 0 }, 7, false).map((s) => s.k)).toEqual(['xp', 'ch']);
    expect(stepsTo({ xp: 0 }, 7, true).map((s) => s.k)).toEqual(['xp', 'ch', 'mi']);
    expect(stepsTo({ xp: 0 }, MAX_LEVEL + 1)).toEqual([]);
  });

  it('sagen, was als Nächstes fehlt', () => {
    expect(needText(2, true)).toBe('ab 40 XP');
    expect(needText(3, true)).toBe('ab 140 XP · 1 Kapitel');
    expect(needText(7, true)).toBe('ab 1.350 XP · 6 Kapitel · 3 Missionen');
    expect(needText(7, false)).toBe('ab 1.350 XP · 6 Kapitel');
    const p = { xp: 920, lessons: lessonsOf(4), missions: { start: 3, korb: 1 } };
    expect(missing(p, 7, true)).toBe('Noch 430 XP');
    expect(missing({ ...p, xp: 1350 }, 7, true)).toBe('Noch 2 Kapitel');
    expect(missing({ ...p, xp: 1350, lessons: lessonsOf(6) }, 7, true)).toBe('Noch 1 Mission');
    expect(missing({ ...p, xp: 1350, lessons: lessonsOf(6), missions: { start: 1, korb: 1, schneeball: 1 } }, 7, true)).toBe('');
    expect(nf(5100)).toBe('5.100');
    expect(nf(920)).toBe('920');
  });

  it('der Satz unter dem Balken nennt erst die XP, dann den fehlenden Lernschritt', () => {
    const p = { xp: 920, lessons: lessonsOf(4), missions: { start: 3, korb: 1, schneeball: 1 } };
    expect(progressText(p, 6)).toBe('Noch 430 XP bis Level 7');
    expect(progressText({ ...p, xp: 1350 }, 6)).toBe('Noch 2 Kapitel bis Level 7');
    expect(progressText({ ...p, xp: 5230 }, MAX_LEVEL)).toBe('5.230 XP · Höchstes Level');
  });

  it('ein Level geht nie verloren, auch nicht durch die neuen Regeln', () => {
    expect(levelNow({ xp: 270, lessons: lessonsOf(1), level: 6 })).toBe(6); // früher verdient
    expect(levelNow({ xp: 1400, lessons: lessonsOf(6), missions: { start: 1, korb: 1, schneeball: 1 }, level: 6 })).toBe(7);
    expect(levelNow({ xp: 0 })).toBe(1);
    expect(levelNow({ xp: 0, level: 99 })).toBe(MAX_LEVEL);
  });
});

describe('Balken', () => {
  it('läuft von 0 bis 100 und bleibt in der Mitte der Grenzen', () => {
    expect(levelPct(0, 1)).toBe(0);
    expect(levelPct(20, 1)).toBe(50);
    expect(levelPct(1125, 6)).toBe(50);
    expect(levelPct(99999, 6)).toBe(100);
    expect(levelPct(0, MAX_LEVEL)).toBe(100);
  });
  it('bewegt sich auch, wenn jemand sein Level noch nach den alten Regeln bekommen hat', () => {
    expect(levelPct(270, 6)).toBe(20); // Level 6 mit 270 XP: früher normal, heute braucht es 900
    expect(levelPct(300, 6)).toBeGreaterThan(levelPct(270, 6));
  });
});

describe('Belohnungen', () => {
  const value = (k: number) => LEVELS[k].coins + (rewardItem(LEVELS[k])?.c || 0);

  it('jede ist mehr wert als die davor, und ganz oben wartet etwas, das man nicht kaufen kann', () => {
    for (let k = 2; k < LEVELS.length; k++) expect(LEVELS[k].coins).toBeGreaterThan(LEVELS[k - 1].coins);
    for (let k = 2; k < LEVELS.length - 1; k++) expect(value(k)).toBeGreaterThan(value(k - 1));
    expect(rewardItem(LEVELS[MAX_LEVEL - 1])?.only).toBe(true);
  });

  it('jeder Artikel steht im Shop, kostet dort etwas und kommt nur einmal vor', () => {
    const ids = LEVELS.flatMap((l) => (l.item ? [l.item] : []));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) { expect(ITEMS.some((it) => it.id === id)).toBe(true); expect(FREE.has(id)).toBe(false); }
    // Was es nur für ein Level gibt, gibt es auch wirklich auf diesem Level
    for (const it of ITEMS.filter((x) => x.lvl)) expect(LEVELS[it.lvl! - 1]?.item).toBe(it.id);
    for (const l of LEVELS) if (l.item) expect(rewardItem(l)!.only || rewardItem(l)!.c > 0).toBe(true);
  });

  it('zahlt alle Level auf dem Weg, jedes genau einmal', () => {
    const a = levelPay(1, 3, []), b = levelPay(3, 4, a.items), both = levelPay(1, 4, []);
    expect(a.coins + b.coins).toBe(both.coins);
    expect([...a.items, ...b.items]).toEqual(both.items);
    expect(a.lines).toEqual(['+10 Münzen', '+15 Münzen und Avatar DJ']);
    expect(levelPay(4, 4, [])).toEqual({ coins: 0, items: [], lines: [] });
  });

  it('wer den Artikel schon gekauft hat, bekommt seinen Preis in Münzen', () => {
    const l = LEVELS[6], it = rewardItem(l)!, r = levelPay(6, 7, [it.id]);
    expect(r.items).toEqual([]);
    expect(r.coins).toBe(l.coins + it.c);
    expect(r.lines).toEqual(['+60 Münzen', '+180 Münzen, weil du das hast: Badge Schild']);
  });

  it('fehlende Sachen aus erreichten Leveln kommen dazu, sonst bleibt der Besitz unverändert', () => {
    expect(withLevelItems(['crown', 'panda', 'nacht', 'rocket'], 6)).toEqual(['crown', 'panda', 'nacht', 'rocket', 'cyber']);
    const full = ['panda', 'nacht', 'rocket', 'cyber'];
    expect(withLevelItems(full, 6)).toBe(full);
    expect(withLevelItems([], 1)).toEqual([]);
  });
});

// So sah ein Stand nach den alten Regeln aus: 920 XP, aber erst zwei Kapitel, Level 6 (damals das höchste) schon bezahlt
const OLD: Profile = {
  ...emptyProfile, name: 'Mia Sommer', onboarded: true, xp: 920, coins: 15, streak: 5, freezes: 5, avatar: 'frog', badge: 'diamond', quizzes: 60, perfect: 3,
  lessons: lessonsOf(2), lvlPaid: 6, owned: ['panda', 'nacht', 'rocket', 'crown', 'frog', 'diamond'], chests: ['k1-kiste', 'k2-kiste'],
  ach: ['streak3', 'lesson1', 'lesson5', 'perfect1', 'xp100', 'savefox', 'collect3', 'tt1', 'tt3'], missions: { start: 3 },
};

describe('Lernstand aus der Zeit vor den neuen Leveln', () => {
  it('niemand fällt zurück, egal wie viele XP heute nötig wären', () => {
    for (const [xp, paid] of [[25, 2], [60, 3], [100, 4], [160, 5], [250, 6]]) expect(levelOf({ xp, lessons: [], lvlPaid: paid })).toBe(paid);
    expect(levelOf(OLD)).toBe(6);
  });

  it('das nächste Level kommt erst mit XP, Kapiteln und Missionen nach den neuen Regeln', () => {
    expect(levelOf({ ...OLD, xp: 5000 })).toBe(6);
    expect(levelOf({ ...OLD, xp: 1350, lessons: lessonsOf(6) })).toBe(6);
    expect(levelOf({ ...OLD, xp: 1350, lessons: lessonsOf(6), missions: { start: 3, korb: 1, schneeball: 2 } })).toBe(7);
  });

  describe('in der App', () => {
    let api: (method: string, path: string, body?: any) => Promise<any>;
    const start = async (profile: Profile) => {
      disk.v = { 'divito:local:v1': JSON.stringify({ profile, rewards: [], created: 1 }) };
      vi.resetModules();
      api = (await import('../../src/lib/localApi')).localApi;
    };
    beforeEach(() => start(OLD));

    it('behält alles, zahlt nichts doppelt und ergänzt nur das neue Geschenk von Level 6', async () => {
      const a = await api('GET', '/api/me');
      expect(a.events.levelUp).toBeNull();
      expect(a.profile).toMatchObject({ xp: 920, coins: 15, lvlPaid: 6, streak: 5, freezes: 5, avatar: 'frog', badge: 'diamond', lessons: OLD.lessons, chests: OLD.chests, missions: OLD.missions });
      expect(a.profile.owned).toEqual([...OLD.owned, 'cyber']);
      const b = await api('GET', '/api/me');
      expect(b.profile).toEqual(a.profile);
      expect(JSON.parse(disk.v['divito:local:v1']).profile).toEqual(a.profile);
    });

    it('zahlt Level 7 einmal, sobald die Lernschritte geschafft sind', async () => {
      await start({ ...OLD, xp: 1340, lessons: lessonsOf(6), missions: { start: 3, korb: 2 } });
      expect((await api('GET', '/api/me')).profile.lvlPaid).toBe(6);
      const before = (await api('GET', '/api/me')).profile;
      const r = await api('POST', '/api/learning/missions/schneeball/complete', { stars: 1 });
      expect(r.events.levelUp).toEqual({ lv: 7, lines: ['+60 Münzen und Badge Schild'] });
      expect(r.profile.owned).toContain('shield');
      expect(r.profile.coins).toBe(before.coins + r.events.coins);
      expect((await api('GET', '/api/me')).events.levelUp).toBeNull();
    });

    it('verkauft kein Badge, das es nur für ein Level gibt', async () => {
      await start({ ...OLD, coins: 9999 });
      await expect(api('POST', '/api/shop/laurel')).rejects.toThrow('nur als Belohnung für Level 12');
      await start({ ...OLD, owned: [...OLD.owned, 'laurel'] });
      expect((await api('POST', '/api/shop/laurel')).profile.badge).toBe('laurel');
    });
  });

  it('auf dem Server gelten dieselben Regeln, nur ohne Zeitreise', () => {
    const s = setup();
    s.db.prepare("INSERT INTO users (id, username, display_name, password_hash, created_at) VALUES ('u1', 'u1', 'u1', 'x', 0)").run();
    const put = (p: Profile) => s.db.prepare('INSERT INTO profiles (user_id, data, updated_at) VALUES (?, ?, 0) ON CONFLICT (user_id) DO UPDATE SET data = excluded.data').run('u1', JSON.stringify(p));
    const ctx: L.LearningCtx = { db: s.db, userId: 'u1', now: s.clock.now(), tzOffset: 0, devTools: false };
    put(OLD);
    const a = L.getProfile(ctx);
    expect(a.events.levelUp).toBeNull();
    expect(a.profile).toMatchObject({ xp: 920, coins: 15, lvlPaid: 6 });
    expect(a.profile.owned).toEqual([...OLD.owned, 'cyber']);
    put({ ...OLD, xp: 1350, lessons: lessonsOf(6), missions: {} });
    expect(L.getProfile(ctx).events.levelUp?.lv).toBe(7);
    expect(L.getProfile(ctx).events.levelUp).toBeNull();
    put({ ...OLD, coins: 9999 });
    expect(() => L.shop(ctx, 'laurel')).toThrow('nur als Belohnung für Level 12');
  });
});
