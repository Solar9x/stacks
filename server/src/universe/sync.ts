import { tx, type DB } from '../db';
import { appKey, assetKind, classify, isFiat, KNOWN_TYPES, MARKETS, type AssetClass, type Market } from './classify';
import { getJson, safeNextUrl, UpstreamError, type HttpDeps } from './client';

export const MASSIVE_BASE = 'https://api.massive.com';
const TICKERS_PATH = '/v3/reference/tickers';
const RESUME_WINDOW_MS = 12 * 3600_000;
// A full pass that returns far fewer rows than were active before is treated as a bad response, not a mass delisting.
const MIN_DELIST_RATIO = 0.5;

export type SyncDeps = HttpDeps & { db: DB; apiKey: string; now: () => number };
export type RunSummary = { market: string; runId: number; status: 'complete' | 'failed' | 'forbidden'; pages: number; received: number; inserted: number; updated: number; reactivated: number; delisted: number; error: string | null };

const auth = (d: SyncDeps) => ({ Authorization: 'Bearer ' + d.apiKey });

function logError(d: SyncDeps, runId: number | null, scope: string, e: { url: string | null; status: number | null; attempt: number; message: string }) {
  d.db.prepare('INSERT INTO market_sync_errors (run_id, scope, url, http_status, attempt, message, at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(runId, scope, e.url, e.status, e.attempt, e.message.slice(0, 500), d.now());
}

function setPermission(d: SyncDeps, scope: string, status: 'ok' | 'forbidden', message: string | null) {
  d.db.prepare('INSERT INTO market_permissions (scope, status, message, checked_at) VALUES (?, ?, ?, ?) ON CONFLICT(scope) DO UPDATE SET status = excluded.status, message = excluded.message, checked_at = excluded.checked_at').run(scope, status, message, d.now());
}

export async function syncTypes(d: SyncDeps) {
  const http: HttpDeps = { ...d, log: (e) => logError(d, null, 'types', e) };
  const body = await getJson(http, MASSIVE_BASE + TICKERS_PATH + '/types', auth(d));
  const now = d.now();
  const write = d.db.prepare('INSERT INTO market_types (asset_class, code, locale, description, class, known, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?) ON CONFLICT(asset_class, code) DO UPDATE SET locale = excluded.locale, description = excluded.description, known = 1, updated_at = excluded.updated_at');
  let n = 0;
  tx(d.db, () => {
    for (const t of body?.results ?? []) {
      if (!t?.code || !t?.asset_class) continue;
      write.run(String(t.asset_class), String(t.code), t.locale ? String(t.locale) : null, t.description ? String(t.description) : null, classify(String(t.asset_class), String(t.code)), now);
      n++;
    }
  });
  return n;
}

type Row = Record<string, any>;
const upper = (v: unknown) => (v === null || v === undefined || v === '' ? null : String(v).toUpperCase());
const text = (v: unknown) => (v === null || v === undefined || v === '' ? null : String(v));

type Parsed = {
  id: string; market: string; ticker: string; name: string; type: string | null; cls: AssetClass; exchange: string | null; locale: string | null;
  currency: string | null; base: string | null; quote: string | null; compositeFigi: string | null; shareClassFigi: string | null; cik: string | null;
  sourceFeed: string | null; providerUpdated: string | null; appKey: string | null;
  asset: { id: string; kind: string; name: string; symbol: string | null };
  quoteAsset: { id: string; kind: string; name: string; symbol: string } | null;
};

export function parseTicker(r: Row, requested: string): Parsed | null {
  const ticker = text(r.ticker);
  if (!ticker) return null;
  const market = text(r.market) ?? requested;
  const type = text(r.type) ?? (market === 'indices' ? 'IX' : null);
  const cls = classify(market, type);
  const base = upper(r.base_currency_symbol);
  const quote = market === 'crypto' || market === 'fx' ? upper(r.currency_symbol) : null;
  const currency = market === 'crypto' || market === 'fx' ? quote : upper(r.currency_name);
  const compositeFigi = text(r.composite_figi);
  const name = text(r.name) ?? ticker;
  let asset: Parsed['asset'];
  let quoteAsset: Parsed['quoteAsset'] = null;
  if (market === 'crypto' && base) {
    asset = { id: 'crypto:' + base, kind: 'crypto', name: text(r.base_currency_name) ?? base, symbol: base };
    if (quote) quoteAsset = { id: (isFiat(quote) ? 'cur:' : 'crypto:') + quote, kind: isFiat(quote) ? 'currency' : 'crypto', name: text(r.currency_name) ?? quote, symbol: quote };
  } else if (market === 'fx' && base) {
    asset = { id: 'cur:' + base, kind: 'currency', name: text(r.base_currency_name) ?? base, symbol: base };
    if (quote) quoteAsset = { id: 'cur:' + quote, kind: 'currency', name: text(r.currency_name) ?? quote, symbol: quote };
  } else if (market === 'indices') {
    asset = { id: 'index:' + ticker, kind: 'index', name, symbol: ticker.replace(/^I:/, '') };
  } else {
    asset = { id: compositeFigi ? 'figi:' + compositeFigi : 'massive:' + market + ':' + ticker, kind: assetKind(cls, type), name, symbol: ticker };
  }
  return {
    id: 'massive:' + market + ':' + ticker, market, ticker, name, type, cls, exchange: text(r.primary_exchange), locale: text(r.locale), currency, base, quote,
    compositeFigi, shareClassFigi: text(r.share_class_figi), cik: text(r.cik), sourceFeed: text(r.source_feed), providerUpdated: text(r.last_updated_utc),
    appKey: appKey(market, ticker, text(r.primary_exchange), base, quote), asset, quoteAsset,
  };
}

const TRACKED: [keyof Parsed, string][] = [
  ['name', 'name'], ['type', 'type'], ['cls', 'class'], ['exchange', 'exchange'], ['currency', 'currency'], ['base', 'base_currency'], ['quote', 'quote_currency'],
  ['compositeFigi', 'composite_figi'], ['shareClassFigi', 'share_class_figi'], ['cik', 'cik'], ['appKey', 'app_key'],
];

function ensureAsset(db: DB, a: { id: string; kind: string; name: string; symbol: string | null }, figi: { composite: string | null; shareClass: string | null; cik: string | null }, now: number) {
  db.prepare(`INSERT INTO market_assets (id, kind, name, symbol, composite_figi, share_class_figi, cik, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET kind = excluded.kind, name = excluded.name, symbol = COALESCE(excluded.symbol, symbol),
      composite_figi = COALESCE(excluded.composite_figi, composite_figi), share_class_figi = COALESCE(excluded.share_class_figi, share_class_figi), cik = COALESCE(excluded.cik, cik),
      updated_at = CASE WHEN name IS NOT excluded.name OR kind IS NOT excluded.kind THEN excluded.updated_at ELSE updated_at END`)
    .run(a.id, a.kind, a.name, a.symbol, figi.composite, figi.shareClass, figi.cik, now, now);
}

export function upsertPage(db: DB, rows: Row[], requested: string, runId: number, now: number) {
  const stats = { received: 0, inserted: 0, updated: 0, reactivated: 0, skipped: 0 };
  const history = db.prepare('INSERT INTO market_instrument_history (instrument_id, run_id, field, old_value, new_value, changed_at) VALUES (?, ?, ?, ?, ?, ?)');
  const typeSeen = db.prepare('INSERT OR IGNORE INTO market_types (asset_class, code, locale, description, class, known, updated_at) VALUES (?, ?, NULL, NULL, ?, ?, ?)');
  const find = db.prepare('SELECT * FROM market_instruments WHERE id = ?');
  const keyOwner = db.prepare('SELECT id, active FROM market_instruments WHERE app_key = ? AND id != ?');
  tx(db, () => {
    for (const r of rows) {
      const p = parseTicker(r, requested);
      if (!p) { stats.skipped++; continue; }
      stats.received++;
      if (p.type) typeSeen.run(p.market === 'otc' ? 'stocks' : p.market, p.type, p.cls, KNOWN_TYPES.has(p.type) ? 1 : 0, now);
      ensureAsset(db, p.asset, { composite: p.compositeFigi, shareClass: p.shareClassFigi, cik: p.cik }, now);
      if (p.quoteAsset) ensureAsset(db, p.quoteAsset, { composite: null, shareClass: null, cik: null }, now);
      if (p.appKey) {
        const owner = keyOwner.get(p.appKey, p.id) as { id: string; active: number } | undefined;
        if (owner && owner.active) p.appKey = null;
        else if (owner) {
          db.prepare('UPDATE market_instruments SET app_key = NULL WHERE id = ?').run(owner.id);
          history.run(owner.id, runId, 'app_key', p.appKey, null, now);
        }
      }
      const old = find.get(p.id) as Row | undefined;
      if (!old) {
        db.prepare(`INSERT INTO market_instruments (id, market, massive_ticker, asset_id, quote_asset_id, app_key, name, name_lc, ticker_lc, type, class, exchange, locale, currency,
          base_currency, quote_currency, composite_figi, share_class_figi, cik, source_feed, active, provider_updated_at, first_seen_at, last_seen_at, last_synced_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`)
          .run(p.id, p.market, p.ticker, p.asset.id, p.quoteAsset?.id ?? null, p.appKey, p.name, p.name.toLowerCase(), p.ticker.toLowerCase(), p.type, p.cls, p.exchange, p.locale,
            p.currency, p.base, p.quote, p.compositeFigi, p.shareClassFigi, p.cik, p.sourceFeed, p.providerUpdated, now, now, now);
        stats.inserted++;
        continue;
      }
      let changed = false;
      for (const [k, col] of TRACKED) {
        const next = (p[k] as string | null) ?? null;
        if ((old[col] ?? null) !== next) { history.run(p.id, runId, col, old[col] ?? null, next, now); changed = true; }
      }
      if (old.asset_id !== p.asset.id) { history.run(p.id, runId, 'asset_id', old.asset_id, p.asset.id, now); changed = true; }
      if (!old.active) { history.run(p.id, runId, 'active', '0', '1', now); stats.reactivated++; }
      db.prepare(`UPDATE market_instruments SET asset_id = ?, quote_asset_id = ?, app_key = ?, name = ?, name_lc = ?, type = ?, class = ?, exchange = ?, locale = ?, currency = ?,
        base_currency = ?, quote_currency = ?, composite_figi = ?, share_class_figi = ?, cik = ?, source_feed = ?, active = 1, delisted_at = NULL, provider_updated_at = ?,
        last_seen_at = ?, last_synced_at = ? WHERE id = ?`)
        .run(p.asset.id, p.quoteAsset?.id ?? null, p.appKey, p.name, p.name.toLowerCase(), p.type, p.cls, p.exchange, p.locale, p.currency, p.base, p.quote,
          p.compositeFigi, p.shareClassFigi, p.cik, p.sourceFeed, p.providerUpdated, now, now, p.id);
      if (changed) stats.updated++;
    }
  });
  return stats;
}

function delistMissing(db: DB, market: string, startedAt: number, runId: number, received: number, now: number) {
  const before = (db.prepare('SELECT COUNT(*) AS n FROM market_instruments WHERE market = ? AND active = 1').get(market) as { n: number }).n;
  const missing = db.prepare('SELECT id FROM market_instruments WHERE market = ? AND active = 1 AND last_seen_at < ?').all(market, startedAt) as { id: string }[];
  if (missing.length && received < before * MIN_DELIST_RATIO) {
    throw new UpstreamError(null, 'failed', `Plausibilitätsprüfung: nur ${received} von ${before} aktiven Tickern erhalten, keine Delistings übernommen.`);
  }
  tx(db, () => {
    for (const m of missing) {
      db.prepare('UPDATE market_instruments SET active = 0, delisted_at = ? WHERE id = ?').run(now, m.id);
      db.prepare('INSERT INTO market_instrument_history (instrument_id, run_id, field, old_value, new_value, changed_at) VALUES (?, ?, ?, ?, ?, ?)').run(m.id, runId, 'active', '1', '0', now);
    }
  });
  return missing.length;
}

export async function syncMarket(d: SyncDeps, market: Market | string, opts: { maxPages?: number } = {}): Promise<RunSummary> {
  const db = d.db;
  const resumable = db.prepare("SELECT * FROM market_sync_runs WHERE market = ? AND status IN ('running', 'failed') AND next_url IS NOT NULL AND started_at > ? ORDER BY id DESC LIMIT 1").get(market, d.now() - RESUME_WINDOW_MS) as Row | undefined;
  let runId: number;
  let startedAt: number;
  let url: string;
  const totals = { pages: 0, received: 0, inserted: 0, updated: 0, reactivated: 0 };
  if (resumable) {
    runId = resumable.id;
    startedAt = resumable.started_at;
    url = resumable.next_url;
    Object.assign(totals, { pages: resumable.pages, received: resumable.received, inserted: resumable.inserted, updated: resumable.updated, reactivated: resumable.reactivated });
    db.prepare("UPDATE market_sync_runs SET status = 'running', error = NULL WHERE id = ?").run(runId);
  } else {
    startedAt = d.now();
    runId = Number(db.prepare("INSERT INTO market_sync_runs (market, status, started_at) VALUES (?, 'running', ?)").run(market, startedAt).lastInsertRowid);
    const u = new URL(MASSIVE_BASE + TICKERS_PATH);
    u.searchParams.set('market', market);
    u.searchParams.set('active', 'true');
    u.searchParams.set('order', 'asc');
    u.searchParams.set('sort', 'ticker');
    u.searchParams.set('limit', '1000');
    url = u.toString();
  }
  const http: HttpDeps = { ...d, log: (e) => logError(d, runId, 'tickers:' + market, e) };
  const save = (next: string | null) => db.prepare('UPDATE market_sync_runs SET pages = ?, received = ?, inserted = ?, updated = ?, reactivated = ?, next_url = ? WHERE id = ?')
    .run(totals.pages, totals.received, totals.inserted, totals.updated, totals.reactivated, next, runId);
  try {
    let next: string | null = url;
    while (next) {
      if (opts.maxPages !== undefined && totals.pages >= opts.maxPages) throw new UpstreamError(null, 'failed', 'Seitenlimit für diesen Lauf erreicht, Fortsetzung beim nächsten Lauf.');
      const body = await getJson(http, next, auth(d));
      const s = upsertPage(db, body?.results ?? [], market, runId, d.now());
      totals.pages++;
      totals.received += s.received;
      totals.inserted += s.inserted;
      totals.updated += s.updated;
      totals.reactivated += s.reactivated;
      next = safeNextUrl(body?.next_url, MASSIVE_BASE, TICKERS_PATH);
      save(next);
    }
    const delisted = delistMissing(db, market, startedAt, runId, totals.received, d.now());
    db.prepare("UPDATE market_sync_runs SET status = 'complete', finished_at = ?, delisted = ?, next_url = NULL WHERE id = ?").run(d.now(), delisted, runId);
    setPermission(d, 'tickers:' + market, 'ok', null);
    return { market, runId, status: 'complete', ...totals, delisted, error: null };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const forbidden = e instanceof UpstreamError && e.kind === 'forbidden';
    if (forbidden) setPermission(d, 'tickers:' + market, 'forbidden', msg);
    logError(d, runId, 'tickers:' + market, { url: null, status: e instanceof UpstreamError ? e.status : null, attempt: 0, message: msg });
    db.prepare('UPDATE market_sync_runs SET status = ?, finished_at = ?, error = ? WHERE id = ?').run(forbidden ? 'forbidden' : 'failed', d.now(), msg.slice(0, 500), runId);
    return { market, runId, status: forbidden ? 'forbidden' : 'failed', ...totals, delisted: 0, error: msg };
  }
}

export async function syncAll(d: SyncDeps, markets: readonly string[] = MARKETS) {
  const out: RunSummary[] = [];
  try {
    await syncTypes(d);
    setPermission(d, 'types', 'ok', null);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (e instanceof UpstreamError && e.kind === 'forbidden') setPermission(d, 'types', 'forbidden', msg);
    logError(d, null, 'types', { url: null, status: e instanceof UpstreamError ? e.status : null, attempt: 0, message: msg });
  }
  for (const m of markets) out.push(await syncMarket(d, m));
  return out;
}

export function lastComplete(db: DB, market: string): number | null {
  const r = db.prepare("SELECT MAX(finished_at) AS t FROM market_sync_runs WHERE market = ? AND status = 'complete'").get(market) as { t: number | null };
  return r.t;
}
