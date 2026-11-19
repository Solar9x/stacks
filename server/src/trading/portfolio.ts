import type { DB } from '../db';
import { D, ZERO, cash, s2, sp, type Dec } from '../money';
import type { Freshness } from '../market/service';
import { orderView, type OrderRow, type TradingDeps } from './engine';
import { averageFillPrices, replay } from './math';

type PosRow = {
  symbol: string; name: string | null; exchange: string | null; instrument_type: string | null; currency: string; quantity: string; cost_basis: string;
  take_profit: string | null; stop_loss: string | null;
};

export type HoldingView = {
  key: string; name: string | null; exchange: string | null; instrumentType: string | null; currency: string; quantity: string; costBasis: string; avgCost: string;
  price: string | null; priceTime: number | null; priceSource: 'live' | 'last_trade'; freshness: Freshness | null;
  fxRate: string; value: string; unrealizedPnl: string; unrealizedPct: string; dayChange: string | null; weight: string;
  avgPrice: string | null; takeProfit: string | null; stopLoss: string | null;
};

const day = (ms: number) => Math.floor(ms / 864e5);

export async function valuePortfolio(deps: TradingDeps, userId: string) {
  const { db } = deps;
  const acct = db.prepare('SELECT * FROM accounts WHERE user_id = ?').get(userId) as { cash: string; starting_cash: string; currency: string };
  const rows = db.prepare('SELECT * FROM positions WHERE user_id = ? ORDER BY symbol').all(userId) as PosRow[];
  const fills = db.prepare("SELECT symbol, side, filled_quantity, fill_price FROM orders WHERE user_id = ? AND status = 'filled' ORDER BY filled_at, rowid").all(userId) as { symbol: string; side: 'buy' | 'sell'; filled_quantity: string; fill_price: string }[];
  const avgPrice = averageFillPrices(fills);
  const quotes = rows.length ? await deps.market.getQuotes(rows.map((r) => r.symbol), { priority: 'normal' }) : {};
  const fxBy = new Map<string, Dec | null>();
  for (const cur of new Set(rows.map((r) => r.currency))) {
    const fx = await deps.market.fxToEur(cur, { priority: 'normal' });
    fxBy.set(cur, fx.ok ? fx.rate : null);
  }
  const reserved = (db.prepare("SELECT reserved_cash FROM orders WHERE user_id = ? AND status = 'pending' AND side = 'buy'").all(userId) as { reserved_cash: string }[])
    .reduce((a, r) => a.add(r.reserved_cash), ZERO);

  let incomplete = false;
  const holdings = rows.map((r) => {
    const q = quotes[r.symbol];
    const qty = new D(r.quantity), cost = new D(r.cost_basis);
    // No live quote: value at the last real execution price of this instrument, clearly labelled.
    const last = db.prepare("SELECT fill_price, fx_rate, filled_at FROM orders WHERE user_id = ? AND symbol = ? AND status = 'filled' ORDER BY filled_at DESC LIMIT 1").get(userId, r.symbol) as { fill_price: string; fx_rate: string; filled_at: number };
    const live = q && q.ok;
    if (!live) incomplete = true;
    const liveFx = fxBy.get(r.currency);
    if (!liveFx) incomplete = true;
    const fx = liveFx ?? new D(last.fx_rate);
    const px = live ? new D(q.quote.price) : new D(last.fill_price);
    const value = cash(qty.mul(px).mul(fx));
    const pnl = value.sub(cost);
    const chg = live && q.quote.change ? cash(qty.mul(q.quote.change).mul(fx)) : null;
    return {
      r, value,
      view: {
        key: r.symbol, name: r.name, exchange: r.exchange, instrumentType: r.instrument_type, currency: r.currency, quantity: qty.toFixed(), costBasis: s2(cost), avgCost: s2(cost.div(qty)),
        price: px.toFixed(), priceTime: live ? q.quote.asOf : last.filled_at, priceSource: live ? 'live' : 'last_trade', freshness: live ? q.freshness : null,
        fxRate: fx.toDecimalPlaces(8).toFixed(), value: s2(value), unrealizedPnl: s2(pnl), unrealizedPct: cost.gt(0) ? pnl.div(cost).toDecimalPlaces(6).toFixed() : '0',
        dayChange: chg ? s2(chg) : null, weight: '0',
        avgPrice: avgPrice.has(r.symbol) ? sp(avgPrice.get(r.symbol)!) : null,
        takeProfit: r.take_profit ?? null, stopLoss: r.stop_loss ?? null,
      } as HoldingView,
    };
  });
  const invested = holdings.reduce((a, h) => a.add(h.value), ZERO);
  const cashBal = new D(acct.cash);
  const total = cashBal.add(invested);
  for (const h of holdings) h.view.weight = total.gt(0) ? h.value.div(total).toDecimalPlaces(6).toFixed() : '0';
  const start = new D(acct.starting_cash);
  const realized = (db.prepare("SELECT realized_pnl FROM orders WHERE user_id = ? AND status = 'filled' AND side = 'sell'").all(userId) as { realized_pnl: string }[])
    .reduce((a, r) => a.add(r.realized_pnl), ZERO);
  const fees = (db.prepare("SELECT fee FROM orders WHERE user_id = ? AND status = 'filled'").all(userId) as { fee: string }[]).reduce((a, r) => a.add(r.fee), ZERO);
  const dayChange = holdings.reduce((a, h) => (h.view.dayChange ? a.add(h.view.dayChange) : a), ZERO);

  if (!incomplete) {
    db.prepare('INSERT INTO portfolio_snapshots (user_id, day, total, cash) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, day) DO UPDATE SET total = excluded.total, cash = excluded.cash')
      .run(userId, day(deps.now()), s2(total), s2(cashBal));
  }
  return {
    currency: acct.currency,
    cash: s2(cashBal),
    reservedCash: s2(reserved),
    availableCash: s2(cashBal.sub(reserved)),
    invested: s2(invested),
    total: s2(total),
    startingCash: s2(start),
    totalPnl: s2(total.sub(start)),
    totalPnlPct: start.gt(0) ? total.sub(start).div(start).toDecimalPlaces(6).toFixed() : '0',
    unrealizedPnl: s2(holdings.reduce((a, h) => a.add(h.view.unrealizedPnl), ZERO)),
    realizedPnl: s2(realized),
    feesPaid: s2(fees),
    dayChange: s2(dayChange),
    holdings: holdings.map((h) => h.view).sort((a, b) => Number(b.value) - Number(a.value)),
    incomplete,
    asOf: deps.now(),
  };
}

