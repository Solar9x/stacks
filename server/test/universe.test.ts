import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import type { DB } from '../src/db';
import { browseUniverse, classCounts, universeStatus } from '../src/universe/browse';
import { appKey, classify } from '../src/universe/classify';
import { RateGate, safeNextUrl } from '../src/universe/client';
import { checkSvg, inspectImage } from '../src/universe/image';
import { allowedLogoUrl, logoMapping, resolveLogo, runLogoApiBatch, runLogoBatch, type LogoDeps } from '../src/universe/logos';
import { syncAll, syncMarket, type SyncDeps } from '../src/universe/sync';
import { setup, uid } from './helpers';

// ---------- fixtures ----------
function png(w: number, h: number) {
  const b = new Uint8Array(8 + 25 + 12);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const v = new DataView(b.buffer);
  v.setUint32(8, 13);
  b.set([73, 72, 68, 82], 12); // IHDR
  v.setUint32(16, w);
  v.setUint32(20, h);
  b.set([8, 6, 0, 0, 0], 24);
  v.setUint32(33, 0);
  b.set([73, 69, 78, 68], 37); // IEND
  return b;
}
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#111"/></svg>';
const BRAND = (id: string, file: string) => `https://api.massive.com/v1/reference/company-branding/${id}/images/${file}`;

const stock = (ticker: string, o: Partial<Record<string, unknown>> = {}) => ({
  ticker, name: o.name ?? ticker + ' Inc.', market: 'stocks', locale: 'us', primary_exchange: o.exchange ?? 'XNAS', type: o.type ?? 'CS', active: true,
  currency_name: 'usd', composite_figi: o.figi ?? null, share_class_figi: o.scfigi ?? null, cik: '0000000001', last_updated_utc: '2026-11-01T00:00:00Z',
});
const crypto = (base: string, baseName: string, quote: string, quoteName: string) => ({
  ticker: `X:${base}${quote}`, name: `${baseName} - ${quoteName}`, market: 'crypto', locale: 'global', active: true, currency_symbol: quote, currency_name: quoteName,
  base_currency_symbol: base, base_currency_name: baseName, last_updated_utc: '2026-11-01T00:00:00Z',
});

type World = {
  stocks: Record<string, any>[][];
  stockStatus?: number;
  page2Status?: number;
  nextUrlOverride?: string;
  crypto: Record<string, any>[];
  fx: Record<string, any>[];
  indices: Record<string, any>[];
  otc: Record<string, any>[];
  overviews: Record<string, any>;
  images: Record<string, { status?: number; type: string; body: Uint8Array | string }>;
  coingecko: Record<string, any>;
  forbidden: Set<string>;
  throttleOnce: Set<string>;
  calls: string[];
};

