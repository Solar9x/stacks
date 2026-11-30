import { createHash } from 'node:crypto';
import type { DB } from '../db';
import { getJson, RateGate, UpstreamError } from './client';
import { inspectImage, MAX_IMAGE_BYTES } from './image';
import { MASSIVE_BASE } from './sync';

const RECHECK_MS = 30 * 86400_000;

// Massive company-branding images, plus LogoAPI marks. A domain path is only requested after a
// stored https homepage or a name search on LogoAPI itself. The company site is never fetched.
const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
const ALLOWED: { host: string; path: RegExp }[] = [
  { host: 'api.massive.com', path: /^\/v1\/reference\/company-branding\/[A-Za-z0-9=_\-]+\/images\/[A-Za-z0-9_.\-]+\.(svg|png|jpe?g|webp)$/ },
  { host: 'logoapi.sh', path: /^\/(?:icon\/)?(?:ticker\/[A-Za-z0-9.]{1,15}|crypto\/[A-Z0-9]{2,10}|[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)\.svg$/ },
];

export function allowedLogoUrl(raw: unknown): URL | null {
  if (typeof raw !== 'string') return null;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
  const rule = ALLOWED.find((r) => r.host === u.hostname);
  if (!rule || !rule.path.test(u.pathname) || u.pathname.includes('..')) return null;
  u.search = '';
  u.hash = '';
  return u;
}

export type LogoDeps = {
  db: DB;
  now: () => number;
  fetch: typeof fetch;
  massive: { apiKey: string; gate: RateGate } | null;
  sleep?: (ms: number) => Promise<void>;
};

type Fetched = { ok: true; bytes: Uint8Array; mime: string; width: number; height: number; status: number } | { ok: false; status: number | null; reason: string; mime: string | null };

const networkFailure = (v: unknown): v is Extract<Fetched, { ok: false }> =>
  !!v && typeof v === 'object' && 'reason' in v && (v as { ok?: boolean }).ok === false;

async function fetchImage(gate: RateGate, f: typeof fetch, url: URL, headers: Record<string, string>): Promise<Fetched> {
  const once = async (): Promise<Response | Extract<Fetched, { ok: false }>> => {
    await gate.take();
    try {
      return await f(url.toString(), { headers, redirect: 'manual', signal: AbortSignal.timeout(20_000) });
    } catch (e) {
      return { ok: false, status: null, reason: 'Netzwerkfehler: ' + (e instanceof Error ? e.message : String(e)), mime: null };
    }
  };
  let res = await once();
  if (networkFailure(res)) return res;
  if (res.status === 429) {
    gate.pause(61_000);
    res = await once();
    if (networkFailure(res)) return res;
  }
  const mime = res.headers.get('content-type');
  if (res.status >= 300 && res.status < 400) return { ok: false, status: res.status, reason: 'Weiterleitung abgelehnt', mime };
  if (!res.ok) return { ok: false, status: res.status, reason: 'HTTP ' + res.status, mime };
  // "tile" is a generated letter tile. "wordmark" is a real logo used when the square icon is missing.
  const fallback = (res.headers.get('x-logo-fallback') ?? '').trim().toLowerCase();
  if (url.hostname === 'logoapi.sh' && fallback === 'tile') return { ok: false, status: res.status, reason: 'LogoAPI ohne echtes Logo', mime };
  const len = Number(res.headers.get('content-length') ?? 0);
  if (len > MAX_IMAGE_BYTES) return { ok: false, status: res.status, reason: 'Bild zu groß', mime };
  const bytes = new Uint8Array(await res.arrayBuffer());
  const info = inspectImage(bytes, mime);
  if (!info.ok) return { ok: false, status: res.status, reason: info.reason, mime };
  return { ok: true, bytes, mime: info.mime, width: info.width, height: info.height, status: res.status };
}

type LogoInput = {
  assetId: string; variant: string; logoType: string; source: string; sourceUrl: string; originRef: string;
  status: 'verified' | 'pending_review' | 'rejected' | 'broken'; reason: string | null; attribution: string | null; fetched: Fetched;
};

function saveLogo(d: LogoDeps, l: LogoInput) {
  const now = d.now();
  const f = l.fetched;
  const ok = f.ok && l.status !== 'rejected' && l.status !== 'broken';
  // A failed image request must not replace a file that already rendered.
  if (!ok) {
    const prev = d.db.prepare("SELECT id FROM asset_logos WHERE asset_id = ? AND variant = ? AND source = ? AND status = 'verified' AND bytes IS NOT NULL").get(l.assetId, l.variant, l.source) as { id: number } | undefined;
    if (prev) {
      d.db.prepare('UPDATE asset_logos SET checked_at = ? WHERE id = ?').run(now, prev.id);
      d.db.prepare('INSERT INTO asset_logo_checks (logo_id, at, http_status, mime, ok, detail) VALUES (?, ?, ?, ?, 0, ?)').run(prev.id, now, f.status, f.mime, f.ok ? 'unverändert' : f.reason);
      return prev.id;
    }
  }
  const row = d.db.prepare(`INSERT INTO asset_logos (asset_id, variant, logo_type, source, source_url, origin_ref, status, status_reason, mime, width, height, bytes, sha256, attribution,
      verified_at, last_valid_at, checked_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(asset_id, variant, source) DO UPDATE SET logo_type = excluded.logo_type, source_url = excluded.source_url, origin_ref = excluded.origin_ref, status = excluded.status,
      status_reason = excluded.status_reason, mime = excluded.mime, width = excluded.width, height = excluded.height, bytes = excluded.bytes, sha256 = excluded.sha256,
      attribution = excluded.attribution, verified_at = excluded.verified_at, last_valid_at = COALESCE(excluded.last_valid_at, last_valid_at), checked_at = excluded.checked_at
    RETURNING id`).get(
    l.assetId, l.variant, l.logoType, l.source, l.sourceUrl, l.originRef, l.status, l.reason, f.ok ? f.mime : f.mime, f.ok ? f.width : null, f.ok ? f.height : null,
    f.ok && ok ? f.bytes : null, f.ok && ok ? createHash('sha256').update(f.bytes).digest('hex') : null, l.attribution,
    l.status === 'verified' ? now : null, ok ? now : null, now, now,
  ) as { id: number };
  d.db.prepare('INSERT INTO asset_logo_checks (logo_id, at, http_status, mime, ok, detail) VALUES (?, ?, ?, ?, ?, ?)')
    .run(row.id, now, f.status, f.mime, ok ? 1 : 0, (f.ok ? `${f.mime} ${f.width}×${f.height}, ${f.bytes.length} B` : f.reason) + (l.reason ? ' | ' + l.reason : ''));
  return row.id;
}

function setBranding(d: LogoDeps, assetId: string, status: string, extra: { homepage?: string | null; description?: string | null; logoUrl?: string | null; iconUrl?: string | null } = {}) {
  const now = d.now();
  d.db.prepare(`UPDATE market_assets SET branding_status = ?, branding_checked_at = ?, branding_synced_at = ?, massive_logo_url = ?, massive_icon_url = ?,
    homepage = COALESCE(?, homepage), description = COALESCE(?, description) WHERE id = ?`)
    .run(status, now, now, extra.logoUrl ?? null, extra.iconUrl ?? null, extra.homepage ?? null, extra.description ?? null, assetId);
}

function markInstrument(d: LogoDeps, id: string, status: string, logoUrl: string | null, iconUrl: string | null) {
  const now = d.now();
  d.db.prepare('UPDATE market_instruments SET branding_status = ?, branding_synced_at = ?, branding_checked_at = ?, massive_logo_url = ?, massive_icon_url = ? WHERE id = ?')
    .run(status, now, now, logoUrl, iconUrl, id);
}

const norm = (s: unknown) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

type InstRow = {
  id: string; massive_ticker: string; market: string; name: string; asset_id: string; base_currency: string | null; quote_currency: string | null;
  kind: string; symbol: string | null; composite_figi: string | null;
};

// A forex pair must not paint its branding onto the shared currency (EUR/USD and EUR/GBP are different tickers).
const storeAssetId = (inst: InstRow) => inst.market === 'fx' ? 'brand:' + inst.id : inst.asset_id;

function ensureStoreAsset(d: LogoDeps, inst: InstRow) {
  if (inst.market !== 'fx') return;
  const id = storeAssetId(inst);
  d.db.prepare(`INSERT INTO market_assets (id, kind, name, symbol, created_at, updated_at) VALUES (?, 'other', ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`)
    .run(id, inst.name, inst.base_currency, d.now(), d.now());
}

// Ticker overview for this exact Massive ticker. Branding is kept only when the overview describes that ticker.
async function brandInstrument(d: LogoDeps, instrumentId: string): Promise<string> {
  if (!d.massive) return 'no_provider';
  const inst = d.db.prepare(`SELECT i.id, i.massive_ticker, i.market, i.name, i.asset_id, i.base_currency, i.quote_currency, a.kind, a.symbol, a.composite_figi
    FROM market_instruments i JOIN market_assets a ON a.id = i.asset_id WHERE i.id = ?`).get(instrumentId) as InstRow | undefined;
  if (!inst) return 'unknown';
  const finish = (status: string, urls: { logo?: string | null; icon?: string | null } = {}, extra: { homepage?: string | null; description?: string | null } = {}, writeAsset = true) => {
    const keep = d.db.prepare("SELECT 1 FROM asset_logos WHERE asset_id = ? AND source = 'massive' AND status = 'verified'").get(storeAssetId(inst));
    // An empty or failed overview must not replace a logo that already renders.
    if (keep && status !== 'verified') {
      d.db.prepare("UPDATE market_instruments SET branding_status = 'verified', branding_checked_at = ? WHERE id = ? AND branding_status = 'unchecked'").run(d.now(), inst.id);
      d.db.prepare('UPDATE market_instruments SET branding_checked_at = ? WHERE id = ?').run(d.now(), inst.id);
      return 'kept';
    }
    markInstrument(d, inst.id, status, urls.logo ?? null, urls.icon ?? null);
    if (!writeAsset) return status;
    if (keep && status !== 'verified') return status;
    ensureStoreAsset(d, inst);
    setBranding(d, storeAssetId(inst), status, { ...extra, logoUrl: urls.logo ?? null, iconUrl: urls.icon ?? null });
    if (status === 'forbidden' || status === 'verified' || status === 'unavailable') {
      d.db.prepare('INSERT INTO market_permissions (scope, status, message, checked_at) VALUES (?, ?, ?, ?) ON CONFLICT(scope) DO UPDATE SET status = excluded.status, message = excluded.message, checked_at = excluded.checked_at')
        .run('ticker_overview', status === 'forbidden' ? 'forbidden' : 'ok', null, d.now());
    }
    return status;
  };
  const http = { fetch: d.fetch, gate: d.massive.gate, sleep: d.sleep };
  let body: any;
  try {
    body = await getJson(http, MASSIVE_BASE + '/v3/reference/tickers/' + encodeURIComponent(inst.massive_ticker), { Authorization: 'Bearer ' + d.massive.apiKey }, { attempts: 3 });
  } catch (e) {
    if (e instanceof UpstreamError && e.status === 404) return finish('unavailable');
    if (e instanceof UpstreamError && e.kind === 'forbidden') return finish('forbidden');
    return finish('error');
  }
  const r = body?.results ?? {};
  if (r.ticker !== inst.massive_ticker) return finish('mismatch');
  if (inst.composite_figi && r.composite_figi && r.composite_figi !== inst.composite_figi) return finish('mismatch');
  if (inst.composite_figi && !r.composite_figi && (inst.market === 'stocks' || inst.market === 'otc')) return finish('mismatch');
  if (!inst.composite_figi && (inst.market === 'stocks' || inst.market === 'otc') && norm(r.name) !== norm(inst.name)) return finish('mismatch');
  if (inst.market === 'crypto' && String(r.base_currency_symbol ?? '').toUpperCase() !== (inst.symbol ?? '')) return finish('mismatch');
  if (inst.market === 'fx' && r.base_currency_symbol && inst.base_currency && String(r.base_currency_symbol).toUpperCase() !== inst.base_currency) return finish('mismatch');
  const homepage = typeof r.homepage_url === 'string' && /^https:\/\//.test(r.homepage_url) ? r.homepage_url : null;
  const description = typeof r.description === 'string' ? r.description.slice(0, 4000) : null;
  const logoUrl = allowedLogoUrl(r.branding?.logo_url);
  const iconUrl = allowedLogoUrl(r.branding?.icon_url);
  const rawLogo = typeof r.branding?.logo_url === 'string' ? r.branding.logo_url : null;
  const rawIcon = typeof r.branding?.icon_url === 'string' ? r.branding.icon_url : null;
  if (!rawLogo && !rawIcon) return finish('unavailable', {}, { homepage, description });
  if (!logoUrl && !iconUrl) return finish('rejected_url', {}, { homepage, description });
  const auth = { Authorization: 'Bearer ' + d.massive.apiKey };
  let variant: 'logo' | 'icon' = logoUrl ? 'logo' : 'icon';
  let url = logoUrl ?? iconUrl!;
  let fetched = await fetchImage(d.massive.gate, d.fetch, url, auth);
  // A rate limit is temporary. Leave the ticker unchecked instead of storing a broken file.
  if (!fetched.ok && fetched.status === 429) return 'error';
  if (!fetched.ok && logoUrl && iconUrl) {
    ensureStoreAsset(d, inst);
    saveLogo(d, {
      assetId: storeAssetId(inst), variant: 'logo', logoType: 'wordmark', source: 'massive', sourceUrl: logoUrl.toString(), originRef: 'massive:' + inst.market + ':' + inst.massive_ticker,
      status: 'broken', reason: fetched.reason, attribution: 'Massive', fetched,
    });
    variant = 'icon';
    url = iconUrl;
    fetched = await fetchImage(d.massive.gate, d.fetch, url, auth);
    if (!fetched.ok && fetched.status === 429) return 'error';
  }
  const existingLogo = d.db.prepare("SELECT 1 FROM asset_logos WHERE asset_id = ? AND source = 'massive' AND status = 'verified' AND variant = 'logo'").get(storeAssetId(inst));
  if (!(existingLogo && variant === 'icon')) {
    ensureStoreAsset(d, inst);
    saveLogo(d, {
      assetId: storeAssetId(inst), variant, logoType: variant === 'icon' ? 'icon' : 'wordmark', source: 'massive', sourceUrl: url.toString(), originRef: 'massive:' + inst.market + ':' + inst.massive_ticker,
      status: fetched.ok ? 'verified' : 'broken', reason: fetched.ok ? null : fetched.reason, attribution: 'Massive', fetched,
    });
  }
  const status = fetched.ok || existingLogo ? 'verified' : 'broken';
  const stored = finish(status, { logo: logoUrl?.toString() ?? null, icon: iconUrl?.toString() ?? null }, { homepage, description }, !(existingLogo && variant === 'icon'));
  return stored === 'verified' ? 'found' : stored;
}

// One representative ticker for an asset. The background queue calls brandInstrument for every ticker.
export async function resolveLogo(d: LogoDeps, assetId: string): Promise<string> {
  const direct = d.db.prepare('SELECT id FROM market_instruments WHERE id = ?').get(assetId) as { id: string } | undefined;
  if (direct) return brandInstrument(d, direct.id);
  const inst = d.db.prepare(`SELECT id FROM market_instruments WHERE asset_id = ? AND active = 1
    ORDER BY CASE market WHEN 'stocks' THEN 0 WHEN 'otc' THEN 1 WHEN 'crypto' THEN 2 WHEN 'indices' THEN 3 WHEN 'fx' THEN 4 ELSE 5 END,
    CASE WHEN quote_currency = 'USD' OR quote_currency IS NULL THEN 0 ELSE 1 END, id LIMIT 1`).get(assetId) as { id: string } | undefined;
  if (!inst) return 'no_instrument';
  return brandInstrument(d, inst.id);
}

// Raise logo priority for assets the app shows prominently (catalog, watchlists, holdings, opened pages).
export function prioritize(db: DB, keys: string[], level: number) {
  if (!keys.length) return;
  const stmt = db.prepare(`UPDATE market_assets SET logo_priority = MAX(logo_priority, ?) WHERE id IN (
    SELECT asset_id FROM market_instruments WHERE app_key = ? UNION SELECT quote_asset_id FROM market_instruments WHERE app_key = ? AND quote_asset_id IS NOT NULL)`);
  for (const k of keys) {
    stmt.run(level, k, k);
    const legacy = /^([A-Z0-9]{2,10}):CRYPTO$/.exec(k);
    if (legacy) db.prepare('UPDATE market_assets SET logo_priority = MAX(logo_priority, ?) WHERE id = ?').run(level, 'crypto:' + legacy[1]);
    const inst = instrumentForKey(db, k);
    if (inst) db.prepare('UPDATE market_assets SET logo_priority = MAX(logo_priority, ?) WHERE id = ?').run(level, inst.asset_id);
  }
}

// One Massive ticker per step. Shared coins keep a single image; forex branding stays on that pair.
// Without background mode only prioritized assets are handled, so the budget goes to what users see.
export async function runLogoBatch(d: LogoDeps, opts: { limit: number; background: boolean; retryAfterMs?: number }) {
  const retryBefore = d.now() - (opts.retryAfterMs ?? 7 * 86400_000);
  const rows = d.db.prepare(`SELECT i.id FROM market_instruments i JOIN market_assets a ON a.id = i.asset_id
    WHERE i.active = 1
    AND (i.branding_status = 'unchecked' OR (i.branding_status IN ('error', 'broken', 'unavailable') AND i.branding_checked_at < ?))
    AND (a.logo_priority > 0 OR ? = 1)
    ORDER BY a.logo_priority DESC, CASE WHEN i.branding_status = 'unchecked' THEN 0 ELSE 1 END, CASE i.market WHEN 'stocks' THEN 0 WHEN 'otc' THEN 1 WHEN 'crypto' THEN 2 WHEN 'fx' THEN 3 WHEN 'indices' THEN 4 ELSE 5 END, i.id
    LIMIT ?`).all(retryBefore, opts.background ? 1 : 0, opts.limit) as { id: string }[];
  const out: Record<string, number> = {};
  for (const r of rows) {
    const res = await brandInstrument(d, r.id);
    out[res] = (out[res] ?? 0) + 1;
  }
  return { processed: rows.length, results: out };
}

// Re-downloads verified logos after 30 days; a changed or broken file stops being shown until it validates again.
export async function recheckLogos(d: LogoDeps, limit: number) {
  const rows = d.db.prepare("SELECT id, asset_id, source, source_url, sha256 FROM asset_logos WHERE source = 'massive' AND status = 'verified' AND (last_valid_at IS NULL OR last_valid_at < ?) ORDER BY last_valid_at LIMIT ?").all(d.now() - RECHECK_MS, limit) as { id: number; asset_id: string; source: string; source_url: string; sha256: string }[];
  let broken = 0;
  for (const r of rows) {
    const url = allowedLogoUrl(r.source_url);
    if (!url || !d.massive) continue;
    const f = await fetchImage(d.massive.gate, d.fetch, url, { Authorization: 'Bearer ' + d.massive.apiKey });
    const now = d.now();
    if (f.ok) {
      const sha = createHash('sha256').update(f.bytes).digest('hex');
      d.db.prepare('UPDATE asset_logos SET bytes = ?, sha256 = ?, mime = ?, width = ?, height = ?, last_valid_at = ?, checked_at = ? WHERE id = ?').run(f.bytes, sha, f.mime, f.width, f.height, now, now, r.id);
      d.db.prepare('INSERT INTO asset_logo_checks (logo_id, at, http_status, mime, ok, detail) VALUES (?, ?, ?, ?, 1, ?)').run(r.id, now, f.status, f.mime, sha === r.sha256 ? 'unverändert' : 'Datei aktualisiert');
    } else {
      broken++;
      d.db.prepare("UPDATE asset_logos SET status = 'broken', status_reason = ?, checked_at = ? WHERE id = ?").run(f.reason, now, r.id);
      d.db.prepare('INSERT INTO asset_logo_checks (logo_id, at, http_status, mime, ok, detail) VALUES (?, ?, ?, ?, 0, ?)').run(r.id, now, f.status, f.mime, f.reason);
      d.db.prepare("UPDATE market_assets SET branding_status = 'broken', branding_checked_at = ? WHERE id = ?").run(now, r.asset_id);
    }
  }
  return { checked: rows.length, broken };
}

const TICKER_SYMBOL = /^(?:[A-Za-z0-9]{1,15}|[A-Za-z0-9]{1,10}\.[A-Za-z0-9]{1,4})$/;
const COIN_SYMBOL = /^[A-Z0-9]{2,10}$/;
const KNOWN_COINS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'ADA', 'TRX', 'AVAX', 'LINK', 'TON', 'DOT', 'SHIB', 'LTC', 'BCH', 'UNI', 'ATOM', 'NEAR', 'APT', 'SUI', 'ICP', 'FIL', 'ARB', 'OP', 'PEPE', 'MATIC', 'POL', 'ETC', 'XLM', 'HBAR', 'AAVE', 'CRO'];
const KNOWN_TICKERS = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'GOOG', 'META', 'TSLA', 'AVGO', 'BRK.B', 'BRK.A', 'JPM', 'V', 'KO', 'DIS', 'AMD', 'INTC', 'SAP', 'NVO', 'SPY', 'VOO', 'QQQ', 'VTI', 'IWM', 'GLD'];
const LEGAL = /\b(inc|incorporated|corp|corporation|co|company|ltd|limited|plc|sa|nv|ag|se|lp|llc|holdings|holding|group|class|common|stock|shares|share|ads|adr|trust|fund|etf|series|the)\b/g;

