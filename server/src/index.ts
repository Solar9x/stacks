import { serve } from '@hono/node-server';
import { createApp } from './app';
import { loadConfig } from './config';
import { openDb } from './db';
import { FinnhubProvider } from './market/finnhub';
import { MarketService } from './market/service';
import { TwelveDataProvider } from './market/twelvedata';
import { processPendingOrders } from './trading/engine';

const cfg = loadConfig();
const db = openDb(cfg.databasePath);
const market = new MarketService(
  cfg.market.twelveDataKey ? new TwelveDataProvider(cfg.market.twelveDataKey) : null,
  cfg.market.finnhubKey ? new FinnhubProvider(cfg.market.finnhubKey) : null,
  cfg.market,
);
const app = createApp({ db, market, cfg });

if (!market.configured) console.warn('[stacks] TWELVE_DATA_API_KEY is not set: market data and trading are disabled until it is configured.');
if (!cfg.market.finnhubKey) console.warn('[stacks] FINNHUB_API_KEY is not set: company profiles, market cap and news are unavailable.');

// Background matching of queued market and limit orders.
const timer = setInterval(() => {
  processPendingOrders({ db, market, cfg: cfg.trading, now: Date.now }).catch((e) => console.error('[stacks] order matcher', e));
}, cfg.trading.matcherIntervalSec * 1000);

const server = serve({ fetch: app.fetch, port: cfg.port }, (i) => console.log(`[stacks] API listening on http://localhost:${i.port}`));
const stop = () => {
  clearInterval(timer);
  server.close();
  db.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
