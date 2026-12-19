import { beforeEach, describe, expect, it } from 'vitest';
import { LESSONS } from '../../src/components/Lessons';
import { LEVELS } from '../../src/lib/levels';
import { dayNumber, emptyProfile, markActive, rollover, weekNumber } from '../../src/lib/profile';
import * as L from '../src/learning/service';
import { setup } from './helpers';

let s: ReturnType<typeof setup>;
let ctx: L.LearningCtx;
const DAY = 864e5;

beforeEach(() => {
  s = setup();
  s.db.prepare("INSERT INTO users (id, username, display_name, password_hash, created_at) VALUES ('u1', 'u1', 'u1', 'x', 0)").run();
  L.initProfile(s.db, 'u1', 0);
  ctx = { db: s.db, userId: 'u1', now: s.clock.now(), tzOffset: 0, devTools: false };
});
const later = (days: number) => { ctx = { ...ctx, now: ctx.now + days * DAY }; };

describe('lessons and XP', () => {
  it('awards the lesson XP and coins on the first completion only', () => {
    const L1 = LESSONS[0];
    const r = L.completeLesson(ctx, L1.id, 0);
    expect(r.profile.xp).toBe(L1.xp);
    expect(r.events.xp).toBe(L1.xp);
    expect(r.profile.lessons).toEqual([L1.id]);
    expect(r.profile.perfect).toBe(1);
    expect(r.profile.coins).toBeGreaterThanOrEqual(20 + L1.coins);
    const again = L.completeLesson(ctx, L1.id, 0);
    expect(again.profile.xp).toBe(L1.xp + L.PRACTICE_XP);
    const third = L.completeLesson(ctx, L1.id, 0);
    expect(third.profile.xp).toBe(L1.xp + L.PRACTICE_XP); // practice XP once per lesson and day
  });

  it('does not count a lesson with mistakes as perfect', () => {
    expect(L.completeLesson(ctx, LESSONS[0].id, 2).profile.perfect).toBe(0);
  });

  it('enforces the unlock order', () => {
    expect(() => L.completeLesson(ctx, LESSONS[2].id, 0)).toThrow(L.LearningError);
    L.completeLesson(ctx, LESSONS[0].id, 0);
    L.completeLesson(ctx, LESSONS[1].id, 0);
    expect(L.completeLesson(ctx, LESSONS[2].id, 0).profile.lessons).toHaveLength(3);
  });

  it('rejects unknown lessons and invalid input', () => {
    expect(() => L.completeLesson(ctx, 'nope', 0)).toThrow('gibt es nicht');
    expect(() => L.completeLesson(ctx, LESSONS[0].id, -1)).toThrow(L.LearningError);
  });

  it('pays level rewards exactly once when XP crosses a level', () => {
    let r = L.completeLesson(ctx, LESSONS[0].id, 1); // 40 XP -> level 2
    expect(r.events.levelUp).toEqual({ lv: 2, lines: ['+' + LEVELS[1].coins + ' Münzen'] });
    expect(r.profile.lvlPaid).toBe(2);
    r = L.completeLesson(ctx, LESSONS[1].id, 1); // 90 XP, chapter 1 is not finished yet
    expect(r.events.levelUp).toBeNull();
    r = L.completeLesson(ctx, LESSONS[2].id, 1); // 140 XP and chapter 1 finished -> level 3, item panda
    expect(r.events.levelUp?.lv).toBe(3);
    expect(r.profile.owned).toContain('panda');
    r = L.completeLesson(ctx, LESSONS[2].id, 1);
    expect(r.events.levelUp).toBeNull();
  });

  it('unlocks achievements once and pays their coins', () => {
    const r = L.completeLesson(ctx, LESSONS[0].id, 0);
    expect(r.events.achievements).toEqual(expect.arrayContaining(['lesson1', 'perfect1']));
    const again = L.completeLesson(ctx, LESSONS[0].id, 0);
    expect(again.events.achievements).not.toContain('lesson1');
  });

  it('records every reward in the reward ledger so XP is reproducible', () => {
    L.completeLesson(ctx, LESSONS[0].id, 0);
    L.completeLesson(ctx, LESSONS[0].id, 0);
    const sum = s.db.prepare("SELECT SUM(xp) AS xp FROM reward_events WHERE user_id = 'u1'").get() as { xp: number };
    expect(sum.xp).toBe(L.getProfile(ctx).profile.xp);
  });
});

