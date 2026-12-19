// Lokaler Ersatz für den Server (nur im Lokal-Modus, siehe localMode.ts).
// Dieselben Regeln wie server/src/learning/service.ts, aber der Stand liegt auf dem Gerät (AsyncStorage).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LESSONS } from '../components/Lessons';
import { ACH_HERE, isDone as achDone, type TradeStats } from './achievements';
import { ApiError } from './apiError';
import { BOSS_HEARTS, loseReward, winReward } from './boss';
import { CHAPTERS, unlocked } from './chapters';
import { DRILL_XP, isDrillId } from './drills';
import { GLOSSARY } from './glossary';
import { levelOf, levelPay, withLevelItems } from './levels';
import { marketStats } from './marketLearn';
import { DAILY_GOALS, dayNumber, emptyProfile, freshProfile, markActive, rollover, type Profile } from './profile';
import { loadDepot, loadLearn } from './realMarket';
import { FREE, ITEMS, slotValue } from './shop';
import { missionById, missionReward } from './timetravel';

const PRACTICE_XP = 5, GOAL_BONUS_COINS = 5, STORY = { xp: 5, coins: 10 }, BOSS_COOLDOWN_MS = 90_000, BOSS_DAILY_REWARDS = 10;
type Events = { levelUp: { lv: number; lines: string[] } | null; achievements: string[]; goalReached: boolean; xp: number; coins: number; frozen: number };
type Reward = { ts: number; day: number; source: string; ref: string | null };
// Den Stand des früheren freien Börsenjahrs (sim) lesen wir nicht mehr ein, beim nächsten Speichern fällt er weg.
type DB = { profile: Profile; rewards: Reward[]; created: number };

const KEY = 'divito:local:v1';
let mem: DB | null = null;
const fresh = (): DB => ({ profile: { ...emptyProfile }, rewards: [], created: Date.now() });
async function db(): Promise<DB> {
  if (mem) return mem;
  let raw: any = null;
  try { const j = await AsyncStorage.getItem(KEY); raw = j ? JSON.parse(j) : null; } catch {}
  mem = { profile: { ...emptyProfile, ...(raw?.profile || {}) }, rewards: raw?.rewards || [], created: raw?.created || Date.now() };
  return mem;
}
const persist = () => { AsyncStorage.setItem(KEY, JSON.stringify(mem)).catch(() => {}); };

const err = (status: number, code: string, msg: string) => new ApiError(status, code, msg);
const today = () => dayNumber(Date.now(), new Date().getTimezoneOffset());
// Käufe und Aufgaben unter „Märkte“ zählen für die Abzeichen
const trades = async (): Promise<TradeStats> => { const [d, l] = await Promise.all([loadDepot(), loadLearn()]); return marketStats(d, l.done); };
const newEv = (): Events => ({ levelUp: null, achievements: [], goalReached: false, xp: 0, coins: 0, frozen: 0 });
function note(d: DB, source: string, ref: string | null) {
  d.rewards.push({ ts: Date.now(), day: today(), source, ref });
  if (d.rewards.length > 400) d.rewards.splice(0, d.rewards.length - 400);
}

// XP läuft immer hier durch: Serie, Tagesziel, Wochen-Liga und Level-Belohnungen
function grant(d: DB, p: Profile, ev: Events, source: string, ref: string | null, xp: number, coins: number): Profile {
  let n = { ...p, xp: p.xp + xp, weekXp: p.weekXp + xp, dayXp: p.dayXp + xp, coins: p.coins + coins };
  if (xp > 0) {
    n = markActive(n, today());
    if (n.dayXp >= n.dailyGoal && n.goalDay !== today()) {
      n.goalDay = today();
      n.coins += GOAL_BONUS_COINS;
      ev.goalReached = true;
      ev.coins += GOAL_BONUS_COINS;
      note(d, 'daily_goal', null);
    }
  }
  ev.xp += xp;
  ev.coins += coins;
  if (xp || coins) note(d, source, ref);
  return n;
}

// Neue Level und ihre Belohnungen (Regeln: lib/levels.ts). Bezahlt wird jedes Level nur einmal, lvlPaid merkt sich das.
function levelUps(p: Profile, ev: Events): Profile {
  const paid = p.lvlPaid || 1, lv = levelOf(p), owned = withLevelItems(p.owned, paid);
  if (lv <= paid) return owned === p.owned ? p : { ...p, owned };
  const pay = levelPay(paid, lv, owned);
  ev.levelUp = { lv, lines: pay.lines };
  ev.coins += pay.coins;
  return { ...p, lvlPaid: lv, coins: p.coins + pay.coins, owned: [...owned, ...pay.items] };
}

