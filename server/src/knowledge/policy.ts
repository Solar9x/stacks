// Which source may support which field. A lower rank is more authoritative.
// Disagreeing sources that both have a rank are withheld. A ranked source wins only over a source with no rank.

export const SOURCE_TYPES = [
  'ir', 'filing', 'annual_report', 'quarterly_report', 'factsheet', 'prospectus', 'holdings',
  'index_doc', 'whitepaper', 'technical_doc', 'chain', 'independent',
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];
export type AssetKind = 'stock' | 'etf' | 'crypto';

const REPORTED: Partial<Record<SourceType, number>> = { filing: 1, annual_report: 2, quarterly_report: 3, ir: 4 };
const FUND_HOLDINGS: Partial<Record<SourceType, number>> = { holdings: 1, factsheet: 2, prospectus: 3 };
const FUND_PROFILE: Partial<Record<SourceType, number>> = { factsheet: 1, prospectus: 2, index_doc: 3 };
const SUPPLY: Partial<Record<SourceType, number>> = { chain: 1, technical_doc: 2, whitepaper: 3, independent: 9 };

export const FIELD_LABEL: Record<string, string> = {
  legal_name: 'Name',
  revenue: 'Umsatz',
  net_income: 'Gewinn',
  eps: 'Ergebnis je Aktie',
  shares_outstanding: 'Anzahl der Aktien',
  price: 'Kurs in der Quelle',
  expense_ratio: 'Laufende Kosten',
  holdings: 'Zusammensetzung',
  holding_name: 'Position',
  holding_weight: 'Gewicht einer Position',
  holding_value: 'Wert einer Position',
  total_net_assets: 'Fondsvermögen',
  benchmark: 'Vergleichsindex',
  circulating_supply: 'Umlaufende Menge',
  max_supply: 'Maximale Menge',
  period_start_value: 'Anfangswert',
  period_end_value: 'Endwert',
  market_cap: 'Börsenwert',
  revenue_growth: 'Umsatzveränderung',
  pe_ratio: 'Kurs-Gewinn-Verhältnis',
  weight: 'Berechneter Anteil',
  crypto_market_cap: 'Marktwert',
  performance: 'Veränderung',
};

export const SOURCE_LABEL: Record<string, string> = {
  ir: 'Investor-Relations-Seite',
  filing: 'Aufsichtsrechtliche Meldung',
  annual_report: 'Geschäftsbericht',
  quarterly_report: 'Quartalsbericht',
  factsheet: 'Offizielle Fondsfaktseite',
  prospectus: 'Prospekt',
  holdings: 'Offizielle Bestandsdaten',
  index_doc: 'Indexdokument',
  whitepaper: 'Whitepaper',
  technical_doc: 'Technische Dokumentation',
  chain: 'Blockchain-Daten',
  independent: 'Unabhängige Datenquelle',
};

const DAY = 24 * 60 * 60 * 1000;
export const FRESHNESS_MS: Record<string, number> = {
  legal_name: 365 * DAY,
  revenue: 120 * DAY,
  net_income: 120 * DAY,
  eps: 120 * DAY,
  shares_outstanding: 120 * DAY,
  price: 7 * DAY,
  expense_ratio: 120 * DAY,
  holding_name: 45 * DAY,
  holding_weight: 45 * DAY,
  holding_value: 45 * DAY,
  total_net_assets: 45 * DAY,
  benchmark: 120 * DAY,
  circulating_supply: 7 * DAY,
  max_supply: 30 * DAY,
  period_start_value: 45 * DAY,
  period_end_value: 45 * DAY,
};

export const NUMERIC_FIELDS = new Set([
  'revenue', 'net_income', 'eps', 'shares_outstanding', 'price', 'expense_ratio', 'holding_weight',
  'holding_value', 'total_net_assets', 'holdings_count', 'circulating_supply', 'max_supply',
  'period_start_value', 'period_end_value',
]);

export const TEXT_FIELDS = new Set(['legal_name', 'holding_name', 'benchmark']);

export function fieldLabel(field: string) {
  return FIELD_LABEL[field] ?? 'Angabe';
}

export function rank(kind: AssetKind, field: string, sourceType: string): number | null {
  const table = tableFor(kind, field);
  if (!table) return null;
  const n = table[sourceType as SourceType];
  return n === undefined ? null : n;
}

function tableFor(kind: AssetKind, field: string): Partial<Record<SourceType, number>> | null {
  if (field === 'legal_name') {
    if (kind === 'stock') return { filing: 1, ir: 2, annual_report: 3 };
    if (kind === 'etf') return { factsheet: 1, prospectus: 2 };
    return { whitepaper: 1, technical_doc: 2 };
  }
  if (['revenue', 'net_income', 'eps', 'shares_outstanding', 'price'].includes(field)) return kind === 'stock' ? REPORTED : null;
  if (['holding_name', 'holding_weight', 'holding_value', 'holdings_count'].includes(field)) return kind === 'etf' ? FUND_HOLDINGS : null;
  if (['expense_ratio', 'benchmark', 'total_net_assets', 'period_start_value', 'period_end_value'].includes(field)) return kind === 'etf' ? FUND_PROFILE : null;
  if (field === 'circulating_supply' || field === 'max_supply') return kind === 'crypto' ? SUPPLY : null;
  return null;
}

export function expectedGaps(kind: AssetKind, sourceType: string, fields: Set<string>): string[] {
  const gaps: string[] = [];
  if (kind === 'stock' && ['filing', 'annual_report', 'quarterly_report'].includes(sourceType) && !fields.has('revenue')) gaps.push('revenue');
  if (kind === 'etf' && ['holdings', 'factsheet', 'prospectus'].includes(sourceType) && !fields.has('holding_name')) gaps.push('holdings');
  if (kind === 'crypto' && ['whitepaper', 'technical_doc', 'chain'].includes(sourceType) && !fields.has('circulating_supply')) gaps.push('circulating_supply');
  return gaps;
}

export function isAutoPublishable(field: string, valueText: string | null) {
  return field === 'legal_name' && !!valueText && !/\d/.test(valueText);
}

export const ASSET_ID = /^[A-Z0-9][A-Za-z0-9.\-]{0,23}(?::[A-Za-z0-9 .\-]{2,24})?$/;

export function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function verifySourceUrl(url: string, allowedHosts: string[], sourceType: string): { ok: true } | { ok: false; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, reason: 'Die Quellenadresse ist ungültig.' };
  }
  if (parsed.protocol !== 'https:') return { ok: false, reason: 'Eine Quelle muss über HTTPS erreichbar sein.' };
  if (parsed.username || parsed.password) return { ok: false, reason: 'Die Quellenadresse enthält Zugangsdaten.' };
  if (!(SOURCE_TYPES as readonly string[]).includes(sourceType)) return { ok: false, reason: 'Der Quellentyp ist nicht zugelassen.' };
  const host = parsed.hostname.toLowerCase();
  if (!allowedHosts.map((h) => h.toLowerCase()).includes(host)) return { ok: false, reason: 'Der Host steht nicht auf der Liste zugelassener Primärquellen.' };
  return { ok: true };
}
