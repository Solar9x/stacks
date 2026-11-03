import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import { createSession, endSession, hashPassword, LoginThrottle, newUserId, sessionUser, USERNAME, verifyPassword } from './auth';
import type { Config } from './config';
import { tx, type DB } from './db';
import * as L from './learning/service';
import type { MarketService, QuoteResult } from './market/service';
import { HISTORY_RANGES, MarketDataError, type HistoryRange } from './market/types';
import { catalogByKey, catalogCard, searchCatalog, seedCatalog } from './market/catalog';
import { curated, UNIVERSE } from './market/universe';
import { ASSET_ID } from './knowledge/policy';
import { readKnowledge } from './knowledge/service';
import { cancelOrder, openAccount, OrderError, placeOrder, processPendingOrders, type TradingDeps } from './trading/engine';
import { history, valuePortfolio, verifyLedger } from './trading/portfolio';
import { browseUniverse, classCounts, universeItem, universeStatus, type UniverseItem } from './universe/browse';
import { typeLabel } from './universe/classify';
import { logoFile, logoMapping, type LogoCategory } from './universe/logos';
import type { UniverseRunner } from './universe/runner';
import type { SearchResult } from './market/types';

export type AppDeps = { db: DB; market: MarketService; cfg: Config; now?: () => number; universe?: UniverseRunner | null };
type Env = { Variables: { userId: string; token: string } };

const KEY = /^[A-Za-z0-9.\-]{1,24}:[A-Za-z0-9 .\-]{2,20}$/;
const notTradable = (key: string) => key.endsWith(':INDEX') || key.endsWith(':FX');
const CATALOG_CATEGORY: Record<string, LogoCategory> = { stock: 'equity', etf: 'fund', crypto: 'crypto' };

function searchRow(u: UniverseItem): SearchResult {
  const [, venue] = u.key.split(':');
  return { key: u.key, symbol: u.ticker, name: u.name, exchange: venue, mic: u.exchange, currency: u.currency, type: typeLabel(u.class, u.type), country: null };
}
const err = (c: Context, status: number, code: string, message: string) => c.json({ error: { code, message } }, status as any);

export function quoteJson(r: QuoteResult) {
  return r.ok ? { ok: true, quote: r.quote, freshness: r.freshness, fetchedAt: r.fetchedAt, fallback: r.fallback } : { ok: false, code: r.code, message: r.message };
}

