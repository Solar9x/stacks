import { randomUUID } from 'node:crypto';
import type { Config } from '../config';
import { tx, type DB } from '../db';
import { D, ZERO, cash, parseDec, qtyDown, s2, sp, sq, type Dec } from '../money';
import type { MarketService, QuoteOk } from '../market/service';
import { applyBuy, applySell, SettlementError } from './math';

// Simulation rules (also shown to users in the app):
// 1. Prices always come from the server's market data, never from the client.
// 2. Market orders execute immediately at the latest quote if the venue is open and the quote is at most
//    MAX_QUOTE_AGE_SECONDS old. While the venue is closed they are queued and execute at the first quote
//    after the opening (cash is reserved with a safety buffer).
// 3. Limit orders execute as soon as a quote reaches the limit (buy: price <= limit, sell: price >= limit),
//    at that quote's price. Unfilled orders expire after ORDER_EXPIRY_DAYS.
// 4. Every order costs TRADE_FEE_EUR. Foreign prices are converted at the live EUR exchange rate.
// 5. No leverage, no short selling: cash and shares can never become negative.

export type TradingDeps = { db: DB; market: MarketService; cfg: Config['trading']; now: () => number };
export type Side = 'buy' | 'sell';
export type OrderType = 'market' | 'limit';
export type PlaceOrder = { clientOrderId: string; key: string; side: Side; type: OrderType; quantity?: string; notional?: string; limitPrice?: string };

export class OrderError extends Error {
  constructor(public status: 409 | 422 | 503, public code: string, message: string) {
    super(message);
  }
}

export type OrderRow = {
  id: string; user_id: string; client_order_id: string; symbol: string; name: string | null; exchange: string | null; instrument_type: string | null; currency: string;
  side: Side; type: OrderType; quantity: string | null; notional: string | null; limit_price: string | null;
  status: 'pending' | 'filled' | 'cancelled' | 'rejected' | 'expired'; reserved_cash: string; created_at: number; updated_at: number;
  expires_at: number | null; filled_at: number | null; filled_quantity: string | null; fill_price: string | null; fx_rate: string | null;
  gross_amount: string | null; fee: string | null; realized_pnl: string | null; quote_ts: number | null; reject_reason: string | null;
};
type PosRow = { symbol: string; name: string | null; exchange: string | null; instrument_type: string | null; currency: string; quantity: string; cost_basis: string };

export function orderView(o: OrderRow) {
  const total = o.gross_amount && o.fee ? (o.side === 'buy' ? new D(o.gross_amount).add(o.fee) : new D(o.gross_amount).sub(o.fee)) : null;
  return {
    id: o.id, clientOrderId: o.client_order_id, key: o.symbol, name: o.name, exchange: o.exchange, instrumentType: o.instrument_type, currency: o.currency,
    side: o.side, type: o.type, quantity: o.quantity, notional: o.notional, limitPrice: o.limit_price, status: o.status,
    reservedCash: o.reserved_cash, createdAt: o.created_at, expiresAt: o.expires_at, filledAt: o.filled_at,
    filledQuantity: o.filled_quantity, fillPrice: o.fill_price, fxRate: o.fx_rate, grossAmount: o.gross_amount, fee: o.fee,
    total: total ? s2(total) : null, realizedPnl: o.realized_pnl, quoteTime: o.quote_ts, rejectReason: o.reject_reason,
  };
}

// ---------- account ----------
export function openAccount(db: DB, userId: string, startingCash: string, now: number) {
  const start = s2(new D(startingCash));
  db.prepare('INSERT INTO accounts (user_id, currency, starting_cash, cash, created_at) VALUES (?, ?, ?, ?, ?)').run(userId, 'EUR', start, start, now);
  db.prepare('INSERT INTO ledger (user_id, ts, kind, amount, balance_after, memo) VALUES (?, ?, ?, ?, ?, ?)').run(userId, now, 'initial', start, start, 'Virtuelles Startguthaben');
}

