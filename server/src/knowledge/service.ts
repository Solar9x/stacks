import { randomUUID } from 'node:crypto';
import type { DB } from '../db';
import { tx } from '../db';
import { marketCap, peRatio, performance, portfolioWeight, revenueGrowth, cryptoMarketCap, METHOD_TEXT, type CalcFact } from './calculate';
import { extractFacts } from './extract';
import { explainCalculation, explainFact, type ExplainFact, type StatementDraft } from './explain';
import { ASSET_ID, expectedGaps, FRESHNESS_MS, fieldLabel, isAutoPublishable, rank, SOURCE_LABEL, verifySourceUrl, type AssetKind } from './policy';
import { retrieveSource } from './retrieve';
import { validateDraft, type Draft, type DraftFact } from './validate';

const MAX_BODY = 500_000;
const NOTICE = 'Nur geprüfte Angaben mit einer Quelle. Was fehlt, lassen wir weg. Das ist keine Garantie, dass eine Quelle vollständig oder aktuell ist.';

export type IngestInput = {
  assetId: string;
  kind: AssetKind;
  name: string;
  url: string;
  sourceType: string;
  title: string;
  publisher: string;
  publishedOn: string | null;
  allowedHosts: string[];
  body: string | null;
  retrievalError?: string;
};

type FactRow = DraftFact & { asset_id: string; retrieved_at: number; created_at: number };

const nid = (prefix: string) => prefix + '_' + randomUUID();

export type KnowledgeView = {
  assetId: string;
  state: 'verified' | 'pending' | 'unavailable' | 'expired';
  headline: string;
  notice: string;
  updatedAt: number | null;
  pendingReview: boolean;
  statements: {
    id: string;
    text: string;
    factIds: string[];
    period: string | null;
    method: string | null;
    facts: { id: string; field: string; label: string; value: string; currency: string | null; unit: string | null; period: string | null }[];
    sources: { url: string; sourceType: string; sourceLabel: string; publishedOn: string | null; retrievedAt: number }[];
  }[];
  unavailable: { field: string; label: string }[];
  expired: { field: string; label: string }[];
  disagreements: { field: string; label: string; resolution: 'unresolved' | 'preferred'; urls: string[]; preferredUrl: string | null }[];
};

export async function ingestFromUrl(db: DB, input: Omit<IngestInput, 'body' | 'retrievalError'>, fetchImpl: typeof fetch, now: number) {
  const got = await retrieveSource(input.url, input.allowedHosts, input.sourceType, fetchImpl);
  return ingestDocument(db, { ...input, body: got.ok ? got.body : null, retrievalError: got.ok ? undefined : got.message }, now);
}

export function ingestDocument(db: DB, input: IngestInput, now: number) {
  return tx(db, () => ingestInside(db, input, now));
}

