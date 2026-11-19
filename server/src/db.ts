import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type DB = DatabaseSync;

// Money and share quantities are stored as TEXT decimal strings and only ever handled with decimal.js.
// Each migration runs exactly once, in order. Never edit a migration that has shipped; append a new one.
const MIGRATIONS: string[] = [
  `
  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX sessions_user ON sessions(user_id);

  CREATE TABLE accounts (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    currency TEXT NOT NULL,
    starting_cash TEXT NOT NULL,
    cash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ts INTEGER NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('initial', 'buy', 'sell', 'fee')),
    amount TEXT NOT NULL,
    balance_after TEXT NOT NULL,
    order_id TEXT,
    memo TEXT
  );
  CREATE INDEX ledger_user ON ledger(user_id, id);

  CREATE TABLE orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_order_id TEXT NOT NULL,
    symbol TEXT NOT NULL,
    name TEXT,
    exchange TEXT,
    instrument_type TEXT,
    currency TEXT NOT NULL,
    side TEXT NOT NULL CHECK (side IN ('buy', 'sell')),
    type TEXT NOT NULL CHECK (type IN ('market', 'limit')),
    quantity TEXT,
    notional TEXT,
    limit_price TEXT,
    status TEXT NOT NULL CHECK (status IN ('pending', 'filled', 'cancelled', 'rejected', 'expired')),
    reserved_cash TEXT NOT NULL DEFAULT '0',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    expires_at INTEGER,
    filled_at INTEGER,
    filled_quantity TEXT,
    fill_price TEXT,
    fx_rate TEXT,
    gross_amount TEXT,
    fee TEXT,
    realized_pnl TEXT,
    quote_ts INTEGER,
    reject_reason TEXT,
    UNIQUE (user_id, client_order_id)
  );
  CREATE INDEX orders_user ON orders(user_id, created_at);
  CREATE INDEX orders_pending ON orders(status) WHERE status = 'pending';

  CREATE TABLE positions (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    symbol TEXT NOT NULL,
    name TEXT,
    exchange TEXT,
    instrument_type TEXT,
    currency TEXT NOT NULL,
    quantity TEXT NOT NULL,
    cost_basis TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, symbol)
  );

  CREATE TABLE watchlist (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    symbol TEXT NOT NULL,
    name TEXT,
    exchange TEXT,
    added_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, symbol)
  );

  CREATE TABLE portfolio_snapshots (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day INTEGER NOT NULL,
    total TEXT NOT NULL,
    cash TEXT NOT NULL,
    PRIMARY KEY (user_id, day)
  );

  CREATE TABLE profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE lesson_completions (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL,
    completed_at INTEGER NOT NULL,
    mistakes INTEGER NOT NULL,
    PRIMARY KEY (user_id, lesson_id)
  );
  CREATE TABLE reward_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ts INTEGER NOT NULL,
    day INTEGER NOT NULL,
    source TEXT NOT NULL,
    ref TEXT,
    xp INTEGER NOT NULL,
    coins INTEGER NOT NULL
  );
  CREATE INDEX reward_events_user ON reward_events(user_id, ts);
  CREATE TABLE sim_games (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data TEXT,
    updated_at INTEGER NOT NULL
  );
  `,
  `
  CREATE TABLE knowledge_assets (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('stock', 'etf', 'crypto')),
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE knowledge_sources (
    id TEXT PRIMARY KEY,
    asset_id TEXT NOT NULL REFERENCES knowledge_assets(id),
    url TEXT NOT NULL,
    source_type TEXT NOT NULL,
    title TEXT NOT NULL,
    publisher TEXT NOT NULL,
    published_on TEXT,
    retrieved_at INTEGER NOT NULL,
    retrieval_status TEXT NOT NULL CHECK (retrieval_status IN ('retrieved', 'unavailable', 'rejected')),
    created_at INTEGER NOT NULL
  );
  CREATE INDEX knowledge_sources_asset ON knowledge_sources(asset_id);
  CREATE TABLE knowledge_documents (
    source_id TEXT PRIMARY KEY REFERENCES knowledge_sources(id),
    body TEXT NOT NULL
  );
  CREATE TABLE knowledge_facts (
    id TEXT PRIMARY KEY,
    asset_id TEXT NOT NULL REFERENCES knowledge_assets(id),
    field TEXT NOT NULL,
    slot TEXT NOT NULL DEFAULT '',
    value_text TEXT,
    value_numeric TEXT,
    currency TEXT,
    unit TEXT,
    period TEXT NOT NULL DEFAULT '',
    source_id TEXT NOT NULL REFERENCES knowledge_sources(id),
    evidence TEXT NOT NULL,
    evidence_location TEXT,
    status TEXT NOT NULL CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'VERIFIED', 'EXPIRED', 'REJECTED')),
    retrieved_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    CHECK ((value_text IS NULL) != (value_numeric IS NULL))
  );
  CREATE INDEX knowledge_facts_asset ON knowledge_facts(asset_id, field);
  CREATE TABLE knowledge_conflicts (
    id TEXT PRIMARY KEY,
    asset_id TEXT NOT NULL REFERENCES knowledge_assets(id),
    field TEXT NOT NULL,
    left_fact_id TEXT NOT NULL REFERENCES knowledge_facts(id),
    right_fact_id TEXT NOT NULL REFERENCES knowledge_facts(id),
    resolution TEXT NOT NULL CHECK (resolution IN ('unresolved', 'preferred')),
    policy TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE knowledge_calculations (
    id TEXT PRIMARY KEY,
    asset_id TEXT NOT NULL REFERENCES knowledge_assets(id),
    method TEXT NOT NULL,
    result TEXT NOT NULL,
    currency TEXT,
    unit TEXT,
    period TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'VERIFIED', 'EXPIRED', 'REJECTED')),
    calculated_at INTEGER NOT NULL
  );
  CREATE TABLE knowledge_calculation_inputs (
    calculation_id TEXT NOT NULL REFERENCES knowledge_calculations(id),
    fact_id TEXT NOT NULL REFERENCES knowledge_facts(id),
    role TEXT NOT NULL,
    PRIMARY KEY (calculation_id, role)
  );
  CREATE TABLE knowledge_publications (
    id TEXT PRIMARY KEY,
    asset_id TEXT NOT NULL REFERENCES knowledge_assets(id),
    status TEXT NOT NULL CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'VERIFIED', 'EXPIRED', 'REJECTED')),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX knowledge_publications_asset ON knowledge_publications(asset_id, status);
  CREATE TABLE knowledge_statements (
    id TEXT PRIMARY KEY,
    publication_id TEXT NOT NULL REFERENCES knowledge_publications(id),
    ordinal INTEGER NOT NULL,
    template TEXT NOT NULL,
    text TEXT NOT NULL,
    period TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE knowledge_statement_facts (
    statement_id TEXT NOT NULL REFERENCES knowledge_statements(id),
    fact_id TEXT NOT NULL REFERENCES knowledge_facts(id),
    PRIMARY KEY (statement_id, fact_id)
  );
  CREATE TABLE knowledge_statement_calculations (
    statement_id TEXT NOT NULL REFERENCES knowledge_statements(id),
    calculation_id TEXT NOT NULL REFERENCES knowledge_calculations(id),
    PRIMARY KEY (statement_id, calculation_id)
  );
  CREATE TABLE knowledge_validations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    publication_id TEXT NOT NULL REFERENCES knowledge_publications(id),
    check_name TEXT NOT NULL,
    passed INTEGER NOT NULL CHECK (passed IN (0, 1)),
    detail TEXT NOT NULL,
    checked_at INTEGER NOT NULL
  );
  CREATE TABLE knowledge_reviews (
    id TEXT PRIMARY KEY,
    publication_id TEXT NOT NULL REFERENCES knowledge_publications(id),
    reviewer TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected')),
    created_at INTEGER NOT NULL
  );
  CREATE TABLE knowledge_gaps (
    asset_id TEXT NOT NULL REFERENCES knowledge_assets(id),
    field TEXT NOT NULL,
    reason TEXT NOT NULL,
    recorded_at INTEGER NOT NULL,
    PRIMARY KEY (asset_id, field)
  );
  CREATE TABLE knowledge_failures (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id TEXT,
    stage TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  `,
  // 2: market universe synchronised from Massive reference data, plus verified logos.
  // An asset is the underlying thing (a company share class, a coin, a currency, an index).
  // An instrument is one Massive ticker that trades or quotes it (BTC/USD and BTC/USDT share one asset).
  `
  CREATE TABLE market_assets (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    name TEXT NOT NULL,
    symbol TEXT,
    composite_figi TEXT,
    share_class_figi TEXT,
    cik TEXT,
    canonical_id TEXT,
    network TEXT,
    contract_address TEXT,
    homepage TEXT,
    description TEXT,
    branding_status TEXT NOT NULL DEFAULT 'unchecked',
    branding_checked_at INTEGER,
    logo_priority INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX market_assets_branding ON market_assets(kind, branding_status, logo_priority DESC, id);
  CREATE TABLE market_instruments (
    id TEXT PRIMARY KEY,
    market TEXT NOT NULL,
    massive_ticker TEXT NOT NULL,
    asset_id TEXT NOT NULL REFERENCES market_assets(id),
    quote_asset_id TEXT REFERENCES market_assets(id),
    app_key TEXT UNIQUE,
    name TEXT NOT NULL,
    name_lc TEXT NOT NULL,
    ticker_lc TEXT NOT NULL,
    type TEXT,
    class TEXT NOT NULL,
    exchange TEXT,
    locale TEXT,
    currency TEXT,
    base_currency TEXT,
    quote_currency TEXT,
    composite_figi TEXT,
    share_class_figi TEXT,
    cik TEXT,
    source_feed TEXT,
    active INTEGER NOT NULL,
    provider_updated_at TEXT,
    first_seen_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    last_synced_at INTEGER NOT NULL,
    delisted_at INTEGER,
    UNIQUE (market, massive_ticker)
  );
  CREATE INDEX market_instruments_browse ON market_instruments(class, active, name_lc, id);
  CREATE INDEX market_instruments_ticker ON market_instruments(ticker_lc);
  CREATE INDEX market_instruments_asset ON market_instruments(asset_id);
  CREATE INDEX market_instruments_seen ON market_instruments(market, active, last_seen_at);
  CREATE TABLE market_instrument_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    instrument_id TEXT NOT NULL REFERENCES market_instruments(id),
    run_id INTEGER,
    field TEXT NOT NULL,
    old_value TEXT,
    new_value TEXT,
    changed_at INTEGER NOT NULL
  );
  CREATE INDEX market_instrument_history_instrument ON market_instrument_history(instrument_id, changed_at);
  CREATE TABLE market_types (
    asset_class TEXT NOT NULL,
    code TEXT NOT NULL,
    locale TEXT,
    description TEXT,
    class TEXT NOT NULL,
    known INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (asset_class, code)
  );
  CREATE TABLE market_sync_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    market TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('running', 'complete', 'failed', 'forbidden')),
    started_at INTEGER NOT NULL,
    finished_at INTEGER,
    pages INTEGER NOT NULL DEFAULT 0,
    received INTEGER NOT NULL DEFAULT 0,
    inserted INTEGER NOT NULL DEFAULT 0,
    updated INTEGER NOT NULL DEFAULT 0,
    reactivated INTEGER NOT NULL DEFAULT 0,
    delisted INTEGER NOT NULL DEFAULT 0,
    next_url TEXT,
    error TEXT
  );
  CREATE INDEX market_sync_runs_market ON market_sync_runs(market, started_at);
  CREATE TABLE market_sync_errors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id INTEGER,
    scope TEXT NOT NULL,
    url TEXT,
    http_status INTEGER,
    attempt INTEGER NOT NULL,
    message TEXT NOT NULL,
    at INTEGER NOT NULL
  );
  CREATE TABLE market_permissions (
    scope TEXT PRIMARY KEY,
    status TEXT NOT NULL,
    message TEXT,
    checked_at INTEGER NOT NULL
  );
  CREATE TABLE asset_logos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id TEXT NOT NULL REFERENCES market_assets(id),
    variant TEXT NOT NULL,
    logo_type TEXT NOT NULL,
    source TEXT NOT NULL,
    source_url TEXT NOT NULL,
    origin_ref TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'verified', 'pending_review', 'rejected', 'broken')),
    status_reason TEXT,
    mime TEXT,
    width INTEGER,
    height INTEGER,
    bytes BLOB,
    sha256 TEXT,
    attribution TEXT,
    verified_at INTEGER,
    last_valid_at INTEGER,
    checked_at INTEGER,
    created_at INTEGER NOT NULL,
    UNIQUE (asset_id, variant, source)
  );
  CREATE INDEX asset_logos_asset ON asset_logos(asset_id, status);
  CREATE TABLE asset_logo_checks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    logo_id INTEGER NOT NULL REFERENCES asset_logos(id),
    at INTEGER NOT NULL,
    http_status INTEGER,
    mime TEXT,
    ok INTEGER NOT NULL,
    detail TEXT NOT NULL
  );
  `,
  // 3: logo queue looks up instruments by the quoted currency as well as the underlying asset.
  `CREATE INDEX IF NOT EXISTS market_instruments_quote_asset ON market_instruments(quote_asset_id, active);`,
  // 4: Massive ticker-overview branding, stored per asset and per ticker. Image bytes stay in asset_logos.
  `
  ALTER TABLE market_assets ADD COLUMN massive_logo_url TEXT;
  ALTER TABLE market_assets ADD COLUMN massive_icon_url TEXT;
  ALTER TABLE market_assets ADD COLUMN branding_synced_at INTEGER;
  ALTER TABLE market_instruments ADD COLUMN massive_logo_url TEXT;
  ALTER TABLE market_instruments ADD COLUMN massive_icon_url TEXT;
  ALTER TABLE market_instruments ADD COLUMN branding_status TEXT NOT NULL DEFAULT 'unchecked';
  ALTER TABLE market_instruments ADD COLUMN branding_synced_at INTEGER;
  ALTER TABLE market_instruments ADD COLUMN branding_checked_at INTEGER;
  `,
  // 5: Google sign-in. Password accounts leave this empty.
  `
  ALTER TABLE users ADD COLUMN google_sub TEXT;
  CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL;
  `,
  // 6: Email account creation. The address is written when the confirmation link is opened.
  `
  ALTER TABLE users ADD COLUMN email TEXT;
  CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users(email) WHERE email IS NOT NULL;
  `,
  // 7: Supabase Auth user id, so a Google sign-in finds the same account again.
  `
  ALTER TABLE users ADD COLUMN auth_user_id TEXT;
  CREATE UNIQUE INDEX IF NOT EXISTS users_auth_user_id ON users(auth_user_id) WHERE auth_user_id IS NOT NULL;
  `,
  // 8: Optional chart levels on an open position. They never create or fill an order.
  `
  ALTER TABLE positions ADD COLUMN take_profit TEXT;
  ALTER TABLE positions ADD COLUMN stop_loss TEXT;
  `,
];

export function openDb(path: string, options?: { readOnly?: boolean }): DB {
  if (options?.readOnly) {
    const db = new DatabaseSync(path, { readOnly: true });
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec('PRAGMA query_only = ON;');
    return db;
  }
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON;');
  if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  migrate(db);
  return db;
}

function migrate(db: DB) {
  db.exec('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)');
  const row = db.prepare('SELECT version FROM schema_version').get() as { version: number } | undefined;
  let v = row?.version ?? 0;
  if (!row) db.prepare('INSERT INTO schema_version (version) VALUES (0)').run();
  while (v < MIGRATIONS.length) {
    tx(db, () => {
      db.exec(MIGRATIONS[v]);
      db.prepare('UPDATE schema_version SET version = ?').run(v + 1);
    });
    v++;
  }
}

// Runs fn inside a write transaction. BEGIN IMMEDIATE takes the write lock up front, so two concurrent
// orders for the same user can never both read the same balance.
export function tx<T>(db: DB, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