function world(): World {
  return {
    stocks: [
      [
        stock('AAPL', { name: 'Apple Inc.', figi: 'BBG000B9XRY4', scfigi: 'BBG001S5N8V8' }),
        stock('BRK.A', { name: 'Berkshire Hathaway Inc. Class A', exchange: 'XNYS', figi: 'BBG000DWG505', scfigi: 'BBG001S5WWQ2' }),
        stock('BRK.B', { name: 'Berkshire Hathaway Inc. Class B', exchange: 'XNYS', figi: 'BBG000DWCFL4', scfigi: 'BBG001S5WWR1' }),
        stock('SPY', { name: 'SPDR S&P 500 ETF Trust', exchange: 'ARCX', type: 'ETF', figi: 'BBG000BDTBL9' }),
      ],
      [
        stock('ABRpD', { name: 'Arbor Realty Trust Pref D', exchange: 'XNYS', type: 'PFD' }),
        stock('NOLOGO', { name: 'No Branding Corp', figi: 'BBG000NOLOGO' }),
        stock('FB', { name: 'Meta Platforms', figi: 'BBG000MM2P62' }),
        stock('NEWT', { name: 'New Type Thing', type: 'ZZNEW' }),
      ],
    ],
    crypto: [
      crypto('BTC', 'Bitcoin', 'USD', 'United States dollar'),
      crypto('BTC', 'Bitcoin', 'USDT', 'Tether'),
      crypto('ETH', 'Ethereum', 'USD', 'United States dollar'),
      crypto('UNI', 'Unicorn Fart Dust', 'USD', 'United States dollar'),
      crypto('DOGE', 'Dogecoin', 'USD', 'United States dollar'),
      crypto('ZZZ', 'Obscure Token', 'USD', 'United States dollar'),
    ],
    fx: [{ ticker: 'C:EURUSD', name: 'Euro - United States Dollar', market: 'fx', locale: 'global', active: true, currency_symbol: 'USD', currency_name: 'United States Dollar', base_currency_symbol: 'EUR', base_currency_name: 'Euro' }],
    indices: [{ ticker: 'I:SPX', name: 'S&P 500', market: 'indices', locale: 'us', active: true, source_feed: 'CBOE' }],
    otc: [{ ticker: 'NSRGY', name: 'Nestle S.A. ADR', market: 'otc', locale: 'us', primary_exchange: 'OTC Link', type: 'ADRC', active: true, composite_figi: 'BBG000BR3KL6' }],
    overviews: {
      AAPL: { ticker: 'AAPL', name: 'Apple Inc.', composite_figi: 'BBG000B9XRY4', homepage_url: 'https://www.apple.com', description: 'Apple designs devices.', branding: { icon_url: BRAND('QUFQTA', '2026-10-01_icon.png'), logo_url: BRAND('QUFQTA', '2026-10-01_logo.svg') } },
      'BRK.B': { ticker: 'BRK.B', name: 'Berkshire Hathaway Inc. Class B', composite_figi: 'BBG000DWCFL4', branding: { logo_url: BRAND('QlJL', 'logo.svg') } },
      'BRK.A': { ticker: 'BRK.A', name: 'Berkshire Hathaway Inc. Class A', composite_figi: 'SOMEONE_ELSE', branding: { logo_url: BRAND('QlJL', 'logo.svg') } },
      SPY: { ticker: 'SPY', name: 'SPDR S&P 500 ETF Trust', composite_figi: 'BBG000BDTBL9', branding: { icon_url: BRAND('U1BZ', 'icon.png') } },
      NOLOGO: { ticker: 'NOLOGO', name: 'No Branding Corp', composite_figi: 'BBG000NOLOGO', homepage_url: 'https://nologo.example' },
      FB: { ticker: 'FB', name: 'Meta Platforms', composite_figi: 'BBG000MM2P62', branding: { icon_url: BRAND('TUVU', 'broken.png') } },
      ABRpD: { ticker: 'ABRpD', name: 'Arbor Realty Trust Pref D', branding: { icon_url: 'https://evil.example.com/logo.png' } },
      NSRGY: { ticker: 'NSRGY', name: 'Nestle S.A. ADR', composite_figi: 'BBG000BR3KL6', branding: { logo_url: BRAND('TlNS', 'nestle.png') } },
      'X:BTCUSD': { ticker: 'X:BTCUSD', name: 'Bitcoin - United States dollar', base_currency_symbol: 'BTC', branding: { logo_url: BRAND('QlRD', 'btc.svg'), icon_url: BRAND('QlRD', 'btc_icon.png') } },
      'X:BTCUSDT': { ticker: 'X:BTCUSDT', name: 'Bitcoin - Tether', base_currency_symbol: 'BTC', branding: { icon_url: BRAND('QlRD', 'btc_icon.png') } },
      'X:UNIUSD': { ticker: 'X:UNIUSD', name: 'Unicorn Fart Dust - United States dollar', base_currency_symbol: 'UNI', branding: { icon_url: BRAND('VU5J', 'uni.png') } },
      'C:EURUSD': { ticker: 'C:EURUSD', name: 'Euro - United States Dollar', base_currency_symbol: 'EUR', currency_symbol: 'USD', branding: { logo_url: BRAND('RVVS', 'eurusd.png') } },
      'I:SPX': { ticker: 'I:SPX', name: 'S&P 500' },
    },
    images: {
      [BRAND('QUFQTA', '2026-10-01_icon.png')]: { type: 'image/png', body: png(256, 256) },
      [BRAND('QUFQTA', '2026-10-01_logo.svg')]: { type: 'image/svg+xml', body: SVG },
      [BRAND('QlJL', 'logo.svg')]: { type: 'image/svg+xml', body: SVG },
      [BRAND('U1BZ', 'icon.png')]: { type: 'image/png', body: png(128, 128) },
      [BRAND('TUVU', 'broken.png')]: { type: 'text/html', body: '<html>not found</html>' },
      [BRAND('TlNS', 'nestle.png')]: { type: 'image/png', body: png(128, 128) },
      [BRAND('QlRD', 'btc.svg')]: { type: 'image/svg+xml', body: SVG },
      [BRAND('QlRD', 'btc_icon.png')]: { type: 'image/png', body: png(128, 128) },
      [BRAND('VU5J', 'uni.png')]: { type: 'image/png', body: png(128, 128) },
      [BRAND('RVVS', 'eurusd.png')]: { type: 'image/png', body: png(128, 128) },
    },
    coingecko: {
      bitcoin: { id: 'bitcoin', symbol: 'btc', name: 'Bitcoin', platforms: { '': '' }, image: { large: 'https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png?1696501400' } },
      ethereum: { id: 'ethereum', symbol: 'eth', name: 'Ethereum', platforms: { '': '' }, image: { large: 'https://coin-images.coingecko.com/coins/images/279/large/ethereum.png' } },
    },
    forbidden: new Set(),
    throttleOnce: new Set(),
    calls: [],
  };
}

