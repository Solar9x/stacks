// Entwickler-Modus: "Alles auf Null". Löscht Profil, Lektionen, Depot (Server oder Gerät), Leben und alle gespeicherten Einstellungen.
// Danach wird die App neu geladen, damit der Erststart wieder wie beim allerersten Mal abläuft.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DevSettings, Platform } from 'react-native';
import { Hearts } from './hearts';
import { DEFAULT, saveReminder, syncReminders } from './reminders';

export function reloadApp(): boolean {
  try {
    if (Platform.OS === 'web') { (globalThis as any).location?.reload(); return true; }
    if ((DevSettings as any)?.reload) { (DevSettings as any).reload(); return true; }
  } catch {}
  return false;
}

// run = die Aktion, die Profil und Depot zurücksetzt (Server oder lokal). Ergebnis: 'reloaded', 'manual' (App von Hand neu öffnen) oder 'failed'
export async function resetEverything(run: () => Promise<unknown>): Promise<'reloaded' | 'manual' | 'failed'> {
  const r = await run();
  if (!r) return 'failed';
  Hearts.reset();
  try { await saveReminder(DEFAULT); await syncReminders(0); } catch {}
  try {
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(keys.filter((k: string) => !k.startsWith('divito.session') && !k.startsWith('stacks.session'))); // Anmeldung (falls vorhanden) bleibt
  } catch {}
  return reloadApp() ? 'reloaded' : 'manual';
}
