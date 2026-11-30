import { tx, type DB } from '../db';
import { LESSONS } from '../../../src/components/Lessons';
import { ACH, isDone as achDone, type TradeStats } from '../../../src/lib/achievements';
import { loseReward, winReward, BOSS_HEARTS } from '../../../src/lib/boss';
import { CHAPTERS, buildChapters, unlocked } from '../../../src/lib/chapters';
import { GLOSSARY } from '../../../src/lib/glossary';
import { LEVELS, levelOf } from '../../../src/lib/levels';
import type { Depot } from '../../../src/lib/market';
import { applyHeartRegen, dayNumber, DAILY_GOALS, emptyProfile, freshProfile, gainOneHeart, loseOneHeart, markActive, migrateProfile, rollover, type Profile } from '../../../src/lib/profile';
import { FREE, ITEMS, slotValue } from '../../../src/lib/shop';
import { BOSS_COOLDOWN_MS, BOSS_DAILY_REWARDS, GOAL_BONUS_COINS, HEARTS_MAX, PRACTICE_XP, STORY_COINS, STORY_XP } from '../../../src/lib/gameConfig';

export { PRACTICE_XP, BOSS_COOLDOWN_MS, BOSS_DAILY_REWARDS, GOAL_BONUS_COINS };
export const STORY = { xp: STORY_XP, coins: STORY_COINS };

export class LearningError extends Error {
  constructor(public status: 403 | 409 | 422, public code: string, message: string) {
    super(message);
  }
}

export type Events = { levelUp: { lv: number; lines: string[] } | null; achievements: string[]; goalReached: boolean; xp: number; coins: number };
type Ctx = { db: DB; userId: string; now: number; tzOffset: number; devTools: boolean };

const today = (c: Ctx) => dayNumber(c.now, c.tzOffset);
const lessonIndex = (id: string) => LESSONS.findIndex((l) => l.id === id);

export function loadRaw(db: DB, userId: string): Profile {
  const row = db.prepare('SELECT data FROM profiles WHERE user_id = ?').get(userId) as { data: string } | undefined;
  return migrateProfile(row ? JSON.parse(row.data) : null);
}
function save(db: DB, userId: string, p: Profile, now: number) {
  db.prepare('INSERT INTO profiles (user_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at').run(userId, JSON.stringify(p), now);
}
function simGame(db: DB, userId: string): Depot | null {
  const r = db.prepare('SELECT data FROM sim_games WHERE user_id = ?').get(userId) as { data: string | null } | undefined;
  return r?.data ? JSON.parse(r.data) : null;
}

export function tradeStats(db: DB, userId: string): TradeStats {
  const one = (sql: string) => (db.prepare(sql).get(userId) as { n: number }).n;
  return {
    buys: one("SELECT COUNT(*) AS n FROM orders WHERE user_id = ? AND status = 'filled' AND side = 'buy'"),
    sells: one("SELECT COUNT(*) AS n FROM orders WHERE user_id = ? AND status = 'filled' AND side = 'sell'"),
    holdings: one('SELECT COUNT(*) AS n FROM positions WHERE user_id = ?'),
    limitFilled: one("SELECT COUNT(*) AS n FROM orders WHERE user_id = ? AND status = 'filled' AND type = 'limit'"),
    watchlist: one('SELECT COUNT(*) AS n FROM watchlist WHERE user_id = ?'),
    profitableSells: one("SELECT COUNT(*) AS n FROM orders WHERE user_id = ? AND status = 'filled' AND side = 'sell' AND CAST(realized_pnl AS REAL) > 0"),
    hasEtf: one("SELECT COUNT(*) AS n FROM orders WHERE user_id = ? AND status = 'filled' AND side = 'buy' AND instrument_type = 'ETF'") > 0,
  };
}

function rewardEvent(c: Ctx, source: string, ref: string | null, xp: number, coins: number) {
  c.db.prepare('INSERT INTO reward_events (user_id, ts, day, source, ref, xp, coins) VALUES (?, ?, ?, ?, ?, ?, ?)').run(c.userId, c.now, today(c), source, ref, xp, coins);
}