function fakeFetch(w: World): typeof fetch {
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  return (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
    const href = url.toString();
    w.calls.push(href);
    const auth = new Headers(init?.headers).get('Authorization');
    if (url.hostname === 'api.massive.com') {
      if (auth !== 'Bearer test-key') return json({ status: 'ERROR', error: 'Unknown API Key' }, 401);
      const market = url.searchParams.get('market') ?? '';
      if (w.throttleOnce.has(market)) { w.throttleOnce.delete(market); return json({ status: 'ERROR', error: 'too many' }, 429); }
      if (w.forbidden.has(market)) return json({ status: 'NOT_AUTHORIZED', message: 'You are not entitled to this data.' }, 403);
      if (url.pathname === '/v3/reference/tickers/types') return json({ results: [{ code: 'CS', asset_class: 'stocks', locale: 'us', description: 'Common Stock' }, { code: 'ETF', asset_class: 'stocks', locale: 'us', description: 'Exchange Traded Fund' }] });
      if (url.pathname === '/v3/reference/tickers') {
        if (market === 'stocks') {
          if (w.stockStatus) return json({ status: 'ERROR' }, w.stockStatus);
          const page = url.searchParams.get('cursor') === 'p2' ? 1 : 0;
          if (page === 1 && w.page2Status) return json({ status: 'ERROR' }, w.page2Status);
          const next = page === 0 && w.stocks.length > 1 ? w.nextUrlOverride ?? 'https://api.massive.com/v3/reference/tickers?cursor=p2&market=stocks' : undefined;
          return json({ results: w.stocks[page], status: 'OK', ...(next ? { next_url: next } : {}) });
        }
        const rows = (w as any)[market] as unknown[] | undefined;
        return json({ results: rows ?? [], status: 'OK' });
      }
      const ov = /^\/v3\/reference\/tickers\/(.+)$/.exec(url.pathname);
      if (ov) {
        const o = w.overviews[decodeURIComponent(ov[1])];
        return o ? json({ results: o, status: 'OK' }) : json({ status: 'NOT_FOUND' }, 404);
      }
    }
    if (url.hostname === 'api.coingecko.com') {
      const id = /^\/api\/v3\/coins\/([^/]+)$/.exec(url.pathname)?.[1];
      const c = id ? w.coingecko[id] : undefined;
      return c ? json(c) : json({ error: 'coin not found' }, 404);
    }
    const img = w.images[url.origin + url.pathname];
    if (img) {
      if (url.hostname === 'api.massive.com' && auth !== 'Bearer test-key') return new Response('no', { status: 401 });
      return new Response(img.body as unknown as BodyInit, { status: img.status ?? 200, headers: { 'content-type': img.type } });
    }
    return new Response('not found', { status: 404 });
  }) as typeof fetch;
}

let t = Date.UTC(2026, 10, 2, 12);
const now = () => t;
const sleep = async (ms: number) => { t += ms; };
const gate = () => new RateGate(1e9, now, sleep);

function deps(db: DB, w: World): { sync: SyncDeps; logos: LogoDeps } {
  const f = fakeFetch(w);
  return {
    sync: { db, apiKey: 'test-key', now, fetch: f, gate: gate(), sleep },
    logos: { db, now, fetch: f, massive: { apiKey: 'test-key', gate: gate() }, sleep },
  };
}
const count = (db: DB, sql: string, ...args: (string | number)[]) => (db.prepare(sql).get(...args) as { n: number }).n;

// ---------- tests ----------
describe('classification', () => {
  it('keeps unknown types and builds stable keys', () => {
    expect(classify('stocks', 'CS')).toBe('equity');
    expect(classify('stocks', 'ETF')).toBe('fund');
    expect(classify('stocks', 'ZZNEW')).toBe('other');
    expect(classify('somethingnew', null)).toBe('other');
    expect(appKey('stocks', 'BRK.B', 'XNYS', null, null)).toBe('BRK.B:NYSE');
    expect(appKey('stocks', 'ABRpD', 'XNYS', null, null)).toBe('ABRpD:NYSE');
    expect(appKey('crypto', 'X:BTCUSDT', null, 'BTC', 'USDT')).toBe('BTC-USDT:CRYPTO');
    expect(appKey('fx', 'C:EURUSD', null, 'EUR', 'USD')).toBe('EUR-USD:FX');
    expect(appKey('indices', 'I:SPX', null, null, null)).toBe('SPX:INDEX');
  });

  it('only follows next_url on the Massive host and path', () => {
    expect(safeNextUrl('https://api.massive.com/v3/reference/tickers?cursor=x', 'https://api.massive.com', '/v3/reference/tickers')).toContain('cursor=x');
    expect(() => safeNextUrl('https://evil.example/v3/reference/tickers?cursor=x', 'https://api.massive.com', '/v3/reference/tickers')).toThrow();
    expect(() => safeNextUrl('https://api.massive.com/v2/other', 'https://api.massive.com', '/v3/reference/tickers')).toThrow();
    expect(safeNextUrl(undefined, 'https://api.massive.com', '/v3/reference/tickers')).toBeNull();
  });
});

