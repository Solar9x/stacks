import type { DB } from '../db';
import { CLASSES, MARKETS } from './classify';

export type UniverseItem = {
  key: string; name: string; ticker: string; market: string; class: string; type: string | null; exchange: string | null;
  currency: string | null; base: string | null; quote: string | null; active: boolean; assetId: string; assetName: string;
};

type Row = {
  app_key: string; name: string; massive_ticker: string; market: string; class: string; type: string | null; exchange: string | null; currency: string | null;
  base_currency: string | null; quote_currency: string | null; active: number; asset_id: string; asset_name: string; name_lc: string; id: string;
};

const USD_PAIR = /\s+-\s+united states dollar$/i;
const displayName = (r: Row) => (r.class === 'crypto' ? r.name.replace(USD_PAIR, '') : r.name);

const toItem = (r: Row): UniverseItem => ({
  key: r.app_key, name: displayName(r), ticker: r.massive_ticker.replace(/^[XCI]:/, ''), market: r.market, class: r.class, type: r.type, exchange: r.exchange,
  currency: r.currency, base: r.base_currency, quote: r.quote_currency, active: !!r.active, assetId: r.asset_id, assetName: r.asset_name,
});

const enc = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
const dec = (c: string | undefined): any => {
  if (!c) return null;
  try {
    return JSON.parse(Buffer.from(c, 'base64url').toString());
  } catch {
    return null;
  }
};

const SELECT = `SELECT i.id, i.app_key, i.name, i.name_lc, i.massive_ticker, i.market, i.class, i.type, i.exchange, i.currency, i.base_currency, i.quote_currency, i.active,
  i.asset_id, a.name AS asset_name FROM market_instruments i JOIN market_assets a ON a.id = i.asset_id`;

// First screen of each market tab. For crypto this list is the whole tab: lesser-known coins stay in the database and out of browse, search and counts. Dogecoin stays out.
export const BROWSE_LISTS: Record<string, { column: string; symbols: readonly string[] }> = {
  crypto: { column: 'upper(i.base_currency)', symbols: ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'TRX', 'AVAX', 'LINK', 'TON', 'DOT', 'SHIB', 'LTC', 'BCH', 'UNI', 'ATOM', 'NEAR', 'APT', 'SUI', 'ICP', 'FIL', 'ARB', 'OP', 'PEPE', 'MATIC', 'POL', 'ETC', 'XLM', 'HBAR', 'AAVE', 'CRO'] },
  equity: { column: 'i.massive_ticker', symbols: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'GOOG', 'META', 'TSLA', 'AVGO', 'BRK.B', 'BRK.A', 'JPM', 'V', 'UNH', 'XOM', 'LLY', 'MA', 'JNJ', 'WMT', 'PG', 'HD', 'COST', 'BAC', 'NFLX', 'AMD', 'CRM', 'ORCL', 'KO', 'PEP', 'DIS', 'CSCO', 'ADBE', 'INTC', 'QCOM', 'IBM', 'GE', 'CAT', 'BA', 'NKE', 'MCD', 'GS', 'MS', 'AXP', 'CVX', 'ABBV', 'MRK', 'TMO', 'PFE', 'SAP', 'NVO', 'COIN', 'PLTR', 'UBER', 'SHOP'] },
  fund: { column: 'i.massive_ticker', symbols: ['SPY', 'VOO', 'IVV', 'QQQ', 'VTI', 'IWM', 'DIA', 'VUG', 'VTV', 'SCHD', 'VWO', 'EEM', 'EFA', 'GLD', 'TLT', 'BND', 'AGG', 'XLK', 'XLF', 'SMH', 'ARKK'] },
  index: { column: "replace(i.massive_ticker, 'I:', '')", symbols: ['SPX', 'NDX', 'DJI', 'RUT', 'VIX', 'COMP', 'NYA', 'SOX'] },
  fx: { column: "replace(i.massive_ticker, 'C:', '')", symbols: ['EURUSD', 'GBPUSD', 'USDJPY', 'USDCHF', 'AUDUSD', 'USDCAD', 'NZDUSD', 'EURGBP', 'EURJPY', 'GBPJPY'] },
};