// XP always flows through here: streak, daily goal, weekly league and level rewards.
function grant(c: Ctx, p: Profile, ev: Events, source: string, ref: string | null, xp: number, coins: number): Profile {
  let n = { ...p, xp: p.xp + xp, weekXp: p.weekXp + xp, dayXp: p.dayXp + xp, coins: p.coins + coins };
  if (xp > 0) {
    n = markActive(n, today(c));
    if (n.dayXp >= n.dailyGoal && n.goalDay !== today(c)) {
      n.goalDay = today(c);
      n.coins += GOAL_BONUS_COINS;
      ev.goalReached = true;
      ev.coins += GOAL_BONUS_COINS;
      rewardEvent(c, 'daily_goal', null, 0, GOAL_BONUS_COINS);
    }
  }
  ev.xp += xp;
  ev.coins += coins;
  if (xp || coins) rewardEvent(c, source, ref, xp, coins);
  return n;
}

function levelUps(c: Ctx, p: Profile, ev: Events): Profile {
  const xl = levelOf(p.xp);
  if (xl <= (p.lvlPaid || 1)) return p;
  let coins = 0;
  const items: string[] = [], lines: string[] = [];
  for (let k = p.lvlPaid || 1; k < xl; k++) {
    const l = LEVELS[k];
    coins += l.coins;
    lines.push('+' + l.coins + ' Münzen' + (l.itemName ? ' und ' + l.itemName : ''));
    if (l.item) items.push(l.item);
  }
  ev.levelUp = { lv: xl, lines };
  ev.coins += coins;
  if (coins) rewardEvent(c, 'level', String(xl), 0, coins);
  return { ...p, lvlPaid: xl, coins: p.coins + coins, owned: [...new Set([...p.owned, ...items])] };
}

export function achievements(c: Ctx, p: Profile, ev: Events): Profile {
  let n = p;
  const ctxBase = { d: simGame(c.db, c.userId), lessonTotal: LESSONS.length, t: tradeStats(c.db, c.userId) };
  // Coins from one badge can complete another (for example "Sparfuchs"), so evaluate until stable.
  for (let round = 0; round < 4; round++) {
    const fresh = ACH.filter((a) => !n.ach.includes(a.id) && achDone(a, { ...ctxBase, P: n, xp: n.xp }));
    if (!fresh.length) break;
    const coins = fresh.reduce((t, a) => t + a.coins, 0);
    n = { ...n, ach: [...n.ach, ...fresh.map((a) => a.id)], coins: n.coins + coins };
    ev.achievements.push(...fresh.map((a) => a.id));
    ev.coins += coins;
    for (const a of fresh) rewardEvent(c, 'achievement', a.id, 0, a.coins);
  }
  return n;
}

// Wraps one learning action: load + day rollover, mutate, level/achievement rewards, save. Atomic.
function action(c: Ctx, f: (p: Profile, ev: Events) => Profile) {
  return tx(c.db, () => {
    const ev: Events = { levelUp: null, achievements: [], goalReached: false, xp: 0, coins: 0 };
    let p = applyHeartRegen(rollover(loadRaw(c.db, c.userId), today(c)), c.now);
    p = f(p, ev);
    p = levelUps(c, p, ev);
    p = achievements(c, p, ev);
    save(c.db, c.userId, p, c.now);
    return { profile: p, events: ev };
  });
}

export function getProfile(c: Ctx) {
  return action(c, (p) => p);
}