function ingestInside(db: DB, input: IngestInput, now: number) {
  const failures: string[] = [];
  const fail = (stage: string, message: string) => {
    failures.push(message);
    db.prepare('INSERT INTO knowledge_failures (asset_id, stage, message, created_at) VALUES (?, ?, ?, ?)').run(input.assetId, stage, message, now);
  };
  if (!ASSET_ID.test(input.assetId)) return { ok: false, publicationIds: [] as string[], failures: ['Ungültige Anlage.'] };
  const existing = db.prepare('SELECT kind FROM knowledge_assets WHERE id = ?').get(input.assetId) as { kind: string } | undefined;
  if (existing && existing.kind !== input.kind) {
    fail('verify', 'Die Art der Anlage widerspricht dem vorhandenen Eintrag.');
    return { ok: false, publicationIds: [] as string[], failures };
  }
  db.prepare('INSERT INTO knowledge_assets (id, kind, name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name').run(input.assetId, input.kind, input.name, now);
  const sourceId = nid('src');
  const gate = verifySourceUrl(input.url, input.allowedHosts, input.sourceType);
  if (!gate.ok) {
    db.prepare('INSERT INTO knowledge_sources (id, asset_id, url, source_type, title, publisher, published_on, retrieved_at, retrieval_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(sourceId, input.assetId, input.url, input.sourceType, input.title, input.publisher, input.publishedOn, now, 'rejected', now);
    fail('verify', gate.reason);
    return { ok: false, publicationIds: [] as string[], failures };
  }
  if (input.body == null || !input.body.trim() || input.body.length > MAX_BODY) {
    db.prepare('INSERT INTO knowledge_sources (id, asset_id, url, source_type, title, publisher, published_on, retrieved_at, retrieval_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(sourceId, input.assetId, input.url, input.sourceType, input.title, input.publisher, input.publishedOn, now, 'unavailable', now);
    fail('retrieve', input.retrievalError || (input.body && input.body.length > MAX_BODY ? 'Der Quelltext ist zu groß und wurde nicht gekürzt übernommen.' : 'Die Quelle hat keinen Text geliefert.'));
    return { ok: false, publicationIds: [] as string[], failures };
  }
  db.prepare('INSERT INTO knowledge_sources (id, asset_id, url, source_type, title, publisher, published_on, retrieved_at, retrieval_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(sourceId, input.assetId, input.url, input.sourceType, input.title, input.publisher, input.publishedOn, now, 'retrieved', now);
  db.prepare('INSERT INTO knowledge_documents (source_id, body) VALUES (?, ?)').run(sourceId, input.body);
  const extracted = extractFacts(input.body);
  for (const message of extracted.failures) fail('extract', message);
  for (const fact of extracted.facts) {
    const window = FRESHNESS_MS[fact.field] ?? 90 * 24 * 60 * 60 * 1000;
    let expires = now + window;
    if (input.publishedOn) {
      const published = Date.parse(input.publishedOn + 'T00:00:00Z');
      if (Number.isFinite(published)) expires = Math.min(expires, published + window);
    }
    const status = expires <= now ? 'EXPIRED' : 'DRAFT';
    db.prepare(`INSERT INTO knowledge_facts (
      id, asset_id, field, slot, value_text, value_numeric, currency, unit, period, source_id, evidence, evidence_location, status, retrieved_at, expires_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      nid('fct'), input.assetId, fact.field, fact.slot, fact.valueText, fact.valueNumeric, fact.currency, fact.unit, fact.period, sourceId, fact.evidence, fact.evidenceLocation, status, now, expires, now,
    );
    if (status === 'EXPIRED') fail('publish', fieldLabel(fact.field) + ' liegt außerhalb der Frist und wird nicht veröffentlicht.');
  }
  const blocked = reconcile(db, input.assetId, input.kind, now);
  const publicationIds = publishSurvivors(db, input.assetId, input.kind, now, blocked, failures);
  syncStatuses(db, input.assetId, now);
  recordGaps(db, input.assetId, input.kind, input.sourceType, now);
  return { ok: failures.length === 0, publicationIds, failures };
}

function reconcile(db: DB, assetId: string, kind: AssetKind, now: number) {
  const rows = loadFacts(db, assetId).filter((row) => row.status !== 'REJECTED');
  const sourceTypes = new Map(rows.map((row) => [row.sourceId, factSource(db, row.sourceId)]));
  const groups = new Map<string, FactRow[]>();
  for (const row of rows) {
    if (row.expiresAt <= now) continue;
    const key = [row.field, row.slot, row.period, row.currency ?? ''].join('|');
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }
  const blocked = new Set<string>();
  for (const list of groups.values()) {
    const buckets = new Map<string, FactRow[]>();
    for (const row of list) {
      const value = row.valueNumeric ?? row.valueText ?? '';
      const bucket = buckets.get(value) ?? [];
      bucket.push(row);
      buckets.set(value, bucket);
    }
    if (buckets.size < 2) continue;
    const ranked = [...buckets.values()].map((facts) => ({ facts, rank: bestRank(kind, facts, sourceTypes) }));
    const authoritative = ranked.filter((entry) => entry.rank != null).sort((a, b) => a.rank! - b.rank!);
    if (authoritative.length !== 1) {
      const [first, second] = ranked;
      recordConflict(db, assetId, first.facts[0], second.facts[0], 'unresolved', authoritative.length > 1 ? 'equal_rank_disagreement' : 'no_authoritative_source', now);
      for (const row of list) {
        blocked.add(row.id);
        rejectCiting(db, row.id, now);
      }
    } else {
      const winner = authoritative[0];
      for (const entry of ranked) {
        if (entry === winner) continue;
        for (const row of entry.facts) {
          db.prepare("UPDATE knowledge_facts SET status = 'REJECTED' WHERE id = ?").run(row.id);
          rejectCiting(db, row.id, now);
          recordConflict(db, assetId, winner.facts[0], row, 'preferred', 'prefer_ranked_source', now);
        }
      }
    }
  }
  return blocked;
}

function bestRank(kind: AssetKind, facts: FactRow[], sourceTypes: Map<string, string>) {
  let best: number | null = null;
  for (const fact of facts) {
    const value = rank(kind, fact.field, sourceTypes.get(fact.sourceId) ?? '');
    if (value == null) continue;
    best = best == null ? value : Math.min(best, value);
  }
  return best;
}

function recordConflict(db: DB, assetId: string, left: FactRow, right: FactRow, resolution: 'unresolved' | 'preferred', policy: string, now: number) {
  const [a, b] = left.id < right.id ? [left.id, right.id] : [right.id, left.id];
  if (db.prepare('SELECT 1 FROM knowledge_conflicts WHERE left_fact_id = ? AND right_fact_id = ?').get(a, b)) return;
  db.prepare('INSERT INTO knowledge_conflicts (id, asset_id, field, left_fact_id, right_fact_id, resolution, policy, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(nid('cnf'), assetId, left.field, a, b, resolution, policy, now);
}

function rejectCiting(db: DB, factId: string, now: number) {
  const pubs = db.prepare(`SELECT p.id AS id FROM knowledge_publications p
    JOIN knowledge_statements s ON s.publication_id = p.id
    JOIN knowledge_statement_facts f ON f.statement_id = s.id
    WHERE f.fact_id = ? AND p.status IN ('VERIFIED', 'PENDING_REVIEW', 'DRAFT')`).all(factId) as { id: string }[];
  for (const pub of pubs) db.prepare("UPDATE knowledge_publications SET status = 'REJECTED', updated_at = ? WHERE id = ?").run(now, pub.id);
}

function publishSurvivors(db: DB, assetId: string, kind: AssetKind, now: number, blocked: Set<string>, failures: string[]) {
  const rows = loadFacts(db, assetId).filter((fact) => !blocked.has(fact.id) && fact.expiresAt > now && fact.status !== 'REJECTED' && fact.status !== 'EXPIRED' && rank(kind, fact.field, factSource(db, fact.sourceId)) != null);
  const ids: string[] = [];
  for (const fact of rows) {
    const draft = explainFact(toExplain(fact));
    if (!draft) continue;
    const created = createPublication(db, assetId, [fact], null, draft, now, isAutoPublishable(fact.field, fact.valueText));
    if (created) ids.push(created);
    else if (created === false) failures.push('Eine Aussage hat die Prüfung nicht bestanden.');
  }
  for (const spec of calculationsFor(rows)) {
    const computed = spec.compute();
    if (!computed.ok) {
      failures.push('Rechnung ' + spec.method + ' nicht möglich: ' + computed.reason);
      db.prepare('INSERT INTO knowledge_failures (asset_id, stage, message, created_at) VALUES (?, ?, ?, ?)').run(assetId, 'calculate', spec.method + ': ' + computed.reason, now);
      continue;
    }
    const calcId = nid('cal');
    const statement = explainCalculation(computed.method, computed.result, computed.period, spec.facts.map(toExplain), calcId);
    if (!statement) continue;
    db.prepare('INSERT INTO knowledge_calculations (id, asset_id, method, result, currency, unit, period, status, calculated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(calcId, assetId, computed.method, computed.result, computed.currency, computed.unit, computed.period, 'DRAFT', now);
    spec.roles.forEach((role, index) => db.prepare('INSERT INTO knowledge_calculation_inputs (calculation_id, fact_id, role) VALUES (?, ?, ?)').run(calcId, spec.facts[index].id, role));
    const created = createPublication(db, assetId, spec.facts, { id: calcId, method: computed.method, result: computed.result, inputs: spec.roles.map((role, index) => ({ role, factId: spec.facts[index].id })) }, statement, now, false);
    if (created) ids.push(created);
    if (created === false) failures.push('Eine Rechnung hat die Prüfung nicht bestanden.');
  }
  return ids;
}

function calculationsFor(rows: FactRow[]) {
  const pick = (field: string) => {
    const found = rows.filter((row) => row.field === field);
    return found.length === 1 ? found[0] : null;
  };
  const many = (field: string) => rows.filter((row) => row.field === field);
  const out: { method: string; facts: FactRow[]; roles: string[]; compute: () => ReturnType<typeof marketCap> }[] = [];
  const price = pick('price');
  const shares = pick('shares_outstanding');
  const eps = pick('eps');
  const supply = pick('circulating_supply');
  const part = pick('holding_value');
  const total = pick('total_net_assets');
  const start = pick('period_start_value');
  const end = pick('period_end_value');
  const revenues = many('revenue');
  if (price && shares) out.push({ method: 'market_cap', facts: [price, shares], roles: ['price', 'shares'], compute: () => marketCap(asCalc(price), asCalc(shares)) });
  if (price && eps) out.push({ method: 'pe_ratio', facts: [price, eps], roles: ['price', 'eps'], compute: () => peRatio(asCalc(price), asCalc(eps)) });
  if (revenues.length === 2) {
    const [a, b] = [...revenues].sort((x, y) => x.period.localeCompare(y.period));
    out.push({ method: 'revenue_growth', facts: [b, a], roles: ['current', 'prior'], compute: () => revenueGrowth(asCalc(b), asCalc(a)) });
  } else if (revenues.length > 2) {
    out.push({ method: 'revenue_growth', facts: [], roles: [], compute: () => ({ ok: false, reason: 'ambiguous_inputs' }) });
  }
  if (part && total && many('holding_weight').length === 0) out.push({ method: 'weight', facts: [part, total], roles: ['part', 'total'], compute: () => portfolioWeight(asCalc(part), asCalc(total)) });
  if (price && supply) out.push({ method: 'crypto_market_cap', facts: [price, supply], roles: ['price', 'supply'], compute: () => cryptoMarketCap(asCalc(price), asCalc(supply)) });
  if (start && end) out.push({ method: 'performance', facts: [start, end], roles: ['start', 'end'], compute: () => performance(asCalc(start), asCalc(end)) });
  return out;
}

function createPublication(db: DB, assetId: string, facts: FactRow[], calc: { id: string; method: string; result: string; inputs: { role: string; factId: string }[] } | null, statement: StatementDraft, now: number, auto: boolean) {
  if (db.prepare(`SELECT 1 AS ok FROM knowledge_statements s JOIN knowledge_publications p ON p.id = s.publication_id WHERE p.asset_id = ? AND s.text = ? AND p.status IN ('VERIFIED', 'PENDING_REVIEW')`).get(assetId, statement.text)) return null;
  const sources = facts.map((fact) => loadSource(db, fact.sourceId));
  const draft: Draft = {
    now,
    statements: [statement],
    facts,
    sources,
    calculations: calc ? [calc] : [],
  };
  const result = validateDraft(draft);
  const publicationId = nid('pub');
  const status = !result.ok ? 'REJECTED' : auto ? 'VERIFIED' : 'PENDING_REVIEW';
  db.prepare('INSERT INTO knowledge_publications (id, asset_id, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').run(publicationId, assetId, status, now, now);
  const statementId = nid('stm');
  db.prepare('INSERT INTO knowledge_statements (id, publication_id, ordinal, template, text, period) VALUES (?, ?, 0, ?, ?, ?)').run(statementId, publicationId, statement.template, statement.text, statement.period);
  for (const factId of statement.factIds) db.prepare('INSERT INTO knowledge_statement_facts (statement_id, fact_id) VALUES (?, ?)').run(statementId, factId);
  if (calc) db.prepare('INSERT INTO knowledge_statement_calculations (statement_id, calculation_id) VALUES (?, ?)').run(statementId, calc.id);
  for (const check of result.checks) db.prepare('INSERT INTO knowledge_validations (publication_id, check_name, passed, detail, checked_at) VALUES (?, ?, ?, ?, ?)').run(publicationId, check.name, check.passed ? 1 : 0, check.detail, now);
  return result.ok ? publicationId : false;
}

function syncStatuses(db: DB, assetId: string, now: number) {
  const facts = db.prepare('SELECT id, status, expires_at FROM knowledge_facts WHERE asset_id = ?').all(assetId) as { id: string; status: string; expires_at: number }[];
  for (const fact of facts) {
    if (fact.status === 'REJECTED') continue;
    if (fact.expires_at <= now) {
      db.prepare("UPDATE knowledge_facts SET status = 'EXPIRED' WHERE id = ?").run(fact.id);
      continue;
    }
    const pubs = db.prepare(`SELECT p.status AS status FROM knowledge_publications p
      JOIN knowledge_statements s ON s.publication_id = p.id
      JOIN knowledge_statement_facts f ON f.statement_id = s.id
      WHERE f.fact_id = ?`).all(fact.id) as { status: string }[];
    const statuses = pubs.map((p) => p.status);
    const next = statuses.includes('VERIFIED') ? 'VERIFIED' : statuses.includes('PENDING_REVIEW') ? 'PENDING_REVIEW' : 'DRAFT';
    db.prepare('UPDATE knowledge_facts SET status = ? WHERE id = ?').run(next, fact.id);
  }
  const calcs = db.prepare('SELECT id FROM knowledge_calculations WHERE asset_id = ?').all(assetId) as { id: string }[];
  for (const calc of calcs) {
    const pubs = db.prepare(`SELECT p.status AS status FROM knowledge_publications p
      JOIN knowledge_statements s ON s.publication_id = p.id
      JOIN knowledge_statement_calculations c ON c.statement_id = s.id
      WHERE c.calculation_id = ?`).all(calc.id) as { status: string }[];
    const statuses = pubs.map((p) => p.status);
    const next = statuses.includes('VERIFIED') ? 'VERIFIED' : statuses.includes('PENDING_REVIEW') ? 'PENDING_REVIEW' : statuses.includes('REJECTED') ? 'REJECTED' : 'DRAFT';
    db.prepare('UPDATE knowledge_calculations SET status = ? WHERE id = ?').run(next, calc.id);
  }
}

function recordGaps(db: DB, assetId: string, kind: AssetKind, sourceTypeName: string, now: number) {
  const present = new Set((db.prepare("SELECT field FROM knowledge_facts WHERE asset_id = ? AND status IN ('DRAFT', 'PENDING_REVIEW', 'VERIFIED')").all(assetId) as { field: string }[]).map((row) => row.field));
  for (const field of expectedGaps(kind, sourceTypeName, present)) {
    db.prepare('INSERT INTO knowledge_gaps (asset_id, field, reason, recorded_at) VALUES (?, ?, ?, ?) ON CONFLICT(asset_id, field) DO UPDATE SET reason = excluded.reason, recorded_at = excluded.recorded_at').run(assetId, field, 'missing_after_retrieval', now);
  }
  if (present.has('revenue')) db.prepare("DELETE FROM knowledge_gaps WHERE asset_id = ? AND field = 'revenue'").run(assetId);
  if (present.has('holding_name')) db.prepare("DELETE FROM knowledge_gaps WHERE asset_id = ? AND field = 'holdings'").run(assetId);
  if (present.has('circulating_supply')) db.prepare("DELETE FROM knowledge_gaps WHERE asset_id = ? AND field = 'circulating_supply'").run(assetId);
}

export function approvePublication(db: DB, publicationId: string, reviewer: string, now: number) {
  const name = reviewer.trim();
  if (!name || name.length > 80) return { ok: false as const, reason: 'reviewer' };
  return tx(db, () => {
    const pub = db.prepare('SELECT id, asset_id, status FROM knowledge_publications WHERE id = ?').get(publicationId) as { id: string; asset_id: string; status: string } | undefined;
    if (!pub || pub.status !== 'PENDING_REVIEW') return { ok: false as const, reason: 'not_pending' };
    const draft = loadDraft(db, publicationId, now);
    const result = validateDraft(draft);
    for (const check of result.checks) db.prepare('INSERT INTO knowledge_validations (publication_id, check_name, passed, detail, checked_at) VALUES (?, ?, ?, ?, ?)').run(publicationId, check.name, check.passed ? 1 : 0, check.detail, now);
    if (!result.ok) {
      db.prepare("UPDATE knowledge_publications SET status = 'REJECTED', updated_at = ? WHERE id = ?").run(now, publicationId);
      db.prepare('INSERT INTO knowledge_reviews (id, publication_id, reviewer, decision, created_at) VALUES (?, ?, ?, ?, ?)').run(nid('rev'), publicationId, name, 'rejected', now);
      syncStatuses(db, pub.asset_id, now);
      return { ok: false as const, reason: 'validation' };
    }
    db.prepare("UPDATE knowledge_publications SET status = 'VERIFIED', updated_at = ? WHERE id = ?").run(now, publicationId);
    db.prepare('INSERT INTO knowledge_reviews (id, publication_id, reviewer, decision, created_at) VALUES (?, ?, ?, ?, ?)').run(nid('rev'), publicationId, name, 'approved', now);
    syncStatuses(db, pub.asset_id, now);
    return { ok: true as const };
  });
}

export function expireKnowledge(db: DB, now: number) {
  tx(db, () => {
    db.prepare("UPDATE knowledge_facts SET status = 'EXPIRED' WHERE status IN ('VERIFIED', 'PENDING_REVIEW', 'DRAFT') AND expires_at <= ?").run(now);
    db.prepare(`UPDATE knowledge_publications SET status = 'EXPIRED', updated_at = ?
      WHERE status IN ('VERIFIED', 'PENDING_REVIEW') AND id IN (
        SELECT s.publication_id FROM knowledge_statements s
        JOIN knowledge_statement_facts f ON f.statement_id = s.id
        JOIN knowledge_facts fact ON fact.id = f.fact_id
        WHERE fact.status = 'EXPIRED'
      )`).run(now);
  });
}

export function readKnowledge(db: DB, assetId: string, now: number): KnowledgeView {
  if (ASSET_ID.test(assetId)) expireKnowledge(db, now);
  const empty = (state: KnowledgeView['state'], headline: string): KnowledgeView => ({
    assetId, state, headline, notice: NOTICE, updatedAt: null, pendingReview: false, statements: [], unavailable: [], expired: [], disagreements: [],
  });
  if (!ASSET_ID.test(assetId)) return empty('unavailable', 'Zuverlässige Angaben sind derzeit nicht verfügbar.');
  const statements = db.prepare(`SELECT s.id AS id, s.text AS text, s.period AS period, p.updated_at AS updated_at, c.method AS method
    FROM knowledge_statements s
    JOIN knowledge_publications p ON p.id = s.publication_id
    LEFT JOIN knowledge_statement_calculations sc ON sc.statement_id = s.id
    LEFT JOIN knowledge_calculations c ON c.id = sc.calculation_id
    WHERE p.asset_id = ? AND p.status = 'VERIFIED'
    ORDER BY p.updated_at, s.ordinal`).all(assetId) as { id: string; text: string; period: string; updated_at: number; method: string | null }[];
  const viewStatements = statements.map((statement) => {
    const factRows = (db.prepare('SELECT f.* FROM knowledge_facts f JOIN knowledge_statement_facts sf ON sf.fact_id = f.id WHERE sf.statement_id = ?').all(statement.id) as Record<string, unknown>[]).map(mapFact);
    const sources = new Map<string, KnowledgeView['statements'][number]['sources'][number]>();
    for (const fact of factRows) {
      const source = db.prepare('SELECT url, source_type, published_on, retrieved_at FROM knowledge_sources WHERE id = ?').get(fact.sourceId) as { url: string; source_type: string; published_on: string | null; retrieved_at: number } | undefined;
      if (source && source.url.startsWith('https://')) sources.set(source.url, { url: source.url, sourceType: source.source_type, sourceLabel: SOURCE_LABEL[source.source_type] ?? source.source_type, publishedOn: source.published_on, retrievedAt: source.retrieved_at });
    }
    return {
      id: statement.id,
      text: statement.text,
      factIds: factRows.map((fact) => fact.id),
      period: statement.period || null,
      method: statement.method ? METHOD_TEXT[statement.method] ?? null : null,
      facts: factRows.map((fact) => ({ id: fact.id, field: fact.field, label: fieldLabel(fact.field), value: fact.valueNumeric ?? fact.valueText ?? '', currency: fact.currency, unit: fact.unit, period: fact.period || null })),
      sources: [...sources.values()],
    };
  });
  const pending = !!db.prepare("SELECT 1 FROM knowledge_publications WHERE asset_id = ? AND status = 'PENDING_REVIEW'").get(assetId);
  const gaps = db.prepare('SELECT field FROM knowledge_gaps WHERE asset_id = ?').all(assetId) as { field: string }[];
  const unavailable = gaps.filter((gap) => coverage(db, assetId, gap.field) === 'none').map((gap) => ({ field: gap.field, label: fieldLabel(gap.field) }));
  const expired = gaps.filter((gap) => coverage(db, assetId, gap.field) === 'expired').map((gap) => ({ field: gap.field, label: fieldLabel(gap.field) }));
  const conflictRows = db.prepare(`SELECT c.field AS field, c.resolution AS resolution, lf.status AS left_status, rf.status AS right_status, ls.url AS left_url, rs.url AS right_url
    FROM knowledge_conflicts c
    JOIN knowledge_facts lf ON lf.id = c.left_fact_id
    JOIN knowledge_facts rf ON rf.id = c.right_fact_id
    JOIN knowledge_sources ls ON ls.id = lf.source_id
    JOIN knowledge_sources rs ON rs.id = rf.source_id
    WHERE c.asset_id = ?`).all(assetId) as { field: string; resolution: 'unresolved' | 'preferred'; left_status: string; right_status: string; left_url: string; right_url: string }[];
  const disagreements = conflictRows.map((row) => {
    const preferred = row.left_status === 'REJECTED' ? row.right_url : row.left_url;
    return {
      field: row.field,
      label: fieldLabel(row.field),
      resolution: row.resolution,
      urls: [row.left_url, row.right_url],
      preferredUrl: row.resolution === 'preferred' ? preferred : null,
    };
  });
  const updatedAt = viewStatements.reduce<number | null>((max, statement) => {
    const at = statements.find((item) => item.id === statement.id)?.updated_at ?? null;
    return at == null ? max : max == null ? at : Math.max(max, at);
  }, null);
  const state: KnowledgeView['state'] = viewStatements.length ? 'verified' : pending ? 'pending' : expired.length ? 'expired' : 'unavailable';
  const headline = state === 'verified' ? 'Geprüfte Angaben' : state === 'pending' ? 'Angaben werden geprüft und stehen noch nicht als belegt.' : state === 'expired' ? 'Die vorhandene Angabe ist nicht mehr aktuell.' : 'Zuverlässige Angaben sind derzeit nicht verfügbar.';
  return {
    assetId, state, headline, notice: NOTICE, updatedAt, pendingReview: pending,     statements: viewStatements, unavailable, expired, disagreements,
  };
}

function coverage(db: DB, assetId: string, field: string) {
  const look = field === 'holdings' ? 'holding_name' : field;
  const rows = db.prepare('SELECT status FROM knowledge_facts WHERE asset_id = ? AND field = ?').all(assetId, look) as { status: string }[];
  if (rows.some((row) => row.status === 'VERIFIED')) return 'verified';
  if (rows.some((row) => row.status === 'PENDING_REVIEW')) return 'pending';
  if (rows.some((row) => row.status === 'EXPIRED')) return 'expired';
  return 'none';
}

function loadFacts(db: DB, assetId: string) {
  return (db.prepare('SELECT * FROM knowledge_facts WHERE asset_id = ?').all(assetId) as Record<string, unknown>[]).map(mapFact);
}

function loadSource(db: DB, sourceId: string) {
  const row = db.prepare('SELECT s.*, d.body AS body FROM knowledge_sources s LEFT JOIN knowledge_documents d ON d.source_id = s.id WHERE s.id = ?').get(sourceId) as { id: string; url: string; source_type: string; published_on: string | null; retrieved_at: number; retrieval_status: string; body: string | null };
  return { id: row.id, url: row.url, sourceType: row.source_type, publishedOn: row.published_on, retrievedAt: row.retrieved_at, retrievalStatus: row.retrieval_status, body: row.body };
}

function factSource(db: DB, sourceId: string) {
  return (db.prepare('SELECT source_type FROM knowledge_sources WHERE id = ?').get(sourceId) as { source_type: string }).source_type;
}

function loadDraft(db: DB, publicationId: string, now: number): Draft {
  const assetId = (db.prepare('SELECT asset_id FROM knowledge_publications WHERE id = ?').get(publicationId) as { asset_id: string }).asset_id;
  const statements = db.prepare('SELECT id, template, text, period FROM knowledge_statements WHERE publication_id = ? ORDER BY ordinal').all(publicationId) as { id: string; template: string; text: string; period: string }[];
  const facts = loadFacts(db, assetId);
  const used = new Set(statements.flatMap((statement) => (db.prepare('SELECT fact_id FROM knowledge_statement_facts WHERE statement_id = ?').all(statement.id) as { fact_id: string }[]).map((row) => row.fact_id)));
  const calcs = statements.flatMap((statement) => {
    const link = db.prepare('SELECT calculation_id FROM knowledge_statement_calculations WHERE statement_id = ?').get(statement.id) as { calculation_id: string } | undefined;
    if (!link) return [];
    const calc = db.prepare('SELECT id, method, result FROM knowledge_calculations WHERE id = ?').get(link.calculation_id) as { id: string; method: string; result: string };
    const inputs = db.prepare('SELECT role, fact_id FROM knowledge_calculation_inputs WHERE calculation_id = ?').all(calc.id) as { role: string; fact_id: string }[];
    for (const input of inputs) used.add(input.fact_id);
    return [{ id: calc.id, method: calc.method, result: calc.result, inputs: inputs.map((input) => ({ role: input.role, factId: input.fact_id })) }];
  });
  const selected = facts.filter((fact) => used.has(fact.id));
  const sources = [...new Set(selected.map((fact) => fact.sourceId))].map((id) => loadSource(db, id));
  return {
    now,
    facts: selected,
    sources,
    calculations: calcs,
    statements: statements.map((statement) => ({
      template: statement.template,
      text: statement.text,
      period: statement.period,
      factIds: (db.prepare('SELECT fact_id FROM knowledge_statement_facts WHERE statement_id = ?').all(statement.id) as { fact_id: string }[]).map((row) => row.fact_id),
      calculationId: (db.prepare('SELECT calculation_id FROM knowledge_statement_calculations WHERE statement_id = ?').get(statement.id) as { calculation_id: string } | undefined)?.calculation_id ?? null,
    })),
  };
}

function mapFact(row: Record<string, unknown>): FactRow {
  return {
    id: String(row.id),
    asset_id: String(row.asset_id),
    field: String(row.field),
    slot: String(row.slot ?? ''),
    valueText: row.value_text == null ? null : String(row.value_text),
    valueNumeric: row.value_numeric == null ? null : String(row.value_numeric),
    currency: row.currency == null ? null : String(row.currency),
    unit: row.unit == null ? null : String(row.unit),
    period: String(row.period ?? ''),
    sourceId: String(row.source_id),
    evidence: String(row.evidence),
    status: String(row.status),
    expiresAt: Number(row.expires_at),
    retrieved_at: Number(row.retrieved_at),
    created_at: Number(row.created_at),
  };
}

function toExplain(fact: FactRow): ExplainFact {
  return { id: fact.id, field: fact.field, slot: fact.slot, valueText: fact.valueText, valueNumeric: fact.valueNumeric, currency: fact.currency, unit: fact.unit, period: fact.period };
}

function asCalc(fact: FactRow): CalcFact {
  return { field: fact.field, valueNumeric: fact.valueNumeric, currency: fact.currency, unit: fact.unit, period: fact.period };
}
