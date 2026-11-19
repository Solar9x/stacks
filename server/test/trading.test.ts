import { beforeEach, describe, expect, it } from 'vitest';
import { tx } from '../src/db';
import { D } from '../src/money';
import { availableCash, cancelOrder, openAccount, OrderError, placeOrder, processPendingOrders, setExitLevels } from '../src/trading/engine';
import { applyBuy, applySell, replay } from '../src/trading/math';
import { valuePortfolio, verifyLedger } from '../src/trading/portfolio';
import { setup, uid } from './helpers';

const USER = 'u1';
type S = ReturnType<typeof setup>;
let s: S;

function newUser(st: S, id = USER) {
  tx(st.db, () => {
    st.db.prepare('INSERT INTO users (id, username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(id, id, id, 'x', st.clock.now());
    openAccount(st.db, id, st.cfg.trading.startingCash, st.clock.now());
  });
}
const cash = (id = USER) => (s.db.prepare('SELECT cash FROM accounts WHERE user_id = ?').get(id) as any).cash as string;
const pos = (key: string, id = USER) => s.db.prepare('SELECT quantity, cost_basis FROM positions WHERE user_id = ? AND symbol = ?').get(id, key) as any;
const order = (o: Partial<Parameters<typeof placeOrder>[2]> & { key: string }) =>
  placeOrder(s.trading, USER, { clientOrderId: uid(), side: 'buy', type: 'market', ...o } as any);
const rejects = async (p: Promise<unknown>, code: string) => {
  await expect(p).rejects.toBeInstanceOf(OrderError);
  await p.catch((e: OrderError) => expect(e.code).toBe(code));
};

beforeEach(() => {
  s = setup();
  newUser(s);
  s.provider.set('AAPL:NASDAQ', '100', { currency: 'USD' }); // 100 USD = 80 EUR at EUR/USD 1.25
  s.provider.set('SAP:XETR', '200', { currency: 'EUR' });
});

describe('settlement math', () => {
  it('uses exact decimal arithmetic (no floating point drift)', () => {
    const r = applyBuy(new D('100'), null, { quantity: new D('0.1'), price: new D('0.2'), fxRate: new D('1'), fee: new D('0') });
    expect(r.gross.toFixed(2)).toBe('0.02');
    let c = new D('0');
    for (let i = 0; i < 10; i++) c = c.add('0.1');
    expect(c.toFixed()).toBe('1');
  });

  it('includes buy fees in the cost basis and nets sell fees out of realized P&L', () => {
    const b = applyBuy(new D('1000'), null, { quantity: new D('2'), price: new D('100'), fxRate: new D('1'), fee: new D('1') });
    expect(b.cash.toFixed(2)).toBe('799.00');
    expect(b.pos.costBasis.toFixed(2)).toBe('201.00');
    const sl = applySell(b.cash, b.pos, { quantity: new D('1'), price: new D('120'), fxRate: new D('1'), fee: new D('1') });
    expect(sl.realized.toFixed(2)).toBe('18.50'); // 120 - 1 fee - 100.50 cost
    expect(sl.pos!.costBasis.toFixed(2)).toBe('100.50');
    expect(sl.cash.toFixed(2)).toBe('918.00');
  });

  it('refuses to oversell or overspend', () => {
    expect(() => applyBuy(new D('10'), null, { quantity: new D('1'), price: new D('10'), fxRate: new D('1'), fee: new D('1') })).toThrow('insufficient_funds');
    expect(() => applySell(new D('10'), { quantity: new D('1'), costBasis: new D('5') }, { quantity: new D('2'), price: new D('1'), fxRate: new D('1'), fee: new D('0') })).toThrow('insufficient_shares');
  });
});

describe('buying', () => {
  it('executes a market buy at the server quote, converted to EUR, and charges the fee', async () => {
    const r = await order({ key: 'AAPL:NASDAQ', quantity: '3' });
    expect(r.order.status).toBe('filled');
    expect(r.order.fillPrice).toBe('100');
    expect(r.order.fxRate).toBe('0.8');
    expect(r.order.grossAmount).toBe('240.00');
    expect(r.order.fee).toBe('1.00');
    expect(cash()).toBe('9759.00');
    expect(pos('AAPL:NASDAQ')).toEqual({ quantity: '3', cost_basis: '241.00' });
    expect(verifyLedger(s.db, USER).ok).toBe(true);
  });

  it('buys fractional shares for a euro amount without exceeding it', async () => {
    s.provider.set('AAPL:NASDAQ', '333.33');
    const r = await order({ key: 'AAPL:NASDAQ', notional: '50' });
    expect(r.order.status).toBe('filled');
    const q = new D(r.order.filledQuantity!);
    expect(q.decimalPlaces()).toBeLessThanOrEqual(6);
    expect(new D(r.order.grossAmount!).lte(50)).toBe(true);
    expect(q.toFixed()).toBe('0.187501'); // 50 / (333.33 * 0.8) rounded down
    expect(verifyLedger(s.db, USER).ok).toBe(true);
  });

  it('rejects an order the virtual cash cannot cover, without touching the account', async () => {
    await rejects(order({ key: 'SAP:XETR', quantity: '50' }), 'insufficient_funds'); // 10000 + 1 fee > 10000
    expect(cash()).toBe('10000.00');
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM orders').get()).toEqual({ n: 0 });
  });

  it('accepts an order that exactly uses all cash including the fee', async () => {
    s.provider.set('SAP:XETR', '99.99');
    const r = await order({ key: 'SAP:XETR', quantity: '100' }); // 9999.00 + 1.00 (nothing cached yet)
    expect(r.order.status).toBe('filled');
    expect(cash()).toBe('0.00');
  });
});

describe('selling', () => {
  beforeEach(async () => {
    await order({ key: 'SAP:XETR', quantity: '10' }); // cost 2001.00
  });

  it('uses the cached quote within its TTL (no extra provider call)', async () => {
    const calls = s.provider.calls;
    s.provider.set('SAP:XETR', '250');
    const r = await order({ key: 'SAP:XETR', side: 'sell', quantity: '1' });
    expect(r.order.fillPrice).toBe('200');
    expect(s.provider.calls).toBe(calls);
  });

  it('realizes profit on a partial sale and keeps the remaining cost basis', async () => {
    s.clock.advance(61_000);
    s.provider.set('SAP:XETR', '250');
    const r = await order({ key: 'SAP:XETR', side: 'sell', quantity: '4' });
    expect(r.order.status).toBe('filled');
    expect(r.order.realizedPnl).toBe('198.60'); // 1000 - 1 - 800.40
    expect(pos('SAP:XETR')).toEqual({ quantity: '6', cost_basis: '1200.60' });
    expect(verifyLedger(s.db, USER).ok).toBe(true);
  });

  it('closes the position when everything is sold', async () => {
    s.clock.advance(61_000);
    s.provider.set('SAP:XETR', '180');
    const r = await order({ key: 'SAP:XETR', side: 'sell', quantity: '10' });
    expect(r.order.realizedPnl).toBe('-202.00'); // 1800 - 1 - 2001
    expect(pos('SAP:XETR')).toBeUndefined();
    expect(cash()).toBe('9798.00');
  });

  it('refuses to sell more than owned or something not owned', async () => {
    await rejects(order({ key: 'SAP:XETR', side: 'sell', quantity: '10.000001' }), 'insufficient_shares');
    await rejects(order({ key: 'AAPL:NASDAQ', side: 'sell', quantity: '1' }), 'insufficient_shares');
  });

  it('does not let a pending sell order and a new sell use the same shares', async () => {
    await order({ key: 'SAP:XETR', side: 'sell', type: 'limit', quantity: '8', limitPrice: '500' });
    await rejects(order({ key: 'SAP:XETR', side: 'sell', quantity: '3' }), 'insufficient_shares');
    const ok = await order({ key: 'SAP:XETR', side: 'sell', quantity: '2' });
    expect(ok.order.status).toBe('filled');
  });
});

describe('order validation', () => {
  const bad: [string, any, string][] = [
    ['no size', {}, 'invalid_size'],
    ['both sizes', { quantity: '1', notional: '10' }, 'invalid_size'],
    ['negative quantity', { quantity: '-1' }, 'invalid_quantity'],
    ['zero quantity', { quantity: '0' }, 'invalid_quantity'],
    ['exponent notation', { quantity: '1e3' }, 'invalid_quantity'],
    ['too many decimals', { quantity: '0.0000001' }, 'invalid_quantity'],
    ['limit without price', { type: 'limit', quantity: '1' }, 'invalid_limitPrice'],
    ['market with limit price', { quantity: '1', limitPrice: '10' }, 'invalid_limitPrice'],
    ['sell by amount', { side: 'sell', notional: '10' }, 'invalid_size'],
    ['below minimum value', { quantity: '0.001' }, 'too_small'],
  ];
  for (const [name, o, code] of bad) it('rejects ' + name, () => rejects(order({ key: 'AAPL:NASDAQ', ...o }), code));

  it('rejects unknown instruments and unconfigured data without creating an order', async () => {
    await rejects(order({ key: 'NOPE:NASDAQ', quantity: '1' }), 'no_quote');
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM orders').get()).toEqual({ n: 0 });
  });

  it('rejects market orders on a stale quote while the market is open', async () => {
    s.provider.set('AAPL:NASDAQ', '100', { asOf: s.clock.now() - 60 * 60_000 });
    await rejects(order({ key: 'AAPL:NASDAQ', quantity: '1' }), 'stale_quote');
  });

  it('fills a market order at the last official close while the market is open', async () => {
    s.provider.set('AAPL:NASDAQ', '352.45', { asOf: s.clock.now() - 22 * 60 * 60_000, basis: 'close' });
    const r = await order({ key: 'AAPL:NASDAQ', quantity: '1' });
    expect(r.order.status).toBe('filled');
    expect(r.order.fillPrice).toBe('352.45');
  });
});

describe('duplicate protection', () => {
  it('treats a repeated clientOrderId as the same order', async () => {
    const id = uid();
    const a = await placeOrder(s.trading, USER, { clientOrderId: id, key: 'SAP:XETR', side: 'buy', type: 'market', quantity: '1' });
    const b = await placeOrder(s.trading, USER, { clientOrderId: id, key: 'SAP:XETR', side: 'buy', type: 'market', quantity: '1' });
    expect(b.duplicate).toBe(true);
    expect(b.order.id).toBe(a.order.id);
    expect(cash()).toBe('9799.00');
  });

  it('executes simultaneous identical submissions only once', async () => {
    const id = uid();
    const p = { clientOrderId: id, key: 'SAP:XETR', side: 'buy' as const, type: 'market' as const, quantity: '1' };
    const [a, b] = await Promise.all([placeOrder(s.trading, USER, p), placeOrder(s.trading, USER, p)]);
    expect(a.order.id).toBe(b.order.id);
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM orders').get()).toEqual({ n: 1 });
    expect(cash()).toBe('9799.00');
  });

  it('never overspends with concurrent different orders', async () => {
    const r = await Promise.allSettled([order({ key: 'SAP:XETR', quantity: '30' }), order({ key: 'SAP:XETR', quantity: '30' })]);
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect(cash()).toBe('3999.00');
  });
});

describe('queued and limit orders', () => {
  it('queues market orders while the venue is closed, reserves cash, and fills after the open', async () => {
    s.provider.set('AAPL:NASDAQ', '100', { open: false });
    const r = await order({ key: 'AAPL:NASDAQ', quantity: '10' });
    expect(r.order.status).toBe('pending');
    expect(r.order.reservedCash).toBe('881.00'); // 10 * 100 * 1.10 buffer * 0.8 + 1 fee
    expect(availableCash(s.db, USER).toFixed(2)).toBe('9119.00');
    expect(cash()).toBe('10000.00');

    await processPendingOrders(s.trading);
    expect((s.db.prepare('SELECT status FROM orders').get() as any).status).toBe('pending');

    s.clock.advance(16 * 60_000);
    s.provider.set('AAPL:NASDAQ', '105', { open: true });
    expect(await processPendingOrders(s.trading)).toMatchObject({ filled: 1 });
    expect(cash()).toBe('9159.00'); // 10 * 105 * 0.8 + 1
    expect(availableCash(s.db, USER).toFixed(2)).toBe('9159.00');
    expect(verifyLedger(s.db, USER).ok).toBe(true);
  });

  it('fills a buy limit only when the price reaches the limit, at the market price', async () => {
    const r = await order({ key: 'SAP:XETR', type: 'limit', quantity: '5', limitPrice: '190' });
    expect(r.order.status).toBe('pending');
    s.clock.advance(61_000);
    s.provider.set('SAP:XETR', '195');
    await processPendingOrders(s.trading);
    expect(pos('SAP:XETR')).toBeUndefined();
    s.clock.advance(61_000);
    s.provider.set('SAP:XETR', '188.5');
    await processPendingOrders(s.trading);
    const o = s.db.prepare('SELECT status, fill_price, type FROM orders').get() as any;
    expect(o).toEqual({ status: 'filled', fill_price: '188.5', type: 'limit' });
    expect(pos('SAP:XETR').quantity).toBe('5');
  });

  it('fills a marketable limit order immediately', async () => {
    const r = await order({ key: 'SAP:XETR', type: 'limit', quantity: '1', limitPrice: '210' });
    expect(r.order.status).toBe('filled');
    expect(r.order.fillPrice).toBe('200');
  });

  it('releases reserved cash when an order is cancelled', async () => {
    const r = await order({ key: 'SAP:XETR', type: 'limit', quantity: '10', limitPrice: '150' });
    expect(availableCash(s.db, USER).toFixed(2)).toBe('8454.00'); // 10 * 150 * 1.03 + 1
    cancelOrder(s.trading, USER, r.order.id);
    expect(availableCash(s.db, USER).toFixed(2)).toBe('10000.00');
    expect(() => cancelOrder(s.trading, USER, r.order.id)).toThrow(OrderError);
  });

  it('expires old pending orders', async () => {
    await order({ key: 'SAP:XETR', type: 'limit', quantity: '1', limitPrice: '1' });
    s.clock.advance(31 * 864e5);
    expect(await processPendingOrders(s.trading)).toMatchObject({ expired: 1 });
  });

  it('rejects a queued order at execution if the cash is no longer there', async () => {
    s.provider.set('SAP:XETR', '200', { open: false });
    await order({ key: 'SAP:XETR', notional: '9000' });
    s.clock.advance(16 * 60_000);
    s.provider.set('SAP:XETR', '200', { open: true });
    await order({ key: 'AAPL:NASDAQ', quantity: '1' }); // uses the remaining free cash
    // Simulate the reserved cash disappearing (it cannot through the API; this checks the execution re-validation).
    s.db.prepare("UPDATE accounts SET cash = '100.00'").run();
    await processPendingOrders(s.trading);
    const o = s.db.prepare("SELECT status, reject_reason FROM orders WHERE notional = '9000.00'").get() as any;
    expect(o.status).toBe('rejected');
  });
});

describe('portfolio valuation', () => {
  it('values holdings at live prices and reports P&L that adds up', async () => {
    await order({ key: 'AAPL:NASDAQ', quantity: '10' }); // 801 EUR
    await order({ key: 'SAP:XETR', quantity: '5' }); // 1001 EUR
    s.clock.advance(61_000);
    s.provider.set('AAPL:NASDAQ', '110', { change: '10' });
    s.provider.set('SAP:XETR', '190', { currency: 'EUR' });
    const p = await valuePortfolio(s.trading, USER);
    expect(p.cash).toBe('8198.00');
    expect(p.invested).toBe('1830.00'); // 880 + 950
    expect(p.total).toBe('10028.00');
    expect(p.totalPnl).toBe('28.00');
    expect(p.unrealizedPnl).toBe('28.00'); // (880 - 801) + (950 - 1001)
    expect(p.dayChange).toBe('80.00');
    expect(p.incomplete).toBe(false);
    const w = p.holdings.reduce((a, h) => a.add(h.weight), new D(0));
    expect(w.add(new D(p.cash).div(p.total)).toDecimalPlaces(4).toFixed()).toBe('1');
  });

  it('reports the quote-currency average and keeps exit levels across a partial sale', async () => {
    await order({ key: 'AAPL:NASDAQ', quantity: '2' });
    s.provider.set('AAPL:NASDAQ', '140');
    s.clock.advance(61_000);
    await order({ key: 'AAPL:NASDAQ', quantity: '2' });
    const levels = setExitLevels(s.trading, USER, 'AAPL:NASDAQ', { takeProfit: '180', stopLoss: '90,5' });
    expect(levels).toEqual({ takeProfit: '180', stopLoss: '90.5' });
    s.clock.advance(61_000);
    await order({ key: 'AAPL:NASDAQ', side: 'sell', quantity: '1' });
    const p = await valuePortfolio(s.trading, USER);
    const h = p.holdings.find((row) => row.key === 'AAPL:NASDAQ')!;
    expect(h.quantity).toBe('3');
    expect(new D(h.avgPrice!).toFixed()).toBe('120');
    expect(h.takeProfit).toBe('180');
    expect(h.stopLoss).toBe('90.5');
    setExitLevels(s.trading, USER, 'AAPL:NASDAQ', { takeProfit: null, stopLoss: null });
    const cleared = await valuePortfolio(s.trading, USER);
    expect(cleared.holdings[0].takeProfit).toBeNull();
    expect(cleared.holdings[0].stopLoss).toBeNull();
    expect(() => setExitLevels(s.trading, USER, 'SAP:XETR', { takeProfit: '10', stopLoss: null })).toThrow(OrderError);
  });

  it('falls back to the last execution price when no quote is available, and says so', async () => {
    await order({ key: 'SAP:XETR', quantity: '2' });
    s.clock.advance(20 * 60_000);
    s.provider.fail = true;
    s.market['quotes'].clear();
    const p = await valuePortfolio(s.trading, USER);
    expect(p.incomplete).toBe(true);
    expect(p.holdings[0].priceSource).toBe('last_trade');
    expect(p.holdings[0].value).toBe('400.00');
  });

  it('can always be rebuilt from the order history', async () => {
    await order({ key: 'AAPL:NASDAQ', quantity: '1.5' });
    s.provider.set('AAPL:NASDAQ', '120');
    s.clock.advance(61_000);
    await order({ key: 'AAPL:NASDAQ', notional: '333.33' });
    await order({ key: 'AAPL:NASDAQ', side: 'sell', quantity: '2' });
    await order({ key: 'SAP:XETR', quantity: '3' });
    const fills = s.db.prepare("SELECT symbol, side, filled_quantity, fill_price, fx_rate, fee FROM orders WHERE status = 'filled' ORDER BY filled_at, rowid").all() as any[];
    const r = replay('10000.00', fills);
    expect(r.cash.toFixed(2)).toBe(cash());
    expect(verifyLedger(s.db, USER)).toMatchObject({ ok: true, positionsMatch: true });
  });
});
