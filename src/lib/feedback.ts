import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { getMoved } from './oldKeys';
import { SFX_VERSION, SR, VARIANTS, hasSound, renderSound, toWav } from './sfx';
import { DEFAULT_THEME, themeColors, themeOf } from './themes';

// ---- Farben ----
// C enthält immer die Farben, die gerade gelten: hell oder dunkel, im gewählten Theme aus dem Shop (alle Farbwerte stehen in lib/themes.ts)
export const C: any = themeColors(DEFAULT_THEME, true);
const styleFns: Array<() => void> = [];
export const themeBus = new Set<() => void>();
export const onStyles = (f: () => void) => { styleFns.push(f); f(); };
// Farben neu berechnen, alle Styles neu bauen, die App neu zeichnen
const repaint = () => {
Object.assign(C, themeColors(tried || prefs.theme, prefs.dark));
styleFns.forEach((f) => f());
themeBus.forEach((f) => f());
};
const savePrefs = () => { AsyncStorage.setItem(PKEY, JSON.stringify(prefs)).catch(() => {}); };
export function setDark(v: boolean) {
prefs.dark = v;
repaint();
savePrefs();
}
// Das Theme steht im Profil (P.theme), AppScreen gibt es hierher weiter. In den Einstellungen liegt nur eine Kopie,
// damit die App beim nächsten Start von der ersten Sekunde an die richtigen Farben hat.
let themeSet = false;
let tried: string | null = null; // Theme, das im Shop gerade nur anprobiert wird (wird nie gespeichert)
export function setTheme(id?: string | null) {
const t = themeOf(id).id, same = prefs.theme === t && !tried;
themeSet = true;
tried = null;
if (same) return;
prefs.theme = t;
repaint();
savePrefs();
}
// Anprobe: zeigt die ganze App kurz in einem anderen Theme. null = zurück zum eigenen
export function tryTheme(id: string | null) {
if (tried === id) return;
tried = id;
repaint();
}

// ---- Einstellungen (an/aus), werden gespeichert ----
export const prefs: any = { sound: true, haptics: true, dark: true, theme: DEFAULT_THEME };
const PKEY = 'divito:prefs:v2';
getMoved(PKEY, 'stacks:prefs:v2').then((j) => {
  if (!j) return;
  const now = prefs.theme;
  Object.assign(prefs, JSON.parse(j));
  if (themeSet) prefs.theme = now; // das Profil war schneller da, es hat recht
  repaint();
}).catch(() => {});
export const setPref = (k: 'sound' | 'haptics', v: boolean) => {
prefs[k] = v;
savePrefs();
};

// ---- Sounds: erzeugt in lib/sfx.ts, nur bei wichtigen Momenten (nicht bei jedem Tippen) ----
// Namen: ok (richtig), bad (falsch), nope (geht nicht), hit / hitBig (Boss-Treffer), coin, chest (Truhe), done (geschafft).
// Jeder Sound hat Varianten. Es kommt nie zweimal hintereinander dieselbe.
const lastVar: Record<string, number> = {};
const pickVar = (name: string) => {
const n = VARIANTS[name] || 1;
let i = Math.floor(Math.random() * n);
if (n > 1 && i === lastVar[name]) i = (i + 1) % n;
lastVar[name] = i;
return i;
};

// Browser: Web Audio statt <audio>. Startet ohne Verzögerung, Sounds dürfen sich überlappen, und es klappt auch
// nach einer kurzen Wartezeit (z. B. Truhe nach dem Wackeln). Safari erlaubt Ton erst nach dem ersten Antippen,
// deshalb wird die Wiedergabe bei jedem Antippen geweckt, falls sie schläft.
let ctx: any = null;
const bufs: Record<string, any> = {};
const webCtx = () => {
if (ctx) return ctx;
const AC = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
if (!AC) return null;
try { ctx = new AC({ latencyHint: 'interactive' }); } catch { try { ctx = new AC(); } catch { ctx = null; } }
return ctx;
};
if (Platform.OS === 'web' && typeof window !== 'undefined') {
const wake = () => {
if (!prefs.sound) return;
const c = webCtx();
if (!c || c.state === 'running') return;
c.resume().catch(() => {});
try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(); } catch {} // ältere iPhones brauchen das zum Freischalten
};
['pointerdown', 'touchend', 'keydown'].forEach((e) => window.addEventListener(e, wake, { capture: true, passive: true } as any));
}
const webPlay = (name: string, i: number) => {
const c = webCtx();
if (!c) return;
// Noch nie angetippt: lieber still bleiben, als den Ton später zur falschen Zeit nachzuholen
if (c.state !== 'running' && (navigator as any).userActivation && !(navigator as any).userActivation.isActive) return;
if (c.state !== 'running') c.resume().catch(() => {});
const key = name + i;
if (!bufs[key]) {
const s = renderSound(name, i);
const b = c.createBuffer(1, s.length, SR);
b.getChannelData(0).set(s);
bufs[key] = b;
}
const src = c.createBufferSource();
src.buffer = bufs[key];
src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.02; // winzige Tonhöhen-Schwankung, klingt lebendiger
src.connect(c.destination);
src.start();
};

