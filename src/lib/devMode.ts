import { useSyncExternalStore } from 'react';

// Sichtbarkeit des Entwicklermodus. Standard aus. Die Einstellungen schalten ihn erst nach dem geheimen Zugang an.
let on = false;
let quoteMode: 'live' | 'sim' = 'live';
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const devMode = {
  get: () => on,
  set: (v: boolean) => { on = v; emit(); },
  quotes: () => quoteMode,
  setQuotes: (v: 'live' | 'sim') => { quoteMode = v; emit(); },
  subscribe: (l: () => void) => { listeners.add(l); return () => listeners.delete(l); },
};

export function useDevMode() {
  return useSyncExternalStore(devMode.subscribe, devMode.get, devMode.get);
}
