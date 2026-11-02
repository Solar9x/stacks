import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import type { Saved } from './progress';

export type Profile = {
onboarded: boolean; level: 1 | 2 | 3; xp: number; coins: number; streak: number; lastDay: number; freezes: number;
avatar: string; badge: string; theme: string; owned: string[]; weekXp: number; weekId: number; storyDay: number; lessonDone: boolean; quizzes: number; lessons: string[]; lvlPaid: number; unlockAll: boolean; ach: string[]; terms: string[]; perfect: number; prog: Record<string, Saved>; bossBest: number; chests: string[];
};
// Zum Testen: v2 in v3 ändern, dann startet alles von vorn.
const KEY = 'stacks:profile:v2';
const empty: Profile = { onboarded: false, level: 1, xp: 0, coins: 20, streak: 0, lastDay: 0, freezes: 0, avatar: 'robot', badge: '', theme: 'wald', owned: [], weekXp: 0, weekId: 0, storyDay: 0, lessonDone: false, quizzes: 0, lessons: [], lvlPaid: 1, unlockAll: false, ach: [], terms: [], perfect: 0, prog: {}, bossBest: 0, chests: [] };

export const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
const save = (p: Profile) => { AsyncStorage.setItem(KEY, JSON.stringify(p)).catch(() => {}); };

// Lernpfad zurücksetzen: Lektionen, gemerkter Stand, XP, Level und Kapitel-Stand (Schatztruhen) fallen auf den Start zurück.
// Münzen, Shop, Streak, Erfolge und Glossar-Stand bleiben erhalten.
export const freshProfile = (o: Profile): Profile => ({
  ...empty, onboarded: true, level: 1,
  coins: o.coins, streak: o.streak, lastDay: o.lastDay, freezes: o.freezes, avatar: o.avatar, badge: o.badge, theme: o.theme,
  owned: o.owned, storyDay: o.storyDay, weekId: o.weekId, ach: o.ach, terms: o.terms, bossBest: o.bossBest,
});

export function useProfile() {
const [profile, setProfile] = useState<Profile | null>(null);

useEffect(() => {
AsyncStorage.getItem(KEY).catch(() => null).then((j) => {
const p: Profile = { ...empty, ...(j ? JSON.parse(j) : {}) };
const t = today(), gap = t - p.lastDay;
if (p.lastDay !== t) {
if (!p.lastDay) p.streak = 1;
else if (gap === 1) p.streak++;
else if (gap === 2 && p.freezes > 0) { p.freezes--; p.streak++; } // Streak-Freeze rettet die Serie
else p.streak = 1;
p.lastDay = t;
}
if (p.weekId !== Math.floor(t / 7)) { p.weekId = Math.floor(t / 7); p.weekXp = 0; }
save(p); setProfile(p);
});
}, []);

const update = useCallback((patch: Partial<Profile>) => {
setProfile((old) => { const n = { ...(old ?? empty), ...patch }; save(n); return n; });
}, []);
const reward = useCallback((xp: number, coins: number) => {
setProfile((old) => { const o = old ?? empty; const n = { ...o, xp: o.xp + xp, weekXp: o.weekXp + xp, coins: o.coins + coins, quizzes: (o.quizzes || 0) + (xp > 0 ? 1 : 0) }; save(n); return n; });
}, []);

// Alten Stand aus dem Speicher löschen und den frischen Start speichern
const reset = useCallback(() => {
setProfile((old) => { const n = freshProfile(old ?? empty); AsyncStorage.removeItem(KEY).catch(() => {}).then(() => save(n)); return n; });
}, []);

return { profile, update, reward, reset };
}
