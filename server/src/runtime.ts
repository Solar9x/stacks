import { supabaseAccounts } from './accounts/supabase';
import { createApp } from './app';
import { loadConfig } from './config';
import { openDb } from './db';
import { BinanceProvider } from './market/binance';
import { FinnhubProvider } from './market/finnhub';
import { MarketService } from './market/service';
import { MassiveProvider } from './market/massive';
import { SplitQuotes } from './market/split';
import { TwelveDataProvider } from './market/twelvedata';
import { processPendingOrders } from './trading/engine';
import { UniverseRunner } from './universe/runner';

export function createRuntime(options?: { background?: boolean }) {
  const background = options?.background !== false;
  const cfg = loadConfig();
  const db = openDb(cfg.databasePath, { readOnly: process.env.DATABASE_READONLY === '1' });
  const base = cfg.market.massiveKey
    ? new MassiveProvider(cfg.market.massiveKey)
    : cfg.market.twelveDataKey
      ? new TwelveDataProvider(cfg.market.twelveDataKey)
      : null;
  const finnhub = cfg.market.finnhubKey ? new FinnhubProvider(cfg.market.finnhubKey) : null;
  const binance = new BinanceProvider();
  const quotes = base ? new SplitQuotes(base, finnhub, binance) : null;
  const market = new MarketService(quotes, finnhub, cfg.market);
  const universe = cfg.market.massiveKey
    ? new UniverseRunner({
        db, apiKey: cfg.market.massiveKey, requestsPerMinute: cfg.universe.requestsPerMinute, syncIntervalHours: cfg.universe.syncIntervalHours,
        logoBackground: cfg.universe.logoBackground, log: (m) => console.log('[stacks] ' + m),
      })
    : null;
  const accounts = supabaseAccounts(cfg.supabase.url, cfg.supabase.serviceRoleKey);
  if ((cfg.supabase.url || cfg.supabase.serviceRoleKey) && !accounts) console.warn('[stacks] Supabase-Konten sind unvollständig oder die Adresse ist nicht https://….supabase.co. Konten bleiben in der lokalen Datenbank.');
  else if (accounts) console.log('[stacks] accounts: Supabase');
  const app = createApp({ db, market, cfg, universe, accounts });
  if (!market.configured) console.warn('[stacks] MASSIVE_API_KEY or TWELVE_DATA_API_KEY is not set: market data and trading are disabled until one is configured.');
  else if (cfg.market.massiveKey) console.log('[stacks] market data: Massive' + (finnhub ? ', US stock prices: Finnhub' : '') + ', crypto: Binance');
  if (!finnhub) console.warn('[stacks] FINNHUB_API_KEY is not set: US stock prices, company profiles, market cap and news are unavailable.');

  let timer: ReturnType<typeof setInterval> | undefined;
  if (background) {
    if (universe && cfg.universe.scheduled) universe.start();
    else if (!universe) console.warn('[stacks] MASSIVE_API_KEY is not set: the asset universe is not synchronized.');
    timer = setInterval(() => {
      processPendingOrders({ db, market, cfg: cfg.trading, now: Date.now }).catch((e) => console.error('[stacks] order matcher', e));
    }, cfg.trading.matcherIntervalSec * 1000);
  }

  return {
    app,
    cfg,
    db,
    universe,
    stop() {
      if (timer) clearInterval(timer);
      universe?.stop();
      db.close();
    },
  };
}
