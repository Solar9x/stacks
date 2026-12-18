// Learning profile: shape and pure rules. Shared by the app and the server (no React Native imports here).
// The server is the source of truth; the app only displays it and sends actions.
import type { Saved } from './progress';

export type Profile = {
  name: string; // Spitzname, den die Person beim Start eingibt
  onboarded: boolean; level: 1 | 2 | 3; xp: number; coins: number; streak: number; lastDay: number; freezes: number;
  avatar: string; badge: string; theme: string; owned: string[]; weekXp: number; weekId: number; storyDay: number; lessonDone: boolean; quizzes: number; lessons: string[]; lvlPaid: number; unlockAll: boolean; ach: string[]; terms: string[]; perfect: number; prog: Record<string, Saved>; bossBest: number; chests: string[];
  // Daily goal: XP earned today (dayId = local day number) and the chosen target.
  dayXp: number; dayId: number; dailyGoal: number; goalDay: number;
  // Gelöste Mini-Übungen (src/lib/drills.ts). Optional, damit ältere gespeicherte Profile gültig bleiben.
  drills?: string[];
  // Zeitreise: beste Sterne pro Mission (src/lib/timetravel.ts). Optional, damit ältere gespeicherte Profile gültig bleiben.
  missions?: Record<string, number>;
};

export const DAILY_GOALS = [10, 20, 30, 50];

export const emptyProfile: Profile = { name: '', onboarded: false, level: 1, xp: 0, coins: 20, streak: 0, lastDay: 0, freezes: 0, avatar: 'robot', badge: '', theme: 'wald', owned: [], weekXp: 0, weekId: 0, storyDay: 0, lessonDone: false, quizzes: 0, lessons: [], lvlPaid: 1, unlockAll: false, ach: [], terms: [], perfect: 0, prog: {}, bossBest: 0, chests: [], dayXp: 0, dayId: 0, dailyGoal: 30, goalDay: 0, drills: [], missions: {} };

// Local day number for a UTC timestamp and the client's timezone offset (minutes, as Date#getTimezoneOffset).
export const dayNumber = (ms: number, tzOffsetMin = 0) => Math.floor((ms - tzOffsetMin * 60000) / 864e5);
// Weeks start on Monday (day 0 = Thursday, 1 January 1970).
export const weekNumber = (day: number) => Math.floor((day + 3) / 7);

// Reset of the learning path: lessons, saved state, XP, level and chests go back to the start.
// Coins, shop, streak, achievements and glossary stay.
export const freshProfile = (o: Profile): Profile => ({
  ...emptyProfile, name: o.name, onboarded: true, level: 1,
  coins: o.coins, streak: o.streak, lastDay: o.lastDay, freezes: o.freezes, avatar: o.avatar, badge: o.badge, theme: o.theme,
  owned: o.owned, storyDay: o.storyDay, weekId: o.weekId, ach: o.ach, terms: o.terms, bossBest: o.bossBest, dailyGoal: o.dailyGoal,
});

// Day rollover when the profile is loaded: weekly league XP, daily XP, and a streak that was missed.
export function rollover(p: Profile, today: number): Profile {
  const n = { ...p };
  const week = weekNumber(today);
  if (n.weekId !== week) { n.weekId = week; n.weekXp = 0; }
  if (n.dayId !== today) { n.dayId = today; n.dayXp = 0; }
  // Verpasste Tage: Für jeden gibt es einen Streak-Freeze, sobald die App den neuen Tag sieht. Reichen sie nicht für alle
  // verpassten Tage, endet die Serie und die Freezes bleiben übrig. Die geretteten Tage zählen nicht mit, sie halten die Serie nur am Leben.
  const missed = n.lastDay ? today - n.lastDay - 1 : 0;
  if (n.streak > 0 && missed > 0) {
    if ((n.freezes || 0) >= missed) { n.freezes -= missed; n.lastDay = today - 1; }
    else n.streak = 0;
  }
  return n;
}

// A day counts for the streak as soon as you earn XP on it (finish a lesson, a boss fight or a story quiz).
export function markActive(p: Profile, today: number): Profile {
  const n = { ...p };
  if (n.lastDay === today && n.streak > 0) return n;
  // rollover hat verpasste Tage schon mit Freezes überbrückt: Dann liegt der letzte Tag genau gestern.
  n.streak = n.lastDay && today - n.lastDay === 1 && n.streak > 0 ? n.streak + 1 : 1;
  n.lastDay = today;
  return n;
}
