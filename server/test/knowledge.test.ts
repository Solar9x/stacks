import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { cryptoMarketCap, marketCap, peRatio, performance, portfolioWeight, revenueGrowth } from '../src/knowledge/calculate';
import { approvePublication, ingestDocument, ingestFromUrl, readKnowledge, type IngestInput } from '../src/knowledge/service';
import { setup } from './helpers';

let s: ReturnType<typeof setup>;
const now = () => s.clock.now();

beforeEach(() => {
  s = setup();
});

function input(over: Partial<IngestInput> = {}): IngestInput {
  return {
    assetId: 'AAPL:NASDAQ',
    kind: 'stock',
    name: 'Apple',
    url: 'https://www.sec.gov/Archives/example',
    sourceType: 'filing',
    title: 'Form 10-K',
    publisher: 'SEC',
    publishedOn: '2026-11-01',
    allowedHosts: ['www.sec.gov'],
    body: '[fact:legal_name] NurQuelle GmbH',
    ...over,
  };
}

const text = (asset = 'AAPL:NASDAQ') => JSON.stringify(readKnowledge(s.db, asset, now()));

describe('knowledge calculations never invent a missing number', () => {
  it('refuses missing inputs instead of treating them as zero', () => {
    expect(marketCap(null, { field: 'shares_outstanding', valueNumeric: '3', currency: null, unit: 'shares', period: '2026' })).toMatchObject({ ok: false, reason: 'missing_input' });
    expect(marketCap({ field: 'price', valueNumeric: '10', currency: 'USD', unit: null, period: '2026' }, null).ok).toBe(false);
    expect(revenueGrowth(null, { field: 'revenue', valueNumeric: '0', currency: 'USD', unit: null, period: '2023' })).toMatchObject({ ok: false, reason: 'missing_input' });
    expect(peRatio({ field: 'price', valueNumeric: '10', currency: 'USD', unit: null, period: '2026' }, { field: 'eps', valueNumeric: '0', currency: 'USD', unit: null, period: '2026' })).toMatchObject({ ok: false, reason: 'eps_not_positive' });
    expect(portfolioWeight({ field: 'holding_value', valueNumeric: '5', currency: 'USD', unit: null, period: '2026' }, { field: 'total_net_assets', valueNumeric: '0', currency: 'USD', unit: null, period: '2026' })).toMatchObject({ ok: false, reason: 'total_not_positive' });
    expect(performance({ field: 'period_start_value', valueNumeric: '0', currency: 'EUR', unit: null, period: '2023' }, { field: 'period_end_value', valueNumeric: '10', currency: 'EUR', unit: null, period: '2024' })).toMatchObject({ ok: false, reason: 'start_is_zero' });
    expect(cryptoMarketCap(null, { field: 'circulating_supply', valueNumeric: '100', currency: null, unit: 'tokens', period: '2026' }).ok).toBe(false);
  });

  it('keeps currency and period constraints', () => {
    const prior = { field: 'revenue', valueNumeric: '100', currency: 'USD', unit: null, period: '2023' };
    expect(revenueGrowth({ ...prior, period: '2024', valueNumeric: '150', currency: 'EUR' }, prior)).toMatchObject({ ok: false, reason: 'currency_mismatch' });
    expect(revenueGrowth({ ...prior, period: '2023', valueNumeric: '150' }, prior)).toMatchObject({ ok: false, reason: 'period_mismatch' });
    expect(revenueGrowth({ ...prior, period: '2024', valueNumeric: '150' }, { ...prior, valueNumeric: '0' })).toMatchObject({ ok: false, reason: 'prior_is_zero' });
    const grown = revenueGrowth({ ...prior, period: '2024', valueNumeric: '150' }, prior);
    expect(grown).toMatchObject({ ok: true, result: '50', unit: 'percent', currency: 'USD', period: '2023/2024' });
    const cap = marketCap({ field: 'price', valueNumeric: '200', currency: 'USD', unit: null, period: '2026-11-01' }, { field: 'shares_outstanding', valueNumeric: '3', currency: null, unit: 'shares', period: '2026' });
    expect(cap).toMatchObject({ ok: true, result: '600', currency: 'USD' });
  });
});

