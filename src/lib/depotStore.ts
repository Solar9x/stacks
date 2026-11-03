import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type LearnResult } from './api';
import type { Depot } from './market';

// Practice scenario (simulated prices) saved on the server, so it survives reinstalls and device changes.
// d: undefined = loading, null = no game yet (pick a scenario), otherwise the current state.
export function useDepot(onSaved?: (r: LearnResult) => void) {
  const [d, setD] = useState<Depot | null | undefined>(undefined);
  const timer = useRef<any>(null);
  const latest = useRef<Depot | null>(null);
  const cb = useRef(onSaved);
  cb.current = onSaved;

  useEffect(() => {
    api<{ data: Depot | null }>('GET', '/api/sim')
      .then((r) => setD(r.data ?? null))
      .catch(() => setD(null));
  }, []);

  const save = useCallback(async () => {
    try {
      const r = await api<LearnResult>('PUT', '/api/sim', { data: latest.current });
      cb.current?.(r);
    } catch {}
  }, []);

  const put = useCallback((n: Depot | null) => {
    setD(n);
    latest.current = n;
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 600);
  }, [save]);

  return { d, put };
}