export function createApp(deps: AppDeps) {
  const { db, market, cfg } = deps;
  const now = deps.now ?? Date.now;
  seedCatalog(db, now());
  const trading: TradingDeps = { db, market, cfg: cfg.trading, now };
  const throttle = new LoginThrottle();
  const app = new Hono<Env>();

  const headers = secureHeaders();
  // Logo files are embedded cross-origin by the web client, so they get their own locked-down headers instead.
  app.use('*', (c, next) => (c.req.path.startsWith('/api/logo/') ? next() : headers(c, next)));
  app.use('/api/*', cors({ origin: (o) => (!o || cfg.corsOrigins.includes(o) || cfg.corsOrigins.includes('*') ? o : null), allowHeaders: ['Authorization', 'Content-Type', 'X-TZ-Offset'], allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] }));
  app.use('/api/*', bodyLimit({ maxSize: 512 * 1024, onError: (c) => err(c, 413, 'too_large', 'Anfrage zu groß.') }));

  app.onError((e, c) => {
    if (e instanceof OrderError) return err(c, e.status, e.code, e.message);
    if (e instanceof L.LearningError) return err(c, e.status, e.code, e.message);
    if (e instanceof MarketDataError) return err(c, e.code === 'rate_limited' ? 429 : e.code === 'not_found' ? 404 : 503, e.code, e.message);
    if (e instanceof z.ZodError) return err(c, 422, 'invalid', e.issues[0]?.message ?? 'Ungültige Eingabe.');
    console.error(e);
    return err(c, 500, 'internal', 'Interner Fehler. Bitte später nochmal versuchen.');
  });
  app.notFound((c) => err(c, 404, 'not_found', 'Nicht gefunden.'));

  const body = async <T extends z.ZodTypeAny>(c: Context, schema: T): Promise<z.infer<T>> => {
    let raw: unknown;
    try {
      raw = await c.req.json();
    } catch {
      throw new z.ZodError([{ code: 'custom', message: 'Ungültiges JSON.', path: [] }]);
    }
    return schema.parse(raw);
  };
  const tzOffset = (c: Context) => {
    const v = Number(c.req.header('X-TZ-Offset'));
    return Number.isInteger(v) && Math.abs(v) <= 840 ? v : 0;
  };
  const lctx = (c: Context<Env>): L.LearningCtx => ({ db, userId: c.get('userId'), now: now(), tzOffset: tzOffset(c), devTools: cfg.devTools });

  // ---------- public ----------
  app.get('/api/health', (c) => c.json({ ok: true }));
  // Verified Massive branding, already fetched with the server key and checked against the branding path.
  // The browser receives these bytes only. It never sees the Massive URL or the API key, and it cannot pass its own URL.
  app.get('/api/logo/:id', (c) => {
    const id = Number(c.req.param('id'));
    const f = Number.isSafeInteger(id) && id > 0 ? logoFile(db, id) : undefined;
    const base = { 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'cross-origin', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" };
    if (!f) return c.body(null, 404, base);
    const etag = '"' + f.sha256 + '"';
    if (c.req.header('If-None-Match') === etag) return c.body(null, 304, { ...base, ETag: etag });
    return c.body(new Uint8Array(f.bytes), 200, { ...base, 'Content-Type': f.mime, 'Cache-Control': 'public, max-age=86400', ETag: etag });
  });
  app.get('/api/config', (c) =>
    c.json({
      devTools: cfg.devTools,
      marketData: { configured: market.configured, providers: market.providers },
      trading: { currency: 'EUR', startingCash: cfg.trading.startingCash, fee: cfg.trading.feePerTrade, minOrderValue: cfg.trading.minOrderValue, maxQuoteAgeSec: cfg.trading.maxQuoteAgeSec, orderExpiryDays: cfg.trading.orderExpiryDays, marketOrderReserveBuffer: cfg.trading.marketOrderReserveBuffer },
    }),
  );

  const creds = z.object({
    username: z.string().regex(USERNAME, 'Der Benutzername braucht 3 bis 20 Zeichen (Buchstaben, Zahlen, Punkt, Strich, Unterstrich).'),
    password: z.string().min(8, 'Das Passwort braucht mindestens 8 Zeichen.').max(200),
  });

  app.post('/api/auth/register', async (c) => {
    const b = await body(c, creds.extend({ displayName: z.string().trim().min(1).max(24).optional() }));
    if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(b.username)) return err(c, 409, 'username_taken', 'Dieser Benutzername ist schon vergeben.');
    const id = newUserId(), t = now();
    const hash = await hashPassword(b.password);
    const token = tx(db, () => {
      db.prepare('INSERT INTO users (id, username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(id, b.username, b.displayName || b.username, hash, t);
      openAccount(db, id, cfg.trading.startingCash, t);
      L.initProfile(db, id, t);
      return createSession(db, id, t, cfg.sessionDays);
    });
    return c.json({ token, user: { id, username: b.username, displayName: b.displayName || b.username } }, 201);
  });

  app.post('/api/auth/login', async (c) => {
    const b = await body(c, z.object({ username: z.string().max(40), password: z.string().max(200) }));
    const k = b.username.toLowerCase() + '|' + (c.req.header('x-forwarded-for') ?? '');
    if (throttle.blocked(k, now())) return err(c, 429, 'throttled', 'Zu viele Fehlversuche. Bitte warte 15 Minuten.');
    const u = db.prepare('SELECT id, username, display_name, password_hash FROM users WHERE username = ?').get(b.username) as any;
    if (!u || !(await verifyPassword(b.password, u.password_hash))) {
      throttle.fail(k, now());
      return err(c, 401, 'bad_credentials', 'Benutzername oder Passwort stimmt nicht.');
    }
    throttle.clear(k);
    const token = createSession(db, u.id, now(), cfg.sessionDays);
    return c.json({ token, user: { id: u.id, username: u.username, displayName: u.display_name } });
  });

  // ---------- authenticated ----------
  app.use('/api/*', async (c, next) => {
    const h = c.req.header('Authorization') ?? '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : '';
    const userId = token ? sessionUser(db, token, now()) : null;
    if (!userId) return err(c, 401, 'unauthorized', 'Bitte melde dich an.');
    c.set('userId', userId);
    c.set('token', token);
    await next();
  });

  app.post('/api/auth/logout', (c) => {
    endSession(db, c.get('token'));
    return c.json({ ok: true });
  });

  const me = (c: Context<Env>) => {
    const u = db.prepare('SELECT id, username, display_name, created_at FROM users WHERE id = ?').get(c.get('userId')) as any;
    return { id: u.id, username: u.username, displayName: u.display_name, createdAt: u.created_at };
  };
  const withStats = (c: Context<Env>, r: { profile: any; events: L.Events }) => ({ ...r, tradeStats: L.tradeStats(db, c.get('userId')) });

  app.get('/api/me', (c) => c.json({ user: me(c), ...withStats(c, L.getProfile(lctx(c))) }));
  app.patch('/api/me/profile', async (c) => c.json(withStats(c, L.patchProfile(lctx(c), await body(c, z.record(z.string(), z.unknown()))))));
  app.delete('/api/me', async (c) => {
    const b = await body(c, z.object({ password: z.string().max(200) }));
    const u = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(c.get('userId')) as any;
    if (!(await verifyPassword(b.password, u.password_hash))) return err(c, 401, 'bad_credentials', 'Das Passwort stimmt nicht.');
    db.prepare('DELETE FROM users WHERE id = ?').run(c.get('userId'));
    return c.json({ ok: true });
  });
  app.get('/api/me/export', (c) => {
    const id = c.get('userId');
    const all = (sql: string) => db.prepare(sql).all(id);
    return c.json({
      user: me(c), profile: L.loadRaw(db, id), account: db.prepare('SELECT currency, starting_cash, cash, created_at FROM accounts WHERE user_id = ?').get(id),
      ledger: all('SELECT ts, kind, amount, balance_after, order_id, memo FROM ledger WHERE user_id = ? ORDER BY id'),
      orders: all('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at'), positions: all('SELECT * FROM positions WHERE user_id = ?'),
      watchlist: all('SELECT symbol, name, exchange, added_at FROM watchlist WHERE user_id = ?'),
      lessons: all('SELECT lesson_id, completed_at, mistakes FROM lesson_completions WHERE user_id = ?'),
      rewards: all('SELECT ts, source, ref, xp, coins FROM reward_events WHERE user_id = ? ORDER BY ts'),
    });
  });

  // ---------- learning ----------
  app.post('/api/learning/lessons/:id/complete', async (c) => {
    const b = await body(c, z.object({ mistakes: z.number().int().min(0).max(200) }));
    return c.json(withStats(c, L.completeLesson(lctx(c), c.req.param('id'), b.mistakes)));
  });
  app.post('/api/learning/chests/:id/claim', (c) => c.json(withStats(c, L.claimChest(lctx(c), c.req.param('id')))));
  app.post('/api/learning/boss', async (c) => {
    const b = await body(c, z.object({ won: z.boolean(), hearts: z.number().int(), hits: z.number().int(), best: z.number().int() }));
    return c.json(withStats(c, L.bossResult(lctx(c), b)));
  });
  app.post('/api/learning/story', (c) => c.json(withStats(c, L.storyDone(lctx(c)))));
  app.post('/api/learning/reset', (c) => c.json(withStats(c, L.resetPath(lctx(c)))));
  app.post('/api/shop/:item', (c) => c.json(withStats(c, L.shop(lctx(c), c.req.param('item')))));
  app.get('/api/sim', (c) => c.json({ data: L.loadSim(db, c.get('userId')) }));
  app.put('/api/sim', async (c) => {
    const b = await body(c, z.object({ data: z.unknown() }));
    L.saveSim(lctx(c), b.data ?? null);
    return c.json(withStats(c, L.getProfile(lctx(c))));
  });

  // ---------- market data ----------
  const keyParam = (c: Context) => {
    const k = decodeURIComponent(c.req.param('key') ?? '');
    if (!KEY.test(k)) throw new OrderError(422, 'invalid_key', 'Ungültiges Wertpapier-Kürzel.');
    return k;
  };
  app.get('/api/market/status', async (c) => c.json(await market.marketStatus()));
  app.get('/api/market/universe', async (c) => {
    const group = c.req.query('group') ?? 'popular';
    const items = UNIVERSE.filter((u) => u.group === group);
    const quotes = await market.getQuotes(items.map((i) => i.key), { priority: 'low' });
    return c.json({ items: items.map((i) => ({ key: i.key, name: i.name, group: i.group, quote: quoteJson(quotes[i.key]) })) });
  });
  app.get('/api/market/quotes', async (c) => {
    const keys = (c.req.query('keys') ?? '').split(',').map((s) => s.trim()).filter((k) => KEY.test(k)).slice(0, 30);
    const quotes = await market.getQuotes(keys, { priority: 'low' });
    return c.json({ quotes: Object.fromEntries(keys.map((k) => [k, quoteJson(quotes[k])])) });
  });
  // Curated catalog first, then the synced Massive universe, then the live provider search as a fallback.
  app.get('/api/market/search', async (c) => {
    const q = (c.req.query('q') ?? '').trim().slice(0, 40);
    if (!q) return c.json({ results: [] });
    const out: SearchResult[] = [];
    const seen = new Set<string>();
    const add = (r: SearchResult) => {
      if (!seen.has(r.key) && out.length < 20) { seen.add(r.key); out.push(r); }
    };
    searchCatalog(q).forEach(add);
    browseUniverse(db, { q, limit: 20 }).items.map(searchRow).forEach(add);
    if (out.length < 20) (await market.search(q)).forEach(add);
    return c.json({ results: out });
  });
  app.get('/api/market/instrument/:key', async (c) => {
    const key = keyParam(c);
    const [q, p] = await Promise.all([market.getQuote(key, { priority: 'normal' }), market.profile(key)]);
    const cur = curated(key);
    const u = universeItem(db, key);
    if (u) void deps.universe?.viewed(key);
    const watched = !!db.prepare('SELECT 1 FROM watchlist WHERE user_id = ? AND symbol = ?').get(c.get('userId'), key);
    const fx = q.ok && !key.endsWith(':INDEX') ? await market.fxToEur(q.quote.currency, { priority: 'normal' }) : null;
    const logo = logoMapping(db, key, CATALOG_CATEGORY[catalogByKey(key)?.kind ?? ''] ?? 'other');
    const universe = u && {
      name: u.name, assetName: u.assetName, market: u.market, class: u.class, type: typeLabel(u.class, u.type), exchange: u.exchange, currency: u.currency, base: u.base, quote: u.quote,
      active: u.active, delistedAt: u.delistedAt, compositeFigi: u.compositeFigi, shareClassFigi: u.shareClassFigi, cik: u.cik, canonicalId: u.canonicalId, network: u.network,
      contract: u.contract, homepage: u.homepage, lastSyncedAt: u.lastSyncedAt,
    };
    return c.json({
      key, name: cur?.name ?? u?.name ?? null, about: null, catalog: catalogCard(key), universe, logo, tradable: !notTradable(key) && (u ? u.active : true),
      profile: p.profile, quote: quoteJson(q), watched, fx: fx && fx.ok ? { rate: fx.rate.toDecimalPlaces(8).toFixed(), pair: fx.pair, asOf: fx.asOf } : null,
    });
  });

  // ---------- synced asset universe ----------
  app.get('/api/universe', (c) => {
    const page = browseUniverse(db, {
      cls: c.req.query('class') || undefined, market: c.req.query('market') || undefined, q: c.req.query('q') || undefined,
      cursor: c.req.query('cursor') || undefined, limit: Number(c.req.query('limit') ?? 40) || 40,
    });
    // Names return immediately. A cold grouped-daily download covers every US stock and would hold this response shut.
    return c.json({
      items: page.items.map((i) => ({ key: i.key, name: i.name, ticker: i.ticker, class: i.class, market: i.market, type: typeLabel(i.class, i.type), exchange: i.exchange, currency: i.currency, quote: null })),
      next: page.next,
    });
  });
  app.get('/api/universe/counts', (c) => {
    const s = universeStatus(db);
    return c.json({ classes: classCounts(db), complete: s.complete, markets: s.markets.map((m) => ({ market: m.market, active: m.active, lastCompleteAt: m.lastCompleteAt })) });
  });
  app.get('/api/logos', (c) => {
    const keys = (c.req.query('keys') ?? '').split(',').map((s) => s.trim()).filter((k) => KEY.test(k)).slice(0, 60);
    return c.json({ logos: Object.fromEntries(keys.map((k) => [k, logoMapping(db, k, CATALOG_CATEGORY[catalogByKey(k)?.kind ?? ''] ?? 'other')])) });
  });
  app.get('/api/admin/universe/status', (c) => {
    if (!cfg.devTools) return err(c, 404, 'not_found', 'Nicht gefunden.');
    return c.json({ ...universeStatus(db), syncing: deps.universe?.syncing ?? false, configured: !!deps.universe });
  });
  app.post('/api/admin/universe/sync', (c) => {
    if (!cfg.devTools) return err(c, 404, 'not_found', 'Nicht gefunden.');
    if (!deps.universe) return err(c, 503, 'not_configured', 'Ohne MASSIVE_API_KEY ist kein Abgleich möglich.');
    const already = deps.universe.syncing;
    deps.universe.syncNow().catch(() => {});
    return c.json({ started: !already, syncing: true }, 202);
  });
  app.post('/api/admin/logos/:id/review', async (c) => {
    if (!cfg.devTools) return err(c, 404, 'not_found', 'Nicht gefunden.');
    const b = await body(c, z.object({ decision: z.enum(['approve', 'reject']), note: z.string().max(300).optional() }));
    const row = db.prepare("SELECT id, asset_id, bytes FROM asset_logos WHERE id = ? AND status = 'pending_review'").get(Number(c.req.param('id'))) as { id: number; asset_id: string; bytes: Uint8Array | null } | undefined;
    if (!row || !row.bytes) return err(c, 404, 'not_found', 'Kein Logo zur Prüfung gefunden.');
    const status = b.decision === 'approve' ? 'verified' : 'rejected';
    db.prepare('UPDATE asset_logos SET status = ?, status_reason = ?, verified_at = ?, checked_at = ? WHERE id = ?').run(status, 'Manuelle Prüfung' + (b.note ? ': ' + b.note : ''), b.decision === 'approve' ? now() : null, now(), row.id);
    db.prepare('UPDATE market_assets SET branding_status = ? WHERE id = ?').run(status, row.asset_id);
    return c.json({ ok: true, status });
  });
  app.get('/api/knowledge/:key', (c) => {
    const key = decodeURIComponent(c.req.param('key') ?? '');
    if (!ASSET_ID.test(key)) throw new OrderError(422, 'invalid_key', 'Ungültiges Wertpapier-Kürzel.');
    return c.json(readKnowledge(db, key, now()));
  });
  app.get('/api/market/history/:key', async (c) => {
    const key = keyParam(c);
    const range = (c.req.query('range') ?? '1M') as HistoryRange;
    if (!HISTORY_RANGES.includes(range)) return err(c, 422, 'invalid_range', 'Ungültiger Zeitraum.');
    const h = await market.history(key, range);
    return c.json({ ...h.value, fetchedAt: h.fetchedAt, fallback: h.stale });
  });
  app.get('/api/market/news/:key', async (c) => {
    const news = await market.news(keyParam(c));
    return c.json({ available: news !== null, items: news ?? [] });
  });

  // ---------- watchlist ----------
  app.get('/api/watchlist', async (c) => {
    const rows = db.prepare('SELECT symbol, name, exchange, added_at FROM watchlist WHERE user_id = ? ORDER BY added_at').all(c.get('userId')) as any[];
    const quotes = rows.length ? await market.getQuotes(rows.map((r) => r.symbol), { priority: 'low' }) : {};
    return c.json({ items: rows.map((r) => ({ key: r.symbol, name: r.name, exchange: r.exchange, addedAt: r.added_at, quote: quoteJson(quotes[r.symbol]) })) });
  });
  app.put('/api/watchlist/:key', async (c) => {
    const key = keyParam(c);
    const b = await body(c, z.object({ name: z.string().max(120).optional() }));
    const count = (db.prepare('SELECT COUNT(*) AS n FROM watchlist WHERE user_id = ?').get(c.get('userId')) as { n: number }).n;
    if (count >= 50) return err(c, 422, 'watchlist_full', 'Deine Watchlist ist voll (maximal 50 Einträge).');
    const [, exchange] = key.split(':');
    db.prepare('INSERT OR IGNORE INTO watchlist (user_id, symbol, name, exchange, added_at) VALUES (?, ?, ?, ?, ?)').run(c.get('userId'), key, b.name ?? curated(key)?.name ?? universeItem(db, key)?.name ?? null, exchange, now());
    return c.json({ ok: true, ...withStats(c, L.getProfile(lctx(c))) });
  });
  app.delete('/api/watchlist/:key', (c) => {
    db.prepare('DELETE FROM watchlist WHERE user_id = ? AND symbol = ?').run(c.get('userId'), keyParam(c));
    return c.json({ ok: true });
  });

  // ---------- paper trading ----------
  app.get('/api/portfolio', async (c) => {
    await processPendingOrders(trading, c.get('userId'));
    return c.json(await valuePortfolio(trading, c.get('userId')));
  });
  app.get('/api/portfolio/verify', (c) => c.json(verifyLedger(db, c.get('userId'))));
  app.get('/api/orders', async (c) => {
    await processPendingOrders(trading, c.get('userId'));
    return c.json(history(db, c.get('userId')));
  });
  const orderSchema = z.object({
    clientOrderId: z.string().min(8).max(64).regex(/^[A-Za-z0-9-]+$/),
    key: z.string().regex(KEY, 'Ungültiges Wertpapier-Kürzel.'),
    side: z.enum(['buy', 'sell']),
    type: z.enum(['market', 'limit']),
    quantity: z.string().max(30).optional(),
    notional: z.string().max(30).optional(),
    limitPrice: z.string().max(30).optional(),
  });
  app.post('/api/orders', async (c) => {
    const b = await body(c, orderSchema);
    const r = await placeOrder(trading, c.get('userId'), b);
    const learn = L.getProfile(lctx(c));
    return c.json({ ...r, ...withStats(c, learn) }, r.duplicate ? 200 : 201);
  });
  app.delete('/api/orders/:id', (c) => c.json({ order: cancelOrder(trading, c.get('userId'), c.req.param('id')) }));

  return app;
}
