import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import type { Depot } from './market';

// Zum Testen: v1 in v2 ändern, dann startet das Depot von vorn.
const KEY = 'stacks:depot:v1';

// d: undefined = lädt noch, null = noch kein Spiel (Szenario wählen), sonst der Stand
export function useDepot() {
  const [d, setD] = useState<Depot | null | undefined>(undefined);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((j) => {
        try { setD(j ? JSON.parse(j) : null); } catch { setD(null); }
      });
  }, []);

  const put = useCallback((n: Depot | null) => {
    setD(n);
    if (n) AsyncStorage.setItem(KEY, JSON.stringify(n)).catch(() => {});
    else AsyncStorage.removeItem(KEY).catch(() => {});
  }, []);

  return { d, put };
}
