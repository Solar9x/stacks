export type ExplainFact = {
  id: string;
  field: string;
  slot: string;
  valueText: string | null;
  valueNumeric: string | null;
  currency: string | null;
  unit: string | null;
  period: string;
};

export type StatementDraft = {
  template: string;
  text: string;
  period: string;
  factIds: string[];
  calculationId: string | null;
};

function clean(value: string) {
  return value.replace(/\s+/g, ' ').trim();
}

export function explainFact(fact: ExplainFact): StatementDraft | null {
  const period = fact.period;
  if (fact.field === 'legal_name' && fact.valueText) {
    return { template: 'legal_name', text: 'Der Name in der Quelle lautet „' + clean(fact.valueText) + '“.', period, factIds: [fact.id], calculationId: null };
  }
  if (fact.field === 'holding_name' && fact.valueText) {
    return { template: 'holding_name', text: 'Die Quelle nennt die Position „' + clean(fact.valueText) + '“.', period, factIds: [fact.id], calculationId: null };
  }
  if (fact.field === 'benchmark' && fact.valueText) {
    return { template: 'benchmark', text: 'Der Vergleichsindex in der Quelle heißt „' + clean(fact.valueText) + '“.', period, factIds: [fact.id], calculationId: null };
  }
  if (!fact.valueNumeric || !period) return null;
  if ((fact.field === 'revenue' || fact.field === 'net_income') && fact.currency) {
    const label = fact.field === 'revenue' ? 'Der Umsatz' : 'Der Gewinn';
    return { template: fact.field, text: label + ' für ' + period + ' beträgt ' + fact.valueNumeric + ' ' + fact.currency + '.', period, factIds: [fact.id], calculationId: null };
  }
  if (fact.field === 'eps' && fact.currency) {
    return { template: 'eps', text: 'Das Ergebnis je Aktie für ' + period + ' beträgt ' + fact.valueNumeric + ' ' + fact.currency + '.', period, factIds: [fact.id], calculationId: null };
  }
  if (fact.field === 'shares_outstanding' && fact.unit === 'shares') {
    return { template: 'shares_outstanding', text: 'Die Quellenangabe zur Anzahl der Aktien für ' + period + ' lautet ' + fact.valueNumeric + '.', period, factIds: [fact.id], calculationId: null };
  }
  if (fact.field === 'expense_ratio' && fact.unit === 'percent') {
    return { template: 'expense_ratio', text: 'Die laufenden Kosten für ' + period + ' betragen ' + fact.valueNumeric + ' Prozent.', period, factIds: [fact.id], calculationId: null };
  }
  if (fact.field === 'holding_weight' && fact.unit === 'percent' && fact.slot) {
    return { template: 'holding_weight', text: 'Das Gewicht der Position ' + fact.slot + ' für ' + period + ' beträgt ' + fact.valueNumeric + ' Prozent.', period, factIds: [fact.id], calculationId: null };
  }
  if ((fact.field === 'circulating_supply' || fact.field === 'max_supply') && fact.unit === 'tokens') {
    const label = fact.field === 'circulating_supply' ? 'Die umlaufende Menge' : 'Die maximale Menge';
    return { template: fact.field, text: label + ' für ' + period + ' beträgt ' + fact.valueNumeric + '.', period, factIds: [fact.id], calculationId: null };
  }
  return null;
}

export function explainCalculation(method: string, result: string, period: string, facts: ExplainFact[], calculationId: string): StatementDraft | null {
  const ids = facts.map((f) => f.id);
  if (method === 'revenue_growth' && facts.length === 2) {
    const [prior, current] = [...facts].sort((a, b) => a.period.localeCompare(b.period));
    return { template: 'revenue_growth', calculationId, factIds: ids, period, text: 'Die Veränderung des Umsatzes von ' + prior.period + ' nach ' + current.period + ' beträgt ' + result + ' Prozent. Gerechnet wird der aktuelle Umsatz minus der vorherige Umsatz, geteilt durch den vorherigen Umsatz, als Prozent.' };
  }
  if (method === 'market_cap') {
    const price = facts.find((f) => f.field === 'price');
    const shares = facts.find((f) => f.field === 'shares_outstanding');
    if (!price || !shares || !price.currency) return null;
    return { template: 'market_cap', calculationId, factIds: ids, period, text: 'Der Börsenwert aus dem Kurs für ' + price.period + ' und der Aktienzahl für ' + shares.period + ' beträgt ' + result + ' ' + price.currency + '. Gerechnet wird Kurs mal Anzahl der Aktien.' };
  }
  if (method === 'pe_ratio') {
    const price = facts.find((f) => f.field === 'price');
    const eps = facts.find((f) => f.field === 'eps');
    if (!price || !eps) return null;
    return { template: 'pe_ratio', calculationId, factIds: ids, period, text: 'Das Kurs-Gewinn-Verhältnis aus dem Kurs für ' + price.period + ' und dem Ergebnis je Aktie für ' + eps.period + ' beträgt ' + result + '. Gerechnet wird Kurs geteilt durch das Ergebnis je Aktie.' };
  }
  if (method === 'weight') {
    return { template: 'weight', calculationId, factIds: ids, period, text: 'Der berechnete Anteil für ' + period + ' beträgt ' + result + ' Prozent. Gerechnet wird der Teil geteilt durch die Summe, als Prozent.' };
  }
  if (method === 'crypto_market_cap') {
    const price = facts.find((f) => f.field === 'price');
    const supply = facts.find((f) => f.field === 'circulating_supply');
    if (!price || !supply || !price.currency) return null;
    return { template: 'crypto_market_cap', calculationId, factIds: ids, period, text: 'Der Marktwert aus dem Kurs für ' + price.period + ' und der umlaufenden Menge für ' + supply.period + ' beträgt ' + result + ' ' + price.currency + '. Gerechnet wird Kurs mal umlaufende Menge.' };
  }
  if (method === 'performance' && facts.length === 2) {
    const [start, end] = [...facts].sort((a, b) => a.period.localeCompare(b.period));
    return { template: 'performance', calculationId, factIds: ids, period, text: 'Die Veränderung von ' + start.period + ' nach ' + end.period + ' beträgt ' + result + ' Prozent. Gerechnet wird der Endwert minus der Anfangswert, geteilt durch den Anfangswert, als Prozent.' };
  }
  return null;
}
