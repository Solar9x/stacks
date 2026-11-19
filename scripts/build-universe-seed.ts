import { rmSync } from 'node:fs';
import { openDb } from '../server/src/db';
import { BROWSE_LISTS } from '../server/src/universe/browse';
import { MARKETS } from '../server/src/universe/classify';

const sourcePath = 'server/data/e2e.db';
const destPath = 'api/universe-seed.db';
const list = (cls: string) => BROWSE_LISTS[cls].symbols.map((s) => `'${s.replaceAll("'", "''")}'`).join(',');

rmSync(destPath, { force: true });
const dest = openDb(destPath);
dest.exec(`ATTACH DATABASE '${sourcePath}' AS src`);

const ids = dest.prepare(`
  SELECT id FROM src.market_instruments
  WHERE active = 1 AND app_key IS NOT NULL AND (
    (class = 'crypto' AND upper(base_currency) IN (${list('crypto')}) AND quote_currency = 'USD')
    OR (class = 'equity' AND massive_ticker IN (${list('equity')}))
    OR (class = 'fund' AND massive_ticker IN (${list('fund')}))
    OR (class = 'index' AND replace(massive_ticker, 'I:', '') IN (${list('index')}))
    OR (class = 'fx' AND replace(massive_ticker, 'C:', '') IN (${list('fx')}))
    OR (class != 'crypto' AND asset_id IN (SELECT asset_id FROM src.asset_logos WHERE status = 'verified' AND source IN ('logoapi', 'massive')))
  )
`).all() as { id: string }[];

dest.exec('CREATE TEMP TABLE seed_ids (id TEXT PRIMARY KEY)');
const ins = dest.prepare('INSERT OR IGNORE INTO seed_ids (id) VALUES (?)');
for (const row of ids) ins.run(row.id);

dest.exec(`
  INSERT INTO market_assets
  SELECT * FROM src.market_assets WHERE id IN (
    SELECT asset_id FROM src.market_instruments WHERE id IN (SELECT id FROM seed_ids)
    UNION SELECT quote_asset_id FROM src.market_instruments WHERE id IN (SELECT id FROM seed_ids) AND quote_asset_id IS NOT NULL
    UNION SELECT 'brand:' || id FROM seed_ids
    UNION SELECT 'crypto:' || upper(base_currency) FROM src.market_instruments WHERE id IN (SELECT id FROM seed_ids) AND class = 'crypto' AND base_currency IS NOT NULL
  )
`);
dest.exec(`INSERT INTO market_instruments SELECT * FROM src.market_instruments WHERE id IN (SELECT id FROM seed_ids)`);
dest.exec(`
  INSERT INTO asset_logos
  SELECT * FROM src.asset_logos
  WHERE status = 'verified' AND source IN ('logoapi', 'massive') AND bytes IS NOT NULL
    AND asset_id IN (SELECT id FROM market_assets)
`);

const now = Date.now();
const run = dest.prepare(`INSERT INTO market_sync_runs (market, status, started_at, finished_at, pages, received, inserted, updated, reactivated, delisted) VALUES (?, 'complete', ?, ?, 0, 0, 0, 0, 0, 0)`);
for (const market of MARKETS) run.run(market, now, now);

dest.exec('DETACH DATABASE src');
dest.exec('VACUUM');
const counts = {
  instruments: dest.prepare('SELECT class, COUNT(*) n FROM market_instruments GROUP BY class').all(),
  logos: dest.prepare("SELECT COUNT(*) n, SUM(length(bytes)) bytes FROM asset_logos").get(),
  missingCrypto: BROWSE_LISTS.crypto.symbols.filter((s) => !dest.prepare("SELECT 1 FROM market_instruments WHERE class = 'crypto' AND upper(base_currency) = ? AND quote_currency = 'USD'").get(s)),
};
dest.close();
console.log(JSON.stringify(counts));