// Handy: Jede Variante liegt einmal als WAV-Datei im Cache und hat ihren eigenen Player
const players: Record<string, any> = {};
let audioMode = false;
const nativePlayer = (name: string, i: number) => {
const key = name + '_' + i;
if (players[key]) return players[key];
if (!audioMode) { audioMode = true; try { setAudioModeAsync({ playsInSilentMode: false }).catch(() => {}); } catch {} }
const { File, Paths } = require('expo-file-system'); // erst hier geladen, damit die Website beim Start nicht darüber stolpert
const file = new File(Paths.cache, 'divito_' + key + '_v' + SFX_VERSION + '.wav');
if (!file.exists) { file.create(); file.write(toWav(renderSound(name, i))); }
players[key] = createAudioPlayer(file.uri);
return players[key];
};
// Kurz nach dem Start alle Sounds vorbereiten, nacheinander mit Pausen (sonst ruckelt es):
// So kommt auch der allererste Ton sofort.
if (Platform.OS !== 'web') {
const todo: [string, number][] = [];
Object.keys(VARIANTS).forEach((n) => { for (let i = 0; i < VARIANTS[n]; i++) todo.push([n, i]); });
const step = () => {
const job = todo.shift();
if (!job) return;
try { if (prefs.sound) nativePlayer(job[0], job[1]); } catch {}
setTimeout(step, 150);
};
setTimeout(step, 3000);
}

export function sound(name: string) {
try {
if (!prefs.sound || !hasSound(name)) return;
const i = pickVar(name);
if (Platform.OS === 'web') { webPlay(name, i); return; }
const p = nativePlayer(name, i);
p.seekTo(0);
p.play();
} catch {}
}

// ---- Vibration: kurz, gezielt und passend zur Aktion ----
// tap = Antippen, nope = geht nicht, hit = Treffer, big = großer Treffer, ok = richtig, bad = falsch, reward = Belohnung.
// Regeln, damit es nicht stört oder verwischt:
// - Dasselbe Signal zweimal kurz hintereinander zählt nur einmal (z. B. Knopf und Handler tippen beide).
// - Kurz nach einem stärkeren Signal fällt ein schwächeres weg (sonst verwischt z. B. „richtig“).
type Hap = 'tap' | 'nope' | 'hit' | 'big' | 'ok' | 'bad' | 'reward';
const RANK: Record<Hap, number> = { tap: 0, nope: 1, hit: 2, ok: 2, big: 3, bad: 3, reward: 4 };
let lastHap: { k: Hap; at: number } = { k: 'tap', at: 0 };
let lastTick = 0;

// Handy (iPhone und Android): die eingebauten Muster des Systems
const NATIVE: Record<Hap, () => void> = {
tap: () => Haptics.selectionAsync(),
nope: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid),
hit: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
big: () => { safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)); setTimeout(() => prefs.haptics && safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)), 110); },
ok: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
bad: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
reward: () => { safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); setTimeout(() => prefs.haptics && safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)), 200); },
};
const safe = (f: () => any) => { try { const r = f(); if (r && r.catch) r.catch(() => {}); } catch {} };

// Browser auf Android: Vibrationsmuster in Millisekunden (kurz, damit es nicht brummt)
const PATTERN: Record<Hap, number | number[]> = {
tap: 10, nope: 22, hit: 30, big: [35, 50, 25], ok: [14, 60, 18], bad: [30, 60, 30], reward: [16, 50, 16, 50, 40],
};
// iPhone im Browser kennt keine Vibration. Safari (ab iOS 18) gibt aber beim Umschalten eines Schalters ein kurzes Klicken
// der Haptik. Das nutzen wir: mehrere Klicks kurz nacheinander ergeben das Muster. Funktioniert nur direkt nach einem Antippen.
const TICKS: Record<Hap, [number, number]> = { tap: [1, 0], nope: [1, 0], hit: [1, 0], big: [2, 70], ok: [2, 90], bad: [3, 80], reward: [3, 110] };
const iosTick = () => {
try {
const label = document.createElement('label');
label.ariaHidden = 'true';
label.style.display = 'none';
const input = document.createElement('input');
input.type = 'checkbox';
input.setAttribute('switch', '');
label.appendChild(input);
document.head.appendChild(label);
label.click();
document.head.removeChild(label);
lastTick = Date.now();
} catch {}
};
const coarse = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
const webHaptic = (k: Hap) => {
const nav: any = typeof navigator !== 'undefined' ? navigator : null;
if (!nav) return;
if (typeof nav.vibrate === 'function') {
if (nav.userActivation && !nav.userActivation.hasBeenActive) return; // vor dem ersten Antippen blockiert der Browser ohnehin
try { nav.vibrate(PATTERN[k]); } catch {}
return;
}
if (!coarse) return; // Computer ohne Touch: keine Haptik
let [n, gap] = TICKS[k];
// Hat das Antippen gerade schon geklickt, zählt das als erster Klick (sonst fühlt sich „richtig“ an wie „falsch“)
if (n > 1 && Date.now() - lastTick < 70) n -= 1;
for (let j = 0; j < n; j++) { if (j === 0) iosTick(); else setTimeout(iosTick, j * gap); }
};

export function haptic(k: Hap) {
if (!prefs.haptics) return;
const now = Date.now(), dt = now - lastHap.at;
if (k === lastHap.k && dt < 60) return;
if (dt < 120 && RANK[k] < RANK[lastHap.k]) return;
lastHap = { k, at: now };
if (Platform.OS === 'web') webHaptic(k);
else safe(NATIVE[k]);
}

// ---- Ton und Vibration zusammen, passend zur Aktion ----
export const feedback = {
tap: () => haptic('tap'),
ok: () => { sound('ok'); haptic('ok'); },
bad: () => { sound('bad'); haptic('bad'); },
// Antippen von etwas, das gerade nicht geht (gesperrt, deaktiviert, zu wenig Münzen, keine Leben)
nope: () => { sound('nope'); haptic('nope'); },
// Treffer gegen den Boss. big = Combo oder K.o.
hit: (big = false) => { sound(big ? 'hitBig' : 'hit'); haptic(big ? 'big' : 'hit'); },
// Truhe geht auf
chest: () => { sound('chest'); haptic('reward'); },
levelUp: () => { sound('done'); haptic('reward'); },
};
