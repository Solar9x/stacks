import { useCallback, useEffect, useRef, useState } from 'react';
import type { TradeStats } from './achievements';
import { api, ApiError, type Events, type LearnResult, type User } from './api';
import { dayNumber, type Profile } from './profile';

export type { Profile } from './profile';

// Local day number (same rule as the server), used for the daily story.
export const today = () => dayNumber(Date.now(), new Date().getTimezoneOffset());

// Fields the app may change directly. Everything earned (XP, coins, lessons, ...) only changes through actions.
const PATCHABLE = new Set(['name', 'avatar', 'badge', 'theme', 'terms', 'prog', 'onboarded', 'level', 'dailyGoal', 'unlockAll']);

export type ProfileStore = ReturnType<typeof useProfile>;

// Learning profile, loaded from and saved on the server.
export function useProfile(enabled: boolean) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [tradeStats, setTradeStats] = useState<TradeStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<{ n: number; ev: Events } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pending = useRef<Record<string, unknown>>({});
  const timer = useRef<any>(null);

  const apply = useCallback((r: LearnResult) => {
    setProfile(r.profile);
    setTradeStats(r.tradeStats);
    if (r.events && (r.events.levelUp || r.events.achievements.length || r.events.goalReached || r.events.frozen)) setEvents((e) => ({ n: (e?.n ?? 0) + 1, ev: r.events }));
  }, []);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await api<LearnResult & { user: User }>('GET', '/api/me');
      setUser(r.user);
      apply(r);
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 401)) setError(e instanceof Error ? e.message : String(e));
    }
  }, [apply]);

  useEffect(() => {
    if (enabled) load();
    else { setProfile(null); setUser(null); }
  }, [enabled, load]);

  const flush = useCallback(async () => {
    const patch = pending.current;
    pending.current = {};
    if (!Object.keys(patch).length) return;
    try {
      apply(await api<LearnResult>('PATCH', '/api/me/profile', patch));
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
      load();
    }
  }, [apply, load]);

  // Optimistic local update, batched to the server shortly after.
  const update = useCallback((patch: Partial<Profile>) => {
    setProfile((old) => (old ? { ...old, ...patch } : old));
    for (const [k, v] of Object.entries(patch)) if (PATCHABLE.has(k)) pending.current[k] = v;
    clearTimeout(timer.current);
    // Avatar, Badge und Theme sofort speichern: Wer gleich danach neu lädt oder die App schließt, behält seine Wahl
    timer.current = setTimeout(flush, 'avatar' in patch || 'badge' in patch || 'theme' in patch ? 0 : 400);
  }, [flush]);

  const run = useCallback(async (method: string, path: string, body?: unknown): Promise<LearnResult | null> => {
    await flush();
    try {
      const r = await api<LearnResult>(method, path, body);
      apply(r);
      return r;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : String(e));
      return null;
    }
  }, [apply, flush]);

  const act = {
    completeLesson: (id: string, mistakes: number) => run('POST', '/api/learning/lessons/' + encodeURIComponent(id) + '/complete', { mistakes }),
    claimChest: (id: string) => run('POST', '/api/learning/chests/' + encodeURIComponent(id) + '/claim'),
    boss: (r: { won: boolean; hearts: number; hits: number; best: number }) => run('POST', '/api/learning/boss', r),
    story: () => run('POST', '/api/learning/story'),
    drill: (id: string) => run('POST', '/api/learning/drills/' + encodeURIComponent(id) + '/complete'), // Mini-Übung gelöst: Extra-XP beim ersten Mal
    mission: (id: string, stars: number) => run('POST', '/api/learning/missions/' + encodeURIComponent(id) + '/complete', { stars }), // Zeitreise geschafft
    shop: (item: string) => run('POST', '/api/shop/' + encodeURIComponent(item)),
    resetPath: () => run('POST', '/api/learning/reset'),
    devResetAll: () => run('POST', '/api/dev/reset-all'), // nur Entwicklermodus: wirklich alles auf Null
    devGrant: (xp: number, coins: number) => run('POST', '/api/dev/grant', { xp, coins }), // nur Entwicklermodus
    // Server responses from other areas (trading, watchlist) also carry achievement events.
    apply,
    reload: load,
    check: () => run('GET', '/api/me'), // nur nachsehen, ob ein Abzeichen fertig ist, zum Beispiel nach einem Kauf unter „Märkte“
  };

  return { profile, user, tradeStats, error, events, notice, clearNotice: () => setNotice(null), update, act };
}
