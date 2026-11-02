import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// ---- Farben (hell und dunkel) ----
const LIGHT: any = { bg: '#F3EFE6', card: '#FFFFFF', ink: '#10201A', mute: '#6F7A72', line: '#E2DCCD', tile: '#ECE6D6', tile2: '#E6E0D0', tile3: '#CFC8B5', okBg: '#DDF5EC', badBg: '#FFE6E2', pill: '#10201A', green: '#0F5B43', deep: '#0F5B43', dark: '#093B2C', lime: '#D7F26B', coral: '#EF5A45', mint: '#1F9D6B', sun: '#FFC94A', dk: '#10201A' };
const DARK: any = { ...LIGHT, bg: '#101412', card: '#1B2420', ink: '#F1EFE8', mute: '#9AA69F', line: '#2B3832', tile: '#26312B', tile2: '#2F3C36', tile3: '#1F2925', okBg: '#16382F', badBg: '#43211F', pill: '#0A0D0B', green: '#34C38F', mint: '#34C38F' };
export const C: any = { ...LIGHT };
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
export const prefs: any = { sound: true, haptics: true, dark: false };
const PKEY = 'stacks:prefs:v1';
AsyncStorage.getItem(PKEY).then((j) => { if (j) { Object.assign(prefs, JSON.parse(j)); if (prefs.dark) { Object.assign(C, DARK); styleFns.forEach((f) => f()); themeBus.forEach((f) => f()); } } }).catch(() => {});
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
