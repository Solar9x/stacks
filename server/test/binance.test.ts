import { describe, expect, it } from 'vitest';
import { BinanceProvider, binanceSymbol, streamUrl } from '../src/market/binance';
import { FinnhubProvider } from '../src/market/finnhub';
import { SplitQuotes } from '../src/market/split';
import { MarketDataError, type QuoteProvider } from '../src/market/types';
import { applyLive, toBars } from '../../src/lib/chartSeries';
import { readFrame } from '../../src/lib/streamFrame';

const NOW = Date.parse('2026-11-19T20:00:00Z');

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const ticker = (symbol: string, price: string) => ({
  symbol, lastPrice: price, openPrice: '100', highPrice: '130', lowPrice: '90',
  priceChange: '10', priceChangePercent: '9.09', volume: '12.5', prevClosePrice: '110', closeTime: NOW,
});

describe('Binance symbols', () => {
  it('maps app keys onto spot pairs and leaves stocks alone', () => {
    expect(binanceSymbol('BTC:CRYPTO')).toMatchObject({ symbol: 'BTCUSDT', currency: 'USD', base: 'BTC' });
    expect(binanceSymbol('ETH-USD:CRYPTO')?.symbol).toBe('ETHUSDT');
    expect(binanceSymbol('SOL-EUR:CRYPTO')).toMatchObject({ symbol: 'SOLEUR', currency: 'EUR' });
    expect(binanceSymbol('DOGE-USDT:CRYPTO')?.symbol).toBe('DOGEUSDT');
    expect(binanceSymbol('AAPL:NASDAQ')).toBeNull();
    expect(streamUrl('BTCUSDT', '4h')).toBe('wss://stream.binance.com:9443/stream?streams=btcusdt@miniTicker/btcusdt@kline_4h');
  });
});

describe('Binance market data', () => {
  it('prices BTC, ETH and SOL from the 24h ticker and refuses an unlisted coin', async () => {
    const urls: string[] = [];
    const fetchImpl = async (url: unknown) => {
      const u = String(url);
      urls.push(u);
      const symbol = new URL(u).searchParams.get('symbol');
      if (symbol === 'NOTUSDT') return json({ code: -1121, msg: 'Invalid symbol.' }, 400);
      return json(ticker(symbol ?? '', symbol === 'ETHUSDT' ? '2000' : symbol === 'SOLUSDT' ? '150' : '60000'));
    };
    const binance = new BinanceProvider(fetchImpl as typeof fetch, () => NOW);
    const quotes = await binance.quotes(['BTC:CRYPTO', 'ETH-USD:CRYPTO', 'SOL:CRYPTO', 'NOT-USD:CRYPTO']);
    expect(urls.every((u) => u.includes('/api/v3/ticker/24hr'))).toBe(true);
    expect(quotes['BTC:CRYPTO']).toMatchObject({ source: 'Binance', price: '60000', currency: 'USD', basis: 'trade', isMarketOpen: true, asOf: NOW });
    expect(quotes['ETH-USD:CRYPTO']).toMatchObject({ price: '2000', symbol: 'ETH' });
    expect(quotes['SOL:CRYPTO']).toMatchObject({ price: '150' });
    expect(quotes['NOT-USD:CRYPTO']).toBeInstanceOf(MarketDataError);
  });

  it('pages klines and keeps every real candle', async () => {
    const calls: string[] = [];
    const fetchImpl = async (url: unknown) => {
      const u = String(url);
      calls.push(u);
      if (u.includes('/ticker/24hr')) return json(ticker('BTCUSDT', '10'));
      const start = Number(new URL(u).searchParams.get('startTime'));
      if (start < 1_000) {
        const page = Array.from({ length: 1000 }, (_, i) => [1_000 + i, '1', '2', '1', '1.5', '3']);
        page[999][0] = 60_000;
        return json(page);
      }
      return json([[120_000, '1.8', '3', '1.7', '2.4', '5']]);
    };
    const rows = await new BinanceProvider(fetchImpl as typeof fetch, () => 180_000).candles('BTC:CRYPTO', '1m');
    expect(rows.candles.at(-1)).toMatchObject({ t: 120_000, o: '1.8', h: '3', l: '1.7', c: '2.4', v: '5' });
    expect(rows.candles.some((c) => c.t === 60_000)).toBe(true);
    expect(rows.interval).toBe('1m');
    expect(calls.some((u) => u.includes('interval=1m') && u.includes('startTime=60001'))).toBe(true);
  });
});