function logoApiTarget(kind: string, symbol: string | null, market: string, ticker: string): URL | null {
  if (kind === 'crypto' && symbol && COIN_SYMBOL.test(symbol)) return allowedLogoUrl('https://logoapi.sh/crypto/' + symbol + '.svg');
  if ((market === 'stocks' || market === 'otc') && TICKER_SYMBOL.test(ticker)) return allowedLogoUrl('https://logoapi.sh/ticker/' + ticker + '.svg');
  return null;
}

function iconVariant(url: URL): URL | null {
  if (url.pathname.startsWith('/icon/')) return null;
  return allowedLogoUrl('https://logoapi.sh/icon' + url.pathname);
}

function logoApiDomainUrl(domain: string): URL | null {
  const host = domain.trim().toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
  if (!DOMAIN.test(host) || host === 'logoapi.sh' || host.endsWith('.logoapi.sh')) return null;
  return allowedLogoUrl('https://logoapi.sh/' + host + '.svg');
}

function hostFromHomepage(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' || u.username || u.password) return null;
    const url = logoApiDomainUrl(u.hostname);
    return url ? url.pathname.slice(1, -4) : null;
  } catch {
    return null;
  }
}

function normBrand(name: string): string {
  return name.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').replace(LEGAL, ' ').replace(/\s+/g, ' ').trim();
}