function achievements(d: DB, p: Profile, ev: Events, t: TradeStats): Profile {
  let n = p;
  const base = { lessonTotal: LESSONS.length, t };
  for (let round = 0; round < 4; round++) {
    const fr = ACH_HERE.filter((a) => !n.ach.includes(a.id) && achDone(a, { ...base, P: n, xp: n.xp }));
    if (!fr.length) break;
    const coins = fr.reduce((t, a) => t + a.coins, 0);
    n = { ...n, ach: [...n.ach, ...fr.map((a) => a.id)], coins: n.coins + coins };
    ev.achievements.push(...fr.map((a) => a.id));
    ev.coins += coins;
    for (const a of fr) note(d, 'achievement', a.id);
  }
  return n;
}

async function action(f: (d: DB, p: Profile, ev: Events) => Profile) {
  const [d, t] = await Promise.all([db(), trades()]); // ab hier ohne Warten, damit sich zwei Aktionen nie überschreiben
  const ev = newEv();
  let p = rollover(d.profile, today());
  ev.frozen = Math.max(0, (d.profile.freezes || 0) - (p.freezes || 0)); // Streak-Freezes, die eben verpasste Tage gerettet haben
  p = f(d, p, ev);
  p = levelUps(p, ev);
  p = achievements(d, p, ev, t);
  d.profile = p;
  persist();
  return { profile: p, events: ev, tradeStats: t };
}

const lessonIndex = (id: string) => LESSONS.findIndex((l) => l.id === id);

function completeLesson(id: string, mistakes: number) {
  const k = lessonIndex(id);
  if (k < 0 || LESSONS[k].soon) throw err(422, 'unknown_lesson', 'Diese Lektion gibt es nicht.');
  if (!Number.isInteger(mistakes) || mistakes < 0 || mistakes > 200) throw err(422, 'invalid', 'Ungültige Fehlerzahl.');
  return action((d, p, ev) => {
    const done = (x: string) => p.lessons.includes(x) || (x === 'aktie' && p.lessonDone);
    if (!unlocked(k, LESSONS, done, p.unlockAll)) throw err(403, 'locked', 'Schließe zuerst die Lektion davor ab.');
    const L = LESSONS[k];
    const prog = { ...p.prog };
    delete prog[L.id];
    let n: Profile = { ...p, prog, quizzes: p.quizzes + 1 };
    if (!done(L.id)) {
      n = { ...n, lessons: [...n.lessons, L.id], perfect: n.perfect + (mistakes === 0 ? 1 : 0) };
      return grant(d, n, ev, 'lesson', L.id, L.xp, L.coins);
    }
    const practiced = d.rewards.some((r) => r.source === 'practice' && r.ref === L.id && r.day === today());
    return grant(d, n, ev, 'practice', L.id, practiced ? 0 : PRACTICE_XP, 0);
  });
}

function claimChest(id: string) {
  const mile = CHAPTERS.flatMap((ch) => ch.miles).find((m) => m.id === id && m.kind === 'chest');
  if (!mile) throw err(422, 'unknown_chest', 'Diese Schatztruhe gibt es nicht.');
  return action((d, p, ev) => {
    if (p.chests.includes(mile.id)) throw err(409, 'claimed', 'Diese Truhe hast du schon geöffnet.');
    if (!p.lessons.includes(mile.after)) throw err(403, 'locked', 'Schließe zuerst die Lektion davor ab.');
    return grant(d, { ...p, chests: [...p.chests, mile.id] }, ev, 'chest', mile.id, 0, mile.coins || 0);
  });
}

function bossResult(r: { won: boolean; hearts: number; hits: number; best: number }) {
  const int = (v: number, max: number) => Number.isInteger(v) && v >= 0 && v <= max;
  if (!int(r.hearts, BOSS_HEARTS) || !int(r.hits, 30) || !int(r.best, 30) || r.best > r.hits || (r.won && r.hearts < 1)) throw err(422, 'invalid', 'Ungültiges Boss-Ergebnis.');
  return action((d, p, ev) => {
    const bosses = d.rewards.filter((x) => x.source === 'boss');
    const last = bosses[bosses.length - 1];
    const todayCount = bosses.filter((x) => x.day === today()).length;
    const n = { ...p, bossBest: Math.max(p.bossBest, r.best) };
    if ((last && Date.now() - last.ts < BOSS_COOLDOWN_MS) || todayCount >= BOSS_DAILY_REWARDS) return n;
    const w = r.won ? winReward(r.hearts, r.best) : loseReward(r.hits);
    return grant(d, n, ev, 'boss', r.won ? 'win' : 'lose', w.xp, w.coins);
  });
}

