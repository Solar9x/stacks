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
