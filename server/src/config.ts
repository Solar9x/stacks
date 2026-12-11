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
    databasePath: str('DATABASE_PATH', './data/divito.db'),
    corsOrigins: str('CORS_ORIGINS', 'http://localhost:8081,http://localhost:19006')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    sessionDays: num('SESSION_DAYS', 30),
    supabase: { url: str('SUPABASE_URL'), serviceRoleKey: str('SUPABASE_SERVICE_ROLE_KEY') },
    google: { clientId: str('GOOGLE_CLIENT_ID'), clientSecret: str('GOOGLE_CLIENT_SECRET') },
    resend: { apiKey: str('RESEND_API_KEY'), from: str('RESEND_FROM', 'Divito <onboarding@resend.dev>') },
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
      massiveKey: str('MASSIVE_API_KEY'),
      twelveDataKey: str('TWELVE_DATA_API_KEY'),
      finnhubKey: str('FINNHUB_API_KEY'),
      // One quote list is two grouped-daily downloads, but the limiter sizes the list with cost(quote, 1).
      // The minute budget therefore has to cover a full screen of symbols. Twelve Data is the fallback.
      creditsPerMinute: str('MASSIVE_API_KEY') ? num('MASSIVE_CREDITS_PER_MINUTE', 40) : num('TWELVE_DATA_CREDITS_PER_MINUTE', 8),
      creditsPerDay: str('MASSIVE_API_KEY') ? num('MASSIVE_CREDITS_PER_DAY', 1000) : num('TWELVE_DATA_CREDITS_PER_DAY', 800),
      quoteTtlOpenSec: num('QUOTE_TTL_OPEN_SECONDS', 60),
      quoteTtlClosedSec: num('QUOTE_TTL_CLOSED_SECONDS', 15 * 60),
      historyTtlSec: num('HISTORY_TTL_SECONDS', 10 * 60),
      listMaxAgeSec: num('LIST_QUOTE_MAX_AGE_SECONDS', 5 * 60),
    },
    universe: {
      // Background reference requests share the account's per-minute cap with live quotes, so keep this low.
      requestsPerMinute: num('MASSIVE_SYNC_REQUESTS_PER_MINUTE', 3),
      syncIntervalHours: num('UNIVERSE_SYNC_INTERVAL_HOURS', 24),
      scheduled: bool('UNIVERSE_SYNC_SCHEDULED', true),
      // Also resolve logos for assets nobody has looked at yet (slow, one asset per minute or so).
      logoBackground: bool('LOGO_BACKGROUND', true),
    },
  };
}
