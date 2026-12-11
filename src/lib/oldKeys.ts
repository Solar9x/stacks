// Die App hieß früher „stacks“. Gespeicherte Werte unter dem alten Namen werden einmal zum neuen Namen umgezogen,
// damit niemand seine Einstellungen verliert.
import AsyncStorage from '@react-native-async-storage/async-storage';

export async function getMoved(key: string, oldKey: string): Promise<string | null> {
  const v = await AsyncStorage.getItem(key);
  if (v !== null) return v;
  const old = await AsyncStorage.getItem(oldKey);
  if (old === null) return null;
  await AsyncStorage.setItem(key, old);
  await AsyncStorage.removeItem(oldKey);
  return old;
}
