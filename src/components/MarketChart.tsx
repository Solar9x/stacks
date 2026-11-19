'use no memo';
import { View } from 'react-native';
import { PriceChart } from './PriceChart';
import { ChartPnl } from './ChartPnl';
import { applyLive, INTERVAL_MS, toBars, type ChartInterval, type MarketChartProps } from '../lib/chartSeries';
import type { Candle } from '../lib/api';

export type { MarketChartProps };

const two = (n: number) => String(n).padStart(2, '0');
const fmt = (interval: ChartInterval) => (t: number) => {
  const d = new Date(t);
  if (interval === '1D' || interval === '1W') return two(d.getDate()) + '.' + two(d.getMonth() + 1) + '.' + String(d.getFullYear()).slice(2);
  return two(d.getDate()) + '.' + two(d.getMonth() + 1) + '. ' + two(d.getHours()) + ':' + two(d.getMinutes());
};

// Native fallback. The browser build replaces this file with MarketChart.web.tsx.
export function MarketChart({ candles, mode, interval, currency, live, onCrosshair, height = 260, levels }: MarketChartProps) {
  const price = live ? Number(live.price) : NaN;
  const merged = applyLive(toBars(candles), Number.isFinite(price) ? { price, asOf: live!.asOf } : null, INTERVAL_MS[interval]);
  const shown: Candle[] = merged.bars.map((bar) => ({
    t: bar.time * 1000, o: String(bar.open), h: String(bar.high), l: String(bar.low), c: String(bar.close), v: bar.volume === null ? null : String(bar.volume),
  }));
  return (
    <View style={{ height, position: 'relative' }}>
      <PriceChart
        candles={shown}
        currency={currency}
        height={height}
        mode={mode === 'candles' ? 'candles' : 'line'}
        fmtTime={fmt(interval)}
        onScrub={(point) => onCrosshair(point ? { t: point.t, c: point.c } : null)}
      />
      <ChartPnl levels={levels} price={price} currency={currency} />
    </View>
  );
}