function account(db: DB, userId: string) {
  const a = db.prepare('SELECT * FROM accounts WHERE user_id = ?').get(userId) as { cash: string; starting_cash: string; currency: string } | undefined;
  if (!a) throw new OrderError(409, 'no_account', 'Kein Depot gefunden.');
  return a;
}
const reservedCash = (db: DB, userId: string, exceptId?: string): Dec => {
  const rows = db.prepare("SELECT id, reserved_cash FROM orders WHERE user_id = ? AND status = 'pending' AND side = 'buy'").all(userId) as { id: string; reserved_cash: string }[];
  return rows.filter((r) => r.id !== exceptId).reduce((a, r) => a.add(r.reserved_cash), ZERO);
};
const reservedShares = (db: DB, userId: string, symbol: string, exceptId?: string): Dec => {
  const rows = db.prepare("SELECT id, quantity FROM orders WHERE user_id = ? AND symbol = ? AND status = 'pending' AND side = 'sell'").all(userId, symbol) as { id: string; quantity: string }[];
  return rows.filter((r) => r.id !== exceptId).reduce((a, r) => a.add(r.quantity), ZERO);
};
const position = (db: DB, userId: string, symbol: string) => db.prepare('SELECT * FROM positions WHERE user_id = ? AND symbol = ?').get(userId, symbol) as PosRow | undefined;

export function availableCash(db: DB, userId: string): Dec {
  return new D(account(db, userId).cash).sub(reservedCash(db, userId));
}

// ---------- validation ----------
const POS_DEC = /^\d+(\.\d+)?$/;
function dec(v: string | undefined, field: string, maxDp: number): Dec | null {
  if (v === undefined || v === null || v === '') return null;
  if (!POS_DEC.test(v)) throw new OrderError(422, 'invalid_' + field, 'Ungültige Zahl bei ' + field + '.');
  const x = new D(v);
  if (x.decimalPlaces() > maxDp) throw new OrderError(422, 'invalid_' + field, field + ' darf höchstens ' + maxDp + ' Nachkommastellen haben.');
  if (x.lte(0)) throw new OrderError(422, 'invalid_' + field, field + ' muss größer als 0 sein.');
  return x;
}

function validate(i: PlaceOrder) {
  const quantity = dec(i.quantity, 'quantity', 6);
  const notional = dec(i.notional, 'notional', 2);
  const limit = dec(i.limitPrice, 'limitPrice', 4);
  if (!!quantity === !!notional) throw new OrderError(422, 'invalid_size', 'Gib entweder eine Stückzahl oder einen Betrag an.');
  if (notional && (i.type !== 'market' || i.side !== 'buy')) throw new OrderError(422, 'invalid_size', 'Einen Betrag in Euro gibt es nur bei Kauf-Market-Orders. Sonst bitte die Stückzahl angeben.');
  if (i.type === 'limit' && !limit) throw new OrderError(422, 'invalid_limitPrice', 'Eine Limit-Order braucht einen Limitpreis.');
  if (i.type === 'market' && limit) throw new OrderError(422, 'invalid_limitPrice', 'Eine Market-Order hat keinen Limitpreis.');
  if (quantity && quantity.gt(1_000_000)) throw new OrderError(422, 'invalid_quantity', 'Diese Stückzahl ist zu groß.');
  if (notional && notional.gt(10_000_000)) throw new OrderError(422, 'invalid_notional', 'Dieser Betrag ist zu groß.');
  return { quantity, notional, limit };
}

// Executable while the venue is open or its state is unknown.
// A last official close is a fair paper fill: this data plan publishes no price from the open session.
// A trade price still has to be recent, so an old tick is not used.
export function executable(q: QuoteOk, maxAgeSec: number, now: number) {
  if (q.quote.isMarketOpen === false) return false;
  if (q.quote.basis === 'close') return true;
  return now - q.quote.asOf <= maxAgeSec * 1000;
}