describe('knowledge publication gate', () => {
  it('publishes a name only from the source text and shows the citation', () => {
    const saved = ingestDocument(s.db, input(), now());
    expect(saved.ok).toBe(true);
    const view = readKnowledge(s.db, 'AAPL:NASDAQ', now());
    expect(view.state).toBe('verified');
    expect(view.statements).toHaveLength(1);
    expect(view.statements[0].text).toBe('Der Name in der Quelle lautet „NurQuelle GmbH“.');
    expect(view.statements[0].factIds.length).toBe(1);
    expect(view.statements[0].sources[0].url).toBe('https://www.sec.gov/Archives/example');
    expect(view.statements[0].sources[0].publishedOn).toBe('2026-11-01');
    expect(text()).not.toContain('iPhone');
    expect(text()).not.toContain('1976');
  });

  it('does not publish a sentence smuggled into the name', () => {
    ingestDocument(s.db, input({ body: '[fact:legal_name] Apple Inc. was founded in 1976 and competes with Samsung' }), now());
    expect(text()).not.toContain('1976');
    expect(text()).not.toContain('Samsung');
    expect(text()).not.toContain('founded');
  });

  it('keeps a reported number unpublished until a person approves it', () => {
    const saved = ingestDocument(s.db, input({ body: '[fact:revenue period=2024 currency=USD] 391035000111' }), now());
    expect(text()).not.toContain('391035000111');
    expect(readKnowledge(s.db, 'AAPL:NASDAQ', now()).state).toBe('pending');
    const approved = approvePublication(s.db, saved.publicationIds[0], 'ada', now());
    expect(approved.ok).toBe(true);
    const view = readKnowledge(s.db, 'AAPL:NASDAQ', now());
    expect(view.state).toBe('verified');
    expect(view.statements[0].text).toContain('391035000111 USD');
    expect(view.statements[0].text).toContain('2024');
    expect(view.statements[0].facts[0].value).toBe('391035000111');
  });

  it('rejects a fabricated number, a wrong period, a broken citation and evidence that is not in the source', () => {
    const invented = ingestDocument(s.db, input({ body: '[fact:revenue period=2024 currency=USD] 391035000111' }), now());
    s.db.prepare("UPDATE knowledge_statements SET text = text || ' Dazu 1976.' WHERE publication_id = ?").run(invented.publicationIds[0]);
    expect(approvePublication(s.db, invented.publicationIds[0], 'ada', now()).ok).toBe(false);
    expect(text()).not.toContain('1976');

    const shifted = ingestDocument(s.db, input({ assetId: 'DIS:NYSE', body: '[fact:revenue period=2024 currency=USD] 391035000111' }), now());
    s.db.prepare("UPDATE knowledge_statements SET text = 'Der Umsatz für 2025 beträgt 391035000111 USD.' WHERE publication_id = ?").run(shifted.publicationIds[0]);
    expect(approvePublication(s.db, shifted.publicationIds[0], 'ada', now()).ok).toBe(false);
    expect(text('DIS:NYSE')).not.toContain('2025');

    const uncited = ingestDocument(s.db, input({ assetId: 'NKE:NYSE', body: '[fact:revenue period=2024 currency=USD] 391035000111' }), now());
    s.db.prepare('DELETE FROM knowledge_statement_facts WHERE statement_id IN (SELECT id FROM knowledge_statements WHERE publication_id = ?)').run(uncited.publicationIds[0]);
    expect(approvePublication(s.db, uncited.publicationIds[0], 'ada', now()).ok).toBe(false);

    const again = ingestDocument(s.db, input({ assetId: 'MSFT:NASDAQ', body: '[fact:revenue period=2024 currency=USD] 808080808' }), now());
    const fact = s.db.prepare("SELECT id FROM knowledge_facts WHERE asset_id = 'MSFT:NASDAQ'").get() as { id: string };
    s.db.prepare("UPDATE knowledge_facts SET evidence = 'nicht im dokument' WHERE id = ?").run(fact.id);
    expect(approvePublication(s.db, again.publicationIds[0], 'ada', now()).ok).toBe(false);
    expect(text('MSFT:NASDAQ')).not.toContain('808080808');
  });

  it('withholds contradictory filings and records the disagreement', () => {
    ingestDocument(s.db, input({ body: '[fact:revenue period=2024 currency=USD] 111111111' }), now());
    ingestDocument(s.db, input({ url: 'https://www.sec.gov/Archives/other', body: '[fact:revenue period=2024 currency=USD] 222222222' }), now());
    const view = readKnowledge(s.db, 'AAPL:NASDAQ', now());
    expect(view.statements).toHaveLength(0);
    expect(text()).not.toContain('111111111');
    expect(text()).not.toContain('222222222');
    expect(view.disagreements[0]).toMatchObject({ field: 'revenue', resolution: 'unresolved' });
    expect(view.disagreements[0].urls).toHaveLength(2);
  });

  it('prefers the filing over an unranked source and does not show the rejected number', () => {
    ingestDocument(s.db, input({ sourceType: 'factsheet', body: '[fact:revenue period=2024 currency=USD] 333333333' }), now());
    const saved = ingestDocument(s.db, input({ body: '[fact:revenue period=2024 currency=USD] 444444444' }), now());
    approvePublication(s.db, saved.publicationIds[0], 'ada', now());
    const view = readKnowledge(s.db, 'AAPL:NASDAQ', now());
    expect(text()).toContain('444444444');
    expect(text()).not.toContain('333333333');
    expect(view.disagreements[0].resolution).toBe('preferred');
    expect(view.disagreements[0].preferredUrl).toBe('https://www.sec.gov/Archives/example');
  });

  it('does not calculate across currencies or from a zero prior, and market cap uses both inputs', () => {
    ingestDocument(s.db, input({ body: '[fact:revenue period=2023 currency=USD] 100\n[fact:revenue period=2024 currency=EUR] 150' }), now());
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM knowledge_calculations WHERE asset_id = 'AAPL:NASDAQ'").get()).toEqual({ n: 0 });

    ingestDocument(s.db, input({ assetId: 'KO:NYSE', body: '[fact:revenue period=2023 currency=USD] 0\n[fact:revenue period=2024 currency=USD] 10' }), now());
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM knowledge_calculations WHERE asset_id = 'KO:NYSE'").get()).toEqual({ n: 0 });

    const saved = ingestDocument(s.db, input({ assetId: 'NVDA:NASDAQ', body: '[fact:price period=2026-11-01 currency=USD] 200\n[fact:shares_outstanding period=2026 unit=shares] 3' }), now());
    const cap = saved.publicationIds.map((id) => s.db.prepare('SELECT s.text AS text FROM knowledge_statements s WHERE s.publication_id = ?').get(id) as { text: string }).find((row) => row.text.includes('Börsenwert'));
    expect(cap?.text).toContain('600 USD');
    expect(text('NVDA:NASDAQ')).not.toContain('600');
    const pub = s.db.prepare("SELECT p.id AS id FROM knowledge_publications p JOIN knowledge_statements s ON s.publication_id = p.id WHERE p.asset_id = 'NVDA:NASDAQ' AND s.text LIKE '%Börsenwert%'").get() as { id: string };
    expect(approvePublication(s.db, pub.id, 'ada', now()).ok).toBe(true);
    expect(text('NVDA:NASDAQ')).toContain('600 USD');

    ingestDocument(s.db, input({ assetId: 'AMZN:NASDAQ', body: '[fact:price period=2026-11-01 currency=USD] 200' }), now());
    expect(s.db.prepare("SELECT COUNT(*) AS n FROM knowledge_calculations WHERE asset_id = 'AMZN:NASDAQ'").get()).toEqual({ n: 0 });
    expect(text('AMZN:NASDAQ')).not.toContain('0 USD');
  });

  it('drops an expired filing instead of showing it as current', () => {
    ingestDocument(s.db, input({ publishedOn: '2020-01-01', body: '[fact:revenue period=2019 currency=USD] 777777777' }), now());
    const view = readKnowledge(s.db, 'AAPL:NASDAQ', now());
    expect(view.state).toBe('expired');
    expect(text()).not.toContain('777777777');
    expect(view.expired.map((item) => item.field)).toContain('revenue');
  });

  it('expires a previously verified name after its freshness window', () => {
    ingestDocument(s.db, input(), now());
    expect(readKnowledge(s.db, 'AAPL:NASDAQ', now()).state).toBe('verified');
    s.clock.advance(366 * 24 * 60 * 60 * 1000);
    const view = readKnowledge(s.db, 'AAPL:NASDAQ', now());
    expect(view.statements).toHaveLength(0);
    expect(text()).not.toContain('NurQuelle');
    expect(s.db.prepare("SELECT status FROM knowledge_publications WHERE asset_id = 'AAPL:NASDAQ'").get()).toEqual({ status: 'EXPIRED' });
  });

  it('reports missing ETF holdings and ignores unsourced crypto tokenomics', () => {
    ingestDocument(s.db, input({ assetId: 'SPY:NYSE', kind: 'etf', sourceType: 'factsheet', url: 'https://www.ssga.com/spy', allowedHosts: ['www.ssga.com'], body: 'This fund holds 500 companies including Apple.' }), now());
    const etf = readKnowledge(s.db, 'SPY:NYSE', now());
    expect(etf.unavailable.map((item) => item.field)).toContain('holdings');
    expect(JSON.stringify(etf)).not.toContain('Apple');
    expect(JSON.stringify(etf)).not.toContain('500');

    ingestDocument(s.db, input({ assetId: 'BTC', kind: 'crypto', sourceType: 'whitepaper', url: 'https://bitcoin.org/bitcoin.pdf', allowedHosts: ['bitcoin.org'], body: 'Max supply is 21000000 and the team owns 30%.' }), now());
    const coin = readKnowledge(s.db, 'BTC', now());
    expect(coin.unavailable.map((item) => item.field)).toContain('circulating_supply');
    expect(JSON.stringify(coin)).not.toContain('21000000');
    expect(JSON.stringify(coin)).not.toContain('30');
  });

  it('does not replace a failed retrieval with a guess', async () => {
    const fetchImpl = (async () => new Response('', { status: 503 })) as typeof fetch;
    const saved = await ingestFromUrl(s.db, input({ body: undefined }), fetchImpl, now());
    expect(saved.ok).toBe(false);
    expect(readKnowledge(s.db, 'AAPL:NASDAQ', now()).state).toBe('unavailable');
    expect(s.db.prepare("SELECT stage FROM knowledge_failures WHERE asset_id = 'AAPL:NASDAQ'").get()).toEqual({ stage: 'retrieve' });
  });

  it('rejects a source that is not on the allow list', () => {
    const saved = ingestDocument(s.db, input({ url: 'https://example.com/post', allowedHosts: ['www.sec.gov'], sourceType: 'blog' }), now());
    expect(saved.ok).toBe(false);
    expect(text()).not.toContain('NurQuelle');
  });
});

describe('knowledge API', () => {
  it('serves an explicit unavailable state and no curated company blurb', async () => {
    const app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now });
    const registered = await (await app.request('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'lena_k', password: 'sicheres-passwort' }) })).json() as { token: string };
    const denied = await app.request('/api/knowledge/' + encodeURIComponent('AAPL:NASDAQ'));
    expect(denied.status).toBe(401);
    const knowledge = await app.request('/api/knowledge/' + encodeURIComponent('AAPL:NASDAQ'), { headers: { Authorization: 'Bearer ' + registered.token } });
    expect(knowledge.status).toBe(200);
    const body = await knowledge.json() as { state: string; statements: unknown[]; headline: string };
    expect(body.state).toBe('unavailable');
    expect(body.statements).toEqual([]);
    expect(body.headline).toContain('nicht verfügbar');
    s.provider.set('AAPL:NASDAQ', '100');
    const instrument = await app.request('/api/market/instrument/' + encodeURIComponent('AAPL:NASDAQ'), { headers: { Authorization: 'Bearer ' + registered.token } });
    const inst = await instrument.json() as { about: string | null };
    expect(inst.about).toBeNull();
    expect(JSON.stringify(inst)).not.toContain('iPhones');
  });
});
