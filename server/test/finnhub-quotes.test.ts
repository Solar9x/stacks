import { describe, expect, it } from 'vitest';
import { FinnhubProvider, usStockSymbol } from '../src/market/finnhub';
import { SplitQuotes } from '../src/market/split';
import { MarketDataError, type Quote, type QuoteProvider } from '../src/market/types';

const NOW = Date.parse('2026-11-19T19:40:00Z');

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('US stock symbols', () => {
  it('keeps US listings and leaves the other markets alone', () => {
    expect(usStockSymbol('AAPL:NASDAQ')).toBe('AAPL');
    expect(usStockSymbol('BRK.B:NYSE')).toBe('BRK.B');
    expect(usStockSymbol('BTC-USD:CRYPTO')).toBeNull();
    expect(usStockSymbol('EUR-USD:FX')).toBeNull();
    expect(usStockSymbol('SPX:INDEX')).toBeNull();
    expect(usStockSymbol('SIE:XETR')).toBeNull();
  });
});

describe('Finnhub US quotes', () => {
  it('uses the last trade and does not call Finnhub for crypto', async () => {
    const urls: string[] = [];
    const fetchImpl = async (url: unknown) => {
      const u = String(url);
      urls.push(u);
      if (u.includes('/stock/market-status')) return json({ isOpen: true });
      if (u.includes('/quote')) return json({ c: 271.2, d: 1.5, dp: 0.556, h: 272, l: 269, o: 270, pc: 269.7, t: Math.floor(NOW / 1000) });
      if (u.includes('/stock/candle')) return json({ s: 'ok', c: [270, 271.2], h: [272, 272], l: [269, 269], o: [269, 270], t: [NOW / 1000 - 300, NOW / 1000], v: [10, 12] });
      return json({}, 404);
    };
    const finn = new FinnhubProvider('test', fetchImpl as typeof fetch, () => NOW);
    const base: QuoteProvider = {
      id: 'massive',
      cost: () => 1,
      async quotes(keys) {
        const out: Record<string, Quote | MarketDataError> = {};
        for (const key of keys) out[key] = new MarketDataError('not_found', 'base ' + key);
        return out;
      },
      async history() { throw new Error('base history'); },
      async candles() { throw new Error('base candles'); },
      async search() { return []; },
      async marketState() { return []; },
    };
    const provider = new SplitQuotes(base, finn);
    const quotes = await provider.quotes(['AAPL:NASDAQ', 'BTC-USD:CRYPTO']);
    const apple = quotes['AAPL:NASDAQ'];
    expect(apple).not.toBeInstanceOf(MarketDataError);
    if (!(apple instanceof MarketDataError)) {
      expect(apple.price).toBe('271.2');
      expect(apple.previousClose).toBe('269.7');
      expect(apple.changePercent).toBe('0.556');
      expect(apple.basis).toBe('trade');
      expect(apple.source).toBe('Finnhub');
      expect(apple.isMarketOpen).toBe(true);
      expect(apple.asOf).toBe(NOW);
    }
    expect(quotes['BTC-USD:CRYPTO']).toBeInstanceOf(MarketDataError);
    expect(urls.some((u) => u.includes('symbol=AAPL'))).toBe(true);
    expect(urls.some((u) => u.includes('BTC'))).toBe(false);

    const again = urls.length;
    await provider.quotes(['AAPL:NASDAQ']);
    expect(urls.length).toBe(again);

    const chart = await provider.history('AAPL:NASDAQ', '1D');
    expect(chart.source).toBe('Finnhub');
    expect(chart.candles.map((c) => c.c)).toEqual(['270', '271.2']);
    await expect(provider.history('BTC-USD:CRYPTO', '1D')).rejects.toThrow('base history');
  });
});
