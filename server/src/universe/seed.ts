import { existsSync } from 'node:fs';
import type { DB } from '../db';
import { tx } from '../db';

const TABLES = ['market_assets', 'market_instruments', 'asset_logos', 'market_sync_runs'] as const;

function columns(db: DB, schema: string, table: string) {
  const rows = db.prepare(`PRAGMA ${schema}.table_info(${table})`).all() as { name: string }[];
  return rows.map((r) => r.name);
}

// The live function starts from an empty file. Copy the saved browse list in once,
// and leave a database that already has instruments alone.
export function ensureBrowseSeed(db: DB, seedPath: string | undefined): boolean {
  if (!seedPath || !existsSync(seedPath)) return false;
  const have = db.prepare("SELECT 1 AS ok FROM market_instruments WHERE class = 'crypto' AND active = 1 LIMIT 1").get();
  if (have) return false;
  const esc = seedPath.replaceAll('\\', '/').replaceAll("'", "''");
  db.exec(`ATTACH DATABASE '${esc}' AS seed`);
  try {
    tx(db, () => {
      for (const table of TABLES) {
        const dest = columns(db, 'main', table);
        const src = new Set(columns(db, 'seed', table));
        const shared = dest.filter((name) => src.has(name));
        if (shared.length === 0) throw new Error('seed ' + table);
        const list = shared.map((name) => `"${name}"`).join(', ');
        db.exec(`INSERT INTO ${table} (${list}) SELECT ${list} FROM seed.${table}`);
      }
    });
    return true;
  } finally {
    try { db.exec('DETACH DATABASE seed'); } catch { /* a failed transaction already released it */ }
  }
}
