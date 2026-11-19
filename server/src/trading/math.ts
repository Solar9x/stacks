import { D, ZERO, cash, type Dec } from '../money';

// Pure settlement math, shared by live execution and by replaying the order history.
// All amounts are in the account currency (EUR). Buy fees are part of the cost basis, so
// realized P&L of a sale = proceeds - sell fee - proportional cost basis.

export type Pos = { quantity: Dec; costBasis: Dec };
export type Fill = { quantity: Dec; price: Dec; fxRate: Dec; fee: Dec };

export const gross = (f: Pick<Fill, 'quantity' | 'price' | 'fxRate'>) => cash(f.quantity.mul(f.price).mul(f.fxRate));

export function applyBuy(cashBal: Dec, pos: Pos | null, f: Fill) {
  const g = gross(f);
  const total = g.add(f.fee);
  if (total.gt(cashBal)) throw new SettlementError('insufficient_funds');
  const p = pos ?? { quantity: ZERO, costBasis: ZERO };
  return { cash: cashBal.sub(total), pos: { quantity: p.quantity.add(f.quantity), costBasis: p.costBasis.add(total) }, gross: g };
}

export function applySell(cashBal: Dec, pos: Pos | null, f: Fill) {
  if (!pos || f.quantity.gt(pos.quantity)) throw new SettlementError('insufficient_shares');
  const g = gross(f);
  const all = f.quantity.eq(pos.quantity);
  const costPart = all ? pos.costBasis : cash(pos.costBasis.mul(f.quantity).div(pos.quantity));
  const realized = g.sub(f.fee).sub(costPart);
  const rest = all ? null : { quantity: pos.quantity.sub(f.quantity), costBasis: pos.costBasis.sub(costPart) };
  return { cash: cashBal.add(g).sub(f.fee), pos: rest, gross: g, realized };
}

export class SettlementError extends Error {
  constructor(public code: 'insufficient_funds' | 'insufficient_shares') {
    super(code);
  }
}

export type ReplayOrder = { symbol: string; side: 'buy' | 'sell'; filled_quantity: string; fill_price: string; fx_rate: string; fee: string };

// Rebuilds cash and positions purely from the starting balance and filled orders (in fill order).
export type FillOrder = { symbol: string; side: 'buy' | 'sell'; filled_quantity: string; fill_price: string };

// Weighted average fill price of the shares still held, in the instrument currency.
// Sells reduce that average proportionally, the same way the EUR cost basis is reduced.
// Fees stay out of this price: the chart axis is the traded price, not the euro cost.
export function averageFillPrices(orders: FillOrder[]) {
  const pos = new Map<string, { quantity: Dec; cost: Dec }>();
  for (const o of orders) {
    const q = new D(o.filled_quantity);
    const px = new D(o.fill_price);
    if (!q.gt(0) || !px.gt(0)) continue;
    const cur = pos.get(o.symbol) ?? { quantity: ZERO, cost: ZERO };
    if (o.side === 'buy') {
      pos.set(o.symbol, { quantity: cur.quantity.add(q), cost: cur.cost.add(q.mul(px)) });
      continue;
    }
    if (!cur.quantity.gt(0)) continue;
    const take = q.gt(cur.quantity) ? cur.quantity : q;
    const part = cur.cost.mul(take).div(cur.quantity);
    const left = cur.quantity.sub(take);
    if (left.lte(0)) pos.delete(o.symbol);
    else pos.set(o.symbol, { quantity: left, cost: cur.cost.sub(part) });
  }
  const out = new Map<string, Dec>();
  for (const [symbol, p] of pos) if (p.quantity.gt(0)) out.set(symbol, p.cost.div(p.quantity));
  return out;
}

export function replay(startingCash: string, orders: ReplayOrder[]) {
  let c = new D(startingCash);
  const pos = new Map<string, Pos>();
  for (const o of orders) {
    const f = { quantity: new D(o.filled_quantity), price: new D(o.fill_price), fxRate: new D(o.fx_rate), fee: new D(o.fee) };
    const r = o.side === 'buy' ? applyBuy(c, pos.get(o.symbol) ?? null, f) : applySell(c, pos.get(o.symbol) ?? null, f);
    c = r.cash;
    if (r.pos) pos.set(o.symbol, r.pos);
    else pos.delete(o.symbol);
  }
  return { cash: c, positions: pos };
}
