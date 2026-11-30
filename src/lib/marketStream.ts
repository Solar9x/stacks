import { api, enc } from './api';
import type { LiveQuote } from './chartSeries';
import { readFrame } from './streamFrame';

type StreamInfo = { live: boolean; url?: string };
export type StreamStatus = 'off' | 'connecting' | 'live' | 'reconnecting' | 'offline';

// One public stream per open chart. The server names the socket; this module only keeps it alive.
export function openMarketStream(key: string, interval: string, onTick: (tick: LiveQuote) => void, onStatus?: (status: StreamStatus) => void) {
  let stopped = false;
  let socket: WebSocket | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let attempt = 0;
  const report = (status: StreamStatus) => { if (!stopped) onStatus?.(status); };

  const connect = (url: string) => {
    if (stopped || typeof WebSocket === 'undefined') return;
    report(attempt === 0 ? 'connecting' : 'reconnecting');
    socket = new WebSocket(url);
    socket.onopen = () => { attempt = 0; report('live'); };
    socket.onmessage = (ev) => {
      const tick = readFrame(String(ev.data));
      if (tick) onTick(tick);
    };
    socket.onclose = () => {
      if (stopped) return;
      attempt += 1;
      if (attempt > 6) { report('offline'); return; }
      report('reconnecting');
      timer = setTimeout(() => connect(url), Math.min(30_000, 1000 * 2 ** (attempt - 1)));
    };
  };

  report('connecting');
  api<StreamInfo>('GET', '/api/market/stream/' + enc(key) + '?interval=' + encodeURIComponent(interval))
    .then((info) => { if (stopped) return; if (info.live && info.url) connect(info.url); else report('off'); })
    .catch(() => report('offline'));

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    socket?.close();
  };
}
