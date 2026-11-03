import { NUMERIC_FIELDS, TEXT_FIELDS } from './policy';

export type ExtractedFact = {
  field: string;
  slot: string;
  valueText: string | null;
  valueNumeric: string | null;
  currency: string | null;
  unit: string | null;
  period: string;
  evidence: string;
  evidenceLocation: string;
};

const LINE = /^\[fact:([a-z_]+)((?:\s+[a-z_]+=[A-Za-z0-9_./-]+)*)\]\s+(\S(?:.*\S)?)\s*$/;
const ATTR = /([a-z_]+)=([A-Za-z0-9_./-]+)/g;
const TEXT = /^[\p{L}\p{N} .,&'()/+-]{1,160}$/u;
const NUMBER = /^-?\d+(\.\d+)?$/;
const CURRENCY = /^[A-Z]{3}$/;

const UNIT: Record<string, string> = {
  shares_outstanding: 'shares',
  expense_ratio: 'percent',
  holding_weight: 'percent',
  holdings_count: 'count',
  circulating_supply: 'tokens',
  max_supply: 'tokens',
};

const NEEDS_CURRENCY = new Set(['revenue', 'net_income', 'eps', 'price', 'holding_value', 'total_net_assets', 'period_start_value', 'period_end_value']);

export function extractFacts(body: string): { facts: ExtractedFact[]; failures: string[] } {
  const facts: ExtractedFact[] = [];
  const failures: string[] = [];
  const lines = body.split(/\r?\n/);
  lines.forEach((line, index) => {
    const match = LINE.exec(line.trim());
    if (!match) return;
    const field = match[1];
    const attrs = new Map<string, string>();
    for (const part of match[2].matchAll(ATTR)) attrs.set(part[1], part[2]);
    const raw = match[3];
    const location = 'line:' + (index + 1);
    if (!NUMERIC_FIELDS.has(field) && !TEXT_FIELDS.has(field)) {
      failures.push('Unbekanntes Feld ' + field + ' wurde nicht übernommen.');
      return;
    }
    const period = attrs.get('period') ?? '';
    const currency = attrs.get('currency') ?? null;
    const unit = attrs.get('unit') ?? null;
    const slot = attrs.get('slot') ?? '';
    if (slot && !/^[A-Za-z0-9._-]{1,24}$/.test(slot)) {
      failures.push(field + ': die Positionsbezeichnung ist ungültig.');
      return;
    }
    if (NUMERIC_FIELDS.has(field)) {
      if (!NUMBER.test(raw)) {
        failures.push(field + ': der Wert ist keine reine Zahl und wurde verworfen.');
        return;
      }
      if (!period) {
        failures.push(field + ': ohne Berichtszeitraum wird die Zahl nicht übernommen.');
        return;
      }
      if (NEEDS_CURRENCY.has(field) && (!currency || !CURRENCY.test(currency))) {
        failures.push(field + ': ohne Währung wird die Zahl nicht übernommen.');
        return;
      }
      const expected = UNIT[field];
      if (expected && unit !== expected) {
        failures.push(field + ': die Einheit fehlt oder passt nicht.');
        return;
      }
      if (!expected && unit) {
        failures.push(field + ': diese Zahl hat keine zusätzliche Einheit.');
        return;
      }
      facts.push({ field, slot, valueText: null, valueNumeric: raw, currency, unit, period, evidence: line.trim(), evidenceLocation: location });
      return;
    }
    if (field === 'legal_name' && (raw.split(/\s+/).length > 8 || /\d{4}/.test(raw))) {
      failures.push('legal_name: der Text sieht nicht wie ein Name aus und wurde verworfen.');
      return;
    }
    if ((field === 'holding_name' || field === 'benchmark') && /\d{4}/.test(raw)) {
      failures.push(field + ': ein Jahreszahl im Text wurde nicht übernommen.');
      return;
    }
    if (!TEXT.test(raw)) {
      failures.push(field + ': der Text enthält Zeichen, die nicht übernommen werden.');
      return;
    }
    facts.push({ field, slot, valueText: raw, valueNumeric: null, currency: null, unit: null, period, evidence: line.trim(), evidenceLocation: location });
  });
  return { facts, failures };
}