export function completeLesson(c: Ctx, lessonId: string, mistakes: number) {
  const k = lessonIndex(lessonId);
  if (k < 0 || LESSONS[k].soon) throw new LearningError(422, 'unknown_lesson', 'Diese Lektion gibt es nicht.');
  if (!Number.isInteger(mistakes) || mistakes < 0 || mistakes > 200) throw new LearningError(422, 'invalid', 'Ungültige Fehlerzahl.');
  return action(c, (p, ev) => {
    const done = (id: string) => p.lessons.includes(id) || (id === 'aktie' && p.lessonDone);
    if (!unlocked(k, LESSONS, done, c.devTools && p.unlockAll, p.bosses)) {
      const earlierDone = k > 0 && done(LESSONS[k - 1].id);
      throw new LearningError(403, 'locked', earlierDone ? 'Zuerst den Boss am Ende des Kapitels schaffen.' : 'Schließe zuerst die Lektion davor ab.');
    }
    const L = LESSONS[k];
    if (!done(L.id) && p.hearts <= 0) throw new LearningError(403, 'no_hearts', 'Keine Herzen mehr. Warte kurz, wiederhole eine geschaffte Lektion oder kauf ein Herz mit Münzen.');
    const prog = { ...p.prog };
    delete prog[L.id];
    let n: Profile = { ...p, prog, quizzes: p.quizzes + 1 };
    if (!done(L.id)) {
      c.db.prepare('INSERT OR IGNORE INTO lesson_completions (user_id, lesson_id, completed_at, mistakes) VALUES (?, ?, ?, ?)').run(c.userId, L.id, c.now, mistakes);
      n = { ...n, lessons: [...n.lessons, L.id], perfect: n.perfect + (mistakes === 0 ? 1 : 0) };
      return grant(c, n, ev, 'lesson', L.id, L.xp, L.coins);
    }
    const practiced = c.db.prepare("SELECT 1 FROM reward_events WHERE user_id = ? AND source = 'practice' AND ref = ? AND day = ?").get(c.userId, L.id, today(c));
    return gainOneHeart(grant(c, n, ev, 'practice', L.id, practiced ? 0 : PRACTICE_XP, 0), c.now);
  });
}

export function claimChest(c: Ctx, chestId: string) {
  const mile = CHAPTERS.flatMap((ch) => ch.miles).find((m) => m.id === chestId && m.kind === 'chest');
  if (!mile) throw new LearningError(422, 'unknown_chest', 'Diese Schatztruhe gibt es nicht.');
  return action(c, (p, ev) => {
    if (p.chests.includes(mile.id)) throw new LearningError(409, 'claimed', 'Diese Truhe hast du schon geöffnet.');
    if (!p.lessons.includes(mile.after)) throw new LearningError(403, 'locked', 'Schließe zuerst die Lektion davor ab.');
    return grant(c, { ...p, chests: [...p.chests, mile.id] }, ev, 'chest', mile.id, 0, mile.coins || 0);
  });
}

// The boss fight runs on the device, so the result is plausibility-checked, capped and rate limited.
export function bossResult(c: Ctx, r: { won: boolean; hearts: number; hits: number; best: number; bossId: string }) {
  const int = (v: number, max: number) => Number.isInteger(v) && v >= 0 && v <= max;
  const path = buildChapters(LESSONS.map((l) => l.id));
  const chapter = path.find((ch) => ch.miles.some((m) => m.kind === 'boss' && m.id === r.bossId));
  if (!chapter || !int(r.hearts, BOSS_HEARTS) || !int(r.hits, 30) || !int(r.best, 30) || r.best > r.hits || (r.won && r.hearts < 1)) {
    throw new LearningError(422, 'invalid', 'Ungültiges Boss-Ergebnis.');
  }
  return action(c, (p, ev) => {
    const done = (id: string) => p.lessons.includes(id) || (id === 'aktie' && p.lessonDone);
    if (!c.devTools && !chapter.lessons.every(done)) throw new LearningError(403, 'locked', 'Dieser Boss ist noch nicht freigeschaltet.');
    if (r.won && p.hearts <= 0) throw new LearningError(403, 'no_hearts', 'Keine Herzen mehr. Warte kurz, wiederhole eine geschaffte Lektion oder kauf ein Herz mit Münzen.');
    const last = c.db.prepare("SELECT ts FROM reward_events WHERE user_id = ? AND source = 'boss' ORDER BY ts DESC LIMIT 1").get(c.userId) as { ts: number } | undefined;
    const todayCount = (c.db.prepare("SELECT COUNT(*) AS n FROM reward_events WHERE user_id = ? AND source = 'boss' AND day = ?").get(c.userId, today(c)) as { n: number }).n;
    const passed = r.won && !p.bosses.includes(r.bossId) ? [...p.bosses, r.bossId] : p.bosses;
    const n = { ...p, bosses: passed, bossBest: Math.max(p.bossBest, r.best) };
    if ((last && c.now - last.ts < BOSS_COOLDOWN_MS) || todayCount >= BOSS_DAILY_REWARDS) return n;
    const w = r.won ? winReward(r.hearts, r.best) : loseReward(r.hits);
    return grant(c, n, ev, 'boss', r.won ? 'win' : 'lose', w.xp, w.coins);
  });
}