describe('universe sync', () => {
  let s: ReturnType<typeof setup>;
  let w: World;
  beforeEach(() => {
    s = setup();
    w = world();
  });

  it('follows pagination past the first page and stores every market', async () => {
    const r = await syncAll(deps(s.db, w).sync);
    expect(r.map((x) => [x.market, x.status])).toEqual([['stocks', 'complete'], ['otc', 'complete'], ['crypto', 'complete'], ['fx', 'complete'], ['indices', 'complete']]);
    expect(r[0].pages).toBe(2);
    expect(count(s.db, "SELECT COUNT(*) AS n FROM market_instruments WHERE market = 'stocks'")).toBe(8);
    expect(count(s.db, 'SELECT COUNT(*) AS n FROM market_instruments')).toBe(8 + 1 + 6 + 1 + 1);
    const newt = s.db.prepare("SELECT class, type FROM market_instruments WHERE massive_ticker = 'NEWT'").get() as any;
    expect(newt).toEqual({ class: 'other', type: 'ZZNEW' });
    expect(s.db.prepare("SELECT known FROM market_types WHERE code = 'ZZNEW'").get()).toEqual({ known: 0 });
    expect(universeStatus(s.db).complete).toBe(true);
  });

  it('is idempotent and records renames in history', async () => {
    const d = deps(s.db, w).sync;
    await syncAll(d);
    const before = count(s.db, 'SELECT COUNT(*) AS n FROM market_instruments');
    w.stocks[0][0] = stock('AAPL', { name: 'Apple Inc. (renamed)', figi: 'BBG000B9XRY4', scfigi: 'BBG001S5N8V8' });
    t += 60_000;
    const r = await syncMarket(d, 'stocks');
    expect(r.inserted).toBe(0);
    expect(r.updated).toBe(1);
    expect(count(s.db, 'SELECT COUNT(*) AS n FROM market_instruments')).toBe(before);
    expect(count(s.db, 'SELECT COUNT(*) AS n FROM market_assets WHERE id = ?', 'figi:BBG000B9XRY4')).toBe(1);
    const h = s.db.prepare("SELECT old_value, new_value FROM market_instrument_history WHERE instrument_id = 'massive:stocks:AAPL' AND field = 'name'").get();
    expect(h).toEqual({ old_value: 'Apple Inc.', new_value: 'Apple Inc. (renamed)' });
  });

  it('keeps share classes apart and follows a ticker change through the FIGI', async () => {
    const d = deps(s.db, w).sync;
    await syncMarket(d, 'stocks');
    const brk = s.db.prepare("SELECT app_key, asset_id FROM market_instruments WHERE massive_ticker IN ('BRK.A', 'BRK.B') ORDER BY massive_ticker").all();
    expect(brk).toEqual([{ app_key: 'BRK.A:NYSE', asset_id: 'figi:BBG000DWG505' }, { app_key: 'BRK.B:NYSE', asset_id: 'figi:BBG000DWCFL4' }]);
    w.stocks[1][2] = stock('META', { name: 'Meta Platforms', figi: 'BBG000MM2P62' });
    t += 60_000;
    const r = await syncMarket(d, 'stocks');
    expect(r.delisted).toBe(1);
    const rows = s.db.prepare("SELECT massive_ticker, asset_id, active FROM market_instruments WHERE asset_id = 'figi:BBG000MM2P62' ORDER BY massive_ticker").all();
    expect(rows).toEqual([{ massive_ticker: 'FB', asset_id: 'figi:BBG000MM2P62', active: 0 }, { massive_ticker: 'META', asset_id: 'figi:BBG000MM2P62', active: 1 }]);
    expect(count(s.db, "SELECT COUNT(*) AS n FROM market_instrument_history WHERE instrument_id = 'massive:stocks:FB' AND field = 'active' AND new_value = '0'")).toBe(1);
    w.stocks[1][2] = stock('FB', { name: 'Meta Platforms', figi: 'BBG000MM2P62' });
    t += 60_000;
    const back = await syncMarket(d, 'stocks');
    expect(back.reactivated).toBe(1);
  });

  it('separates the coin from its trading pairs', async () => {
    await syncMarket(deps(s.db, w).sync, 'crypto');
    const pairs = s.db.prepare("SELECT app_key, asset_id, quote_asset_id FROM market_instruments WHERE asset_id = 'crypto:BTC' ORDER BY app_key").all();
    expect(pairs).toEqual([
      { app_key: 'BTC-USD:CRYPTO', asset_id: 'crypto:BTC', quote_asset_id: 'cur:USD' },
      { app_key: 'BTC-USDT:CRYPTO', asset_id: 'crypto:BTC', quote_asset_id: 'crypto:USDT' },
    ]);
    expect(count(s.db, "SELECT COUNT(*) AS n FROM market_assets WHERE id = 'crypto:BTC'")).toBe(1);
  });

  it('does not delist anything after a failed or truncated run', async () => {
    const d = deps(s.db, w).sync;
    await syncMarket(d, 'stocks');
    w.stockStatus = 500;
    t += 60_000;
    const failed = await syncMarket(d, 'stocks');
    expect(failed.status).toBe('failed');
    expect(count(s.db, "SELECT COUNT(*) AS n FROM market_instruments WHERE market = 'stocks' AND active = 1")).toBe(8);
    w.stockStatus = undefined;
    w.stocks = [[w.stocks[0][0]]];
    t += 13 * 3600_000;
    const truncated = await syncMarket(d, 'stocks');
    expect(truncated.status).toBe('failed');
    expect(truncated.error).toContain('Plausibilitätsprüfung');
    expect(count(s.db, "SELECT COUNT(*) AS n FROM market_instruments WHERE market = 'stocks' AND active = 1")).toBe(8);
  });

  it('rejects a next_url pointing elsewhere', async () => {
    w.nextUrlOverride = 'https://attacker.example/v3/reference/tickers?cursor=p2';
    const r = await syncMarket(deps(s.db, w).sync, 'stocks');
    expect(r.status).toBe('failed');
    expect(w.calls.some((c) => c.includes('attacker'))).toBe(false);
  });

  it('resumes an interrupted run from the stored cursor', async () => {
    w.page2Status = 500;
    const d = deps(s.db, w).sync;
    const r = await syncMarket(d, 'stocks');
    expect(r).toMatchObject({ status: 'failed', pages: 1, received: 4 });
    w.page2Status = undefined;
    const firstPageCalls = () => w.calls.filter((c) => c.includes('market=stocks') && !c.includes('cursor=')).length;
    const before = firstPageCalls();
    const r2 = await syncMarket(d, 'stocks');
    expect(r2).toMatchObject({ status: 'complete', runId: r.runId, pages: 2, received: 8 });
    expect(firstPageCalls()).toBe(before);
  });

  it('records missing plan permissions and retries after 429', async () => {
    w.forbidden.add('indices');
    w.throttleOnce.add('fx');
    const r = await syncAll(deps(s.db, w).sync);
    expect(r.find((x) => x.market === 'indices')?.status).toBe('forbidden');
    expect(r.find((x) => x.market === 'fx')?.status).toBe('complete');
    expect(s.db.prepare("SELECT status FROM market_permissions WHERE scope = 'tickers:indices'").get()).toEqual({ status: 'forbidden' });
    expect(count(s.db, "SELECT COUNT(*) AS n FROM market_sync_errors WHERE http_status = 429")).toBe(1);
    expect(universeStatus(s.db).complete).toBe(false);
  });

  it('pages browse results on the server without duplicates', async () => {
    await syncAll(deps(s.db, w).sync);
    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const p = browseUniverse(s.db, { cls: 'equity', limit: 2, cursor });
      seen.push(...p.items.map((i) => i.key));
      cursor = p.next ?? undefined;
    } while (cursor);
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen.length).toBe(count(s.db, "SELECT COUNT(*) AS n FROM market_instruments WHERE class = 'equity' AND active = 1"));
    expect(browseUniverse(s.db, { cls: 'crypto', limit: 4 }).items.map((i) => i.key)).toEqual(['BTC-USD:CRYPTO', 'ETH-USD:CRYPTO', 'DOGE-USD:CRYPTO', 'UNI-USD:CRYPTO']);
    expect(browseUniverse(s.db, { cls: 'crypto', limit: 4 }).items.map((i) => i.name)).toEqual(['Bitcoin', 'Ethereum', 'Dogecoin', 'Unicorn Fart Dust']);
    expect(browseUniverse(s.db, { cls: 'crypto', limit: 20 }).items.some((i) => i.base === 'ZZZ')).toBe(false);
    expect(browseUniverse(s.db, { q: 'dogecoin' }).items.map((i) => i.key)).toEqual(['DOGE-USD:CRYPTO']);
    expect(browseUniverse(s.db, { q: 'obscure' }).items).toEqual([]);
    expect(browseUniverse(s.db, { cls: 'otc' }).items).toEqual([]);
    expect(browseUniverse(s.db, { q: 'nestle' }).items).toEqual([]);
    expect(classCounts(s.db).otc).toBeUndefined();
    expect(count(s.db, "SELECT COUNT(*) AS n FROM market_instruments WHERE class = 'crypto' AND active = 1")).toBe(6);
    expect(classCounts(s.db).crypto).toBe(5);
    expect(browseUniverse(s.db, { q: 'bitcoin' }).items[0].key).toBe('BTC-USD:CRYPTO');
    expect(browseUniverse(s.db, { q: 'BRK.B' }).items[0].key).toBe('BRK.B:NYSE');
    expect(browseUniverse(s.db, { q: 'spx' }).items[0].key).toBe('SPX:INDEX');
  });
});

