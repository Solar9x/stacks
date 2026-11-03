import { serve } from '@hono/node-server';
import { createApp } from './app';
import { loadConfig } from './config';
import { openDb } from './db';
import { FinnhubProvider } from './market/finnhub';
import { MarketService } from './market/service';
import { MassiveProvider } from './market/massive';
import { TwelveDataProvider } from './market/twelvedata';
import { processPendingOrders } from './trading/engine';
import { UniverseRunner } from './universe/runner';

const cfg = loadConfig();
const db = openDb(cfg.databasePath);
const quotes = cfg.market.massiveKey
  ? new MassiveProvider(cfg.market.massiveKey)
  : cfg.market.twelveDataKey
    ? new TwelveDataProvider(cfg.market.twelveDataKey)
    : null;
const market = new MarketService(
  quotes,
  cfg.market.finnhubKey ? new FinnhubProvider(cfg.market.finnhubKey) : null,
  cfg.market,
);
const universe = cfg.market.massiveKey
  ? new UniverseRunner({
      db, apiKey: cfg.market.massiveKey, requestsPerMinute: cfg.universe.requestsPerMinute, syncIntervalHours: cfg.universe.syncIntervalHours,
      logoBackground: cfg.universe.logoBackground, log: (m) => console.log('[stacks] ' + m),
    })
  : null;
const app = createApp({ db, market, cfg, universe });
if (universe && cfg.universe.scheduled) universe.start();
else if (!universe) console.warn('[stacks] MASSIVE_API_KEY is not set: the asset universe is not synchronized.');

if (!market.configured) console.warn('[stacks] MASSIVE_API_KEY or TWELVE_DATA_API_KEY is not set: market data and trading are disabled until one is configured.');
else if (cfg.market.massiveKey) console.log('[stacks] market data: Massive');
if (!cfg.market.finnhubKey) console.warn('[stacks] FINNHUB_API_KEY is not set: company profiles, market cap and news are unavailable.');

// Background matching of queued market and limit orders.
const timer = setInterval(() => {
  processPendingOrders({ db, market, cfg: cfg.trading, now: Date.now }).catch((e) => console.error('[stacks] order matcher', e));
}, cfg.trading.matcherIntervalSec * 1000);

const server = serve({ fetch: app.fetch, port: cfg.port }, (i) => console.log(`[stacks] API listening on http://localhost:${i.port}`));
const stop = () => {
  clearInterval(timer);
  universe?.stop();
  server.close();
  db.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