describe('daily goal and streak', () => {
  it('pays the daily goal bonus once per day', () => {
    const r = L.completeLesson(ctx, LESSONS[0].id, 0); // 40 XP >= goal 30
    expect(r.events.goalReached).toBe(true);
    expect(L.completeLesson(ctx, LESSONS[1].id, 0).events.goalReached).toBe(false);
    later(1);
    L.completeLesson(ctx, LESSONS[0].id, 0); // 5 practice XP, goal not reached
    expect(L.getProfile(ctx).profile.dayXp).toBe(5);
  });

  it('counts consecutive learning days and resets after a gap', () => {
    expect(L.completeLesson(ctx, LESSONS[0].id, 0).profile.streak).toBe(1);
    later(1);
    expect(L.completeLesson(ctx, LESSONS[1].id, 0).profile.streak).toBe(2);
    later(3);
    expect(L.getProfile(ctx).profile.streak).toBe(0);
    expect(L.completeLesson(ctx, LESSONS[2].id, 0).profile.streak).toBe(1);
  });

  it('uses a streak freeze for one missed day', () => {
    const p = markActive({ ...emptyProfile, freezes: 1 }, 100);
    const kept = rollover({ ...p, streak: 5 }, 102);
    expect(kept.streak).toBe(5);
    const n = markActive(kept, 102);
    expect(n.streak).toBe(6);
    expect(n.freezes).toBe(0);
  });

  it('covers several missed days with one freeze each', () => {
    const kept = rollover({ ...emptyProfile, streak: 5, lastDay: 100, freezes: 2 }, 103);
    expect(kept.streak).toBe(5);
    expect(kept.freezes).toBe(0);
    expect(markActive(kept, 103).streak).toBe(6);
  });

  it('ends the streak but keeps the freezes when they are not enough', () => {
    const n = rollover({ ...emptyProfile, streak: 5, lastDay: 100, freezes: 1 }, 103);
    expect(n.streak).toBe(0);
    expect(n.freezes).toBe(1);
    expect(markActive(n, 103).streak).toBe(1);
  });

  it('uses the freeze as soon as the app sees the missed day and reports it once', () => {
    L.completeLesson(ctx, LESSONS[0].id, 0);
    const raw = L.loadRaw(s.db, 'u1');
    s.db.prepare('UPDATE profiles SET data = ? WHERE user_id = ?').run(JSON.stringify({ ...raw, freezes: 1 }), 'u1');
    later(2); // ein Tag ohne Lernen dazwischen
    const r = L.getProfile(ctx);
    expect(r.events.frozen).toBe(1);
    expect(r.profile.freezes).toBe(0);
    expect(r.profile.streak).toBe(1);
    expect(L.getProfile(ctx).events.frozen).toBe(0);
    expect(L.completeLesson(ctx, LESSONS[1].id, 0).profile.streak).toBe(2);
  });

  it('starts the weekly XP count on Monday', () => {
    const sun = dayNumber(Date.UTC(2026, 10, 1, 12)), mon = dayNumber(Date.UTC(2026, 10, 2, 12));
    expect(weekNumber(mon)).toBe(weekNumber(sun) + 1);
    expect(weekNumber(mon + 6)).toBe(weekNumber(mon));
    const p = rollover({ ...emptyProfile, weekId: weekNumber(sun), weekXp: 80 }, mon);
    expect(p.weekXp).toBe(0);
  });
});