// Mini-Übung gelöst: Extra-XP nur beim ersten Mal und nur, wenn die Lektion mit der Übung offen ist.
function completeDrill(id: string) {
  if (!isDrillId(id)) throw err(422, 'unknown_drill', 'Diese Übung gibt es nicht.');
  const k = LESSONS.findIndex((l) => l.quiz.some((q) => q.drill === id));
  if (k < 0) throw err(422, 'unknown_drill', 'Diese Übung gibt es nicht.');
  return action((d, p, ev) => {
    const done = (x: string) => p.lessons.includes(x) || (x === 'aktie' && p.lessonDone);
    if (!unlocked(k, LESSONS, done, p.unlockAll)) throw err(403, 'locked', 'Schließe zuerst die Lektion davor ab.');
    const solved = p.drills || [];
    if (solved.includes(id)) return p;
    return grant(d, { ...p, drills: [...solved, id] }, ev, 'drill', id, DRILL_XP, 0);
  });
}

// Zeitreise-Mission geschafft: 10 Münzen pro neuem Stern, beim ersten Mal 15 XP. Nur wenn die passende Lektion geschafft ist.
function completeMission(id: string, stars: number) {
  const m = missionById(id);
  if (!m) throw err(422, 'unknown_mission', 'Diese Mission gibt es nicht.');
  if (!Number.isInteger(stars) || stars < 1 || stars > 3) throw err(422, 'invalid', 'Ungültiges Ergebnis.');
  return action((d, p, ev) => {
    const done = (x: string) => p.lessons.includes(x) || (x === 'aktie' && p.lessonDone);
    if (!done(m.lesson) && !p.unlockAll) throw err(403, 'locked', 'Schließe zuerst die passende Lektion ab.');
    const best = (p.missions || {})[id] || 0;
    if (stars <= best) return p;
    const r = missionReward(best, stars);
    return grant(d, { ...p, missions: { ...(p.missions || {}), [id]: stars } }, ev, 'mission', id, r.xp, r.coins);
  });
}

function storyDone() {
  return action((d, p, ev) => (p.storyDay === today() ? p : grant(d, { ...p, storyDay: today() }, ev, 'story', null, STORY.xp, STORY.coins)));
}

function shop(itemId: string) {
  const it = ITEMS.find((x) => x.id === itemId);
  if (!it) throw err(422, 'unknown_item', 'Diesen Artikel gibt es nicht.');
  return action((d, p) => {
    const has = p.owned.includes(it.id) || FREE.has(it.id);
    if (it.k !== 'freeze' && it.k !== 'heart' && has) return { ...p, [it.k]: slotValue(it) };
    if (it.lvl) throw err(403, 'level_only', 'Das gibt es nur als Belohnung für Level ' + it.lvl + '.');
    if (p.coins < it.c) throw err(409, 'no_coins', 'Nicht genug Münzen.');
    note(d, 'shop', it.id);
    if (it.k === 'heart') return { ...p, coins: p.coins - it.c };
    if (it.k === 'freeze') return { ...p, coins: p.coins - it.c, freezes: p.freezes + 1 };
    return { ...p, coins: p.coins - it.c, owned: [...p.owned, it.id], [it.k]: slotValue(it) };
  });
}

const GLOSSARY_IDS = new Set(GLOSSARY.map((g) => g.id));
const LESSON_IDS = new Set(LESSONS.map((l) => l.id));

