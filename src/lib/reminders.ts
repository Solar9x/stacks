// Streak-Erinnerung per Benachrichtigung. Läuft lokal auf dem Handy, ohne Server.
// So funktioniert es: Beim Öffnen der App werden die nächsten 7 Tage neu geplant, ab MORGEN zur gewählten Uhrzeit.
// Wer heute schon in der App war, bekommt heute also keine Nachricht. Wer nicht kommt, wird erinnert.
// expo-notifications wird erst geladen, wenn die Erinnerung gebraucht wird (kein Aufwand für alle anderen).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { getMoved } from './oldKeys';

export type Reminder = { on: boolean; h: number; m: number };

const KEY = 'divito:reminder:v1';
const CHANNEL = 'streak';
const DAYS = 7; // so viele Tage im Voraus werden geplant

type Notif = typeof import('expo-notifications');
let mod: Notif | null = null;
function N(): Notif {
  if (!mod) {
    mod = require('expo-notifications') as Notif;
    // Nachrichten dürfen auch erscheinen, während die App offen ist (z. B. beim Testen)
    mod.setNotificationHandler({
      handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
    });
  }
  return mod;
}

// ---------- Einstellung speichern ----------
export const DEFAULT: Reminder = { on: false, h: 18, m: 0 };

export async function getReminder(): Promise<Reminder> {
  try {
    const j = await getMoved(KEY, 'stacks:reminder:v1');
    return { ...DEFAULT, ...(j ? JSON.parse(j) : {}) };
  } catch {
    return { ...DEFAULT };
  }
}
export const saveReminder = (r: Reminder) => AsyncStorage.setItem(KEY, JSON.stringify(r)).catch(() => {});
export const timeLabel = (r: { h: number; m: number }) => String(r.h).padStart(2, '0') + ':' + String(r.m).padStart(2, '0') + ' Uhr';

// ---------- Erlaubnis ----------
async function channel() {
  // Android braucht einen Kanal (und ohne Kanal fragt Android 13 nicht nach der Erlaubnis)
  if (Platform.OS === 'android') {
    const n = N();
    await n.setNotificationChannelAsync(CHANNEL, { name: 'Streak-Erinnerung', importance: n.AndroidImportance.DEFAULT });
  }
}

// Fragt (falls nötig) nach der Erlaubnis. true = Benachrichtigungen sind erlaubt.
export async function askPermission(): Promise<boolean> {
  try {
    const n = N();
    await channel();
    const cur = await n.getPermissionsAsync();
    if (cur.granted) return true;
    if (!cur.canAskAgain) return false;
    return (await n.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

// ---------- Texte (ohne Emojis) ----------
const MSG: [string, string][] = [
  ['Zeit für eine Lektion', 'Fünf Minuten Finanzwissen reichen für heute.'],
  ['Dein Depot wartet', 'Schau nach, was sich an den Kursen getan hat.'],
  ['Bleib dran', 'Eine kurze Lektion und dein Streak läuft wieder.'],
];
const text = (k: number, streak: number): [string, string] =>
  k === 1 && streak >= 2 ? ['Dein Streak wartet', 'Du hast ' + streak + ' Tage am Stück geschafft. Heute weitermachen?'] : MSG[(k - 1) % MSG.length];

// ---------- Planen ----------
// Plant die Erinnerungen neu (oder löscht sie, wenn sie aus sind). Beim App-Start und nach jeder Änderung aufrufen.
export async function syncReminders(streak: number): Promise<void> {
  try {
    const r = await getReminder();
    if (!r.on && !mod) return; // nie eingeschaltet: nichts zu tun
    const n = N();
    await n.cancelAllScheduledNotificationsAsync();
    if (!r.on) return;
    if (!(await n.getPermissionsAsync()).granted) return;
    await channel();
    const now = new Date();
    for (let k = 1; k <= DAYS; k++) {
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, r.h, r.m, 0, 0);
      const [title, body] = text(k, streak);
      await n.scheduleNotificationAsync({
        content: { title, body, sound: true },
        trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
      });
    }
  } catch {}
}

// Test-Nachricht in 5 Sekunden (damit du nicht bis morgen warten musst)
export async function sendTest(): Promise<void> {
  try {
    if (!(await askPermission())) return;
    const n = N();
    await n.scheduleNotificationAsync({
      content: { title: 'Dein Streak wartet', body: 'So sieht deine Erinnerung aus.', sound: true },
      trigger: { type: n.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
    });
  } catch {}
}