function sameBrand(query: string, result: string): boolean {
  const a = normBrand(query);
  const b = normBrand(result);
  if (!a || !b) return false;
  if (a === b) return true;
  const shorter = a.length <= b.length ? a : b;
  const longer = a.length <= b.length ? b : a;
  if (shorter.length < 4) return false;
  return longer.startsWith(shorter + ' ') || longer.endsWith(' ' + shorter);
}

function brandQuery(name: string): string {
  return name
    .replace(/\s+-\s+united states dollar$/i, '')
    .replace(/\b(class\s+[a-z]|common stock|ordinary shares?|american depositary (?:shares|receipts?)|depositary shares|incorporated|corporation|company|inc|corp|co|ltd|limited|plc|ag|se|sa|nv|lp|llc|holdings|holding|group|trust|fund|etf|series)\b/gi, ' ')
    .replace(/[.,/&]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(the)\s+/i, '')
    .slice(0, 80);
}

// LogoAPI search returns the brand's domain. The logo file is then requested from LogoAPI, not from that website.
async function searchOnce(gate: RateGate, f: typeof fetch, q: string): Promise<string | null> {
  if (q.length < 2) return null;
  const url = new URL('https://logoapi.sh/search');
  url.searchParams.set('q', q);
  await gate.take();
  let res: Response;
  try {
    res = await f(url.toString(), { redirect: 'manual', signal: AbortSignal.timeout(20_000) });
  } catch {
    return null;
  }
  if (!res.ok || (res.status >= 300 && res.status < 400)) return null;
  if (!(res.headers.get('content-type') ?? '').toLowerCase().includes('json')) return null;
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return null;
  }
  const results = body && typeof body === 'object' && Array.isArray((body as { results?: unknown }).results) ? (body as { results: unknown[] }).results : [];
  const hit = results[0];
  if (!hit || typeof hit !== 'object') return null;
  const score = (hit as { score?: unknown }).score;
  const hitName = (hit as { name?: unknown }).name;
  const domain = (hit as { domain?: unknown }).domain;
  if (typeof score !== 'number' || score < 80 || typeof hitName !== 'string' || typeof domain !== 'string') return null;
  if (!sameBrand(q, hitName)) return null;
  const logo = logoApiDomainUrl(domain);
  return logo ? logo.pathname.slice(1, -4) : null;
}