function patchProfile(patch: Record<string, unknown>) {
  return action((_d, p) => {
    const n = { ...p };
    const owns = (v: string, kind: 'avatar' | 'badge' | 'theme') =>
      v === '' ? kind === 'badge' : FREE.has(v) || ITEMS.some((it) => it.k === kind && slotValue(it) === v && p.owned.includes(it.id)) || p.owned.includes(v);
    for (const kind of ['avatar', 'badge', 'theme'] as const) {
      if (patch[kind] === undefined) continue;
      if (typeof patch[kind] !== 'string' || !owns(patch[kind] as string, kind)) throw err(403, 'not_owned', 'Dieses Item gehört dir noch nicht.');
      n[kind] = patch[kind] as string;
    }
    if (patch.terms !== undefined && Array.isArray(patch.terms)) n.terms = [...new Set((patch.terms as unknown[]).filter((t): t is string => typeof t === 'string' && GLOSSARY_IDS.has(t)))];
    if (patch.prog !== undefined) {
      const out: Profile['prog'] = {};
      for (const [id, v] of Object.entries((patch.prog as Record<string, any>) || {})) {
        if (!LESSON_IDS.has(id) || !v || (v.s !== 'lesson' && v.s !== 'quiz')) continue;
        if ([v.step, v.qi, v.m].every((x) => Number.isInteger(x) && x >= 0 && x < 1000)) out[id] = { s: v.s, step: v.step, qi: v.qi, m: v.m, ...(v.w === true ? { w: true } : {}) };
      }
      n.prog = out;
    }
    if (patch.name !== undefined) {
      const nm = typeof patch.name === 'string' ? patch.name.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim() : '';
      if (nm.length < 1 || nm.length > 20) throw err(422, 'invalid', 'Der Name muss 1 bis 20 Zeichen lang sein.');
      n.name = nm;
    }
    if (patch.onboarded === true && !p.onboarded) {
      n.onboarded = true;
      const lv = patch.level;
      n.level = lv === 2 || lv === 3 ? lv : 1;
    }
    if (patch.dailyGoal !== undefined) {
      if (!DAILY_GOALS.includes(patch.dailyGoal as number)) throw err(422, 'invalid', 'Ungültiges Tagesziel.');
      n.dailyGoal = patch.dailyGoal as number;
    }
    if (patch.unlockAll !== undefined) n.unlockAll = !!patch.unlockAll;
    return n;
  });
}

const CONFIG = {
  devTools: true,
  marketData: { configured: false, providers: { quotes: null, fundamentals: null } },
  trading: { currency: 'EUR', startingCash: '250', fee: '0', minOrderValue: '1', maxQuoteAgeSec: 60, orderExpiryDays: 30, marketOrderReserveBuffer: '0' },
};

export async function localApi(method: string, rawPath: string, body?: any): Promise<any> {
  const path = rawPath.split('?')[0];
  let m: RegExpMatchArray | null;
  if (method === 'GET' && path === '/api/config') return CONFIG;
  if (method === 'GET' && path === '/api/me') {
    const r = await action((_d, p) => p);
    return { ...r, user: { id: 'lokal', username: 'lokal', displayName: 'Du', createdAt: (await db()).created } };
  }
  if (method === 'PATCH' && path === '/api/me/profile') return patchProfile(body || {});
  if (method === 'POST' && (m = path.match(/^\/api\/learning\/lessons\/([^/]+)\/complete$/))) return completeLesson(decodeURIComponent(m[1]), Number(body?.mistakes ?? 0));
  if (method === 'POST' && (m = path.match(/^\/api\/learning\/chests\/([^/]+)\/claim$/))) return claimChest(decodeURIComponent(m[1]));
  if (method === 'POST' && path === '/api/learning/boss') return bossResult(body);
  if (method === 'POST' && path === '/api/learning/story') return storyDone();
  if (method === 'POST' && (m = path.match(/^\/api\/learning\/drills\/([^/]+)\/complete$/))) return completeDrill(decodeURIComponent(m[1]));
  if (method === 'POST' && (m = path.match(/^\/api\/learning\/missions\/([^/]+)\/complete$/))) return completeMission(decodeURIComponent(m[1]), Number(body?.stars));
  if (method === 'POST' && (m = path.match(/^\/api\/shop\/([^/]+)$/))) return shop(decodeURIComponent(m[1]));
  if (method === 'POST' && path === '/api/learning/reset') return action((_d, p) => freshProfile(p));
  if (method === 'POST' && path === '/api/dev/reset-all') { mem = fresh(); persist(); return action((_d, p) => p); }
  if (method === 'POST' && path === '/api/dev/unlock') return { ok: true };
  if (method === 'POST' && path === '/api/dev/grant') return action((d, p, ev) => grant(d, p, ev, 'dev', null, Number(body?.xp) || 0, Number(body?.coins) || 0));
  if (method === 'GET' && path === '/api/me/export') { const d = await db(); return { exportedAt: Date.now(), profile: d.profile }; }
  if (method === 'DELETE' && path === '/api/me') { mem = fresh(); persist(); return { ok: true }; }
  if (method === 'POST' && path === '/api/auth/logout') return { ok: true };
  throw new ApiError(0, 'offline', 'Das gibt es nur mit Konto und Server. Ohne Konto kannst du lernen, Zeitreise-Missionen spielen und unter „Märkte“ mit Spielgeld üben.');
}
