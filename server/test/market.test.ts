import { describe, expect, it } from 'vitest';
import { freshness, MarketService } from '../src/market/service';
import { normalizeCurrency, parseQuote, TwelveDataProvider, venueTimeToMs } from '../src/market/twelvedata';
import { scheduleState, VENUES } from '../src/market/hours';
import { setup } from './helpers';

// Real response captured from https://api.twelvedata.com/quote?symbol=AAPL (2026-11-02).
const SAMPLE = { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', mic_code: 'XNGS', currency: 'USD', datetime: '2026-11-02', timestamp: 1793629800, last_quote_at: 1793637480, open: '342.68', high: '343.75', low: '339.67', close: '340.56', volume: '693993', previous_close: '344.63000', change: '-4.070005', percent_change: '-1.18098', average_volume: '38741999', is_market_open: true, fifty_two_week: { low: '243.42000', high: '351.73001' } };

describe('Twelve Data parsing', () => {
  it('maps a quote and uses last_quote_at as the price timestamp', () => {
    const q = parseQuote('AAPL:NASDAQ', SAMPLE);
    expect(q).toMatchObject({ key: 'AAPL:NASDAQ', price: '340.56', currency: 'USD', exchange: 'NASDAQ', previousClose: '344.63', isMarketOpen: true, fiftyTwoWeekHigh: '351.73001' });
    expect(q.asOf).toBe(1793637480 * 1000);
  });

  it('converts minor currency units (pence) to major units', () => {
    expect(normalizeCurrency('GBp')).toEqual({ currency: 'GBP', scale: '0.01' });
    const q = parseQuote('VOD:LSE', { ...SAMPLE, currency: 'GBp', close: '7250' });
    expect(q.price).toBe('72.5');
    expect(q.currency).toBe('GBP');
  });

  it('converts venue-local candle times to UTC including daylight saving time', () => {
    expect(new Date(venueTimeToMs('2026-07-01 09:30:00', 'America/New_York')).toISOString()).toBe('2026-07-01T13:30:00.000Z');
    expect(new Date(venueTimeToMs('2026-12-01 09:30:00', 'America/New_York')).toISOString()).toBe('2026-12-01T14:30:00.000Z');
  });

  it('maps API errors to typed errors instead of inventing data', async () => {
    const fake = (status: number, body: any) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
    const p429 = new TwelveDataProvider('k', fake(429, { code: 429, message: 'limit', status: 'error' }));
    await expect(p429.quotes(['AAPL:NASDAQ'])).rejects.toMatchObject({ code: 'rate_limited' });
    const pPlan = new TwelveDataProvider('k', fake(200, { code: 403, message: 'available starting with Grow plan', status: 'error' }));
    await expect(pPlan.quotes(['ADS:XETR'])).rejects.toMatchObject({ code: 'plan_restricted' });
    const batch = new TwelveDataProvider('k', fake(200, { 'AAPL:NASDAQ': SAMPLE, 'NOPE:NASDAQ': { code: 404, message: 'not found', status: 'error' } }));
    const r = await batch.quotes(['AAPL:NASDAQ', 'NOPE:NASDAQ']);
    expect((r['AAPL:NASDAQ'] as any).price).toBe('340.56');
    expect((r['NOPE:NASDAQ'] as any).code).toBe('not_found');
  });
});

describe('freshness', () => {
  const now = 1_000_000_000_000;
  it('classifies quotes by their real timestamps', () => {
    expect(freshness({ asOf: now - 30_000, isMarketOpen: true }, now)).toBe('realtime');
    expect(freshness({ asOf: now - 15 * 60_000, isMarketOpen: true }, now)).toBe('delayed');
    expect(freshness({ asOf: now - 3 * 3600_000, isMarketOpen: true }, now)).toBe('stale');
    expect(freshness({ asOf: now - 3 * 3600_000, isMarketOpen: false }, now)).toBe('closed');
  });
});

describe('market service', () => {
  it('reports "not configured" when there is no provider', async () => {
    const m = new MarketService(null, null, { quoteTtlOpenSec: 60, quoteTtlClosedSec: 900, historyTtlSec: 600, creditsPerMinute: 8, creditsPerDay: 800 });
    expect(await m.getQuote('AAPL:NASDAQ')).toMatchObject({ ok: false, code: 'not_configured' });
  });

  it('caches quotes and deduplicates concurrent requests', async () => {
    const s = setup();
    s.provider.set('AAPL:NASDAQ', '100');
    await Promise.all([s.market.getQuote('AAPL:NASDAQ'), s.market.getQuote('AAPL:NASDAQ')]);
    await s.market.getQuote('AAPL:NASDAQ');
    expect(s.provider.calls).toBe(1);
    s.clock.advance(61_000);
    await s.market.getQuote('AAPL:NASDAQ');
    expect(s.provider.calls).toBe(2);
  });

  it('respects the provider credit budget and keeps credits for orders', async () => {
    const s = setup({ credits: 8 });
    const keys = ['A:NYSE', 'B:NYSE', 'C:NYSE', 'D:NYSE', 'E:NYSE', 'F:NYSE', 'G:NYSE'];
    keys.forEach((k) => s.provider.set(k, '10'));
    const low = await s.market.getQuotes(keys, { priority: 'low' });
    expect(Object.values(low).filter((r) => r.ok)).toHaveLength(5); // 3 credits reserved
    expect(low['G:NYSE']).toMatchObject({ ok: false, code: 'rate_limited' });
    const high = await s.market.getQuote('G:NYSE', { priority: 'high' });
    expect(high.ok).toBe(true);
  });

  it('serves the last known value flagged as fallback when the provider fails, never fake data', async () => {
    const s = setup();
    s.provider.set('AAPL:NASDAQ', '100');
    await s.market.getQuote('AAPL:NASDAQ');
    s.clock.advance(120_000);
    s.provider.fail = true;
    const r = await s.market.getQuote('AAPL:NASDAQ');
    expect(r).toMatchObject({ ok: true, fallback: true, quote: { price: '100' } });
    // Order execution never accepts such a fallback value.
    expect(await s.market.getQuote('AAPL:NASDAQ', { maxAgeMs: 60_000 })).toMatchObject({ ok: false });
    expect(await s.market.getQuote('MSFT:NASDAQ')).toMatchObject({ ok: false, code: 'upstream' });
  });

  it('lets list views reuse slightly older quotes, but never detail pages or orders', async () => {
    const s = setup({ listMaxAgeSec: 300 });
    s.provider.set('AAPL:NASDAQ', '100');
    await s.market.getQuote('AAPL:NASDAQ', { priority: 'low' });
    s.clock.advance(150_000);
    const list = await s.market.getQuote('AAPL:NASDAQ', { priority: 'low' });
    expect(list).toMatchObject({ ok: true, fallback: false, freshness: 'delayed' }); // age is still shown honestly
    expect(s.provider.calls).toBe(1);
    await s.market.getQuote('AAPL:NASDAQ', { priority: 'normal' });
    expect(s.provider.calls).toBe(2);
    s.clock.advance(120_000);
    await s.market.getQuote('AAPL:NASDAQ', { priority: 'low', maxAgeMs: 60_000 });
    expect(s.provider.calls).toBe(3);
  });

  it('fills a missing instrument type from the curated list (Twelve Data quotes have none)', async () => {
    const s = setup();
    s.provider.set('SPY:NYSE', '500', { type: null });
    s.provider.set('ZZZ:NYSE', '5', { type: null });
    expect(await s.market.getQuote('SPY:NYSE')).toMatchObject({ ok: true, quote: { type: 'ETF' } });
    expect(await s.market.getQuote('ZZZ:NYSE')).toMatchObject({ ok: true, quote: { type: null } });
  });

  it('converts foreign currencies with the live EUR rate', async () => {
    const s = setup();
    const fx = await s.market.fxToEur('USD');
    expect(fx.ok && fx.rate.toFixed()).toBe('0.8');
    const eur = await s.market.fxToEur('EUR');
    expect(eur.ok && eur.rate.toFixed()).toBe('1');
  });
});

describe('regular trading hours fallback', () => {
  const nyse = VENUES.find((v) => v.mic === 'XNYS')!;
  it('is open on a weekday afternoon in New York', () => {
    expect(scheduleState(nyse, Date.UTC(2026, 10, 2, 15, 0)).isOpen).toBe(true); // Mon 10:00 EST
  });
  it('is closed on the weekend and reports the time to the Monday open', () => {
    const s = scheduleState(nyse, Date.UTC(2026, 10, 7, 15, 0)); // Sat 10:00 EST
    expect(s.isOpen).toBe(false);
    expect(s.timeToOpen).toBe('47:30:00');
  });
});