export function history(db: DB, userId: string, symbol?: string) {
  const orders = (symbol
    ? db.prepare('SELECT * FROM orders WHERE user_id = ? AND symbol = ? ORDER BY filled_at, created_at').all(userId, symbol)
    : db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 200').all(userId)) as OrderRow[];
  const snaps = db.prepare('SELECT day, total, cash FROM portfolio_snapshots WHERE user_id = ? ORDER BY day').all(userId) as { day: number; total: string; cash: string }[];
  return { orders: orders.map(orderView), snapshots: snaps.map((s) => ({ t: s.day * 864e5, total: s.total, cash: s.cash })) };
}

// Consistency check: the stored cash and positions must equal a replay of the filled orders.
export function verifyLedger(db: DB, userId: string) {
  const acct = db.prepare('SELECT * FROM accounts WHERE user_id = ?').get(userId) as { cash: string; starting_cash: string };
  const fills = db.prepare("SELECT symbol, side, filled_quantity, fill_price, fx_rate, fee FROM orders WHERE user_id = ? AND status = 'filled' ORDER BY filled_at, rowid").all(userId) as any[];
  const r = replay(acct.starting_cash, fills);
  const stored = db.prepare('SELECT symbol, quantity, cost_basis FROM positions WHERE user_id = ?').all(userId) as { symbol: string; quantity: string; cost_basis: string }[];
  const ledgerSum = (db.prepare('SELECT amount FROM ledger WHERE user_id = ?').all(userId) as { amount: string }[]).reduce((a, x) => a.add(x.amount), ZERO);
  const posOk = stored.length === r.positions.size && stored.every((s) => {
    const p = r.positions.get(s.symbol);
    return !!p && p.quantity.eq(s.quantity) && p.costBasis.eq(s.cost_basis);
  });
  return { ok: r.cash.eq(acct.cash) && ledgerSum.eq(acct.cash) && posOk, cash: s2(new D(acct.cash)), replayedCash: s2(r.cash), ledgerCash: s2(ledgerSum), positionsMatch: posOk };
}
