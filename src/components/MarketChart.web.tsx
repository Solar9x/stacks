'use no memo';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { CandlestickSeries, ColorType, createChart, HistogramSeries, LineSeries, type IChartApi, type ISeriesApi } from 'lightweight-charts';
import { C, themeBus } from '../lib/feedback';
import { applyLive, INTERVAL_MS, toBars, type Bar, type MarketChartProps } from '../lib/chartSeries';
import { PriceChart } from './PriceChart';

const two = (n: number) => String(n).padStart(2, '0');
const fmt = (interval: MarketChartProps['interval']) => (t: number) => {
  const d = new Date(t);
  if (interval === '1D' || interval === '1W') return two(d.getDate()) + '.' + two(d.getMonth() + 1) + '.' + String(d.getFullYear()).slice(2);
  return two(d.getDate()) + '.' + two(d.getMonth() + 1) + '. ' + two(d.getHours()) + ':' + two(d.getMinutes());
};

function options(width: number, height: number) {
  return {
    width, height, autoSize: false,
    layout: { background: { type: ColorType.Solid, color: C.card }, textColor: C.mute, fontFamily: 'Outfit, sans-serif' },
    grid: { vertLines: { visible: false }, horzLines: { visible: false } },
    rightPriceScale: { borderVisible: false },
    leftPriceScale: { visible: false },
    timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false },
    crosshair: { vertLine: { color: C.line, labelBackgroundColor: C.ink }, horzLine: { color: C.line, labelBackgroundColor: C.ink } },
    handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
    handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
  };
}

function Fallback(props: MarketChartProps) {
  const price = props.live ? Number(props.live.price) : NaN;
  const merged = applyLive(toBars(props.candles), Number.isFinite(price) ? { price, asOf: props.live!.asOf } : null, INTERVAL_MS[props.interval]);
  const shown = merged.bars.map((bar) => ({
    t: bar.time * 1000, o: String(bar.open), h: String(bar.high), l: String(bar.low), c: String(bar.close), v: bar.volume === null ? null : String(bar.volume),
  }));
  return (
    <PriceChart
      candles={shown}
      currency={props.currency}
      height={props.height ?? 260}
      mode={props.mode === 'candles' ? 'candles' : 'line'}
      fmtTime={fmt(props.interval)}
      onScrub={(point) => props.onCrosshair(point ? { t: point.t, c: point.c } : null)}
    />
  );
}

// The chart library owns a plain div. React never renders into that node.
export function MarketChart(props: MarketChartProps) {
  const { candles, mode, interval, live, onCrosshair, height = 260 } = props;
  const host = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const lineRef = useRef<ISeriesApi<'Line'> | null>(null);
  const volumeRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const barsRef = useRef<Bar[]>([]);
  const modeRef = useRef(mode);
  const crossRef = useRef(onCrosshair);
  const [failed, setFailed] = useState(false);
  modeRef.current = mode;
  crossRef.current = onCrosshair;

  const paint = (bars: Bar[], fit: boolean) => {
    try {
      candleRef.current?.setData(bars.map((bar) => ({ time: bar.time as never, open: bar.open, high: bar.high, low: bar.low, close: bar.close })));
      lineRef.current?.setData(bars.map((bar) => ({ time: bar.time as never, value: bar.close })));
      volumeRef.current?.setData(bars.filter((bar) => bar.volume !== null).map((bar) => ({ time: bar.time as never, value: bar.volume as number, color: bar.close >= bar.open ? C.mint : C.coral })));
      if (fit) chartRef.current?.timeScale().fitContent();
    } catch {
      setFailed(true);
    }
  };

  useEffect(() => {
    const parent = host.current;
    if (!parent) return;
    const node = document.createElement('div');
    node.style.width = '100%';
    node.style.height = '100%';
    parent.appendChild(node);
    let chart: IChartApi | null = null;
    let onMove: ((param: unknown) => void) | null = null;
    const onTheme = () => {
      const box = node.getBoundingClientRect();
      chart?.applyOptions(options(box.width, height));
      candleRef.current?.applyOptions({ upColor: C.mint, downColor: C.coral, wickUpColor: C.mint, wickDownColor: C.coral });
      lineRef.current?.applyOptions({ color: C.ink });
    };
    try {
      const box = node.getBoundingClientRect();
      chart = createChart(node, options(Math.max(box.width, 10), height));
      candleRef.current = chart.addSeries(CandlestickSeries, { upColor: C.mint, downColor: C.coral, borderVisible: false, wickUpColor: C.mint, wickDownColor: C.coral, priceLineVisible: false });
      lineRef.current = chart.addSeries(LineSeries, { color: C.ink, lineWidth: 2, priceLineVisible: false });
      volumeRef.current = chart.addSeries(HistogramSeries, { priceFormat: { type: 'volume' }, priceScaleId: 'volume', priceLineVisible: false });
      chart.priceScale('right').applyOptions({ scaleMargins: { top: 0.08, bottom: 0.22 } });
      chart.priceScale('volume').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      candleRef.current.applyOptions({ visible: modeRef.current === 'candles' });
      lineRef.current.applyOptions({ visible: modeRef.current === 'line' });
      chartRef.current = chart;
      paint(barsRef.current, true);
      onMove = (param: any) => {
        const active = modeRef.current === 'candles' ? candleRef.current : lineRef.current;
        const row = active ? param?.seriesData?.get(active) : null;
        const price = typeof row?.close === 'number' ? row.close : typeof row?.value === 'number' ? row.value : null;
        if (!param?.point || typeof param.time !== 'number' || price === null) crossRef.current(null);
        else crossRef.current({ t: param.time * 1000, c: price });
      };
      chart.subscribeCrosshairMove(onMove);
      const observer = new ResizeObserver(() => {
        const next = node.getBoundingClientRect();
        if (next.width > 0) chart?.applyOptions({ width: next.width, height });
      });
      observer.observe(node);
      themeBus.add(onTheme);
      return () => {
        observer.disconnect();
        themeBus.delete(onTheme);
        if (onMove) chart?.unsubscribeCrosshairMove(onMove);
        chart?.remove();
        chartRef.current = null;
        candleRef.current = null;
        lineRef.current = null;
        volumeRef.current = null;
        node.remove();
      };
    } catch {
      chart?.remove();
      node.remove();
      setFailed(true);
    }
  }, [height]);

  useEffect(() => {
    barsRef.current = toBars(candles);
    if (chartRef.current) paint(barsRef.current, true);
  }, [candles]);

  useEffect(() => {
    candleRef.current?.applyOptions({ visible: mode === 'candles' });
    lineRef.current?.applyOptions({ visible: mode === 'line' });
  }, [mode]);

  useEffect(() => {
    const price = live ? Number(live.price) : NaN;
    const next = applyLive(barsRef.current, Number.isFinite(price) ? { price, asOf: live!.asOf } : null, INTERVAL_MS[interval]);
    if (next.changed === 'none' || !candleRef.current) return;
    barsRef.current = next.bars;
    const last = next.bars[next.bars.length - 1];
    try {
      candleRef.current.update({ time: last.time as never, open: last.open, high: last.high, low: last.low, close: last.close });
      lineRef.current?.update({ time: last.time as never, value: last.close });
      if (last.volume !== null) volumeRef.current?.update({ time: last.time as never, value: last.volume, color: last.close >= last.open ? C.mint : C.coral });
    } catch {
      setFailed(true);
    }
  }, [live, interval]);

  if (failed) return <Fallback {...props} />;
  return <View ref={host as never} style={{ height, width: '100%', position: 'relative', overflow: 'hidden', backgroundColor: C.card }} />;
}
