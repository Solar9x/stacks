import type { DB } from '../db';
import { CATALOG } from '../market/catalog';
import { MARKETS } from './classify';
import { RateGate } from './client';
import { prioritize, recheckLogos, runLogoApiBatch, runLogoBatch, type LogoDeps } from './logos';
import { lastComplete, syncAll, type RunSummary, type SyncDeps } from './sync';

export type RunnerOpts = {
  db: DB;
  apiKey: string;
  requestsPerMinute: number;
  syncIntervalHours: number;
  logoBackground: boolean;
  fetch?: typeof fetch;
  now?: () => number;
  log?: (msg: string) => void;
};

export class UniverseRunner {
  readonly gate: RateGate;
  private sync: SyncDeps;
  private logos: LogoDeps;
  private current: Promise<RunSummary[]> | null = null;
  private logoBusy = false;
  private timers: ReturnType<typeof setInterval>[] = [];

  constructor(private o: RunnerOpts) {
    const f = o.fetch ?? fetch;
    const now = o.now ?? Date.now;
    this.gate = new RateGate(o.requestsPerMinute, now);
    this.sync = { db: o.db, apiKey: o.apiKey, now, fetch: f, gate: this.gate };
    this.logos = { db: o.db, now, fetch: f, massive: { apiKey: o.apiKey, gate: this.gate } };
  }

  get syncing() {
    return this.current !== null;
  }

  syncNow(markets: readonly string[] = MARKETS): Promise<RunSummary[]> {
    if (this.current) return this.current;
    this.o.log?.('universe sync started: ' + markets.join(', '));
    this.current = syncAll(this.sync, markets)
      .then((r) => {
        for (const s of r) this.o.log?.(`universe ${s.market}: ${s.status}, ${s.pages} pages, ${s.received} received, +${s.inserted} new, ${s.updated} changed, ${s.delisted} delisted${s.error ? ' (' + s.error + ')' : ''}`);
        return r;
      })
      .finally(() => {
        this.current = null;
      });
    return this.current;
  }

  dueMarkets(): string[] {
    const now = this.sync.now();
    return MARKETS.filter((m) => {
      const t = lastComplete(this.o.db, m);
      return t === null || now - t > this.o.syncIntervalHours * 3600_000;
    });
  }

  refreshPriorities() {
    const db = this.o.db;
    const user = db.prepare('SELECT symbol FROM watchlist UNION SELECT symbol FROM positions').all() as { symbol: string }[];
    prioritize(db, CATALOG.map((c) => c.key), 2);
    prioritize(db, user.map((r) => r.symbol), 2);
  }

  // Opened instrument pages jump the logo queue.
  async viewed(key: string) {
    prioritize(this.o.db, [key], 3);
    void this.logoTick(1, false);
  }

  async logoTick(limit = 6, background = this.o.logoBackground) {
    if (this.logoBusy || this.current) return null;
    this.logoBusy = true;
    try {
      const logoapi = await runLogoApiBatch(this.logos, { limit: background ? Math.max(limit, 30) : limit, background });
      const massive = await runLogoBatch(this.logos, { limit, background });
      return { logoapi, massive };
    } finally {
      this.logoBusy = false;
    }
  }

  start() {
    const kick = () => {
      const due = this.dueMarkets();
      if (due.length) this.syncNow(due).catch((e) => this.o.log?.('universe sync failed: ' + String(e)));
    };
    this.refreshPriorities();
    kick();
    void this.logoTick();
    this.timers.push(setInterval(kick, 3600_000));
    this.timers.push(setInterval(() => {
      this.refreshPriorities();
      this.logoTick().then((r) => {
        if (!r) return;
        if (r.logoapi.found || r.logoapi.missing || r.logoapi.skipped) this.o.log?.('logoapi: ' + JSON.stringify(r.logoapi));
        if (r.massive.processed) this.o.log?.('logo batch: ' + r.massive.processed + ' ' + JSON.stringify(r.massive.results));
      }).catch((e) => this.o.log?.('logo batch failed: ' + String(e)));
    }, 60_000));
    this.timers.push(setInterval(() => {
      if (!this.current) recheckLogos(this.logos, 20).catch((e) => this.o.log?.('logo recheck failed: ' + String(e)));
    }, 6 * 3600_000));
  }

  stop() {
    for (const t of this.timers) clearInterval(t);
    this.timers = [];
  }
}