// "The Walt Disney Company" does not match a search, but "Disney" does. The result still has to name that brand.
async function searchLogoDomain(gate: RateGate, f: typeof fetch, name: string): Promise<string | null> {
  const q = brandQuery(name);
  const direct = await searchOnce(gate, f, q);
  if (direct) return direct;
  const word = q.split(' ').filter((w) => w.length >= 5).sort((a, b) => b.length - a.length)[0];
  if (!word || word.toLowerCase() === q.toLowerCase()) return null;
  return searchOnce(gate, f, word);
}

// LogoAPI has no key. A symbol miss is followed by the company's own domain inside a LogoAPI URL.
// A generated name tile is never stored. Coins share one image. Forex and indexes keep the letter tile.
export async function runLogoApiBatch(d: LogoDeps, opts: { limit: number; background: boolean; retryAfterMs?: number }) {
  const since = d.now() - (opts.retryAfterMs ?? 7 * 24 * 3600_000);
  const known = KNOWN_COINS.filter((s) => COIN_SYMBOL.test(s)).map((s) => `'${s}'`).join(',');
  const tickers = KNOWN_TICKERS.filter((s) => TICKER_SYMBOL.test(s)).map((s) => `'${s}'`).join(',');
  const rows = d.db.prepare(`SELECT a.id AS asset_id, a.kind, a.symbol, a.name, a.homepage, i.market, i.massive_ticker
    FROM market_assets a
    JOIN market_instruments i ON i.id = (
      SELECT i2.id FROM market_instruments i2
      WHERE i2.asset_id = a.id AND i2.active = 1
      ORDER BY CASE i2.market WHEN 'stocks' THEN 0 WHEN 'crypto' THEN 1 WHEN 'otc' THEN 2 ELSE 9 END,
        CASE WHEN i2.quote_currency = 'USD' OR i2.quote_currency IS NULL THEN 0 ELSE 1 END, i2.id
      LIMIT 1)
    WHERE a.kind IN ('company', 'fund', 'crypto')
    AND (a.logo_priority > 0 OR ? = 1)
    AND NOT EXISTS (
      SELECT 1 FROM asset_logos l WHERE l.asset_id = a.id AND l.source = 'logoapi' AND l.variant = 'logo'
      AND (
        l.status = 'verified'
        OR (l.checked_at > ? AND l.source_url NOT LIKE 'https://logoapi.sh/ticker/%' AND l.source_url NOT LIKE 'https://logoapi.sh/crypto/%')
      ))
    ORDER BY CASE WHEN EXISTS (
        SELECT 1 FROM asset_logos l WHERE l.asset_id = a.id AND l.source = 'logoapi' AND l.variant = 'logo'
        AND (l.source_url LIKE 'https://logoapi.sh/ticker/%' OR l.source_url LIKE 'https://logoapi.sh/crypto/%')
      ) THEN 0 ELSE 1 END,
      a.logo_priority DESC,
      CASE WHEN upper(coalesce(a.symbol, '')) IN (${known}) OR upper(i.massive_ticker) IN (${tickers}) THEN 0 ELSE 1 END,
      CASE i.market WHEN 'crypto' THEN 0 WHEN 'stocks' THEN 1 WHEN 'otc' THEN 2 ELSE 3 END, a.id
    LIMIT ?`).all(opts.background ? 1 : 0, since, opts.limit) as { asset_id: string; kind: string; symbol: string | null; name: string; homepage: string | null; market: string; massive_ticker: string }[];
  const gate = new RateGate(60, d.now, d.sleep);
  const out = { found: 0, missing: 0, skipped: 0 };
  const load = async (url: URL): Promise<{ url: URL; fetched: Fetched }> => {
    url.searchParams.set('fallback', '404');
    const first = await fetchImage(gate, d.fetch, url, {});
    if (first.ok) return { url, fetched: first };
    const icon = iconVariant(url);
    if (!icon) return { url, fetched: first };
    icon.searchParams.set('fallback', '404');
    const second = await fetchImage(gate, d.fetch, icon, {});
    return second.ok ? { url: icon, fetched: second } : { url, fetched: first };
  };
  for (const row of rows) {
    const label = row.kind === 'crypto' ? row.symbol ?? '' : row.massive_ticker;
    const prior = d.db.prepare("SELECT source_url, status FROM asset_logos WHERE asset_id = ? AND variant = 'logo' AND source = 'logoapi'").get(row.asset_id) as { source_url: string; status: string } | undefined;
    const symbolMiss = !!prior && prior.status !== 'verified' && /^https:\/\/logoapi\.sh\/(?:ticker|crypto)\//.test(prior.source_url);
    let chosen: URL | null = null;
    let fetched: Fetched | null = null;
    if (!symbolMiss) {
      const symbol = logoApiTarget(row.kind, row.symbol, row.market, row.massive_ticker);
      if (symbol) {
        const got = await load(symbol);
        chosen = got.url;
        fetched = got.fetched;
      }
    }
    if (!fetched?.ok) {
      const home = hostFromHomepage(row.homepage);
      if (home) {
        const url = logoApiDomainUrl(home);
        if (url) {
          const got = await load(url);
          chosen = got.url;
          fetched = got.fetched;
        }
      }
      if (!fetched?.ok) {
        const found = await searchLogoDomain(gate, d.fetch, row.name);
        const url = found && found !== home ? logoApiDomainUrl(found) : null;
        if (url) {
          const got = await load(url);
          chosen = got.url;
          fetched = got.fetched;
        }
      }
    }
    const usedDomain = !!chosen && !/^https:\/\/logoapi\.sh\/(?:ticker|crypto)\//.test(chosen.toString());
    const sourceUrl = fetched?.ok || usedDomain ? chosen!.toString() : 'https://logoapi.sh/no-domain';
    const outcome: Fetched = fetched ?? { ok: false, status: null, reason: 'keine Website', mime: null };
    saveLogo(d, {
      assetId: row.asset_id, variant: 'logo', logoType: 'icon', source: 'logoapi', sourceUrl, originRef: 'logoapi:' + row.market + ':' + label,
      status: outcome.ok ? 'verified' : 'rejected', reason: outcome.ok ? null : outcome.reason, attribution: outcome.ok ? 'LogoAPI' : null, fetched: outcome,
    });
    if (outcome.ok) out.found++;
    else if (sourceUrl === 'https://logoapi.sh/no-domain') out.skipped++;
    else out.missing++;
  }
  return out;
}

