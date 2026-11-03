import { D } from '../money';
import { recompute, type CalcFact } from './calculate';
import { explainCalculation, explainFact, type ExplainFact } from './explain';
import { isIsoDate, SOURCE_TYPES } from './policy';

export type DraftFact = ExplainFact & {
  sourceId: string;
  evidence: string;
  status: string;
  expiresAt: number;
};
export type DraftSource = {
  id: string;
  url: string;
  sourceType: string;
  publishedOn: string | null;
  retrievedAt: number;
  retrievalStatus: string;
  body: string | null;
};
export type DraftCalc = { id: string; method: string; result: string; inputs: { role: string; factId: string }[] };
export type DraftStatement = { template: string; text: string; period: string; factIds: string[]; calculationId: string | null };
export type Draft = { statements: DraftStatement[]; facts: DraftFact[]; sources: DraftSource[]; calculations: DraftCalc[]; now: number };
export type Check = { name: string; passed: boolean; detail: string };

const NUMBER = /^-?\d+(\.\d+)?$/;

function tokens(value: string): string[] {
  return value.match(/\d+(?:\.\d+)?/g) ?? [];
}

function sameNumber(token: string, value: string) {
  if (!NUMBER.test(token) || !NUMBER.test(value)) return false;
  return new D(token).eq(value);
}

function yearOf(period: string) {
  const match = period.match(/\d{4}/);
  return match ? Number(match[0]) : null;
}

export function validateDraft(draft: Draft): { ok: boolean; checks: Check[] } {
  const checks: Check[] = [];
  const push = (name: string, passed: boolean, detail: string) => checks.push({ name, passed, detail });
  const facts = new Map(draft.facts.map((f) => [f.id, f]));
  const sources = new Map(draft.sources.map((s) => [s.id, s]));
  const calcs = new Map(draft.calculations.map((c) => [c.id, c]));

  push('schema', draft.statements.length > 0 && draft.statements.every((s) => s.text.length > 0 && s.factIds.length > 0), draft.statements.length ? 'Aussagen und Beleg-IDs sind vorhanden.' : 'Es gibt keine Aussage.');

  let factIdsOk = true;
  let sourceOk = true;
  let evidenceOk = true;
  let numbersOk = true;
  let periodsOk = true;
  let templateOk = true;
  let contradictionOk = true;
  let calcOk = true;

  const seen = new Map<string, string>();
  for (const statement of draft.statements) {
    const cited: DraftFact[] = [];
    for (const id of statement.factIds) {
      const fact = facts.get(id);
      if (!fact) factIdsOk = false;
      else cited.push(fact);
    }
    if (cited.length !== statement.factIds.length) continue;
    for (const fact of cited) {
      const source = sources.get(fact.sourceId);
      if (!source || source.retrievalStatus !== 'retrieved' || !source.body || !(SOURCE_TYPES as readonly string[]).includes(source.sourceType) || !source.url.startsWith('https://')) sourceOk = false;
      if (!source?.body || !fact.evidence || !source.body.includes(fact.evidence) || !(fact.valueText ? fact.evidence.includes(fact.valueText) : fact.valueNumeric ? fact.evidence.includes(fact.valueNumeric) : false)) evidenceOk = false;
      if (fact.expiresAt <= draft.now || fact.status === 'EXPIRED' || fact.status === 'REJECTED') periodsOk = false;
      if (source?.publishedOn) {
        if (!isIsoDate(source.publishedOn)) periodsOk = false;
        else {
          const published = source.publishedOn;
          const retrieved = new Date(source.retrievedAt).toISOString().slice(0, 10);
          if (published > retrieved) periodsOk = false;
          const year = yearOf(fact.period);
          if (year && year > Number(published.slice(0, 4))) periodsOk = false;
        }
      }
      if (statement.period && fact.period && statement.template !== 'revenue_growth' && statement.template !== 'performance' && statement.template !== 'market_cap' && statement.template !== 'pe_ratio' && statement.template !== 'weight' && statement.template !== 'crypto_market_cap') {
        if (statement.period !== fact.period) periodsOk = false;
      }
      const key = [fact.field, fact.slot, fact.period, fact.currency ?? ''].join('|');
      const value = fact.valueNumeric ?? fact.valueText ?? '';
      const prior = seen.get(key);
      if (prior !== undefined && prior !== value) contradictionOk = false;
      else seen.set(key, value);
    }

    const rendered = render(statement, cited, statement.calculationId ? calcs.get(statement.calculationId) ?? null : null, facts);
    if (!rendered || rendered.text !== statement.text || rendered.template !== statement.template) templateOk = false;

    const calc = statement.calculationId ? calcs.get(statement.calculationId) : null;
    if (statement.calculationId && !calc) calcOk = false;
    if (calc) {
      const byRole: Record<string, CalcFact | undefined> = {};
      for (const input of calc.inputs) {
        const fact = facts.get(input.factId);
        if (!fact) calcOk = false;
        else byRole[input.role] = fact;
      }
      const again = recompute(calc.method, byRole);
      if (!again.ok || again.result !== calc.result) calcOk = false;
    }

    for (const token of tokens(statement.text)) {
      const allowed = cited.some((fact) => {
        if (fact.valueNumeric && sameNumber(token, fact.valueNumeric)) return true;
        return tokens(fact.period).includes(token) || tokens(fact.valueText ?? '').includes(token) || tokens(fact.slot).includes(token);
      }) || (calc ? sameNumber(token, calc.result) || tokens(calc.result).includes(token) : false);
      if (!allowed) numbersOk = false;
    }
  }

  push('fact_ids', factIdsOk, factIdsOk ? 'Jede Beleg-ID existiert.' : 'Eine Beleg-ID fehlt.');
  push('sources', sourceOk, sourceOk ? 'Quellen sind abgerufen und zugelassen.' : 'Eine Quelle fehlt oder ist nicht zugelassen.');
  push('evidence', evidenceOk, evidenceOk ? 'Jedes Zitat steht im Quelltext.' : 'Ein Zitat steht nicht im Quelltext.');
  push('numbers', numbersOk, numbersOk ? 'Jede Zahl stammt aus einem Beleg oder einer Rechnung.' : 'Eine Zahl ist nicht belegt.');
  push('periods', periodsOk, periodsOk ? 'Zeiträume und Fristen passen.' : 'Zeitraum, Veröffentlichungsdatum oder Frist passt nicht.');
  push('template', templateOk, templateOk ? 'Der Satz entspricht der geprüften Vorlage.' : 'Der Satz enthält eine nicht belegte Aussage.');
  push('contradiction', contradictionOk, contradictionOk ? 'Die Belege widersprechen sich nicht.' : 'Dieselbe Angabe hat zwei Werte.');
  push('calculation', calcOk, calcOk ? 'Die Rechnung lässt sich wiederholen.' : 'Die Rechnung stimmt nicht mit den Eingaben überein.');
  return { ok: checks.every((c) => c.passed), checks };
}

function render(statement: DraftStatement, cited: DraftFact[], calc: DraftCalc | null, facts: Map<string, DraftFact>) {
  if (!calc) {
    if (cited.length !== 1) return null;
    return explainFact(cited[0]);
  }
  const inputs = calc.inputs.map((input) => facts.get(input.factId)).filter((f): f is DraftFact => !!f);
  if (inputs.length !== calc.inputs.length) return null;
  return explainCalculation(calc.method, calc.result, statement.period, inputs, calc.id);
}
