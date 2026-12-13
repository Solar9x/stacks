import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import { AccountError, type AccountDirectory, type RemoteUser } from './accounts/supabase';
import { createSession, DevSessions, devPasswordOk, endSession, hashPassword, LoginThrottle, newUserId, sessionUser, USERNAME, verifyPassword } from './auth';
import { allowedReturn, authorizationRedirect, displayFromGoogle, exchangeCode, googleConfigured, newVerifier, pendingCookie, readPending, usernameBase, verifyGoogleIdToken } from './auth/google';
import { readGoogleIdentity } from './auth/supabase';
import { codeOk, EMAIL, hashEmailCode, newCodeNonce, newEmailCode, readSignup, sendResend, signupToken, type PendingSignup } from './auth/email';
import type { Config } from './config';
import { tx, type DB } from './db';
import * as L from './learning/service';
import type { MarketService, QuoteResult } from './market/service';
import { CANDLE_INTERVALS, HISTORY_RANGES, MarketDataError, type CandleInterval, type HistoryRange } from './market/types';
import { catalogByKey, catalogCard, searchCatalog, seedCatalog } from './market/catalog';
import { curated, UNIVERSE } from './market/universe';
import { isStarter, STARTER_KEYS, STARTER_LOGO_FALLBACK, STARTER_RANGES } from './market/starter';
import { createHash } from 'node:crypto';
import { RateGate } from './universe/client';
import { ASSET_ID } from './knowledge/policy';
import { readKnowledge } from './knowledge/service';
import { cancelOrder, openAccount, OrderError, placeOrder, processPendingOrders, setExitLevels, type TradingDeps } from './trading/engine';
import { history, valuePortfolio, verifyLedger } from './trading/portfolio';
import { browseUniverse, classCounts, universeItem, universeStatus, type UniverseItem } from './universe/browse';
import { typeLabel } from './universe/classify';
import { allowedLogoUrl, fetchImage, logoFile, logoMapping, type LogoCategory } from './universe/logos';
import type { UniverseRunner } from './universe/runner';
import type { SearchResult } from './market/types';

