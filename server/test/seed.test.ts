import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { openDb, tx } from '../src/db';
import { browseUniverse } from '../src/universe/browse';
import { logoFile, logoMapping } from '../src/universe/logos';
import { ensureBrowseSeed } from '../src/universe/seed';

const dirs: string[] = [];
afterEach(() => { for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true }); });

function tinySeed() {
  const dir = mkdtempSync(join(tmpdir(), 'divito-seed-'));
  dirs.push(dir);
  const path = join(dir, 'seed.db');
  const db = openDb(path);
  const now = 1;
  tx(db, () => {
    db.prepare(`INSERT INTO market_assets (id, kind, name, symbol, branding_status, logo_priority, created_at, updated_at) VALUES ('crypto:BTC', 'crypto', 'Bitcoin', 'BTC', 'verified', 1, ?, ?)`).run(now, now);
    db.prepare(`INSERT INTO market_instruments (id, market, massive_ticker, asset_id, app_key, name, name_lc, ticker_lc, class, currency, base_currency, quote_currency, active, first_seen_at, last_seen_at, last_synced_at)
      VALUES ('ins-btc', 'crypto', 'X:BTCUSD', 'crypto:BTC', 'BTC-USD:CRYPTO', 'Bitcoin - United States dollar', 'bitcoin - united states dollar', 'x:btcusd', 'crypto', 'USD', 'BTC', 'USD', 1, ?, ?, ?)`).run(now, now, now);
    db.prepare(`INSERT INTO asset_logos (asset_id, variant, logo_type, source, source_url, origin_ref, status, mime, bytes, sha256, created_at)
      VALUES ('crypto:BTC', 'icon', 'icon', 'logoapi', 'https://logoapi.sh/crypto/BTC.svg', 'BTC', 'verified', 'image/svg+xml', ?, 'abc', ?)`).run(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), now);
    db.prepare(`INSERT INTO market_sync_runs (market, status, started_at, finished_at) VALUES ('crypto', 'complete', ?, ?)`).run(now, now);
  });
  db.close();
  return path;
}

describe('browse seed', () => {
  it('copies the saved list into an empty database and does not copy it twice', () => {
    const db = openDb(':memory:');
    const path = tinySeed();
    expect(ensureBrowseSeed(db, path)).toBe(true);
    expect(ensureBrowseSeed(db, path)).toBe(false);
    expect(browseUniverse(db, { cls: 'crypto', limit: 10 }).items.map((i) => i.key)).toEqual(['BTC-USD:CRYPTO']);
    const logo = logoMapping(db, 'BTC-USD:CRYPTO');
    expect(logo.state).toBe('verified');
    expect(logoFile(db, Number(logo.images[0].url.split('/').pop()))?.mime).toBe('image/svg+xml');
    expect(ensureBrowseSeed(db, undefined)).toBe(false);
    db.close();
  });
});