async function priceAndFx(deps: TradingDeps, key: string) {
  const q = await deps.market.getQuote(key, { priority: 'high', maxAgeMs: 60_000 });
  if (!q.ok) throw new OrderError(503, 'no_quote', q.message);
  const fx = await deps.market.fxToEur(q.quote.currency, { priority: 'high', maxAgeMs: 10 * 60_000 });
  if (!fx.ok) throw new OrderError(503, 'no_fx', fx.message);
  return { q, fx: fx.rate };
}

// ---------- placing orders ----------
export async function placeOrder(deps: TradingDeps, userId: string, i: PlaceOrder) {
  const { db, cfg } = deps;
  const prior = db.prepare('SELECT * FROM orders WHERE user_id = ? AND client_order_id = ?').get(userId, i.clientOrderId) as OrderRow | undefined;
  if (prior) return { order: orderView(prior), duplicate: true };
  if (i.key.endsWith(':INDEX')) throw new OrderError(422, 'not_tradable', 'Ein Index ist ein Rechenwert und lässt sich nicht direkt kaufen. Handelbar sind zum Beispiel ETFs, die ihn abbilden.');
  if (i.key.includes('/') || i.key.endsWith(':FX')) throw new OrderError(422, 'not_tradable', 'Devisenpaare sind hier nur zum Anschauen. Das Depot führt keine Fremdwährungskonten.');
  const v = validate(i);
  const { q, fx } = await priceAndFx(deps, i.key);
  const now = deps.now();
  const px = new D(q.quote.price);
  const fee = new D(cfg.feePerTrade);
  const minValue = new D(cfg.minOrderValue);
  const canExecute = executable(q, cfg.maxQuoteAgeSec, now);
  if (i.type === 'market' && q.quote.isMarketOpen !== false && !canExecute) {
    throw new OrderError(503, 'stale_quote', 'Der letzte Kurs ist zu alt, um fair zu handeln. Bitte versuche es gleich nochmal.');
  }
  const marketable = canExecute && (i.type === 'market' || (i.side === 'buy' ? px.lte(v.limit!) : px.gte(v.limit!)));

  return tx(db, () => {
    const again = db.prepare('SELECT * FROM orders WHERE user_id = ? AND client_order_id = ?').get(userId, i.clientOrderId) as OrderRow | undefined;
    if (again) return { order: orderView(again), duplicate: true };
    const acct = account(db, userId);
    const avail = new D(acct.cash).sub(reservedCash(db, userId));
    const pos = position(db, userId, i.key);
    const base = {
      id: randomUUID(), user_id: userId, client_order_id: i.clientOrderId, symbol: i.key, name: q.quote.name, exchange: q.quote.exchange, instrument_type: q.quote.type,
      currency: q.quote.currency, side: i.side, type: i.type, notional: v.notional ? s2(v.notional) : null, limit_price: v.limit ? sp(v.limit) : null,
      created_at: now, updated_at: now, quote_ts: q.quote.asOf,
    };

    if (i.side === 'sell') {
      const held = pos ? new D(pos.quantity) : ZERO;
      const free = held.sub(reservedShares(db, userId, i.key));
      if (v.quantity!.gt(free)) {
        throw new OrderError(422, 'insufficient_shares', held.isZero() ? 'Du besitzt keine Anteile dieses Wertpapiers.' : 'Du kannst höchstens ' + free.toFixed() + ' Anteile verkaufen.');
      }
    }

    if (marketable) {
      const quantity = v.quantity ?? qtyDown(v.notional!.div(px.mul(fx)));
      if (quantity.lte(0)) throw new OrderError(422, 'too_small', 'Der Betrag reicht nicht für einen Bruchteil einer Aktie.');
      const value = cash(quantity.mul(px).mul(fx));
      if (value.lt(minValue)) throw new OrderError(422, 'too_small', 'Der Mindestwert einer Order ist ' + s2(minValue) + ' €.');
      if (i.side === 'buy' && value.add(fee).gt(avail)) {
        throw new OrderError(422, 'insufficient_funds', 'Nicht genug virtuelles Guthaben. Verfügbar: ' + s2(avail) + ' €, benötigt: ' + s2(value.add(fee)) + ' €.');
      }
      if (i.side === 'sell' && value.lt(fee)) throw new OrderError(422, 'too_small', 'Der Verkaufswert ist kleiner als die Ordergebühr.');
      const row: OrderRow = { ...base, quantity: sq(quantity), status: 'filled', reserved_cash: '0.00', expires_at: null, filled_at: null, filled_quantity: null, fill_price: null, fx_rate: null, gross_amount: null, fee: null, realized_pnl: null, reject_reason: null };
      insertOrder(db, row);
      settle(db, row, { quantity, price: px, fxRate: fx, fee }, now);
      return { order: orderView(db.prepare('SELECT * FROM orders WHERE id = ?').get(row.id) as OrderRow), duplicate: false };
    }

    // Queued order: reserve cash for buys, including a buffer for price and exchange-rate moves.
    let reserve = ZERO;
    let quantity = v.quantity;
    if (i.side === 'buy') {
      if (v.notional) reserve = v.notional.add(fee);
      else {
        const refPx = i.type === 'limit' ? v.limit! : px.mul(new D(1).add(cfg.marketOrderReserveBuffer));
        reserve = cash(quantity!.mul(refPx).mul(fx).mul(i.type === 'limit' ? '1.03' : '1')).add(fee);
      }
      const est = v.notional ?? cash(quantity!.mul(i.type === 'limit' ? v.limit! : px).mul(fx));
      if (est.lt(minValue)) throw new OrderError(422, 'too_small', 'Der Mindestwert einer Order ist ' + s2(minValue) + ' €.');
      if (reserve.gt(avail)) {
        throw new OrderError(422, 'insufficient_funds', 'Nicht genug virtuelles Guthaben für diese Order (inklusive Sicherheitspuffer). Verfügbar: ' + s2(avail) + ' €, benötigt: ' + s2(reserve) + ' €.');
      }
    } else {
      const est = cash(quantity!.mul(i.type === 'limit' ? v.limit! : px).mul(fx));
      if (est.lt(minValue)) throw new OrderError(422, 'too_small', 'Der Mindestwert einer Order ist ' + s2(minValue) + ' €.');
    }
    const row: OrderRow = {
      ...base, quantity: quantity ? sq(quantity) : null, status: 'pending', reserved_cash: s2(reserve), expires_at: now + cfg.orderExpiryDays * 864e5,
      filled_at: null, filled_quantity: null, fill_price: null, fx_rate: null, gross_amount: null, fee: null, realized_pnl: null, reject_reason: null,
    };
    insertOrder(db, row);
    return { order: orderView(row), duplicate: false };
  });
}