export type AppDeps = { db: DB; market: MarketService; cfg: Config; now?: () => number; universe?: UniverseRunner | null; accounts?: AccountDirectory | null; mail?: (mail: { to: string; subject: string; text: string }) => Promise<void>; authFetch?: typeof fetch; logoFetch?: typeof fetch };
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
  const accounts = deps.accounts ?? null;
  const now = deps.now ?? Date.now;
  if (process.env.DATABASE_READONLY !== '1') seedCatalog(db, now());
  const trading: TradingDeps = { db, market, cfg: cfg.trading, now };
  const throttle = new LoginThrottle();
  const app = new Hono<Env>();

  const headers = secureHeaders();
  // Logo files are embedded cross-origin by the web client, so they get their own locked-down headers instead.
  app.use('*', (c, next) => (c.req.path.startsWith('/api/logo/') || c.req.path.startsWith('/api/public/logo/') ? next() : headers(c, next)));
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
  const devSessions = new DevSessions();
  const lctx = (c: Context<Env>): L.LearningCtx => ({ db, userId: c.get('userId'), now: now(), tzOffset: tzOffset(c), devTools: devSessions.has(c.get('token')) });

  // ---------- public ----------
  app.get('/api/health', (c) => {
    const cryptos = (db.prepare("SELECT COUNT(*) AS n FROM market_instruments WHERE class = 'crypto' AND active = 1 AND app_key IS NOT NULL").get() as { n: number }).n;
    const logos = (db.prepare("SELECT COUNT(*) AS n FROM asset_logos WHERE status = 'verified'").get() as { n: number }).n;
    return c.json({ ok: true, cryptos, logos, seed: process.env.DIVITO_SEED ?? 'unknown' });
  });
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

  // Geladene Ersatz-Logos bleiben im Speicher der Funktion. Ein Fehlschlag wird nicht gemerkt, damit der nächste Aufruf es neu versucht.
  const logoGate = new RateGate(120); // echte Uhr: höchstens zwei Abrufe pro Sekunde bei LogoAPI
  const fallbackLogos = new Map<string, Promise<{ bytes: Uint8Array; mime: string; sha256: string } | null>>();
  const fallbackLogo = (key: string) => {
    let p = fallbackLogos.get(key);
    if (!p) {
      const url = allowedLogoUrl(STARTER_LOGO_FALLBACK[key]);
      p = !url ? Promise.resolve(null) : fetchImage(logoGate, deps.logoFetch ?? fetch, url, { Accept: 'image/svg+xml,image/png;q=0.8' })
        .then((r) => (r.ok ? { bytes: r.bytes, mime: r.mime, sha256: createHash('sha256').update(r.bytes).digest('hex') } : null))
        .catch(() => null);
      fallbackLogos.set(key, p);
      p.then((v) => { if (!v) fallbackLogos.delete(key); });
    }
    return p;
  };

  // Kurse ohne Konto: nur die feste Startliste, nur lesen. Die CDN von Vercel hält die Antworten kurz vor,
  // damit viele Nutzer nicht viele Abrufe beim Datenanbieter auslösen.
  app.get('/api/public/quotes', async (c) => {
    const quotes = await market.getQuotes([...STARTER_KEYS], { priority: 'low' });
    const fx = await market.fxToEur('USD', { priority: 'low' });
    c.header('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=900');
    c.header('Access-Control-Allow-Origin', '*'); // nur öffentliche Kurse, keine Anmeldung: jede Web-Adresse darf lesen
    return c.json({
      quotes: Object.fromEntries(STARTER_KEYS.map((k) => [k, quoteJson(quotes[k])])),
      usdToEur: fx.ok ? fx.rate.toDecimalPlaces(8).toFixed() : null,
      // Geprüfte Logos aus der Datenbank (/api/logo/:id), sonst das geprüfte LogoAPI-Icon (/api/public/logo/:key).
      // Ohne beides: null, die App zeigt dann ein Symbol.
      logos: Object.fromEntries(STARTER_KEYS.map((k) => {
        const m = logoMapping(db, k, CATALOG_CATEGORY[catalogByKey(k)?.kind ?? ''] ?? 'other');
        if (m.state === 'verified' && m.images[0]) return [k, m.images[0].url];
        return [k, STARTER_LOGO_FALLBACK[k] ? '/api/public/logo/' + encodeURIComponent(k) : null];
      })),
      at: now(),
    });
  });
  // Logos für Startwerte ohne geprüftes Datenbank-Logo. Der Server lädt das Icon einmal von LogoAPI,
  // prüft es wie im Logo-Abgleich (keine Buchstaben-Kachel, keine Skripte, keine externen Verweise)
  // und liefert nur die Bytes. Die Vercel-CDN hält die Antwort eine Woche vor.
  app.get('/api/public/logo/:key', async (c) => {
    const key = decodeURIComponent(c.req.param('key') ?? '');
    const base = { 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'cross-origin', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" };
    if (!STARTER_LOGO_FALLBACK[key]) return c.body(null, 404, base);
    const f = await fallbackLogo(key);
    if (!f) return c.body(null, 404, base);
    const etag = '"' + f.sha256 + '"';
    if (c.req.header('If-None-Match') === etag) return c.body(null, 304, { ...base, ETag: etag });
    return c.body(new Uint8Array(f.bytes), 200, { ...base, 'Content-Type': f.mime, 'Cache-Control': 'public, max-age=86400, s-maxage=604800', ETag: etag });
  });
  app.get('/api/public/history/:key', async (c) => {
    const key = decodeURIComponent(c.req.param('key') ?? '');
    c.header('Access-Control-Allow-Origin', '*');
    if (!isStarter(key)) return err(c, 404, 'not_found', 'Diesen Wert gibt es ohne Konto nicht.');
    const range = (c.req.query('range') ?? '1M') as (typeof STARTER_RANGES)[number];
    if (!STARTER_RANGES.includes(range)) return err(c, 422, 'invalid_range', 'Ungültiger Zeitraum.');
    const h = await market.history(key, range); // Fehler des Anbieters beantwortet app.onError
    c.header('Cache-Control', 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400');
    return c.json({ ...h.value, fetchedAt: h.fetchedAt, fallback: h.stale });
  });

  const creds = z.object({
    username: z.string().regex(USERNAME, 'Der Benutzername braucht 3 bis 20 Zeichen (Buchstaben, Zahlen, Punkt, Strich, Unterstrich).'),
    password: z.string().min(8, 'Das Passwort braucht mindestens 8 Zeichen.').max(200),
  });

  const taken = (c: Context) => err(c, 409, 'username_taken', 'Dieser Benutzername ist schon vergeben.');
  const accountDown = (c: Context, e: unknown) => (e instanceof AccountError ? err(c, e.status, e.code, e.message) : Promise.reject(e));
  // A Supabase account still needs a local row so the depot and lessons can reference it.
  const ensureShadow = (u: RemoteUser): 'ok' | 'conflict' => {
    const byName = db.prepare('SELECT id FROM users WHERE username = ?').get(u.username) as { id: string } | undefined;
    if (byName && byName.id !== u.id) return 'conflict';
    const level = u.startLevel === 2 || u.startLevel === 3 ? u.startLevel : 1;
    const exists = db.prepare('SELECT 1 FROM users WHERE id = ?').get(u.id);
    if (!exists) {
      tx(db, () => {
        db.prepare('INSERT INTO users (id, username, display_name, password_hash, created_at, google_sub, email, auth_user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(u.id, u.username, u.displayName, u.passwordHash, u.createdAt, u.googleSub ?? null, u.email ?? null, u.authUserId ?? null);
        openAccount(db, u.id, cfg.trading.startingCash, u.createdAt);
        L.initProfile(db, u.id, u.createdAt);
      });
    }
    if (u.onboarded) L.rememberStart(db, u.id, level, now());
    return 'ok';
  };

  app.post('/api/auth/register', async (c) => {
    const b = await body(c, creds.extend({ displayName: z.string().trim().min(1).max(24).optional() }));
    if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(b.username)) return taken(c);
    const id = newUserId(), t = now();
    const displayName = b.displayName || b.username;
    const hash = await hashPassword(b.password);
    if (accounts) {
      try {
        if (await accounts.findByUsername(b.username)) return taken(c);
        const saved = await accounts.insert({ id, username: b.username, displayName, passwordHash: hash, createdAt: t });
        if (saved === 'taken') return taken(c);
      } catch (e) {
        return accountDown(c, e);
      }
      if (ensureShadow({ id, username: b.username, displayName, passwordHash: hash, createdAt: t }) === 'conflict') {
        await accounts.remove(id).catch(() => undefined);
        return taken(c);
      }
      const token = createSession(db, id, t, cfg.sessionDays);
      return c.json({ token, user: { id, username: b.username, displayName } }, 201);
    }
    const token = tx(db, () => {
      db.prepare('INSERT INTO users (id, username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(id, b.username, displayName, hash, t);
      openAccount(db, id, cfg.trading.startingCash, t);
      L.initProfile(db, id, t);
      return createSession(db, id, t, cfg.sessionDays);
    });
    return c.json({ token, user: { id, username: b.username, displayName } }, 201);
  });

  const mailSecret = () => process.env.SESSION_SECRET || cfg.resend.apiKey;
  const deliver = deps.mail ?? ((message: { to: string; subject: string; text: string }) => sendResend(cfg.resend.apiKey, cfg.resend.from, message));
  const freshCodes = new Map<string, string>();
  const usedCodes = new Set<string>();
  const codeSubject = (pending: PendingSignup) => pending.purpose === 'login' ? 'login:' + pending.userId : 'signup:' + pending.email;
  app.post('/api/auth/email', async (c) => {
    if (!cfg.resend.apiKey) return err(c, 503, 'email_unconfigured', 'Die Anmeldung per E-Mail ist noch nicht eingerichtet.');
    const b = await body(c, creds.extend({ email: z.string().trim().max(254), displayName: z.string().trim().min(1).max(24).optional(), return: z.string().max(300).optional() }));
    const email = b.email.toLowerCase();
    if (!EMAIL.test(email)) return err(c, 400, 'bad_email', 'Die E-Mail-Adresse sieht nicht richtig aus.');
    if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(b.username)) return taken(c);
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) return err(c, 409, 'email_taken', 'Diese E-Mail hat schon ein Konto. Melde dich damit an.');
    if (accounts) {
      try {
        if (await accounts.findByUsername(b.username)) return taken(c);
        if (await accounts.findByEmail(email)) return err(c, 409, 'email_taken', 'Diese E-Mail hat schon ein Konto. Melde dich damit an.');
      } catch (e) {
        return accountDown(c, e);
      }
    }
    const hash = await hashPassword(b.password);
    const displayName = b.displayName || b.username;
    const code = newEmailCode();
    const nonce = newCodeNonce();
    const pending: PendingSignup = { email, username: b.username, displayName, passwordHash: hash, exp: now() + 15 * 60_000, codeHash: hashEmailCode(code), purpose: 'signup', nonce };
    freshCodes.set(codeSubject(pending), nonce);
    const challenge = signupToken(pending, mailSecret());
    try {
      await deliver({
        to: email,
        subject: 'Dein Divito-Code',
        text: `Dein Code lautet ${code}.\n\nGib ihn auf der Divito-Seite ein. Er gilt 15 Minuten.\n\nDein Benutzername ist ${b.username}.\nWenn du das nicht warst, ignoriere diese Mail.\n\nDivito ist ein Lernspiel mit virtuellem Geld.`,
      });
    } catch {
      return err(c, 503, 'email_failed', 'Die Mail konnte gerade nicht verschickt werden. Versuch es gleich noch einmal.');
    }
    return c.json({ sent: true, challenge, message: 'Wir haben dir einen Code geschickt. Gib ihn hier ein. Er gilt 15 Minuten.' });
  });

  const openPending = async (pending: PendingSignup): Promise<{ ok: true; token: string; user: { id: string; username: string; displayName: string } } | { ok: false; status: 409 | 503; message: string }> => {
    const takenLocal = db.prepare('SELECT 1 FROM users WHERE username = ? OR email = ?').get(pending.username, pending.email);
    if (takenLocal) return { ok: false, status: 409, message: 'Dieser Benutzername oder diese E-Mail hat schon ein Konto. Melde dich an.' };
    const id = newUserId();
    const t = now();
    const created: RemoteUser = { id, username: pending.username, displayName: pending.displayName, passwordHash: pending.passwordHash, createdAt: t, email: pending.email };
    if (accounts) {
      try {
        if (await accounts.findByUsername(pending.username) || await accounts.findByEmail(pending.email)) return { ok: false, status: 409, message: 'Dieser Benutzername oder diese E-Mail hat schon ein Konto. Melde dich an.' };
        if (await accounts.insert(created) === 'taken') return { ok: false, status: 409, message: 'Dieser Benutzername oder diese E-Mail hat schon ein Konto. Melde dich an.' };
      } catch {
        return { ok: false, status: 503, message: 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.' };
      }
    }
    if (ensureShadow(created) === 'conflict') {
      if (accounts) await accounts.remove(id).catch(() => undefined);
      return { ok: false, status: 409, message: 'Dieser Benutzername ist schon vergeben.' };
    }
    return { ok: true, token: createSession(db, id, t, cfg.sessionDays), user: { id, username: pending.username, displayName: pending.displayName } };
  };

  app.post('/api/auth/email/verify', async (c) => {
    const b = await body(c, z.object({ challenge: z.string().min(20).max(8000), code: z.string().trim().max(12) }));
    const pending = readSignup(b.challenge, mailSecret(), now());
    if (!pending?.codeHash || !pending.nonce) return err(c, 401, 'expired', 'Der Code ist abgelaufen. Fordere einen neuen an.');
    const key = 'email-code|' + pending.email;
    if (throttle.blocked(key, now())) return err(c, 429, 'throttled', 'Zu viele Versuche. Fordere einen neuen Code an.');
    if (usedCodes.has(pending.nonce)) return err(c, 401, 'expired', 'Dieser Code wurde schon verwendet. Fordere einen neuen an.');
    const current = freshCodes.get(codeSubject(pending));
    if (current && current !== pending.nonce) return err(c, 401, 'expired', 'Dieser Code gilt nicht mehr. Es wurde ein neuer geschickt.');
    if (!codeOk(pending, b.code)) {
      throttle.fail(key, now());
      return err(c, 401, 'bad_code', 'Der Code stimmt nicht.');
    }
    usedCodes.add(pending.nonce);
    freshCodes.delete(codeSubject(pending));
    if (pending.purpose === 'login') {
      const row = db.prepare('SELECT id, username, display_name FROM users WHERE id = ?').get(pending.userId) as { id: string; username: string; display_name: string } | undefined;
      if (!row) return err(c, 401, 'expired', 'Der Code ist abgelaufen. Melde dich noch einmal an.');
      throttle.clear(key);
      const token = createSession(db, row.id, now(), cfg.sessionDays);
      return c.json({ token, user: { id: row.id, username: row.username, displayName: row.display_name } });
    }
    const opened = await openPending(pending);
    if (!opened.ok) return err(c, opened.status, opened.status === 503 ? 'accounts_unavailable' : 'taken', opened.message);
    throttle.clear(key);
    return c.json({ token: opened.token, user: opened.user });
  });

  app.get('/api/auth/email/confirm', async (c) => {
    const here = new URL(c.req.url);
    const ret = allowedReturn(c.req.query('return'), [...cfg.corsOrigins, here.origin]);
    const fail = (message: string) => c.redirect(appReturn('auth_error=' + encodeURIComponent(message), ret), 302);
    const pending = readSignup(c.req.query('token'), mailSecret(), now());
    if (!pending || pending.codeHash) return fail('Der Link ist abgelaufen. Fordere einen neuen Code an und gib ihn auf der Seite ein.');
    const opened = await openPending(pending);
    if (!opened.ok) return fail(opened.message);
    return c.redirect(appReturn('auth=' + encodeURIComponent(opened.token), ret), 302);
  });

  const remember = (u: RemoteUser) => {
    if (ensureShadow(u) === 'conflict') return 'conflict' as const;
    db.prepare('UPDATE users SET google_sub = COALESCE(?, google_sub), email = COALESCE(?, email), auth_user_id = COALESCE(?, auth_user_id) WHERE id = ?').run(u.googleSub ?? null, u.email ?? null, u.authUserId ?? null, u.id);
    return 'ok' as const;
  };
  app.post('/api/auth/supabase', async (c) => {
    const b = await body(c, z.object({ accessToken: z.string().min(20).max(8000) }));
    if (!cfg.supabase.url || !cfg.supabase.serviceRoleKey) return err(c, 503, 'accounts_unavailable', 'Die Anmeldung mit Google ist noch nicht eingerichtet.');
    const identity = await readGoogleIdentity(cfg.supabase.url, cfg.supabase.serviceRoleKey, b.accessToken, deps.authFetch ?? fetch);
    if (identity === 'unavailable') return err(c, 503, 'accounts_unavailable', 'Die Anmeldung mit Google ist gerade nicht erreichbar. Versuch es gleich noch einmal.');
    if (identity === 'unverified') return err(c, 401, 'unverified', 'Google hat die E-Mail-Adresse nicht bestätigt.');
    if (identity === 'invalid') return err(c, 401, 'bad_credentials', 'Die Google-Anmeldung ist abgelaufen. Versuch es noch einmal.');
    const finish = (user: { id: string; username: string; displayName: string }) => {
      const token = createSession(db, user.id, now(), cfg.sessionDays);
      return c.json({ token, user });
    };
    try {
      const bySub = accounts ? await accounts.findByGoogleSub(identity.sub) : db.prepare('SELECT id, username, display_name, google_sub, auth_user_id FROM users WHERE google_sub = ?').get(identity.sub) as { id: string; username: string; display_name: string; google_sub: string | null; auth_user_id: string | null } | undefined;
      const byAuth = !bySub && accounts ? await accounts.findByAuthUserId(identity.authUserId) : !bySub ? db.prepare('SELECT id, username, display_name, google_sub, auth_user_id FROM users WHERE auth_user_id = ?').get(identity.authUserId) as { id: string; username: string; display_name: string; google_sub: string | null; auth_user_id: string | null } | undefined : null;
      const byEmail = !bySub && !byAuth && accounts ? await accounts.findByEmail(identity.email) : !bySub && !byAuth ? db.prepare('SELECT id, username, display_name, google_sub, auth_user_id FROM users WHERE email = ?').get(identity.email) as { id: string; username: string; display_name: string; google_sub: string | null; auth_user_id: string | null } | undefined : null;
      const existing = bySub || byAuth || byEmail;
      if (existing) {
        const sub = 'googleSub' in existing ? existing.googleSub : existing.google_sub;
        const authId = 'authUserId' in existing ? existing.authUserId : existing.auth_user_id;
        if ((sub && sub !== identity.sub) || (authId && authId !== identity.authUserId)) return err(c, 409, 'account_conflict', 'Diese E-Mail gehört schon zu einem anderen Konto.');
        const linked: RemoteUser = {
          id: existing.id, username: existing.username,
          displayName: 'displayName' in existing ? existing.displayName : existing.display_name,
          passwordHash: 'passwordHash' in existing ? existing.passwordHash : '',
          createdAt: 'createdAt' in existing ? existing.createdAt : now(),
          googleSub: identity.sub, email: identity.email, authUserId: identity.authUserId,
          onboarded: 'onboarded' in existing ? existing.onboarded : undefined,
          startLevel: 'startLevel' in existing ? existing.startLevel : undefined,
        };
        if (accounts) await accounts.link(existing.id, { googleSub: identity.sub, email: identity.email, authUserId: identity.authUserId });
        if (remember(linked) === 'conflict') return err(c, 409, 'account_conflict', 'Diese E-Mail gehört schon zu einem anderen Konto.');
        return finish({ id: linked.id, username: linked.username, displayName: linked.displayName });
      }
      const base = usernameBase(identity.email);
      let username = base;
      for (let n = 0; n < 40; n++) {
        username = (n === 0 ? base : base.slice(0, 18) + n).slice(0, 20);
        const takenLocal = db.prepare('SELECT 1 FROM users WHERE username = ?').get(username);
        const takenRemote = accounts ? await accounts.findByUsername(username) : null;
        if (!takenLocal && !takenRemote) break;
      }
      const id = newUserId();
      const created: RemoteUser = { id, username, displayName: displayFromGoogle(identity.givenName, username), passwordHash: '', createdAt: now(), googleSub: identity.sub, email: identity.email, authUserId: identity.authUserId };
      if (accounts && await accounts.insert(created) === 'taken') return err(c, 409, 'account_conflict', 'Diese E-Mail gehört schon zu einem anderen Konto.');
      if (remember(created) === 'conflict') {
        if (accounts) await accounts.remove(id).catch(() => undefined);
        return err(c, 409, 'account_conflict', 'Diese E-Mail gehört schon zu einem anderen Konto.');
      }
      return finish({ id, username, displayName: created.displayName });
    } catch (e) {
      return accountDown(c, e);
    }
  });

  app.post('/api/auth/login', async (c) => {
    const b = await body(c, z.object({ username: z.string().max(80), password: z.string().max(200) }));
    const ident = b.username.trim();
    const email = EMAIL.test(ident.toLowerCase()) ? ident.toLowerCase() : '';
    const k = ident.toLowerCase() + '|' + (c.req.header('x-forwarded-for') ?? '');
    if (throttle.blocked(k, now())) return err(c, 429, 'throttled', 'Zu viele Fehlversuche. Bitte warte 15 Minuten.');
    let u = (email
      ? db.prepare('SELECT id, username, display_name, password_hash, email FROM users WHERE email = ?').get(email)
      : db.prepare('SELECT id, username, display_name, password_hash, email FROM users WHERE username = ?').get(ident)) as { id: string; username: string; display_name: string; password_hash: string; email: string | null } | undefined;
    if (accounts) {
      let remote: RemoteUser | null;
      try {
        remote = email ? await accounts.findByEmail(email) : await accounts.findByUsername(ident);
      } catch (e) {
        return accountDown(c, e);
      }
      if (remote) {
        if (!(await verifyPassword(b.password, remote.passwordHash))) {
          throttle.fail(k, now());
          return err(c, 401, 'bad_credentials', 'E-Mail, Benutzername oder Passwort stimmt nicht.');
        }
        if (ensureShadow(remote) === 'conflict') return taken(c);
        u = { id: remote.id, username: remote.username, display_name: remote.displayName, password_hash: remote.passwordHash, email: remote.email ?? null };
      } else if (!u || !(await verifyPassword(b.password, u.password_hash))) {
        throttle.fail(k, now());
        return err(c, 401, 'bad_credentials', 'E-Mail, Benutzername oder Passwort stimmt nicht.');
      }
    } else if (!u || !(await verifyPassword(b.password, u.password_hash))) {
      throttle.fail(k, now());
      return err(c, 401, 'bad_credentials', 'E-Mail, Benutzername oder Passwort stimmt nicht.');
    }
    if (!u) return err(c, 401, 'bad_credentials', 'Benutzername oder Passwort stimmt nicht.');
    throttle.clear(k);
    const address = (u.email ?? '').trim().toLowerCase();
    if (address && EMAIL.test(address)) {
      if (!cfg.resend.apiKey) return err(c, 503, 'email_unconfigured', 'Die Anmeldung per E-Mail ist noch nicht eingerichtet.');
      const code = newEmailCode();
      const nonce = newCodeNonce();
      const pending: PendingSignup = { email: address, username: u.username, displayName: u.display_name, passwordHash: '', exp: now() + 15 * 60_000, codeHash: hashEmailCode(code), purpose: 'login', userId: u.id, nonce };
      freshCodes.set(codeSubject(pending), nonce);
      const challenge = signupToken(pending, mailSecret());
      try {
        await deliver({
          to: address,
          subject: 'Dein Divito-Code',
          text: `Dein Code für diese Anmeldung lautet ${code}.\n\nGib ihn auf der Divito-Seite ein. Er gilt 15 Minuten und nur einmal.\n\nWenn du das nicht warst, ignoriere diese Mail.\n\nDivito ist ein Lernspiel mit virtuellem Geld.`,
        });
      } catch {
        freshCodes.delete(codeSubject(pending));
        return err(c, 503, 'email_failed', 'Die Mail konnte gerade nicht verschickt werden. Versuch es gleich noch einmal.');
      }
      return c.json({ sent: true, challenge, message: 'Wir haben dir einen neuen Code geschickt. Gib ihn hier ein. Er gilt nur für diese Anmeldung.' });
    }
    const token = createSession(db, u.id, now(), cfg.sessionDays);
    return c.json({ token, user: { id: u.id, username: u.username, displayName: u.display_name } });
  });

  const appReturn = (hash: string, ret: string) => {
    const url = new URL(ret);
    url.hash = hash;
    return url.toString();
  };
  app.get('/api/auth/google', (c) => {
    const here = new URL(c.req.url);
    const ret = allowedReturn(c.req.query('return'), [...cfg.corsOrigins, here.origin]);
    if (!googleConfigured(cfg.google.clientId, cfg.google.clientSecret)) {
      return c.redirect(appReturn('auth_error=' + encodeURIComponent('Die Anmeldung mit Google ist noch nicht eingerichtet.'), ret), 302);
    }
    const verifier = newVerifier();
    const state = newVerifier();
    const secure = here.protocol === 'https:';
    c.header('Set-Cookie', pendingCookie({ v: verifier, ret, exp: now() + 10 * 60_000, state }, cfg.google.clientSecret, secure));
    return c.redirect(authorizationRedirect({ clientId: cfg.google.clientId, redirectUri: here.origin + '/api/auth/google/callback', state, verifier }), 302);
  });
  app.get('/api/auth/google/callback', async (c) => {
    const here = new URL(c.req.url);
    const pending = readPending(c.req.header('cookie'), cfg.google.clientSecret, now());
    const ret = pending?.ret ?? allowedReturn(undefined, [...cfg.corsOrigins, here.origin]);
    const fail = (message: string) => c.redirect(appReturn('auth_error=' + encodeURIComponent(message), ret), 302);
    c.header('Set-Cookie', 'divito_google=; HttpOnly; Path=/api/auth/google; Max-Age=0; SameSite=Lax');
    if (!pending || pending.state !== c.req.query('state') || !c.req.query('code')) return fail('Die Anmeldung mit Google wurde abgebrochen.');
    if (!googleConfigured(cfg.google.clientId, cfg.google.clientSecret)) return fail('Die Anmeldung mit Google ist noch nicht eingerichtet.');
    let identity: { sub: string; email: string; givenName?: string };
    try {
      const idToken = await exchangeCode({ code: c.req.query('code')!, clientId: cfg.google.clientId, clientSecret: cfg.google.clientSecret, redirectUri: here.origin + '/api/auth/google/callback', verifier: pending.v });
      identity = await verifyGoogleIdToken(idToken, cfg.google.clientId);
    } catch {
      return fail('Google hat die Anmeldung nicht bestätigt.');
    }
    let existing: RemoteUser | null = null;
    if (accounts) {
      try {
        existing = await accounts.findByGoogleSub(identity.sub);
      } catch {
        return fail('Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
      }
    }
    const localGoogle = db.prepare('SELECT id, username, display_name FROM users WHERE google_sub = ?').get(identity.sub) as { id: string; username: string; display_name: string } | undefined;
    let user = existing ? { id: existing.id, username: existing.username, displayName: existing.displayName } : localGoogle ? { id: localGoogle.id, username: localGoogle.username, displayName: localGoogle.display_name } : null;
    if (!user) {
      const base = usernameBase(identity.email);
      let username = base;
      for (let n = 0; n < 40; n++) {
        username = (n === 0 ? base : base.slice(0, 18) + n).slice(0, 20);
        const takenLocal = db.prepare('SELECT 1 FROM users WHERE username = ?').get(username);
        const takenRemote = accounts ? await accounts.findByUsername(username).catch(() => null) : null;
        if (!takenLocal && !takenRemote) break;
      }
      const id = newUserId();
      const t = now();
      const displayName = displayFromGoogle(identity.givenName, username);
      const created: RemoteUser = { id, username, displayName, passwordHash: '', createdAt: t, googleSub: identity.sub };
      if (accounts) {
        const saved = await accounts.insert(created).catch(() => 'taken' as const);
        if (saved === 'taken') return fail('Dieses Google-Konto ist schon mit einem anderen Benutzer verbunden.');
      }
      if (ensureShadow(created) === 'conflict') return fail('Der Benutzername aus dem Google-Konto ist schon vergeben.');
      user = { id, username, displayName };
    } else if (existing && ensureShadow(existing) === 'conflict') {
      return fail('Der Benutzername aus dem Google-Konto ist schon vergeben.');
    }
    const token = createSession(db, user.id, now(), cfg.sessionDays);
    return c.redirect(appReturn('auth=' + encodeURIComponent(token), ret), 302);
  });

  // ---------- authenticated ----------
  app.use('/api/*', async (c, next) => {
    const h = c.req.header('Authorization') ?? '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : '';
    const userId = token ? sessionUser(db, token, now()) : null;
    if (!userId) return err(c, 401, 'unauthorized', 'Bitte melde dich an.');
    if (accounts) {
      const local = db.prepare('SELECT 1 FROM users WHERE id = ?').get(userId);
      const answered = local ? L.loadRaw(db, userId).onboarded : false;
      if (!local || !answered) {
        try {
          const remote = await accounts.findById(userId);
          if (remote) ensureShadow(remote);
        } catch (e) {
          if (!local) return accountDown(c, e);
        }
      }
    }
    c.set('userId', userId);
    c.set('token', token);
    await next();
  });

  app.post('/api/auth/logout', (c) => {
    devSessions.clear(c.get('token'));
    endSession(db, c.get('token'));
    return c.json({ ok: true });
  });

  app.post('/api/dev/unlock', async (c) => {
    const b = await body(c, z.object({ password: z.string().max(200) }));
    if (!devPasswordOk(b.password)) return err(c, 401, 'bad_credentials', 'Das Entwickler-Passwort stimmt nicht.');
    devSessions.unlock(c.get('token'));
    return c.json({ ok: true });
  });

  const me = (c: Context<Env>) => {
    const u = db.prepare('SELECT id, username, display_name, created_at FROM users WHERE id = ?').get(c.get('userId')) as any;
    return { id: u.id, username: u.username, displayName: u.display_name, createdAt: u.created_at };
  };
  const withStats = (c: Context<Env>, r: { profile: any; events: L.Events }) => ({ ...r, tradeStats: L.tradeStats(db, c.get('userId')) });

  app.get('/api/me', (c) => c.json({ user: me(c), ...withStats(c, L.getProfile(lctx(c))) }));
  app.patch('/api/me/profile', async (c) => {
    const patch = await body(c, z.record(z.string(), z.unknown()));
    const view = withStats(c, L.patchProfile(lctx(c), patch));
    if (accounts && patch.onboarded === true) {
      const lv = view.profile.level === 2 || view.profile.level === 3 ? view.profile.level : 1;
      await accounts.setStart(c.get('userId'), lv).catch(() => undefined);
    }
    return c.json(view);
  });
  app.delete('/api/me', async (c) => {
    const b = await body(c, z.object({ password: z.string().max(200) }));
    const local = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(c.get('userId')) as { password_hash: string } | undefined;
    let hash = local?.password_hash;
    if (accounts) {
      try {
        const remote = await accounts.findById(c.get('userId'));
        hash = remote?.passwordHash;
        if (hash && !(await verifyPassword(b.password, hash))) return err(c, 401, 'bad_credentials', 'Das Passwort stimmt nicht.');
        await accounts.remove(c.get('userId'));
      } catch (e) {
        return accountDown(c, e);
      }
    } else if (hash && !(await verifyPassword(b.password, hash))) return err(c, 401, 'bad_credentials', 'Das Passwort stimmt nicht.');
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
  app.post('/api/learning/drills/:id/complete', (c) => c.json(withStats(c, L.completeDrill(lctx(c), c.req.param('id')))));
  app.post('/api/learning/missions/:id/complete', async (c) => {
    const b = await body(c, z.object({ stars: z.number().int() }));
    return c.json(withStats(c, L.completeMission(lctx(c), c.req.param('id'), b.stars)));
  });
  app.post('/api/learning/reset', (c) => c.json(withStats(c, L.resetPath(lctx(c)))));
  app.post('/api/dev/reset-all', (c) => c.json(withStats(c, L.resetAll(lctx(c)))));
  app.post('/api/dev/grant', async (c) => {
    const b = await body(c, z.object({ xp: z.number().int().min(0).max(5000), coins: z.number().int().min(0).max(5000) }));
    return c.json(withStats(c, L.devGrant(lctx(c), b.xp, b.coins)));
  });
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
    if (!devSessions.has(c.get('token'))) return err(c, 404, 'not_found', 'Nicht gefunden.');
    return c.json({ ...universeStatus(db), syncing: deps.universe?.syncing ?? false, configured: !!deps.universe });
  });
  app.post('/api/admin/universe/sync', (c) => {
    if (!devSessions.has(c.get('token'))) return err(c, 404, 'not_found', 'Nicht gefunden.');
    if (!deps.universe) return err(c, 503, 'not_configured', 'Ohne MASSIVE_API_KEY ist kein Abgleich möglich.');
    const already = deps.universe.syncing;
    deps.universe.syncNow().catch(() => {});
    return c.json({ started: !already, syncing: true }, 202);
  });
  app.post('/api/admin/logos/:id/review', async (c) => {
    if (!devSessions.has(c.get('token'))) return err(c, 404, 'not_found', 'Nicht gefunden.');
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
    const interval = c.req.query('interval');
    if (interval) {
      if (!CANDLE_INTERVALS.includes(interval as CandleInterval)) return err(c, 422, 'invalid_range', 'Ungültiges Intervall.');
      const h = await market.candles(key, interval as CandleInterval);
      return c.json({ ...h.value, fetchedAt: h.fetchedAt, fallback: h.stale });
    }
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
    const key = (c.req.query('key') ?? '').trim();
    if (key && !KEY.test(key)) throw new OrderError(422, 'invalid_key', 'Ungültiges Wertpapier-Kürzel.');
    return c.json(history(db, c.get('userId'), key || undefined));
  });
  app.patch('/api/positions/:key', async (c) => {
    const b = await body(c, z.object({ takeProfit: z.string().max(30).nullable(), stopLoss: z.string().max(30).nullable() }));
    return c.json(setExitLevels(trading, c.get('userId'), keyParam(c), b));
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