describe('images', () => {
  it('validates real structure and rejects unsafe SVG', () => {
    expect(inspectImage(png(64, 64), 'image/png')).toMatchObject({ ok: true, width: 64, height: 64 });
    expect(inspectImage(png(64, 64), 'image/jpeg')).toMatchObject({ ok: false });
    expect(inspectImage(png(8, 8), 'image/png')).toMatchObject({ ok: false });
    expect(inspectImage(png(64, 64).slice(0, 33), 'image/png')).toMatchObject({ ok: false });
    expect(inspectImage(new TextEncoder().encode('<html></html>'), 'text/html')).toMatchObject({ ok: false });
    expect(checkSvg(SVG)).toMatchObject({ ok: true });
    expect(checkSvg('<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>')).toMatchObject({ ok: false });
    expect(checkSvg('<svg viewBox="0 0 10 10" onload="x()"></svg>')).toMatchObject({ ok: false });
    expect(checkSvg('<svg viewBox="0 0 10 10"><image href="https://x.example/a.png"/></svg>')).toMatchObject({ ok: false });
    expect(checkSvg('<svg viewBox="0 0 10 10"><use xlink:href="https://x.example/a.svg#a"/></svg>')).toMatchObject({ ok: false });
    expect(checkSvg('<!DOCTYPE svg [<!ENTITY x "y">]><svg viewBox="0 0 10 10"></svg>')).toMatchObject({ ok: false });
  });

  it('allows only known logo origins', () => {
    expect(allowedLogoUrl(BRAND('QUFQTA', 'a_icon.png'))).not.toBeNull();
    expect(allowedLogoUrl('https://evil.example.com/logo.png')).toBeNull();
    expect(allowedLogoUrl('https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png')).toBeNull();
    expect(allowedLogoUrl('https://flagcdn.com/w80/eu.png')).toBeNull();
    expect(allowedLogoUrl('https://api.massive.com/v3/reference/tickers')).toBeNull();
    expect(allowedLogoUrl('https://logoapi.sh/ticker/AAPL.svg')).not.toBeNull();
    expect(allowedLogoUrl('https://logoapi.sh/ticker/BRK.B.svg')).not.toBeNull();
    expect(allowedLogoUrl('https://logoapi.sh/crypto/BTC.svg')).not.toBeNull();
    expect(allowedLogoUrl('https://logoapi.sh/icon/ticker/SPY.svg')).not.toBeNull();
    expect(allowedLogoUrl('https://logoapi.sh/icon/coca-cola.com.svg')).not.toBeNull();
    expect(allowedLogoUrl('https://logoapi.sh/spotify.com.svg')).not.toBeNull();
    expect(allowedLogoUrl('https://logoapi.sh/litecoin-foundation.org.svg')).not.toBeNull();
    expect(allowedLogoUrl('https://litecoin-foundation.org/logo.svg')).toBeNull();
    expect(allowedLogoUrl('https://logoapi.sh/ticker/../../etc.svg')).toBeNull();
  });
});