describe('rewards that are not lessons', () => {
  it('opens a chest once and only after its lesson', () => {
    expect(() => L.claimChest(ctx, 'k1-kiste')).toThrow('Schließe zuerst');
    L.completeLesson(ctx, 'inflation', 0);
    L.completeLesson(ctx, 'aktie', 0);
    const before = L.getProfile(ctx).profile.coins;
    expect(L.claimChest(ctx, 'k1-kiste').profile.coins).toBe(before + 15);
    expect(() => L.claimChest(ctx, 'k1-kiste')).toThrow('schon geöffnet');
  });

  it('caps and rate-limits boss rewards and rejects impossible results', () => {
    expect(() => L.bossResult(ctx, { won: true, hearts: 9, hits: 10, best: 5 })).toThrow(L.LearningError);
    const a = L.bossResult(ctx, { won: true, hearts: 3, hits: 6, best: 6 });
    expect(a.events.xp).toBe(40);
    const b = L.bossResult(ctx, { won: true, hearts: 3, hits: 6, best: 6 });
    expect(b.events.xp).toBe(0); // cooldown
  });

  it('gives the daily story reward once per day', () => {
    expect(L.storyDone(ctx).events.coins).toBeGreaterThanOrEqual(10);
    expect(L.storyDone(ctx).events.coins).toBe(0);
  });

  it('only sells items for enough coins and only equips owned items', () => {
    expect(() => L.shop(ctx, 'diamond')).toThrow('Nicht genug Münzen');
    expect(() => L.patchProfile(ctx, { avatar: 'lion' })).toThrow('gehört dir noch nicht');
    expect(() => L.shop(ctx, 'fox')).toThrow('Nicht genug Münzen'); // 30 coins, start with 20
    expect(L.getProfile(ctx).profile.coins).toBe(20); // rolled back, nothing charged
    L.completeLesson(ctx, LESSONS[0].id, 0);
    const before = L.getProfile(ctx).profile.coins;
    const r = L.shop(ctx, 'fox');
    expect(r.profile.avatar).toBe('fox');
    expect(r.profile.coins).toBe(before - 30);
    expect(L.shop(ctx, 'robot').profile.avatar).toBe('robot'); // re-equipping is free
  });

  it('ignores earned fields in profile patches', () => {
    const r = L.patchProfile(ctx, { xp: 99999, coins: 99999, lessons: ['x'], onboarded: true, level: 3 });
    expect(r.profile.xp).toBe(0);
    expect(r.profile.coins).toBe(20);
    expect(r.profile.lessons).toEqual([]);
    expect(r.profile.level).toBe(3);
    expect(L.patchProfile(ctx, { level: 1 }).profile.level).toBe(3); // only during onboarding
  });

  it('keeps developer tools off unless enabled', () => {
    expect(() => L.patchProfile(ctx, { unlockAll: true })).toThrow('Entwicklermodus');
    expect(() => L.resetPath(ctx)).toThrow('Entwicklermodus');
  });
});

describe('Mini-Übungen', () => {
  const chartLesson = LESSONS.findIndex((l) => l.quiz.some((q) => q.drill === 'chart'));
  it('gibt Extra-XP nur beim ersten Lösen und nur, wenn die Lektion offen ist', () => {
    expect(() => L.completeDrill(ctx, 'chart')).toThrow('Lektion davor');
    for (let k = 0; k < chartLesson; k++) L.completeLesson(ctx, LESSONS[k].id, 0);
    const before = L.getProfile(ctx).profile.xp;
    const first = L.completeDrill(ctx, 'chart');
    expect(first.events.xp).toBe(15);
    expect(first.profile.xp).toBe(before + 15);
    expect(first.profile.drills).toEqual(['chart']);
    const again = L.completeDrill(ctx, 'chart');
    expect(again.events.xp).toBe(0);
    expect(again.profile.drills).toEqual(['chart']);
  });

  it('kennt nur echte Übungen', () => {
    expect(() => L.completeDrill(ctx, 'gibtsnicht')).toThrow('Übung gibt es nicht');
  });
});

describe('Zeitreise-Missionen', () => {
  it('belohnt nur neue Sterne und nur nach der passenden Lektion', () => {
    expect(() => L.completeMission(ctx, 'start', 2)).toThrow('passende Lektion');
    L.completeLesson(ctx, 'inflation', 0);
    L.completeLesson(ctx, 'aktie', 0);
    const first = L.completeMission(ctx, 'start', 2);
    // 20 Münzen für zwei Sterne (dazu können Münzen aus Level-up oder Abzeichen kommen, die die 15 XP auslösen)
    expect(first.events.coins).toBeGreaterThanOrEqual(20);
    expect(first.events.xp).toBe(15);
    expect(first.profile.missions).toEqual({ start: 2 });
    const same = L.completeMission(ctx, 'start', 2);
    expect(same.events.coins).toBe(0);
    expect(same.events.xp).toBe(0);
    const coins = L.getProfile(ctx).profile.coins;
    const better = L.completeMission(ctx, 'start', 3);
    expect(better.profile.coins - coins).toBeGreaterThanOrEqual(10);
    expect(better.events.xp).toBe(0);
    expect(better.profile.missions).toEqual({ start: 3 });
  });

  it('prüft Mission und Sterne', () => {
    expect(() => L.completeMission(ctx, 'gibtsnicht', 3)).toThrow('Mission gibt es nicht');
    expect(() => L.completeMission(ctx, 'start', 4)).toThrow('Ungültiges Ergebnis');
  });
});