const SYMBOL = /^[A-Z0-9.]{1,12}$/;
const rankSql = (column: string, symbols: readonly string[]) => {
  const arms = symbols.filter((s) => SYMBOL.test(s)).map((s, i) => `WHEN ${column} = '${s}' THEN ${i}`);
  return arms.length ? `CASE ${arms.join(' ')} ELSE ${symbols.length} END` : '0';
};
const relevanceSql = (cls?: string) => rankSql(BROWSE_LISTS[cls ?? '']?.column ?? 'i.massive_ticker', BROWSE_LISTS[cls ?? '']?.symbols ?? []);
const QUOTE_RANK = "CASE WHEN i.quote_currency = 'USD' OR i.quote_currency IS NULL THEN 0 WHEN i.quote_currency = 'USDT' THEN 1 WHEN i.quote_currency = 'EUR' THEN 2 ELSE 3 END";
const KNOWN_CRYPTO = BROWSE_LISTS.crypto.symbols.filter((s) => SYMBOL.test(s)).map((s) => `'${s}'`).join(',');
const HIDDEN = `i.class != 'otc' AND (i.class != 'crypto' OR upper(coalesce(i.base_currency, '')) IN (${KNOWN_CRYPTO}))`;

export type BrowseQuery = { cls?: string; market?: string; q?: string; cursor?: string; limit?: number; inactive?: boolean };

export function browseUniverse(db: DB, query: BrowseQuery): { items: UniverseItem[]; next: string | null } {
  const limit = Math.min(Math.max(query.limit ?? 40, 1), 100);
  const where = ['i.app_key IS NOT NULL', HIDDEN];
  const args: (string | number)[] = [];
  if (!query.inactive) where.push('i.active = 1');
  if (query.cls && (CLASSES as string[]).includes(query.cls)) { where.push('i.class = ?'); args.push(query.cls); }
  if (query.market && (MARKETS as readonly string[]).includes(query.market)) { where.push('i.market = ?'); args.push(query.market); }
  const q = (query.q ?? '').trim().toLowerCase().slice(0, 60);
  if (q) {
    const like = q.replace(/[\\%_]/g, (c) => '\\' + c);
    const offset = Math.min(Number(dec(query.cursor)?.o ?? 0) || 0, 2000);
    where.push("(i.ticker_lc LIKE ? ESCAPE '\\' OR i.ticker_lc LIKE ? ESCAPE '\\' OR i.name_lc LIKE ? ESCAPE '\\' OR lower(a.name) LIKE ? ESCAPE '\\' OR lower(i.base_currency) = ?)");
    args.push(like + '%', '_:' + like + '%', '%' + like + '%', '%' + like + '%', q);
    const rows = db.prepare(`${SELECT} WHERE ${where.join(' AND ')}
      ORDER BY CASE WHEN i.ticker_lc = ? OR i.ticker_lc = ? OR i.ticker_lc = 'i:' || ? OR lower(i.base_currency) = ? THEN 0 WHEN i.ticker_lc LIKE ? ESCAPE '\\' THEN 1 WHEN i.name_lc LIKE ? ESCAPE '\\' THEN 2 ELSE 3 END,
      CASE i.class WHEN 'equity' THEN 0 WHEN 'fund' THEN 1 WHEN 'crypto' THEN 2 ELSE 3 END, CASE WHEN i.quote_currency = 'USD' THEN 0 ELSE 1 END, length(i.name), i.name_lc, i.id
      LIMIT ? OFFSET ?`).all(...args, q, 'x:' + q + 'usd', q, q, like + '%', like + '%', limit + 1, offset) as Row[];
    const more = rows.length > limit;
    return { items: rows.slice(0, limit).map(toItem), next: more ? enc({ o: offset + limit }) : null };
  }
  const relevance = relevanceSql(query.cls);
  const c = dec(query.cursor);
  const cursor = typeof c?.r === 'number' && typeof c?.q === 'number' && typeof c?.n === 'string' && typeof c?.i === 'string'
    ? `WHERE quote_rank > ? OR (quote_rank = ? AND relevance > ?) OR (quote_rank = ? AND relevance = ? AND name_lc > ?) OR (quote_rank = ? AND relevance = ? AND name_lc = ? AND id > ?)`
    : '';
  const cursorArgs = cursor ? [c.q, c.q, c.r, c.q, c.r, c.n, c.q, c.r, c.n, c.i] : [];
  const inner = SELECT.replace(' FROM ', `, ${relevance} AS relevance, ${QUOTE_RANK} AS quote_rank FROM `);
  const rows = db.prepare(`SELECT * FROM (${inner} WHERE ${where.join(' AND ')}) ranked ${cursor} ORDER BY quote_rank, relevance, name_lc, id LIMIT ?`).all(...args, ...cursorArgs, limit + 1) as (Row & { relevance: number; quote_rank: number })[];
  const more = rows.length > limit;
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return { items: page.map(toItem), next: more && last ? enc({ r: last.relevance, q: last.quote_rank, n: last.name_lc, i: last.id }) : null };
}

