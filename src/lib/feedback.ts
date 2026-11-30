import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// ---- Farben (hell und dunkel) ----
const LIGHT: any = {
  bg: '#F4F6F5', stage: '#E7ECE9', card: '#FFFFFF', ink: '#121816', mute: '#5E6B66', line: '#E1E6E3',
  tile: '#EEF2F0', tile2: '#E4EAE7', tile3: '#D5DDD9', okBg: '#E5F6EE', badBg: '#FDECEA',
  pill: '#121816', green: '#0E5A42', deep: '#14382E', dark: '#0C2A22', lime: '#D6F25A',
  coral: '#E15A48', mint: '#178A5C', sun: '#C4922A', dk: '#101612', accent: '#14382E', onAccent: '#FFFFFF',
  onDark: '#FFFFFF', info: '#2F80ED', infoEdge: '#1F5FBF', dangerEdge: '#C23F2E', goldEdge: '#B87F00',
  violet: '#6A4CC4', violetEdge: '#5336A8', greenEdge: '#137552', flame: '#E07A2F', shadow: '#06281C',
};
const DARK: any = {
  bg: '#090C0B', stage: '#050706', card: '#121816', ink: '#F4F6F5', mute: '#8E9B95', line: '#24302B',
  tile: '#1C2622', tile2: '#24302B', tile3: '#141C19', okBg: '#13261E', badBg: '#2A1715',
  pill: '#0C100F', green: '#9BE38A', deep: '#17211D', dark: '#0C1210', lime: '#D6F25A',
  coral: '#FF7A6E', mint: '#5DDE9A', sun: '#E4C15A', dk: '#101612', accent: '#D6F25A', onAccent: '#101612',
  onDark: '#FFFFFF', info: '#2F80ED', infoEdge: '#1F5FBF', dangerEdge: '#C23F2E', goldEdge: '#B87F00',
  violet: '#6A4CC4', violetEdge: '#5336A8', greenEdge: '#137552', flame: '#FF9A4A', shadow: '#000000',
};
export const C: any = { ...DARK };
export const cardPal = (): [string, string][] => [[C.info, C.infoEdge], [C.coral, C.dangerEdge], [C.sun, C.goldEdge], [C.mint, C.greenEdge], [C.violet, C.violetEdge]];
export const quizColor = (i: number): [string, string] => cardPal()[i % 4];
const styleFns: Array<() => void> = [];
export const themeBus = new Set<() => void>();
export const onStyles = (f: () => void) => { styleFns.push(f); f(); };
export function setDark(v: boolean) {
prefs.dark = v;
Object.assign(C, v ? DARK : LIGHT);
styleFns.forEach((f) => f());
themeBus.forEach((f) => f());
AsyncStorage.setItem(PKEY, JSON.stringify(prefs)).catch(() => {});
}

// ---- Einstellungen (an/aus), werden gespeichert ----
export const prefs: any = { sound: true, haptics: true, dark: true };
const PKEY = 'stacks:prefs:v2';
AsyncStorage.getItem(PKEY).then((j) => {
  if (!j) return;
  Object.assign(prefs, JSON.parse(j));
  Object.assign(C, prefs.dark ? DARK : LIGHT);
  styleFns.forEach((f) => f());
  themeBus.forEach((f) => f());
}).catch(() => {});
export const setPref = (k: 'sound' | 'haptics', v: boolean) => {
prefs[k] = v;
AsyncStorage.setItem(PKEY, JSON.stringify(prefs)).catch(() => {});
};

// ---- Sounds: weiche Glockentöne, nur bei wichtigen Momenten (nicht bei jedem Tippen) ----
const SR = 22050;
type Notes = [number, number][];
const SOUNDS: Record<string, Notes> = {
ok: [[784, 0.12], [1047, 0.34]],
bad: [[311, 0.14], [247, 0.36]],
done: [[523, 0.11], [659, 0.11], [784, 0.11], [1047, 0.5]],
coin: [[1319, 0.07], [1760, 0.3]],
};
const wav = (notes: Notes) => {
const n = notes.reduce((a, [, d]) => a + Math.floor(d * SR), 0);
const b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer);
const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true);
v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true);
v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
let o = 44;
for (const [f, d] of notes) {
const m = Math.floor(d * SR);
for (let i = 0; i < m; i++) {
const t = (2 * Math.PI * f * i) / SR;
const s = Math.sin(t) + 0.3 * Math.sin(2 * t) + 0.1 * Math.sin(3 * t);
v.setInt16(o, s * Math.min(1, i / 150) * Math.exp((-5 * i) / m) * 6500, true);
o += 2;
}
}
return b;
};
const players: Record<string, any> = {};
// Adresse des Tons: Auf dem Handy liegt er als Datei im Cache. Im Browser gibt es keine Dateien, dort wird er direkt als Daten-Adresse übergeben.
const soundUri = (name: string) => {
if (Platform.OS === 'web') {
const bytes = wav(SOUNDS[name]);
let bin = '';
for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
return 'data:audio/wav;base64,' + btoa(bin);
}
const { File, Paths } = require('expo-file-system'); // erst hier geladen, damit die Website beim Start nicht darüber stolpert
const file = new File(Paths.cache, name + '_v2.wav');
if (!file.exists) { file.create(); file.write(wav(SOUNDS[name])); }
return file.uri as string;
};
export function sound(name: string) {
try {
if (!prefs.sound || !SOUNDS[name]) return;
if (!players[name]) {
if (!Object.keys(players).length) { try { setAudioModeAsync({ playsInSilentMode: false }).catch(() => {}); } catch {} }
players[name] = createAudioPlayer(soundUri(name));
}
players[name].seekTo(0);
players[name].play();
} catch {}
}

// ---- Vibration (leise Tipp-Vibration) + Sound ----
const run = (f: () => Promise<void>) => { if (prefs.haptics) { try { f().catch(() => {}); } catch {} } };
export const feedback = {
tap: () => run(() => Haptics.selectionAsync()),
ok: () => { sound('ok'); run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); },
bad: () => { sound('bad'); run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)); },
levelUp: () => {
sound('done');
run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
setTimeout(() => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)), 180);
},
};