describe('provider routing', () => {
  it('sends crypto to Binance and US stocks to Finnhub', async () => {
    const seen: string[] = [];
    const finnFetch = async (url: unknown) => {
      seen.push(String(url));
      if (String(url).includes('/quote')) return json({ c: 10, d: 1, dp: 1, h: 11, l: 9, o: 10, pc: 9, t: Math.floor(NOW / 1000) });
      return json({ isOpen: true });
    };
    const binanceFetch = async (url: unknown) => {
      seen.push(String(url));
      return json(ticker('BTCUSDT', '60000'));
    };
    const finn = new FinnhubProvider('test', finnFetch as typeof fetch, () => NOW);
    const binance = new BinanceProvider(binanceFetch as typeof fetch, () => NOW);
    const base: QuoteProvider = {
      id: 'massive',
      cost: () => 1,
      async quotes() { throw new Error('massive quote'); },
      async history() { throw new Error('massive history'); },
      async candles() { throw new Error('massive candles'); },
      async search() { return []; },
      async marketState() { return []; },
    };
    const provider = new SplitQuotes(base, finn, binance);
    const quotes = await provider.quotes(['AAPL:NASDAQ', 'BTC:CRYPTO']);
    expect(quotes['AAPL:NASDAQ']).toMatchObject({ source: 'Finnhub', price: '10' });
    expect(quotes['BTC:CRYPTO']).toMatchObject({ source: 'Binance', price: '60000' });
    expect(seen.some((u) => u.includes('finnhub'))).toBe(true);
    expect(seen.some((u) => u.includes('binance.com'))).toBe(true);
    expect(provider.billable('BTC:CRYPTO')).toBe(false);
    expect(provider.billable('AAPL:NASDAQ')).toBe(true);
  });
});

describe('live frames', () => {
  it('reads a kline without inventing a second candle and reads a ticker', () => {
    const kline = readFrame(JSON.stringify({ stream: 'btcusdt@kline_1m', data: { e: 'kline', E: 1_700, k: { t: 1_000, T: 1_599, o: '10', h: '12', l: '9', c: '11', v: '4', x: false } } }));
    expect(kline).toMatchObject({ price: '11', bucket: 1_000, open: '10', high: '12', low: '9', volume: '4' });
    const bars = toBars([{ t: 1_000, o: '10', h: '11', l: '9', c: '10', v: '2' }]);
    const once = applyLive(bars, { price: 11, asOf: 1_700, bucket: 1_000, open: 10, high: 12, low: 9, volume: 4 }, 60_000);
    const twice = applyLive(once.bars, { price: 11, asOf: 1_800, bucket: 1_000, open: 10, high: 12, low: 9, volume: 4 }, 60_000);
    expect(once.changed).toBe('last');
    expect(once.bars).toHaveLength(1);
    expect(once.bars[0]).toMatchObject({ close: 11, high: 12, volume: 4 });
    expect(twice.changed).toBe('none');
    const next = applyLive(once.bars, { price: 13, asOf: 61_100, bucket: 61_000, open: 11, high: 13, low: 11, volume: 1 }, 60_000);
    expect(next.changed).toBe('append');
    expect(next.bars).toHaveLength(2);
    expect(next.bars[0].close).toBe(11);
    expect(readFrame(JSON.stringify({ data: { e: '24hrMiniTicker', E: 5, c: '42' } }))).toMatchObject({ price: '42', asOf: 5 });
  });
});