export function storyDone(c: Ctx) {
  return action(c, (p, ev) => {
    if (p.storyDay === today(c)) return p;
    return grant(c, { ...p, storyDay: today(c) }, ev, 'story', null, STORY.xp, STORY.coins);
  });
}

const CONSUMABLE = new Set(['freeze', 'heart', 'hint']);

export function loseHeart(c: Ctx) {
  return action(c, (p) => loseOneHeart(p, c.now));
}

export function useHint(c: Ctx) {
  return action(c, (p) => {
    if (p.hints > 0) return { ...p, hints: p.hints - 1 };
    const price = ITEMS.find((x) => x.id === 'hint')?.c ?? 0;
    if (p.coins < price) throw new LearningError(409, 'no_coins', 'Nicht genug Münzen für einen Hinweis.');
    c.db.prepare('INSERT INTO reward_events (user_id, ts, day, source, ref, xp, coins) VALUES (?, ?, ?, ?, ?, ?, ?)').run(c.userId, c.now, today(c), 'shop', 'hint', 0, -price);
    return { ...p, coins: p.coins - price };
  });
}

export function shop(c: Ctx, itemId: string) {
  const it = ITEMS.find((x) => x.id === itemId);
  if (!it) throw new LearningError(422, 'unknown_item', 'Diesen Artikel gibt es nicht.');
  return action(c, (p) => {
    const has = p.owned.includes(it.id) || FREE.has(it.id);
    if (!CONSUMABLE.has(it.k) && has) {
      if (it.k === 'extra') return p;
      return { ...p, [it.k]: slotValue(it) };
    }
    if (p.coins < it.c) throw new LearningError(409, 'no_coins', 'Nicht genug Münzen.');
    if (it.k === 'heart' && p.hearts >= HEARTS_MAX) throw new LearningError(409, 'full', 'Deine Herzen sind schon voll.');
    c.db.prepare('INSERT INTO reward_events (user_id, ts, day, source, ref, xp, coins) VALUES (?, ?, ?, ?, ?, ?, ?)').run(c.userId, c.now, today(c), 'shop', it.id, 0, -it.c);
    const paid = { ...p, coins: p.coins - it.c };
    if (it.k === 'freeze') return { ...paid, freezes: paid.freezes + 1 };
    if (it.k === 'heart') return gainOneHeart(paid, c.now);
    if (it.k === 'hint') return { ...paid, hints: paid.hints + 1 };
    if (it.k === 'extra') return { ...paid, owned: [...paid.owned, it.id] };
    return { ...paid, owned: [...paid.owned, it.id], [it.k]: slotValue(it) };
  });
}

const GLOSSARY_IDS = new Set(GLOSSARY.map((g) => g.id));
const LESSON_IDS = new Set(LESSONS.map((l) => l.id));

// Only presentation and resume state can be set directly. Everything that is earned goes through actions.
export function patchProfile(c: Ctx, patch: Record<string, unknown>) {
  return action(c, (p) => {
    const n = { ...p };
    const owns = (v: string, kind: 'avatar' | 'badge' | 'theme') =>
      v === '' ? kind === 'badge' : FREE.has(v) || ITEMS.some((it) => it.k === kind && slotValue(it) === v && p.owned.includes(it.id)) || p.owned.includes(v);
    for (const kind of ['avatar', 'badge', 'theme'] as const) {
      if (patch[kind] === undefined) continue;
      if (typeof patch[kind] !== 'string' || !owns(patch[kind] as string, kind)) throw new LearningError(403, 'not_owned', 'Dieses Item gehört dir noch nicht.');
      n[kind] = patch[kind] as string;
    }
    if (patch.terms !== undefined) {
      if (!Array.isArray(patch.terms)) throw new LearningError(422, 'invalid', 'Ungültige Begriffe.');
      n.terms = [...new Set((patch.terms as unknown[]).filter((t): t is string => typeof t === 'string' && GLOSSARY_IDS.has(t)))];
    }
    if (patch.prog !== undefined) {
      const out: Profile['prog'] = {};
      for (const [id, v] of Object.entries((patch.prog as Record<string, any>) || {})) {
        if (!LESSON_IDS.has(id) || !v || (v.s !== 'lesson' && v.s !== 'quiz')) continue;
        const ints = [v.step, v.qi, v.m].every((x) => Number.isInteger(x) && x >= 0 && x < 1000);
        if (ints) out[id] = { s: v.s, step: v.step, qi: v.qi, m: v.m };
      }
      n.prog = out;
    }
    if (patch.onboarded === true && !p.onboarded) {
      n.onboarded = true;
      const lv = patch.level;
      n.level = lv === 2 || lv === 3 ? lv : 1;
    }
    if (patch.dailyGoal !== undefined) {
      if (!DAILY_GOALS.includes(patch.dailyGoal as number)) throw new LearningError(422, 'invalid', 'Ungültiges Tagesziel.');
      n.dailyGoal = patch.dailyGoal as number;
    }
    if (patch.unlockAll !== undefined) {
      if (!c.devTools) throw new LearningError(403, 'dev_only', 'Nur im Entwicklermodus verfügbar.');
      n.unlockAll = !!patch.unlockAll;
    }
    return n;
  });
}

