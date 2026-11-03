import { D } from '../money';

export type CalcFact = {
  field: string;
  valueNumeric: string | null;
  currency: string | null;
  unit: string | null;
  period: string;
};

export type ComputeOk = { ok: true; result: string; currency: string | null; unit: string | null; period: string; method: string };
export type ComputeFail = { ok: false; reason: string };
export type ComputeResult = ComputeOk | ComputeFail;

const NUMBER = /^-?\d+(\.\d+)?$/;

function num(value: string | null, signed: boolean): InstanceType<typeof D> | null {
  if (value == null || !(signed ? NUMBER : /^\d+(\.\d+)?$/).test(value)) return null;
  const n = new D(value);
  return n.isFinite() ? n : null;
}

function missing(facts: (CalcFact | null | undefined)[]): boolean {
  return facts.some((f) => !f || f.valueNumeric == null);
}

export const METHOD_TEXT: Record<string, string> = {
  market_cap: 'Börsenwert = Kurs × Anzahl der Aktien',
  pe_ratio: 'Kurs-Gewinn-Verhältnis = Kurs / Ergebnis je Aktie',
  revenue_growth: 'Umsatzveränderung in Prozent = (aktueller Umsatz − vorheriger Umsatz) / vorheriger Umsatz',
  weight: 'Anteil in Prozent = Teil / Summe',
  crypto_market_cap: 'Marktwert = Kurs × umlaufende Menge',
  performance: 'Veränderung in Prozent = (Endwert − Anfangswert) / Anfangswert',
};

export function marketCap(price: CalcFact | null, shares: CalcFact | null): ComputeResult {
  if (missing([price, shares])) return { ok: false, reason: 'missing_input' };
  const p = num(price!.valueNumeric, false);
  const s = num(shares!.valueNumeric, false);
  if (!p || !s) return { ok: false, reason: 'invalid_number' };
  if (!price!.currency) return { ok: false, reason: 'missing_currency' };
  if (shares!.unit !== 'shares') return { ok: false, reason: 'incompatible_unit' };
  if (s.lte(0)) return { ok: false, reason: 'invalid_shares' };
  return { ok: true, result: p.mul(s).toFixed(), currency: price!.currency, unit: price!.currency, period: price!.period + '+' + shares!.period, method: 'market_cap' };
}

export function peRatio(price: CalcFact | null, eps: CalcFact | null): ComputeResult {
  if (missing([price, eps])) return { ok: false, reason: 'missing_input' };
  const p = num(price!.valueNumeric, false);
  const e = num(eps!.valueNumeric, true);
  if (!p || !e) return { ok: false, reason: 'invalid_number' };
  if (!price!.currency || price!.currency !== eps!.currency) return { ok: false, reason: 'currency_mismatch' };
  if (e.lte(0)) return { ok: false, reason: 'eps_not_positive' };
  return { ok: true, result: p.div(e).toDecimalPlaces(8).toFixed(), currency: null, unit: 'ratio', period: price!.period + '+' + eps!.period, method: 'pe_ratio' };
}

export function revenueGrowth(current: CalcFact | null, prior: CalcFact | null): ComputeResult {
  if (missing([current, prior])) return { ok: false, reason: 'missing_input' };
  if (current!.field !== 'revenue' || prior!.field !== 'revenue') return { ok: false, reason: 'wrong_field' };
  if (!current!.period || !prior!.period || current!.period === prior!.period) return { ok: false, reason: 'period_mismatch' };
  if (!current!.currency || current!.currency !== prior!.currency) return { ok: false, reason: 'currency_mismatch' };
  const c = num(current!.valueNumeric, true);
  const p = num(prior!.valueNumeric, true);
  if (!c || !p) return { ok: false, reason: 'invalid_number' };
  if (p.isZero()) return { ok: false, reason: 'prior_is_zero' };
  const pct = c.minus(p).div(p).mul(100).toDecimalPlaces(4);
  return { ok: true, result: pct.toFixed(), currency: current!.currency, unit: 'percent', period: prior!.period + '/' + current!.period, method: 'revenue_growth' };
}

export function portfolioWeight(part: CalcFact | null, total: CalcFact | null): ComputeResult {
  if (missing([part, total])) return { ok: false, reason: 'missing_input' };
  if (!part!.currency || part!.currency !== total!.currency) return { ok: false, reason: 'currency_mismatch' };
  const a = num(part!.valueNumeric, false);
  const b = num(total!.valueNumeric, false);
  if (!a || !b) return { ok: false, reason: 'invalid_number' };
  if (b.lte(0)) return { ok: false, reason: 'total_not_positive' };
  return { ok: true, result: a.div(b).mul(100).toDecimalPlaces(4).toFixed(), currency: part!.currency, unit: 'percent', period: part!.period + '+' + total!.period, method: 'weight' };
}

export function cryptoMarketCap(price: CalcFact | null, supply: CalcFact | null): ComputeResult {
  if (missing([price, supply])) return { ok: false, reason: 'missing_input' };
  const p = num(price!.valueNumeric, false);
  const s = num(supply!.valueNumeric, false);
  if (!p || !s) return { ok: false, reason: 'invalid_number' };
  if (!price!.currency) return { ok: false, reason: 'missing_currency' };
  if (supply!.unit !== 'tokens') return { ok: false, reason: 'incompatible_unit' };
  return { ok: true, result: p.mul(s).toFixed(), currency: price!.currency, unit: price!.currency, period: price!.period + '+' + supply!.period, method: 'crypto_market_cap' };
}

export function performance(start: CalcFact | null, end: CalcFact | null): ComputeResult {
  if (missing([start, end])) return { ok: false, reason: 'missing_input' };
  if (!start!.currency || start!.currency !== end!.currency) return { ok: false, reason: 'currency_mismatch' };
  if (!start!.period || !end!.period || start!.period === end!.period) return { ok: false, reason: 'period_mismatch' };
  const a = num(start!.valueNumeric, true);
  const b = num(end!.valueNumeric, true);
  if (!a || !b) return { ok: false, reason: 'invalid_number' };
  if (a.isZero()) return { ok: false, reason: 'start_is_zero' };
  return { ok: true, result: b.minus(a).div(a).mul(100).toDecimalPlaces(4).toFixed(), currency: start!.currency, unit: 'percent', period: start!.period + '/' + end!.period, method: 'performance' };
}

export function recompute(method: string, byRole: Record<string, CalcFact | undefined>): ComputeResult {
  if (method === 'market_cap') return marketCap(byRole.price ?? null, byRole.shares ?? null);
  if (method === 'pe_ratio') return peRatio(byRole.price ?? null, byRole.eps ?? null);
  if (method === 'revenue_growth') return revenueGrowth(byRole.current ?? null, byRole.prior ?? null);
  if (method === 'weight') return portfolioWeight(byRole.part ?? null, byRole.total ?? null);
  if (method === 'crypto_market_cap') return cryptoMarketCap(byRole.price ?? null, byRole.supply ?? null);
  if (method === 'performance') return performance(byRole.start ?? null, byRole.end ?? null);
  return { ok: false, reason: 'unknown_method' };
}
