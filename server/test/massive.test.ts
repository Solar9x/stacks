import { describe, expect, it } from 'vitest';
import { fxTicker, MassiveProvider, quoteFromBars, stockTicker } from '../src/market/massive';
import { MarketDataError } from '../src/market/types';

describe('Massive instrument mapping', () => {
  it('uses the US ticker and leaves other venues unmapped', () => {
    expect(stockTicker('AAPL:NASDAQ')).toBe('AAPL');
    expect(stockTicker('SAP:NYSE')).toBe('SAP');
    expect(stockTicker('ADS:XETR')).toBeNull();
    expect(fxTicker('EUR/USD')).toBe('C:EURUSD');
  });

  it('builds a quote from the latest daily bar and the day before', () => {
    const q = quoteFromBars('AAPL:NASDAQ', 'AAPL', { o: '100', h: '110', l: '90', c: '105', v: '1000', t: 1_700_000_000_000 }, { o: '1', h: '1', l: '1', c: '100', v: '1', t: 1 }, 'Apple');
    expect(q.price).toBe('105');
    expect(q.previousClose).toBe('100');
    expect(q.change).toBe('5');
    expect(q.changePercent).toBe('5');
    expect(q.name).toBe('Apple');
    expect(q.source).toBe('Massive');
    expect(q.currency).toBe('USD');
  });

  it('uses the last completed session when today is not on the plan', async () => {
    const fetchImpl = async (url: unknown) => {
      const u = String(url);
      const day = u.match(/\d{4}-\d{2}-\d{2}/)?.[0];
      if (day === '2026-11-02') {
        return new Response(JSON.stringify({ status: 'NOT_AUTHORIZED', error: "Attempted to request today's data before end of day." }), { status: 403 });
      }
      const close = day === '2026-10-30' ? 344.63 : day === '2026-10-29' ? 340 : null;
      return new Response(JSON.stringify({ results: close === null ? [] : [{ T: 'AAPL', o: 1, h: 2, l: 1, c: close, v: 10, t: 100 }] }), { status: 200 });
    };
    const provider = new MassiveProvider('test', fetchImpl as typeof fetch, () => Date.parse('2026-11-02T18:00:00Z'));
    const out = await provider.quotes(['AAPL:NASDAQ', 'ADS:XETR']);
    const apple = out['AAPL:NASDAQ'];
    expect(apple).not.toBeInstanceOf(MarketDataError);
    if (apple instanceof MarketDataError) return;
    expect(apple.price).toBe('344.63');
    expect(apple.previousClose).toBe('340');
    expect(out['ADS:XETR']).toBeInstanceOf(MarketDataError);
  });

  it('prices crypto, forex and indices from one grouped download and leaves OTC off that path', async () => {
    const urls: string[] = [];
    const fetchImpl = async (url: unknown) => {
      const u = String(url);
      urls.push(u);
      const day = u.match(/\d{4}-\d{2}-\d{2}/)?.[0];
      const row = (T: string, c: number) => ({ T, o: 1, h: 2, l: 1, c, v: 10, t: 100 });
      if (u.includes('/market/crypto/')) {
        if (day === '2026-11-02') return new Response(JSON.stringify({ status: 'NOT_AUTHORIZED', error: "Attempted to request today's data before end of day." }), { status: 403 });
        const close = day === '2026-11-01' ? 78230.55 : day === '2026-10-31' ? 77000 : null;
        return new Response(JSON.stringify({ results: close === null ? [] : [row('X:BTCUSD', close)] }), { status: 200 });
      }
      if (u.includes('/market/fx/')) {
        const close = day === '2026-10-30' ? 1.1158 : day === '2026-10-29' ? 1.1 : null;
        return new Response(JSON.stringify({ results: close === null ? [] : [row('C:EURUSD', close)] }), { status: 200 });
      }
      if (u.includes('/market/indices/')) {
        const close = day === '2026-10-30' ? 7580.07 : day === '2026-10-29' ? 7500 : null;
        return new Response(JSON.stringify({ results: close === null ? [] : [row('I:SPX', close)] }), { status: 200 });
      }
      if (u.includes('/prev')) return new Response(JSON.stringify({ results: [row('NSRGY', 90)] }), { status: 200 });
      return new Response(JSON.stringify({ results: [] }), { status: 200 });
    };
    const provider = new MassiveProvider('test', fetchImpl as typeof fetch, () => Date.parse('2026-11-02T18:00:00Z'));
    const out = await provider.quotes(['BTC-USD:CRYPTO', 'BTC:CRYPTO', 'EUR-USD:FX', 'SPX:INDEX', 'NSRGY:OTC']);
    const btc = out['BTC-USD:CRYPTO'];
    expect(btc).not.toBeInstanceOf(MarketDataError);
    if (!(btc instanceof MarketDataError)) {
      expect(btc.price).toBe('78230.55');
      expect(btc.previousClose).toBe('77000');
      expect(btc.currency).toBe('USD');
      expect(btc.type).toBe('Crypto');
      expect(btc.exchange).toBe('Krypto');
    }
    expect((out['BTC:CRYPTO'] as { price?: string }).price).toBe('78230.55');
    const eur = out['EUR-USD:FX'];
    if (!(eur instanceof MarketDataError)) {
      expect(eur.price).toBe('1.1158');
      expect(eur.previousClose).toBe('1.1');
      expect(eur.type).toBe('Currency Pair');
    }
    const spx = out['SPX:INDEX'];
    if (!(spx instanceof MarketDataError)) {
      expect(spx.price).toBe('7580.07');
      expect(spx.currency).toBe('PTS');
      expect(spx.type).toBe('Index');
    }
    expect((out['NSRGY:OTC'] as { price?: string }).price).toBe('90');
    expect(urls.some((u) => u.includes('/market/otc/'))).toBe(false);
    expect(urls.filter((u) => u.includes('/market/crypto/')).length).toBeGreaterThan(0);
    const again = urls.length;
    await provider.quotes(['BTC-USD:CRYPTO', 'EUR-USD:FX', 'SPX:INDEX']);
    expect(urls.length).toBe(again);
  });

  // Crypto has a bar for every calendar day. A cut list used to end the chart weeks before the price.
  it('ends every crypto chart at the latest day, even when the provider cuts the list', async () => {
    const DAY = 86_400_000;
    const fetchImpl = async (url: unknown) => {
      const u = new URL(String(url));
      const [from, to] = u.pathname.split('/').slice(-2);
      const bars: { o: number; h: number; l: number; c: number; v: number; t: number }[] = [];
      for (let t = Date.parse(from + 'T00:00:00Z'); t <= Date.parse(to + 'T00:00:00Z'); t += DAY) bars.push({ o: 1, h: 2, l: 1, c: t / DAY, v: 1, t });
      if (u.searchParams.get('sort') === 'desc') bars.reverse();
      const limit = Number(u.searchParams.get('limit'));
      return new Response(JSON.stringify({ results: bars.slice(0, limit) }), { status: 200 });
    };
    const now = Date.parse('2026-12-14T10:00:00Z');
    const provider = new MassiveProvider('test', fetchImpl as typeof fetch, () => now);
    for (const range of ['1M', '6M', '1Y'] as const) {
      const h = await provider.history('BTC:CRYPTO', range);
      const last = h.candles[h.candles.length - 1];
      expect(new Date(last.t).toISOString().slice(0, 10)).toBe('2026-12-14');
      expect(h.candles.every((c, i) => i === 0 || c.t > h.candles[i - 1].t)).toBe(true);
      const days = (h.candles[h.candles.length - 1].t - h.candles[0].t) / DAY;
      expect(days).toBeGreaterThanOrEqual(range === '1M' ? 28 : range === '6M' ? 180 : 360);
    }
  });
});
