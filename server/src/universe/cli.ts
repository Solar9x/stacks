// Manual universe sync: `npm run sync:universe [-- stocks fx]`, `npm run sync:status`, `npm run sync:logos [-- 20]`.
import { loadConfig } from '../config';
import { openDb } from '../db';
import { universeStatus } from './browse';
import { MARKETS } from './classify';
import { UniverseRunner } from './runner';

const cfg = loadConfig();
const db = openDb(cfg.databasePath);
const [cmd = 'status', ...args] = process.argv.slice(2);

async function main() {
  if (cmd === 'status') {
    console.log(JSON.stringify(universeStatus(db), null, 2));
    return;
  }
  if (!cfg.market.massiveKey) throw new Error('MASSIVE_API_KEY fehlt.');
  const runner = new UniverseRunner({
    db, apiKey: cfg.market.massiveKey, requestsPerMinute: cfg.universe.requestsPerMinute, syncIntervalHours: cfg.universe.syncIntervalHours,
    logoBackground: cfg.universe.logoBackground, log: (m) => console.log(m),
  });
  if (cmd === 'sync') {
    const markets = args.length ? args.filter((a) => (MARKETS as readonly string[]).includes(a)) : MARKETS;
    const r = await runner.syncNow(markets);
    console.log(JSON.stringify(r, null, 2));
    process.exitCode = r.every((s) => s.status === 'complete') ? 0 : 2;
  } else if (cmd === 'logos') {
    runner.refreshPriorities();
    const n = Number(args[0] ?? 10) || 10;
    console.log(JSON.stringify(await runner.logoTick(n, false), null, 2));
  } else {
    throw new Error('Unbekannter Befehl: ' + cmd);
  }
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => db.close());
