// Learning profile: shape and pure rules. Shared by the app and the server (no React Native imports here).
// The server is the source of truth; the app only displays it and sends actions.
import { HEART_REGEN_MS, HEARTS_MAX, PROFILE_VERSION, START_COINS } from './gameConfig';
import type { Saved } from './progress';

export type Profile = {
  storageVersion: number;
  onboarded: boolean; level: 1 | 2 | 3; xp: number; coins: number; streak: number; lastDay: number; freezes: number;
  hearts: number; heartAt: number; hints: number;
  avatar: string; badge: string; theme: string; owned: string[]; weekXp: number; weekId: number; storyDay: number; lessonDone: boolean; quizzes: number; lessons: string[]; lvlPaid: number; unlockAll: boolean; ach: string[]; terms: string[]; perfect: number; prog: Record<string, Saved>; bossBest: number; bosses: string[]; chests: string[];
  // Daily goal: XP earned today (dayId = local day number) and the chosen target.
  dayXp: number; dayId: number; dailyGoal: number; goalDay: number;
};

export const DAILY_GOALS = [10, 20, 30, 50];

export const emptyProfile: Profile = { storageVersion: PROFILE_VERSION, onboarded: false, level: 1, xp: 0, coins: START_COINS, streak: 0, lastDay: 0, freezes: 0, hearts: HEARTS_MAX, heartAt: 0, hints: 0, avatar: 'robot', badge: '', theme: 'wald', owned: [], weekXp: 0, weekId: 0, storyDay: 0, lessonDone: false, quizzes: 0, lessons: [], lvlPaid: 1, unlockAll: false, ach: [], terms: [], perfect: 0, prog: {}, bossBest: 0, bosses: [], chests: [], dayXp: 0, dayId: 0, dailyGoal: 30, goalDay: 0 };

// Ältere Spielstände haben kein bosses- oder Herzen-Feld. Lektions-IDs bleiben gültig.
export function migrateProfile(raw: Partial<Profile> | null | undefined): Profile {
  const p = { ...emptyProfile, ...(raw || {}) };
  if (!Array.isArray(p.bosses)) p.bosses = [];
  if (!Array.isArray(p.lessons)) p.lessons = [];
  if (!Array.isArray(p.chests)) p.chests = [];
  if (!p.prog || typeof p.prog !== 'object') p.prog = {};
  if (!Number.isInteger(p.hearts)) p.hearts = HEARTS_MAX;
  if (!Number.isInteger(p.heartAt)) p.heartAt = 0;
  if (!Number.isInteger(p.hints)) p.hints = 0;
  p.hearts = Math.max(0, Math.min(HEARTS_MAX, p.hearts));
  p.storageVersion = PROFILE_VERSION;
  return p;
}

// Herzen füllen sich aus der Uhr, nicht aus einem laufenden Timer. heartAt ist der Start der nächsten Regeneration.
export function applyHeartRegen(p: Profile, now: number): Profile {
  if (p.hearts >= HEARTS_MAX) return { ...p, hearts: HEARTS_MAX, heartAt: now };
  const at = p.heartAt || now;
  const gained = Math.floor(Math.max(0, now - at) / HEART_REGEN_MS);
  if (gained <= 0) return { ...p, heartAt: at };
  const hearts = Math.min(HEARTS_MAX, p.hearts + gained);
  return { ...p, hearts, heartAt: hearts >= HEARTS_MAX ? now : at + gained * HEART_REGEN_MS };
}

export function loseOneHeart(p: Profile, now: number): Profile {
  const n = applyHeartRegen(p, now);
  if (n.hearts <= 0) return n;
  const hearts = n.hearts - 1;
  return { ...n, hearts, heartAt: n.hearts >= HEARTS_MAX ? now : n.heartAt };
}

export function gainOneHeart(p: Profile, now: number): Profile {
  const n = applyHeartRegen(p, now);
  if (n.hearts >= HEARTS_MAX) return n;
  const hearts = n.hearts + 1;
  return { ...n, hearts, heartAt: hearts >= HEARTS_MAX ? now : n.heartAt };
}

// Local day number for a UTC timestamp and the client's timezone offset (minutes, as Date#getTimezoneOffset).
export const dayNumber = (ms: number, tzOffsetMin = 0) => Math.floor((ms - tzOffsetMin * 60000) / 864e5);
// Weeks start on Monday (day 0 = Thursday, 1 January 1970).
export const weekNumber = (day: number) => Math.floor((day + 3) / 7);

// Reset of the learning path: lessons, saved state, XP, level and chests go back to the start.
// Coins, shop, streak, achievements and glossary stay.
export const freshProfile = (o: Profile): Profile => ({
  ...emptyProfile, onboarded: true, level: 1,
  coins: o.coins, streak: o.streak, lastDay: o.lastDay, freezes: o.freezes, avatar: o.avatar, badge: o.badge, theme: o.theme,
  owned: o.owned, storyDay: o.storyDay, weekId: o.weekId, ach: o.ach, terms: o.terms, bossBest: o.bossBest, hints: o.hints, dailyGoal: o.dailyGoal,
});

// Day rollover when the profile is loaded: weekly league XP, daily XP, and a streak that was missed.
export function rollover(p: Profile, today: number): Profile {
  const n = { ...p };
  const week = weekNumber(today);
  if (n.weekId !== week) { n.weekId = week; n.weekXp = 0; }
  if (n.dayId !== today) { n.dayId = today; n.dayXp = 0; }
  const gap = today - n.lastDay;
  // A streak survives one missed day if a streak freeze is available (it is used when you learn again).
  if (n.lastDay && n.streak > 0 && (gap > 2 || (gap === 2 && n.freezes <= 0))) n.streak = 0;
  return n;
}

// A day counts for the streak as soon as you earn XP on it (finish a lesson, a boss fight or a story quiz).
export function markActive(p: Profile, today: number): Profile {
  const n = { ...p };
  const gap = today - n.lastDay;
  if (n.lastDay === today && n.streak > 0) return n;
  if (n.lastDay && gap === 1 && n.streak > 0) n.streak++;
  else if (n.lastDay && gap === 2 && n.freezes > 0 && n.streak > 0) { n.freezes--; n.streak++; }
  else n.streak = 1;
  n.lastDay = today;
  return n;
}