export function universeItem(db: DB, key: string): (UniverseItem & { homepage: string | null; description: string | null; compositeFigi: string | null; shareClassFigi: string | null; cik: string | null; canonicalId: string | null; network: string | null; contract: string | null; delistedAt: number | null; lastSyncedAt: number }) | null {
  const r = db.prepare(`SELECT i.id, i.app_key, i.name, i.name_lc, i.massive_ticker, i.market, i.class, i.type, i.exchange, i.currency, i.base_currency, i.quote_currency, i.active,
    i.asset_id, a.name AS asset_name, a.homepage, a.description, i.composite_figi, i.share_class_figi, i.cik, a.canonical_id, a.network, a.contract_address, i.delisted_at, i.last_synced_at
    FROM market_instruments i JOIN market_assets a ON a.id = i.asset_id WHERE i.app_key = ?`).get(key) as any;
  if (!r) return null;
  return {
    ...toItem(r), homepage: r.homepage, description: r.description, compositeFigi: r.composite_figi, shareClassFigi: r.share_class_figi, cik: r.cik,
    canonicalId: r.canonical_id, network: r.network, contract: r.contract_address, delistedAt: r.delisted_at, lastSyncedAt: r.last_synced_at,
  };
}

export function classCounts(db: DB): Record<string, number> {
  const rows = db.prepare(`SELECT i.class AS class, COUNT(*) AS n FROM market_instruments i WHERE i.active = 1 AND i.app_key IS NOT NULL AND ${HIDDEN} GROUP BY i.class`).all() as { class: string; n: number }[];
  return Object.fromEntries(rows.map((r) => [r.class, r.n]));
}

export function universeStatus(db: DB) {
  const markets = MARKETS.map((m) => {
    const last = db.prepare('SELECT id, status, started_at, finished_at, pages, received, inserted, updated, reactivated, delisted, error, next_url IS NOT NULL AS resumable FROM market_sync_runs WHERE market = ? ORDER BY id DESC LIMIT 1').get(m) as any;
    const complete = db.prepare("SELECT MAX(finished_at) AS t FROM market_sync_runs WHERE market = ? AND status = 'complete'").get(m) as { t: number | null };
    const counts = db.prepare('SELECT SUM(active) AS active, SUM(1 - active) AS inactive FROM market_instruments WHERE market = ?').get(m) as { active: number | null; inactive: number | null };
    return { market: m, active: counts.active ?? 0, inactive: counts.inactive ?? 0, lastCompleteAt: complete.t, lastRun: last ? { ...last, resumable: !!last.resumable } : null };
  });
  const logos = db.prepare('SELECT status, COUNT(*) AS n FROM asset_logos GROUP BY status').all() as { status: string; n: number }[];
  const branding = db.prepare('SELECT branding_status AS status, COUNT(*) AS n FROM market_assets GROUP BY branding_status').all() as { status: string; n: number }[];
  const assets = db.prepare('SELECT kind, COUNT(*) AS n FROM market_assets GROUP BY kind').all() as { kind: string; n: number }[];
  const unknownTypes = db.prepare('SELECT asset_class, code FROM market_types WHERE known = 0').all();
  const permissions = db.prepare('SELECT scope, status, message, checked_at FROM market_permissions ORDER BY scope').all();
  const errors = db.prepare('SELECT scope, http_status, message, at FROM market_sync_errors ORDER BY id DESC LIMIT 10').all();
  return {
    markets, classes: classCounts(db), assets: Object.fromEntries(assets.map((r) => [r.kind, r.n])),
    logos: Object.fromEntries(logos.map((r) => [r.status, r.n])), branding: Object.fromEntries(branding.map((r) => [r.status, r.n])),
    unknownTypes, permissions, recentErrors: errors,
    complete: markets.every((m) => m.lastCompleteAt !== null),
  };
}
