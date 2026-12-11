import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// The session token is kept in the device keychain (SecureStore). On the web there is no keychain,
// so it lives in localStorage of the app's origin.
const KEY = 'divito.session';
const OLD_KEY = 'stacks.session'; // alter Name der App: eine bestehende Anmeldung wird einmal umgezogen

export async function getToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      const ls = globalThis.localStorage;
      const v = ls?.getItem(KEY) ?? null;
      if (v !== null || !ls) return v;
      const old = ls.getItem(OLD_KEY);
      if (old !== null) { ls.setItem(KEY, old); ls.removeItem(OLD_KEY); }
      return old;
    }
    const v = await SecureStore.getItemAsync(KEY);
    if (v !== null) return v;
    const old = await SecureStore.getItemAsync(OLD_KEY);
    if (old !== null) { await SecureStore.setItemAsync(KEY, old); await SecureStore.deleteItemAsync(OLD_KEY); }
    return old;
  } catch {
    return null;
  }
}

export async function setToken(token: string | null) {
  try {
    if (Platform.OS === 'web') {
      if (token) globalThis.localStorage?.setItem(KEY, token);
      else globalThis.localStorage?.removeItem(KEY);
      return;
    }
    if (token) await SecureStore.setItemAsync(KEY, token);
    else await SecureStore.deleteItemAsync(KEY);
  } catch {}
}
