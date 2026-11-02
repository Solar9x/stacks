// Server configuration. Every value comes from environment variables (see ../.env.example).
const str = (k: string, d = '') => (process.env[k] ?? d).trim();
const num = (k: string, d: number) => {
  const v = Number(process.env[k]);
  return Number.isFinite(v) && process.env[k] !== '' && process.env[k] !== undefined ? v : d;
};
const bool = (k: string, d: boolean) => {
  const v = process.env[k];
  if (v === undefined || v === '') return d;
  return ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());
};

export type Config = ReturnType<typeof loadConfig>;

export function loadConfig() {
  const env = str('NODE_ENV', 'development');
  return {
    env,
    port: num('PORT', 8787),
    databasePath: str('DATABASE_PATH', './data/stacks.db'),
    corsOrigins: str('CORS_ORIGINS', 'http://localhost:8081,http://localhost:19006')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    sessionDays: num('SESSION_DAYS', 30),
    devTools: bool('ENABLE_DEV_TOOLS', env !== 'production'),
    trading: {
      startingCash: str('STARTING_CASH_EUR', '10000.00'),
      feePerTrade: str('TRADE_FEE_EUR', '1.00'),
      minOrderValue: str('MIN_ORDER_VALUE_EUR', '1.00'),
      // Market orders are only executed against quotes younger than this (while the market is open).
      maxQuoteAgeSec: num('MAX_QUOTE_AGE_SECONDS', 20 * 60),
      // Extra cash reserved for queued market orders, to absorb price moves until execution.
      marketOrderReserveBuffer: str('MARKET_ORDER_RESERVE_BUFFER', '0.10'),
      orderExpiryDays: num('ORDER_EXPIRY_DAYS', 30),
      matcherIntervalSec: num('ORDER_MATCHER_INTERVAL_SECONDS', 60),
    },
    market: {
      twelveDataKey: str('TWELVE_DATA_API_KEY'),
      finnhubKey: str('FINNHUB_API_KEY'),
      // Twelve Data Basic (free) plan: 8 API credits per minute, 800 per day. One quote symbol = 1 credit.
      creditsPerMinute: num('TWELVE_DATA_CREDITS_PER_MINUTE', 8),
      creditsPerDay: num('TWELVE_DATA_CREDITS_PER_DAY', 800),
      quoteTtlOpenSec: num('QUOTE_TTL_OPEN_SECONDS', 60),
      quoteTtlClosedSec: num('QUOTE_TTL_CLOSED_SECONDS', 15 * 60),
      historyTtlSec: num('HISTORY_TTL_SECONDS', 10 * 60),
    },
  };
}
