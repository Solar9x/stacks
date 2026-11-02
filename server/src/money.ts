import Decimal from 'decimal.js';

// One configured Decimal type for all financial arithmetic. Never use JS numbers for money or quantities.
export const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });
export type Dec = InstanceType<typeof D>;

export const ZERO = new D(0);
export const QTY_DP = 6; // fractional shares: up to 6 decimal places
export const CASH_DP = 2;

export const d = (v: Decimal.Value | null | undefined) => new D(v ?? 0);
export const cash = (v: Dec) => v.toDecimalPlaces(CASH_DP, Decimal.ROUND_HALF_UP);
// Quantities bought by amount are rounded down so the order never costs more than requested.
export const qtyDown = (v: Dec) => v.toDecimalPlaces(QTY_DP, Decimal.ROUND_DOWN);
export const s2 = (v: Dec) => cash(v).toFixed(CASH_DP);
export const sq = (v: Dec) => v.toDecimalPlaces(QTY_DP, Decimal.ROUND_DOWN).toFixed();
export const sp = (v: Dec) => v.toDecimalPlaces(8).toFixed();

// Strict parser for user input: plain decimal strings or numbers only (no exponent, no NaN/Infinity).
export function parseDec(v: unknown): Dec | null {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return null;
    v = String(v);
  }
  if (typeof v !== 'string') return null;
  const t = v.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return new D(t);
}