function insertOrder(db: DB, o: OrderRow) {
  db.prepare(
    `INSERT INTO orders (id, user_id, client_order_id, symbol, name, exchange, instrument_type, currency, side, type, quantity, notional, limit_price, status, reserved_cash, created_at, updated_at, expires_at, quote_ts)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(o.id, o.user_id, o.client_order_id, o.symbol, o.name, o.exchange, o.instrument_type, o.currency, o.side, o.type, o.quantity, o.notional, o.limit_price, o.status, o.reserved_cash, o.created_at, o.updated_at, o.expires_at, o.quote_ts);
}

// Books a fill: cash, position, ledger and order row. Must run inside tx().
function settle(db: DB, o: OrderRow, f: { quantity: Dec; price: Dec; fxRate: Dec; fee: Dec }, now: number) {
  const acct = account(db, o.user_id);
  const p = position(db, o.user_id, o.symbol);
  const pos = p ? { quantity: new D(p.quantity), costBasis: new D(p.cost_basis) } : null;
  const r = o.side === 'buy' ? applyBuy(new D(acct.cash), pos, f) : applySell(new D(acct.cash), pos, f);
  const realized = 'realized' in r ? s2(r.realized) : null;
  if (r.pos) {
    db.prepare(
      `INSERT INTO positions (user_id, symbol, name, exchange, instrument_type, currency, quantity, cost_basis, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_id, symbol) DO UPDATE SET quantity = excluded.quantity, cost_basis = excluded.cost_basis, name = excluded.name, updated_at = excluded.updated_at`,
    ).run(o.user_id, o.symbol, o.name, o.exchange, o.instrument_type, o.currency, r.pos.quantity.toFixed(), r.pos.costBasis.toFixed(2), now);
  } else db.prepare('DELETE FROM positions WHERE user_id = ? AND symbol = ?').run(o.user_id, o.symbol);

  const g = r.gross;
  const afterTrade = o.side === 'buy' ? new D(acct.cash).sub(g) : new D(acct.cash).add(g);
  const led = db.prepare('INSERT INTO ledger (user_id, ts, kind, amount, balance_after, order_id, memo) VALUES (?, ?, ?, ?, ?, ?, ?)');
  led.run(o.user_id, now, o.side, s2(o.side === 'buy' ? g.neg() : g), s2(afterTrade), o.id, (o.side === 'buy' ? 'Kauf ' : 'Verkauf ') + f.quantity.toFixed() + ' × ' + o.symbol);
  if (f.fee.gt(0)) led.run(o.user_id, now, 'fee', s2(f.fee.neg()), s2(r.cash), o.id, 'Ordergebühr');
  db.prepare('UPDATE accounts SET cash = ? WHERE user_id = ?').run(s2(r.cash), o.user_id);
  db.prepare(
    `UPDATE orders SET status = 'filled', reserved_cash = '0.00', filled_at = ?, updated_at = ?, filled_quantity = ?, fill_price = ?, fx_rate = ?, gross_amount = ?, fee = ?, realized_pnl = ?, quantity = COALESCE(quantity, ?) WHERE id = ?`,
  ).run(now, now, f.quantity.toFixed(), sp(f.price), f.fxRate.toDecimalPlaces(10).toFixed(), s2(g), s2(f.fee), realized, f.quantity.toFixed(), o.id);
}

// Chart levels only. They do not reserve cash, sell shares, or create an order.
function levelPrice(v: string | null): string | null {
  if (v === null || v.trim() === '') return null;
  const raw = v.trim().replace(',', '.');
  const x = parseDec(raw);
  const dp = raw.includes('.') ? raw.split('.')[1]?.length ?? 0 : 0;
  if (!x || !x.gt(0) || dp > 8) throw new OrderError(422, 'invalid_level', 'Bitte einen gültigen Preis eingeben.');
  return sp(x);
}

export function setExitLevels(deps: TradingDeps, userId: string, symbol: string, levels: { takeProfit: string | null; stopLoss: string | null }) {
  const row = position(deps.db, userId, symbol);
  if (!row || !new D(row.quantity).gt(0)) throw new OrderError(422, 'no_position', 'Diese Linien gibt es nur bei einer offenen Position.');
  const takeProfit = levelPrice(levels.takeProfit);
  const stopLoss = levelPrice(levels.stopLoss);
  deps.db.prepare('UPDATE positions SET take_profit = ?, stop_loss = ?, updated_at = ? WHERE user_id = ? AND symbol = ?')
    .run(takeProfit, stopLoss, deps.now(), userId, symbol);
  return { takeProfit, stopLoss };
}

// ---------- cancelling ----------
export function cancelOrder(deps: TradingDeps, userId: string, orderId: string) {
  return tx(deps.db, () => {
    const o = deps.db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(orderId, userId) as OrderRow | undefined;
    if (!o) throw new OrderError(422, 'not_found', 'Order nicht gefunden.');
    if (o.status !== 'pending') throw new OrderError(409, 'not_pending', 'Nur offene Orders können storniert werden.');
    const now = deps.now();
    deps.db.prepare("UPDATE orders SET status = 'cancelled', reserved_cash = '0.00', updated_at = ? WHERE id = ?").run(now, o.id);
    return orderView({ ...o, status: 'cancelled', reserved_cash: '0.00', updated_at: now });
  });
}

// ---------- matching queued orders ----------
export async function processPendingOrders(deps: TradingDeps, userId?: string) {
  const { db, cfg } = deps;
  const pending = (userId
    ? db.prepare("SELECT * FROM orders WHERE status = 'pending' AND user_id = ? ORDER BY created_at").all(userId)
    : db.prepare("SELECT * FROM orders WHERE status = 'pending' ORDER BY created_at").all()) as OrderRow[];
  if (!pending.length) return { filled: 0, expired: 0, rejected: 0 };
  const now = deps.now();
  let filled = 0, expired = 0, rejected = 0;

  const toExpire = pending.filter((o) => o.expires_at !== null && now >= o.expires_at);
  for (const o of toExpire) {
    db.prepare("UPDATE orders SET status = 'expired', reserved_cash = '0.00', updated_at = ? WHERE id = ? AND status = 'pending'").run(now, o.id);
    expired++;
  }
  const live = pending.filter((o) => !toExpire.includes(o));
  if (!live.length) return { filled, expired, rejected };
  const quotes = await deps.market.getQuotes([...new Set(live.map((o) => o.symbol))], { priority: 'low' });
  const fxCache = new Map<string, Dec | null>();
  for (const o of live) {
    const q = quotes[o.symbol];
    if (!q || !q.ok || q.fallback || !executable(q, cfg.maxQuoteAgeSec, deps.now())) continue;
    const px = new D(q.quote.price);
    if (o.type === 'limit' && (o.side === 'buy' ? px.gt(o.limit_price!) : px.lt(o.limit_price!))) continue;
    if (!fxCache.has(q.quote.currency)) {
      const fx = await deps.market.fxToEur(q.quote.currency, { priority: 'low' });
      fxCache.set(q.quote.currency, fx.ok ? fx.rate : null);
    }
    const fx = fxCache.get(q.quote.currency);
    if (!fx) continue;
    const result = tx(db, () => {
      const cur = db.prepare("SELECT * FROM orders WHERE id = ? AND status = 'pending'").get(o.id) as OrderRow | undefined;
      if (!cur) return 'gone';
      const fee = new D(cfg.feePerTrade);
      const quantity = cur.quantity ? new D(cur.quantity) : qtyDown(new D(cur.notional!).div(px.mul(fx)));
      const at = deps.now();
      const reject = (reason: string) => {
        db.prepare("UPDATE orders SET status = 'rejected', reserved_cash = '0.00', updated_at = ?, reject_reason = ?, quote_ts = ? WHERE id = ?").run(at, reason, q.quote.asOf, cur.id);
        return 'rejected';
      };
      if (quantity.lte(0)) return reject('Der Betrag reicht nicht für einen Bruchteil einer Aktie.');
      if (cur.side === 'buy') {
        const avail = new D(account(db, cur.user_id).cash).sub(reservedCash(db, cur.user_id, cur.id));
        const need = cash(quantity.mul(px).mul(fx)).add(fee);
        if (need.gt(avail)) return reject('Bei Ausführung reichte das Guthaben nicht (benötigt ' + s2(need) + ' €).');
      } else {
        const p = position(db, cur.user_id, cur.symbol);
        const free = (p ? new D(p.quantity) : ZERO).sub(reservedShares(db, cur.user_id, cur.symbol, cur.id));
        if (quantity.gt(free)) return reject('Bei Ausführung waren nicht mehr genug Anteile im Depot.');
      }
      db.prepare('UPDATE orders SET quote_ts = ? WHERE id = ?').run(q.quote.asOf, cur.id);
      try {
        settle(db, { ...cur, quote_ts: q.quote.asOf }, { quantity, price: px, fxRate: fx, fee }, at);
      } catch (e) {
        if (e instanceof SettlementError) return reject(e.code === 'insufficient_funds' ? 'Nicht genug Guthaben.' : 'Nicht genug Anteile.');
        throw e;
      }
      return 'filled';
    });
    if (result === 'filled') filled++;
    if (result === 'rejected') rejected++;
  }
  return { filled, expired, rejected };
}
