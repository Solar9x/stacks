// Paced, retrying HTTP access for background jobs. Interactive quote traffic does not go through here,
// so the background budget must leave room under the account's real per-minute cap.

export class RateGate {
  private next = 0;
  private chain: Promise<void> = Promise.resolve();
  constructor(private perMinute: number, private now: () => number = Date.now, private sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))) {}

  take(): Promise<void> {
    const run = this.chain.then(async () => {
      const wait = this.next - this.now();
      if (wait > 0) await this.sleep(wait);
      this.next = Math.max(this.now(), this.next) + Math.ceil(60_000 / Math.max(this.perMinute, 0.01));
    });
    this.chain = run.catch(() => {});
    return run;
  }

  pause(ms: number) {
    this.next = Math.max(this.next, this.now() + ms);
  }
}

export class UpstreamError extends Error {
  constructor(public status: number | null, public kind: 'forbidden' | 'unauthorized' | 'failed' | 'bad_url', message: string) {
    super(message);
  }
}

export type ErrorLog = (e: { url: string; status: number | null; attempt: number; message: string }) => void;

export type HttpDeps = {
  fetch: typeof fetch;
  gate: RateGate;
  sleep?: (ms: number) => Promise<void>;
  log?: ErrorLog;
};

const redact = (url: string) => url.replace(/([?&](apiKey|apikey|api_key)=)[^&]+/g, '$1***');

// GET JSON with pacing. 429 waits a full minute, 5xx and network errors back off. 401/403 never retry.
export async function getJson(deps: HttpDeps, url: string, headers: Record<string, string>, opts: { attempts?: number } = {}): Promise<any> {
  const sleep = deps.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const attempts = opts.attempts ?? 6;
  let last = 'unbekannt';
  for (let attempt = 1; attempt <= attempts; attempt++) {
    await deps.gate.take();
    let res: Response;
    try {
      res = await deps.fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(30_000) });
    } catch (e) {
      last = 'Netzwerkfehler: ' + (e instanceof Error ? e.message : String(e));
      deps.log?.({ url: redact(url), status: null, attempt, message: last });
      await sleep(Math.min(5000 * 3 ** (attempt - 1), 120_000));
      continue;
    }
    if (res.status === 429) {
      last = 'Abruflimit erreicht (429)';
      deps.log?.({ url: redact(url), status: 429, attempt, message: last });
      deps.gate.pause(61_000);
      continue;
    }
    let body: any = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    const msg = String(body?.error ?? body?.message ?? res.statusText ?? '');
    if (res.status === 401) throw new UpstreamError(401, 'unauthorized', 'API-Schlüssel abgelehnt: ' + msg);
    if (res.status === 403) throw new UpstreamError(403, 'forbidden', 'Nicht im Tarif: ' + msg);
    if (res.status >= 500 || !res.ok) {
      last = 'HTTP ' + res.status + (msg ? ': ' + msg : '');
      deps.log?.({ url: redact(url), status: res.status, attempt, message: last });
      if (res.status < 500 && res.status !== 408) throw new UpstreamError(res.status, 'failed', last);
      await sleep(Math.min(5000 * 3 ** (attempt - 1), 120_000));
      continue;
    }
    return body;
  }
  throw new UpstreamError(null, 'failed', 'Nach ' + attempts + ' Versuchen aufgegeben: ' + last);
}

// next_url must stay on the same API host and path, so a tampered cursor cannot redirect requests.
export function safeNextUrl(next: unknown, base: string, path: string): string | null {
  if (typeof next !== 'string' || !next) return null;
  let u: URL;
  try {
    u = new URL(next);
  } catch {
    throw new UpstreamError(null, 'bad_url', 'Ungültiger next_url');
  }
  const b = new URL(base);
  if (u.protocol !== 'https:' || u.host !== b.host || u.pathname !== path) throw new UpstreamError(null, 'bad_url', 'next_url zeigt auf ein anderes Ziel');
  u.searchParams.delete('apiKey');
  return u.toString();
}
