// Leben: ein gemeinsamer Vorrat von 5 Leben für die ganze App. Er wird nie bei einer neuen Frage oder Lektion aufgefüllt,
// verlorene Leben bleiben verloren. Zurück kommen sie nur mit der Zeit (alle 15 Minuten eins) oder über den Shop.
// Der Stand liegt auf dem Gerät (AsyncStorage). Entwickler-Modus: "Unendlich Leben" und "Leben auffüllen".
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

export const MAX_HEARTS = 5;
export const REGEN_MS = 15 * 60 * 1000;
const KEY = 'divito:hearts:v1';

type S = { h: number; t: number; inf: boolean }; // h = Leben zum Zeitpunkt t, inf = unendlich (nur zum Testen)
let st: S = { h: MAX_HEARTS, t: Date.now(), inf: false };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const save = () => { AsyncStorage.setItem(KEY, JSON.stringify(st)).catch(() => {}); };

AsyncStorage.getItem(KEY).then((j: string | null) => {
  if (j) {
    const p = JSON.parse(j);
    if (p && typeof p.h === 'number') st = { h: Math.max(0, Math.min(MAX_HEARTS, p.h)), t: Number(p.t) || Date.now(), inf: !!p.inf };
  }
  emit();
}).catch(() => {});

// Aktueller Stand: Leben und Zeit bis zum nächsten Leben (in Millisekunden)
export function view(now = Date.now(), s: S = st) {
  if (s.inf || s.h >= MAX_HEARTS) return { hearts: MAX_HEARTS, ms: 0, inf: s.inf };
  const gain = Math.max(0, Math.floor((now - s.t) / REGEN_MS));
  const h = Math.min(MAX_HEARTS, s.h + gain);
  return { hearts: h, ms: h >= MAX_HEARTS ? 0 : REGEN_MS - ((now - s.t) % REGEN_MS), inf: false };
}

// Wer hören will, wann die Leben auf 0 fallen (MainApp zeigt dann das Fenster „Keine Leben mehr“)
const emptySubs = new Set<() => void>();

function lose() {
  if (st.inf) return;
  const now = Date.now(), v = view(now);
  st = v.hearts >= MAX_HEARTS ? { ...st, h: MAX_HEARTS, t: now } : { ...st, h: v.hearts, t: st.t + Math.floor((now - st.t) / REGEN_MS) * REGEN_MS };
  st.h = Math.max(0, st.h - 1);
  save(); emit();
}

export const Hearts = {
  lose,
  // Die eine Regel für die ganze App, egal ob Lektion, Boss-Fight, Zeitreise-Mission oder Daily Story:
  // Jede Frage hat genau einen Versuch. Ist er falsch, kostet das ein Leben, die Frage ist gesperrt und nur die Lösung leuchtet.
  // Bei 0 Leben ist der Durchlauf nach der Lösung zu Ende. Gibt die übrigen Leben zurück.
  // Ausnahmen mit Absicht: der Einstufungstest beim Start und die freiwilligen Mini-Übungen mit simulierten Kursen.
  miss(): number {
    if (st.inf) return MAX_HEARTS;
    lose();
    const left = view().hearts;
    if (left <= 0) emptySubs.forEach((f) => f());
    return left;
  },
  // Darf man gerade eine Frage beantworten oder eine Lektion starten?
  canPlay: () => st.inf || view().hearts > 0,
  onEmpty(f: () => void) { emptySubs.add(f); return () => { emptySubs.delete(f); }; },
  reset() { st = { h: MAX_HEARTS, t: Date.now(), inf: false }; emit(); },
  fill() { st = { ...st, h: MAX_HEARTS, t: Date.now() }; save(); emit(); },
  setInf(v: boolean) { st = { ...st, inf: v }; save(); emit(); },
  isInf: () => st.inf,
};

// live = true: jede Sekunde neu zeichnen (für den Countdown), sonst nur alle 20 Sekunden und nur wenn Leben fehlen
export function useHearts(live = false) {
  // Wichtig: Der React Compiler darf das Ergebnis nicht zwischenspeichern. view() liest den Stand außerhalb von React,
  // sonst bliebe die Anzeige nach einem verlorenen Leben auf dem alten Wert stehen (zum Beispiel oben im Boss-Fight).
  'use no memo';
  const [n, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n: number) => n + 1);
    subs.add(f);
    const id = setInterval(() => { if (live || view().hearts < MAX_HEARTS) f(); }, live ? 1000 : 20000);
    return () => { subs.delete(f); clearInterval(id); };
  }, [live]);
  return { ...view(), max: MAX_HEARTS, lose: Hearts.lose, fill: Hearts.fill, n }; // n: ändert sich bei jedem neuen Stand
}
