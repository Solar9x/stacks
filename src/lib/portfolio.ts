import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type OrderHistory, type Portfolio } from './api';

// Echtes Übungsdepot (virtuelles Geld, echte Kurse). Wird vom Server bewertet.
export function usePortfolio(enabled: boolean) {
  const [p, setP] = useState<Portfolio | null>(null);
  const [hist, setHist] = useState<OrderHistory | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const n = ++seq.current;
    setLoading(true);
    try {
      const [a, b] = await Promise.all([api<Portfolio>('GET', '/api/portfolio'), api<OrderHistory>('GET', '/api/orders')]);
      if (n !== seq.current) return;
      setP(a); setHist(b); setErr(null);
    } catch (e) {
      if (n === seq.current) setErr(e instanceof Error ? e.message : String(e));
    } finally {
      if (n === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => { if (enabled) reload(); }, [enabled, reload]);
  return { p, hist, err, loading, reload };
}
export type PortfolioStore = ReturnType<typeof usePortfolio>;
