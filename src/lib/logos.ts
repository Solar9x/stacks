import { useEffect, useState } from 'react';
import { api } from './api';

export type LogoImage = { url: string; attribution: string | null; source: string };
export type LogoMapping = { key: string; category: 'equity' | 'fund' | 'crypto' | 'fx' | 'index' | 'other'; label: string; images: LogoImage[]; state: 'verified' | 'fallback' | 'pending' };

const empty: Record<string, LogoMapping> = {};

// One lookup for every screen. The server decides which image is verified; the client never picks a logo itself.
export function useLogos(keys: string[]) {
  const sig = [...new Set(keys.filter(Boolean))].sort().join(',');
  const [logos, setLogos] = useState<Record<string, LogoMapping>>(empty);
  useEffect(() => {
    if (!sig) return;
    let stop = false;
    const list = sig.split(',');
    const chunks: string[][] = [];
    for (let i = 0; i < list.length; i += 50) chunks.push(list.slice(i, i + 50));
    Promise.all(chunks.map((c) => api<{ logos: Record<string, LogoMapping> }>('GET', '/api/logos?keys=' + c.map(encodeURIComponent).join(','))))
      .then((pages) => {
        if (stop) return;
        setLogos(Object.assign({}, ...pages.map((p) => p.logos)));
      })
      .catch(() => {});
    return () => { stop = true; };
  }, [sig]);
  return logos;
}
