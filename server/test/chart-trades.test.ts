import { describe, expect, it } from 'vitest';
import { openPnl, placedTrades, snapToBar } from '../../src/lib/chartTrades';
import { averageFillPrices } from '../src/trading/math';

const day = 86_400_000;

describe('average fill price', () => {
  it('weights buys and keeps the average after a partial sale', () => {
    const avg = averageFillPrices([
      { symbol: 'AAPL:NASDAQ', side: 'buy', filled_quantity: '2', fill_price: '100' },
      { symbol: 'AAPL:NASDAQ', side: 'buy', filled_quantity: '2', fill_price: '140' },
      { symbol: 'AAPL:NASDAQ', side: 'sell', filled_quantity: '1', fill_price: '150' },
    ]);
    expect(avg.get('AAPL:NASDAQ')!.toFixed()).toBe('120');
  });

  it('drops a position that was fully sold', () => {
    const avg = averageFillPrices([
      { symbol: 'AAPL:NASDAQ', side: 'buy', filled_quantity: '1', fill_price: '100' },
      { symbol: 'AAPL:NASDAQ', side: 'sell', filled_quantity: '1', fill_price: '110' },
    ]);
    expect(avg.has('AAPL:NASDAQ')).toBe(false);
  });
});

describe('chart markers', () => {
  const bars = [0, day / 1000, 2 * day / 1000];

  it('places every fill on the candle that contains it', () => {
    const placed = placedTrades([
      { id: 'a', side: 'buy', time: day + 3_600_000, price: '101' },
      { id: 'b', side: 'sell', time: day + 7_200_000, price: '109' },
    ], bars, day);
    expect(placed.map((t) => t.id)).toEqual(['a', 'b']);
    expect(placed.every((t) => t.time === day / 1000)).toBe(true);
    expect(placed.map((t) => t.price)).toEqual([101, 109]);
  });

  it('leaves fills outside the loaded candles off the chart', () => {
    expect(snapToBar(-1, bars, day)).toBeNull();
    expect(snapToBar(3 * day, bars, day)).toBeNull();
    expect(placedTrades([{ id: 'old', side: 'buy', time: -5, price: '10' }], bars, day)).toEqual([]);
  });
});

describe('open pnl', () => {
  it('uses the average entry, the size and the live price', () => {
    expect(openPnl('2', '100', 110)).toEqual({ amount: 20, pct: 0.1 });
    expect(openPnl('2', '100', 90)!.amount).toBe(-20);
    expect(openPnl(null, '100', 110)).toBeNull();
  });
});
