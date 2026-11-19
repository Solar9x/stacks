import { describe, expect, it } from 'vitest';
import { applyLive, toBars } from '../../src/lib/chartSeries';
import { bucket4h, floor4h } from '../src/market/buckets';
import { FinnhubProvider } from '../src/market/finnhub';
import { SplitQuotes } from '../src/market/split';
import { MarketDataError, type QuoteProvider } from '../src/market/types';

const NOW = Date.parse('2026-11-19T20:00:00Z');

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('4h buckets', () => {
  it('merges real hourly candles and leaves missing hours out', () => {
    const nine = Date.parse('2026-11-19T14:00:00Z');
    const ten = Date.parse('2026-11-19T15:00:00Z');
    const one = Date.parse('2026-11-19T18:00:00Z');
    const bars = bucket4h([
      { t: ten, o: '11', h: '12', l: '10', c: '11.5', v: '4' },
      { t: nine, o: '10', h: '11', l: '9', c: '10.5', v: '3' },
      { t: one, o: '20', h: '21', l: '19', c: '20.5', v: '8' },
    ], 'America/New_York');
    expect(bars).toHaveLength(2);
    expect(bars[0].t).toBe(floor4h(nine, 'America/New_York'));
    expect(bars[0].o).toBe('10');
    expect(bars[0].c).toBe('11.5');
    expect(bars[0].h).toBe('12');
    expect(bars[0].l).toBe('9');
    expect(bars[0].v).toBe('7');
    expect(bars[1].t).toBe(floor4h(one, 'America/New_York'));
    expect(bars[1].c).toBe('20.5');
    expect(bars[0].t).not.toBe(bars[1].t);
  });
});

describe('Finnhub intervals', () => {
  it('asks Finnhub for US candles and leaves crypto on the other provider', async () => {
    const urls: string[] = [];
    const hour = 3600;
    const start = Math.floor(Date.parse('2026-11-19T14:00:00Z') / 1000);
    const fetchImpl = async (url: unknown) => {
      const u = String(url);
      urls.push(u);
      if (u.includes('resolution=60')) {
        return json({ s: 'ok', t: [start, start + hour, start + 4 * hour], o: [10, 11, 20], h: [11, 12, 21], l: [9, 10, 19], c: [10.5, 11.5, 20.5], v: [3, 4, 8] });
      }
      if (u.includes('resolution=5')) return json({ s: 'ok', t: [start], o: [1], h: [2], l: [1], c: [1.5], v: [9] });
      return json({ s: 'no_data' });
    };
    const finn = new FinnhubProvider('test', fetchImpl as typeof fetch, () => NOW);
    let crypto = '';
    const base: QuoteProvider = {
      id: 'massive',
      cost: () => 1,
      async quotes() { return {}; },
      async history() { throw new Error('history'); },
      async candles(_key, interval) { crypto = interval; throw new MarketDataError('plan_restricted', 'Massive-Tarif'); },
      async search() { return []; },
      async marketState() { return []; },
    };
    const provider = new SplitQuotes(base, finn);
    const four = await provider.candles('AAPL:NASDAQ', '4h');
    expect(four.interval).toBe('4h');
    expect(four.candles).toHaveLength(2);
    expect(four.candles[0].o).toBe('10');
    expect(four.candles[0].v).toBe('7');
    expect(urls.some((u) => u.includes('resolution=60'))).toBe(true);
    const five = await provider.candles('AAPL:NASDAQ', '5m');
    expect(five.candles.map((c) => c.c)).toEqual(['1.5']);
    await expect(provider.candles('BTC-USD:CRYPTO', '1m')).rejects.toThrow('Massive-Tarif');
    expect(crypto).toBe('1m');
  });

  it('uses the other provider when Finnhub does not include candles', async () => {
    const fetchImpl = async (url: unknown) => {
      if (String(url).includes('/stock/candle')) return json({ error: 'no access' }, 403);
      return json({ isOpen: false });
    };
    const finn = new FinnhubProvider('test', fetchImpl as typeof fetch, () => NOW);
    const base: QuoteProvider = {
      id: 'massive',
      cost: () => 1,
      async quotes() { return {}; },
      async history() { throw new Error('history'); },
      async candles(key, interval) {
        return { key, range: interval, interval: '1day', currency: 'USD', timezone: 'America/New_York', candles: [{ t: NOW, o: '1', h: '2', l: '1', c: '1.5', v: '4' }], source: 'Massive' };
      },
      async search() { return []; },
      async marketState() { return []; },
    };
    const chart = await new SplitQuotes(base, finn).candles('AAPL:NASDAQ', '1D');
    expect(chart.source).toBe('Massive');
    expect(chart.candles.map((c) => c.c)).toEqual(['1.5']);
  });
});

describe('live candle', () => {
  it('updates only the open candle and does not fill a gap', () => {
    const bars = toBars([
      { t: 1_000_000, o: '10', h: '11', l: '9', c: '10', v: '2' },
      { t: 1_300_000, o: '10', h: '12', l: '10', c: '11', v: '5' },
    ]);
    const inside = applyLive(bars, { price: 13, asOf: 1_400_000 }, 300_000);
    expect(inside.changed).toBe('last');
    expect(inside.bars[0]).toEqual(bars[0]);
    expect(inside.bars[1].close).toBe(13);
    expect(inside.bars[1].high).toBe(13);
    expect(inside.bars[1].volume).toBe(5);
    const next = applyLive(bars, { price: 14, asOf: 1_650_000 }, 300_000);
    expect(next.changed).toBe('append');
    expect(next.bars).toHaveLength(3);
    expect(next.bars[2].volume).toBeNull();
    const gap = applyLive(bars, { price: 20, asOf: 2_200_000 }, 300_000);
    expect(gap.changed).toBe('none');
    expect(gap.bars).toBe(bars);
    const old = applyLive(bars, { price: 1, asOf: 900_000 }, 300_000);
    expect(old.changed).toBe('none');
    expect(old.bars[0].close).toBe(10);
  });
});