describe('logos', () => {
  let s: ReturnType<typeof setup>;
  let w: World;
  let d: ReturnType<typeof deps>;
  beforeEach(async () => {
    s = setup();
    w = world();
    d = deps(s.db, w);
    await syncAll(d.sync);
  });
  const logoStatus = (asset: string) => (s.db.prepare('SELECT status FROM asset_logos WHERE asset_id = ?').all(asset) as { status: string }[]).map((r) => r.status);

  it('verifies stock branding and keeps the key server-side', async () => {
    expect(await resolveLogo(d.logos, 'figi:BBG000B9XRY4')).toBe('found');
    const m = logoMapping(s.db, 'AAPL:NASDAQ');
    expect(m.state).toBe('verified');
    expect(m.images[0].url).toMatch(/^\/api\/logo\/\d+$/);
    expect(m.images[0].attribution).toBe('Massive');
    expect(JSON.stringify(m)).not.toContain('test-key');
    expect(JSON.stringify(m)).not.toContain('massive.com');
    expect(s.db.prepare("SELECT variant FROM asset_logos WHERE asset_id = 'figi:BBG000B9XRY4' AND status = 'verified'").get()).toEqual({ variant: 'logo' });
    expect(s.db.prepare("SELECT branding_status, massive_logo_url IS NOT NULL AS has_logo, massive_icon_url IS NOT NULL AS has_icon FROM market_instruments WHERE massive_ticker = 'AAPL'").get()).toEqual({ branding_status: 'verified', has_logo: 1, has_icon: 1 });
    expect(s.db.prepare("SELECT homepage FROM market_assets WHERE id = 'figi:BBG000B9XRY4'").get()).toEqual({ homepage: 'https://www.apple.com' });
  });

  it('falls back for stocks without branding, mismatched identity, broken images and foreign URLs', async () => {
    expect(await resolveLogo(d.logos, 'figi:BBG000NOLOGO')).toBe('unavailable');
    expect(logoMapping(s.db, 'NOLOGO:NASDAQ')).toMatchObject({ state: 'fallback', category: 'equity', images: [] });
    expect(await resolveLogo(d.logos, 'figi:BBG000DWG505')).toBe('mismatch');
    expect(logoMapping(s.db, 'BRK.A:NYSE').images).toEqual([]);
    expect(await resolveLogo(d.logos, 'figi:BBG000DWCFL4')).toBe('found');
    expect(logoMapping(s.db, 'BRK.B:NYSE').state).toBe('verified');
    expect(await resolveLogo(d.logos, 'figi:BBG000MM2P62')).toBe('broken');
    expect(logoStatus('figi:BBG000MM2P62')).toEqual(['broken']);
    expect(logoMapping(s.db, 'FB:NASDAQ').images).toEqual([]);
    expect(await resolveLogo(d.logos, 'massive:stocks:ABRpD')).toBe('rejected_url');
    expect(w.calls.some((c) => c.includes('evil.example'))).toBe(false);
  });

  it('uses the Massive icon when a fund overview has no logo_url', async () => {
    expect(await resolveLogo(d.logos, 'figi:BBG000BDTBL9')).toBe('found');
    expect(logoStatus('figi:BBG000BDTBL9')).toEqual(['verified']);
    expect(s.db.prepare("SELECT variant FROM asset_logos WHERE asset_id = 'figi:BBG000BDTBL9'").get()).toEqual({ variant: 'icon' });
    expect(logoMapping(s.db, 'SPY:NYSE ARCA')).toMatchObject({ category: 'fund', state: 'verified' });
    expect(logoMapping(s.db, 'SPY:NYSE')).toMatchObject({ category: 'fund', state: 'verified' });
  });

  it('keeps a rendered icon when a later overview or image request is empty', async () => {
    expect(await resolveLogo(d.logos, 'figi:BBG000BDTBL9')).toBe('found');
    const file = s.db.prepare("SELECT id, sha256 FROM asset_logos WHERE asset_id = 'figi:BBG000BDTBL9' AND status = 'verified'").get() as { id: number; sha256: string };
    s.db.prepare("UPDATE market_instruments SET branding_status = 'unchecked', massive_logo_url = NULL, massive_icon_url = NULL WHERE massive_ticker = 'SPY'").run();
    w.overviews.SPY = { ticker: 'SPY', name: 'SPDR S&P 500 ETF Trust', composite_figi: 'BBG000BDTBL9' };
    expect(await resolveLogo(d.logos, 'figi:BBG000BDTBL9')).toBe('kept');
    expect(s.db.prepare("SELECT branding_status, massive_icon_url FROM market_instruments WHERE massive_ticker = 'SPY'").get()).toEqual({ branding_status: 'verified', massive_icon_url: null });
    expect(s.db.prepare("SELECT status, sha256 FROM asset_logos WHERE id = ?").get(file.id)).toEqual({ status: 'verified', sha256: file.sha256 });
    expect(logoMapping(s.db, 'SPY:NYSE').state).toBe('verified');
    w.overviews.SPY = { ticker: 'SPY', name: 'SPDR S&P 500 ETF Trust', composite_figi: 'BBG000BDTBL9', branding: { icon_url: BRAND('U1BZ', 'icon.png') } };
    w.images[BRAND('U1BZ', 'icon.png')] = { status: 401, type: 'text/plain', body: 'no' };
    s.db.prepare("UPDATE market_instruments SET branding_status = 'unchecked' WHERE massive_ticker = 'SPY'").run();
    expect(await resolveLogo(d.logos, 'figi:BBG000BDTBL9')).toBe('kept');
    expect(logoMapping(s.db, 'SPY:NYSE ARCA').images[0].url).toBe('/api/logo/' + file.id);
  });

  it('takes crypto and forex branding from the Massive ticker, not from another provider', async () => {
    expect(await resolveLogo(d.logos, 'crypto:BTC')).toBe('found');
    await resolveLogo(d.logos, 'massive:crypto:X:BTCUSDT');
    const btc = logoMapping(s.db, 'BTC-USDT:CRYPTO');
    expect(btc.state).toBe('verified');
    expect(btc.images[0].attribution).toBe('Massive');
    expect(logoMapping(s.db, 'BTC-USD:CRYPTO').images[0].url).toBe(btc.images[0].url);
    expect(logoMapping(s.db, 'BTC:CRYPTO')).toMatchObject({ category: 'crypto', state: 'verified' });
    expect(s.db.prepare("SELECT canonical_id FROM market_assets WHERE id = 'crypto:BTC'").get()).toEqual({ canonical_id: null });
    expect(s.db.prepare("SELECT variant FROM asset_logos WHERE asset_id = 'crypto:BTC' AND status = 'verified'").get()).toEqual({ variant: 'logo' });
    expect(await resolveLogo(d.logos, 'crypto:UNI')).toBe('found');
    expect(logoMapping(s.db, 'UNI-USD:CRYPTO').images[0].attribution).toBe('Massive');
    expect(w.calls.some((c) => c.includes('coingecko') || c.includes('flagcdn'))).toBe(false);
  });

  it('keeps a forex logo on that pair and leaves an index without branding on the fallback', async () => {
    await runLogoBatch(d.logos, { limit: 50, background: true });
    const fx = logoMapping(s.db, 'EUR-USD:FX');
    expect(fx.category).toBe('fx');
    expect(fx.images).toHaveLength(1);
    expect(fx.images[0].attribution).toBe('Massive');
    expect(s.db.prepare("SELECT branding_status FROM market_assets WHERE id = 'cur:EUR'").get()).toEqual({ branding_status: 'unchecked' });
    expect(logoMapping(s.db, 'NSRGY:OTC').state).toBe('verified');
    expect(logoMapping(s.db, 'SPX:INDEX')).toMatchObject({ category: 'index', images: [], state: 'fallback' });
    expect(s.db.prepare("SELECT branding_status FROM market_assets WHERE id = 'index:I:SPX'").get()).toEqual({ branding_status: 'unavailable' });
    expect(logoMapping(s.db, 'UNKNOWN:XETR')).toMatchObject({ state: 'fallback', images: [] });
    expect(w.calls.some((c) => c.includes('coingecko') || c.includes('flagcdn'))).toBe(false);
  });

  it('serves only verified files with safe headers, and the API never fetches upstream', async () => {
    await resolveLogo(d.logos, 'figi:BBG000B9XRY4');
    await resolveLogo(d.logos, 'figi:BBG000MM2P62');
    const app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now });
    const ok = s.db.prepare("SELECT id FROM asset_logos WHERE status = 'verified'").get() as { id: number };
    const broken = s.db.prepare("SELECT id FROM asset_logos WHERE status = 'broken'").get() as { id: number };
    const callsBefore = w.calls.length;
    const res = await app.request('/api/logo/' + ok.id);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/svg+xml');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('cross-origin-resource-policy')).toBe('cross-origin');
    expect(res.headers.get('content-security-policy')).toContain('sandbox');
    expect((await app.request('/api/logo/' + broken.id)).status).toBe(404);
    expect((await app.request('/api/logo/abc')).status).toBe(404);
    expect(w.calls.length).toBe(callsBefore);
  });

  it('browses, searches, watches and refuses orders on non-tradable keys through the API', async () => {
    const app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now });
    const call = async (method: string, path: string, token?: string, body?: unknown) => {
      const r = await app.request(path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
      return { status: r.status, json: (await r.json()) as any };
    };
    const token = (await call('POST', '/api/auth/register', undefined, { username: 'universe', password: 'sicheres-passwort' })).json.token;
    const page = await call('GET', '/api/universe?class=equity&limit=3', token);
    expect(page.json.items).toHaveLength(3);
    expect(page.json.next).toBeTruthy();
    const page2 = await call('GET', '/api/universe?class=equity&limit=3&cursor=' + page.json.next, token);
    expect(page2.json.items.map((i: any) => i.key)).not.toContain(page.json.items[0].key);
    const search = await call('GET', '/api/market/search?q=berkshire', token);
    expect(search.json.results.map((r: any) => r.key)).toEqual(expect.arrayContaining(['BRK.A:NYSE', 'BRK.B:NYSE']));
    const counts = await call('GET', '/api/universe/counts', token);
    expect(counts.json.classes.crypto).toBe(5);
    expect((await call('PUT', '/api/watchlist/' + encodeURIComponent('ABRpD:NYSE'), token, {})).status).toBe(200);
    const wl = await call('GET', '/api/watchlist', token);
    expect(wl.json.items[0]).toMatchObject({ key: 'ABRpD:NYSE', name: 'Arbor Realty Trust Pref D' });
    const logos = await call('GET', '/api/logos?keys=' + encodeURIComponent('SPX:INDEX,EUR-USD:FX,AAPL:NASDAQ'), token);
    expect(Object.keys(logos.json.logos)).toEqual(['SPX:INDEX', 'EUR-USD:FX', 'AAPL:NASDAQ']);
    const idx = await call('POST', '/api/orders', token, { clientOrderId: uid(), key: 'SPX:INDEX', side: 'buy', type: 'market', notional: '100' });
    expect(idx.status).toBe(422);
    expect(idx.json.error.code).toBe('not_tradable');
    const fx = await call('POST', '/api/orders', token, { clientOrderId: uid(), key: 'EUR-USD:FX', side: 'buy', type: 'market', notional: '100' });
    expect(fx.json.error.code).toBe('not_tradable');
  });

  it('stores a LogoAPI mark for a ticker and a coin, and a miss stays a letter tile', async () => {
    const seen: string[] = [];
    const fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      seen.push(url);
      if (url.startsWith('https://logoapi.sh/search?')) {
        const q = new URL(url).searchParams.get('q') ?? '';
        const hit = /dogecoin/i.test(q) ? { domain: 'dogecoin.com', name: 'Dogecoin', score: 90 }
          : /obscure/i.test(q) ? { domain: 'litecoin-foundation.org', name: 'Litecoin', score: 99 } : null;
        return new Response(JSON.stringify({ results: hit ? [hit] : [] }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (url === 'https://logoapi.sh/ticker/AAPL.svg?fallback=404' || url === 'https://logoapi.sh/crypto/BTC.svg?fallback=404' || url === 'https://logoapi.sh/dogecoin.com.svg?fallback=404') {
        return new Response(SVG, { status: 200, headers: { 'content-type': 'image/svg+xml' } });
      }
      return new Response('missing', { status: 404, headers: { 'content-type': 'text/plain' } });
    }) as typeof fetch;
    const r = await runLogoApiBatch({ ...d.logos, fetch }, { limit: 40, background: true });
    expect(r.found).toBe(3);
    expect(seen).toContain('https://logoapi.sh/ticker/AAPL.svg?fallback=404');
    expect(seen).toContain('https://logoapi.sh/crypto/BTC.svg?fallback=404');
    expect(seen).toContain('https://logoapi.sh/dogecoin.com.svg?fallback=404');
    expect(seen.some((u) => u.includes('litecoin-foundation.org') || u.startsWith('https://dogecoin.com') || u.includes('coingecko') || u.includes('flagcdn'))).toBe(false);
    expect(seen.every((u) => u.startsWith('https://logoapi.sh/'))).toBe(true);
    expect(s.db.prepare("SELECT status, source_url FROM asset_logos WHERE source = 'logoapi' AND asset_id = 'crypto:DOGE'").get()).toMatchObject({ status: 'verified', source_url: 'https://logoapi.sh/dogecoin.com.svg?fallback=404' });
    expect(logoMapping(s.db, 'AAPL:NASDAQ').images[0]).toMatchObject({ source: 'logoapi' });
    expect(logoMapping(s.db, 'BTC:CRYPTO').images[0]).toMatchObject({ source: 'logoapi' });
    expect(s.db.prepare("SELECT status FROM asset_logos WHERE source = 'logoapi' AND asset_id = 'crypto:ZZZ'").get()).toEqual({ status: 'rejected' });
    const calls = seen.length;
    await runLogoApiBatch({ ...d.logos, fetch }, { limit: 40, background: true });
    expect(seen.length).toBe(calls);
  });
});