// ---- Read side: what the client should render for an app key ----

export type LogoCategory = 'equity' | 'fund' | 'crypto' | 'fx' | 'index' | 'other';
export type LogoImage = { url: string; attribution: string | null; source: string };
export type LogoMapping = { key: string; category: LogoCategory; label: string; images: LogoImage[]; state: 'verified' | 'fallback' | 'pending' };

const categoryOf = (cls: string | null, kind: string | null): LogoCategory =>
  cls === 'fund' || kind === 'fund' ? 'fund' : cls === 'crypto' ? 'crypto' : cls === 'fx' ? 'fx' : cls === 'index' ? 'index' : cls === 'equity' || cls === 'otc' || kind === 'company' ? 'equity' : 'other';

function verifiedImage(db: DB, assetId: string | null): { img: LogoImage | null; pending: boolean } {
  if (!assetId) return { img: null, pending: false };
  const rows = db.prepare(`SELECT id, status, source, attribution FROM asset_logos
    WHERE asset_id = ? AND source IN ('logoapi', 'massive') AND status IN ('verified', 'pending_review')
    ORDER BY CASE status WHEN 'verified' THEN 0 ELSE 1 END, CASE source WHEN 'logoapi' THEN 0 ELSE 1 END, CASE variant WHEN 'logo' THEN 0 WHEN 'icon' THEN 1 ELSE 2 END LIMIT 1`).all(assetId) as { id: number; status: string; source: string; attribution: string | null }[];
  const v = rows.find((r) => r.status === 'verified');
  if (v) return { img: { url: '/api/logo/' + v.id, attribution: v.attribution, source: v.source }, pending: false };
  const st = db.prepare('SELECT branding_status FROM market_assets WHERE id = ?').get(assetId) as { branding_status: string } | undefined;
  return { img: null, pending: rows.length > 0 || st?.branding_status === 'unchecked' };
}