function devOnly(c: Ctx) {
  if (!c.devTools) throw new LearningError(403, 'dev_only', 'Nur im Entwicklermodus verfügbar.');
}

export function devSkip(c: Ctx, id: string) {
  devOnly(c);
  const ids = id.startsWith('chapter:') ? CHAPTERS.find((ch) => ch.id === id.slice(8))?.lessons : [id];
  if (!ids?.length || ids.some((lessonId) => !LESSONS.some((l) => l.id === lessonId))) throw new LearningError(422, 'unknown_lesson', 'Diese Lektion oder dieses Kapitel gibt es nicht.');
  return action(c, (p) => ({ ...p, lessons: [...p.lessons, ...ids.filter((lessonId) => !p.lessons.includes(lessonId))] }));
}

export function devState(c: Ctx, b: { hearts?: number; coins?: number; xp?: number; level?: number }) {
  devOnly(c);
  const whole = (v: number | undefined, max: number) => v === undefined || (Number.isInteger(v) && v >= 0 && v <= max);
  if (!whole(b.hearts, HEARTS_MAX) || !whole(b.coins, 1_000_000) || !whole(b.xp, 1_000_000) || !whole(b.level, LEVELS.length) || (b.level !== undefined && b.level < 1)) {
    throw new LearningError(422, 'invalid', 'Ungültiger Testwert.');
  }
  return action(c, (p) => {
    const n = { ...p };
    if (b.hearts !== undefined) { n.hearts = b.hearts; n.heartAt = c.now; }
    if (b.coins !== undefined) n.coins = b.coins;
    if (b.level !== undefined) { n.xp = LEVELS[b.level - 1].at; n.lvlPaid = b.level; }
    if (b.xp !== undefined) { n.xp = b.xp; n.lvlPaid = levelOf(b.xp); }
    return n;
  });
}

export function resetPath(c: Ctx) {
  if (!c.devTools) throw new LearningError(403, 'dev_only', 'Nur im Entwicklermodus verfügbar.');
  return action(c, (p) => {
    c.db.prepare('DELETE FROM lesson_completions WHERE user_id = ?').run(c.userId);
    return freshProfile(p);
  });
}

export function saveSim(c: Ctx, data: unknown) {
  const json = data === null ? null : JSON.stringify(data);
  if (json && json.length > 300_000) throw new LearningError(422, 'too_large', 'Szenario-Stand ist zu groß.');
  if (data !== null && (typeof data !== 'object' || typeof (data as any).w !== 'number' || typeof (data as any).sc !== 'string')) {
    throw new LearningError(422, 'invalid', 'Ungültiger Szenario-Stand.');
  }
  return tx(c.db, () => {
    c.db.prepare('INSERT INTO sim_games (user_id, data, updated_at) VALUES (?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at').run(c.userId, json, c.now);
  });
}

export function loadSim(db: DB, userId: string) {
  return simGame(db, userId);
}

export function initProfile(db: DB, userId: string, now: number) {
  save(db, userId, { ...emptyProfile }, now);
}

export function rememberStart(db: DB, userId: string, level: 1 | 2 | 3, now: number) {
  const p = loadRaw(db, userId);
  if (p.onboarded) return;
  save(db, userId, { ...p, onboarded: true, level }, now);
}

export type { Ctx as LearningCtx };