type MappedInst = { id: string; asset_id: string; quote_asset_id: string | null; class: string; kind: string; base_currency: string | null; quote_currency: string | null };

const US_VENUE = new Set(['NYSE', 'NASDAQ', 'NYSE ARCA', 'AMEX', 'BATS', 'US']);

// Catalog keys sometimes name a different US venue than Massive (SPY:NYSE vs SPY:NYSE ARCA).
// Crypto and non-US keys stay on their own identity: the stock ticker BTC is not Bitcoin.
function instrumentForKey(db: DB, key: string): MappedInst | undefined {
  const exact = db.prepare('SELECT i.id, i.asset_id, i.quote_asset_id, i.class, a.kind, i.base_currency, i.quote_currency FROM market_instruments i JOIN market_assets a ON a.id = i.asset_id WHERE i.app_key = ?').get(key) as MappedInst | undefined;
  if (exact) return exact;
  const [ticker, venue] = key.split(':');
  if (!ticker || !venue || !US_VENUE.has(venue)) return undefined;
  const rows = db.prepare("SELECT i.id, i.asset_id, i.quote_asset_id, i.class, a.kind, i.base_currency, i.quote_currency FROM market_instruments i JOIN market_assets a ON a.id = i.asset_id WHERE i.active = 1 AND i.market = 'stocks' AND i.massive_ticker = ?").all(ticker) as MappedInst[];
  return rows.length === 1 ? rows[0] : undefined;
}

export function logoMapping(db: DB, key: string, fallbackCategory: LogoCategory = 'other'): LogoMapping {
  const label = key.split(':')[0];
  const inst = instrumentForKey(db, key);
  const legacy = !inst ? /^([A-Z0-9]{2,10}):CRYPTO$/.exec(key) : null;
  if (!inst && !legacy) return { key, category: fallbackCategory, label, images: [], state: 'fallback' };
  if (legacy) {
    const v = verifiedImage(db, 'crypto:' + legacy[1]);
    return { key, category: 'crypto', label: legacy[1], images: v.img ? [v.img] : [], state: v.img ? 'verified' : v.pending ? 'pending' : 'fallback' };
  }
  const category = categoryOf(inst!.class, inst!.kind);
  if (category === 'fx') {
    const v = verifiedImage(db, 'brand:' + inst!.id);
    return { key, category, label: (inst!.base_currency ?? '') + '/' + (inst!.quote_currency ?? ''), images: v.img ? [v.img] : [], state: v.img ? 'verified' : v.pending ? 'pending' : 'fallback' };
  }
  const v = verifiedImage(db, inst!.asset_id);
  return { key, category, label: category === 'crypto' ? inst!.base_currency ?? label : label, images: v.img ? [v.img] : [], state: v.img ? 'verified' : v.pending ? 'pending' : 'fallback' };
}

export function logoFile(db: DB, id: number) {
  return db.prepare("SELECT mime, bytes, sha256 FROM asset_logos WHERE id = ? AND source IN ('logoapi', 'massive') AND status = 'verified' AND bytes IS NOT NULL").get(id) as { mime: string; bytes: Uint8Array; sha256: string } | undefined;
}
