'use no memo';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { CandlestickSeries, ColorType, createChart, createSeriesMarkers, HistogramSeries, LineSeries, LineStyle, type IChartApi, type IPriceLine, type ISeriesApi, type ISeriesMarkersPluginApi, type SeriesMarker } from 'lightweight-charts';
import { C, themeBus } from '../lib/feedback';
import { applyLive, INTERVAL_MS, toBars, type Bar, type ChartLevels, type MarketChartProps } from '../lib/chartSeries';
import { placedTrades } from '../lib/chartTrades';
import { ChartPnl } from './ChartPnl';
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

function levelOptions(levels: ChartLevels | null | undefined) {
  if (!levels) return [];
  const row = (id: string, raw: string | null, title: string, color: string, lineStyle: LineStyle, lineWidth: 1 | 2) => {
    const price = Number(raw);
    if (!raw || !Number.isFinite(price) || price <= 0) return null;
    return { id, price, title, color, lineStyle, lineWidth, axisLabelColor: color, axisLabelTextColor: id === 'avg' ? C.bg : C.dk };
  };
  return [
    row('avg', levels.avg, 'AVG ENTRY', C.ink, LineStyle.Solid, 2),
    row('tp', levels.takeProfit, 'TAKE PROFIT', C.sun, LineStyle.Dashed, 1),
    row('sl', levels.stopLoss, 'STOP LOSS', C.coral, LineStyle.Dotted, 1),
  ].filter((line) => line !== null);
}

function tradeMarkers(bars: Bar[], props: MarketChartProps): SeriesMarker<number>[] {
  return placedTrades(props.trades ?? [], bars.map((bar) => bar.time), INTERVAL_MS[props.interval]).map((trade) => ({
    id: trade.id,
    time: trade.time,
    price: trade.price,
    position: 'atPriceMiddle' as const,
    shape: trade.side === 'buy' ? 'arrowUp' as const : 'arrowDown' as const,
    color: trade.side === 'buy' ? C.mint : C.coral,
    text: trade.side === 'buy' ? 'BUY' : 'SELL',
    size: 1,
  }));
}

function Fallback(props: MarketChartProps) {
  const price = props.live ? Number(props.live.price) : NaN;
  const merged = applyLive(toBars(props.candles), Number.isFinite(price) ? { price, asOf: props.live!.asOf } : null, INTERVAL_MS[props.interval]);
  const shown = merged.bars.map((bar) => ({
    t: bar.time * 1000, o: String(bar.open), h: String(bar.high), l: String(bar.low), c: String(bar.close), v: bar.volume === null ? null : String(bar.volume),
  }));
  return (
    <View style={{ height: props.height ?? 260, position: 'relative' }}>
      <PriceChart
        candles={shown}
        currency={props.currency}
        height={props.height ?? 260}
        mode={props.mode === 'candles' ? 'candles' : 'line'}
        fmtTime={fmt(props.interval)}
        onScrub={(point) => props.onCrosshair(point ? { t: point.t, c: point.c } : null)}
      />
      <ChartPnl levels={props.levels} price={price} currency={props.currency} />
    </View>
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
  const markersRef = useRef<ISeriesMarkersPluginApi<number> | null>(null);
  const linesRef = useRef<Map<string, IPriceLine>>(new Map());
  const attachedRef = useRef<ISeriesApi<'Candlestick'> | ISeriesApi<'Line'> | null>(null);
  const [failed, setFailed] = useState(false);
  const [themeTick, setThemeTick] = useState(0);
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
        try { markersRef.current?.detach(); } catch { /* chart is going away */ }
        markersRef.current = null;
        attachedRef.current = null;
        linesRef.current.clear();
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
    const bump = () => setThemeTick((n) => n + 1);
    themeBus.add(bump);
    return () => { themeBus.delete(bump); };
  }, []);

  useEffect(() => {
    const series = mode === 'candles' ? candleRef.current : lineRef.current;
    if (!series) return;
    if (attachedRef.current !== series) {
      const previous = attachedRef.current;
      if (previous) for (const line of linesRef.current.values()) { try { previous.removePriceLine(line); } catch { /* series already removed */ } }
      linesRef.current.clear();
      try { markersRef.current?.detach(); } catch { /* already detached */ }
      markersRef.current = createSeriesMarkers(series, [], { autoScale: true, zOrder: 'aboveSeries' });
      attachedRef.current = series;
    }
    const bars = toBars(candles);
    try {
      markersRef.current?.setMarkers(tradeMarkers(bars, props));
      const next = new Set<string>();
      for (const level of levelOptions(props.levels)) {
        next.add(level.id);
        const current = linesRef.current.get(level.id);
        if (current) current.applyOptions(level);
        else linesRef.current.set(level.id, series.createPriceLine(level));
      }
      for (const [id, line] of linesRef.current) {
        if (next.has(id)) continue;
        series.removePriceLine(line);
        linesRef.current.delete(id);
      }
    } catch {
      setFailed(true);
    }
  }, [candles, props.trades, props.levels, interval, mode, height, themeTick]);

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

  const livePrice = live ? Number(live.price) : NaN;
  if (failed) return <Fallback {...props} />;
  return (
    <View style={{ height, width: '100%', position: 'relative' }}>
      <View ref={host as never} style={{ height, width: '100%', position: 'relative', overflow: 'hidden', backgroundColor: C.card }} />
      <ChartPnl levels={props.levels} price={livePrice} currency={props.currency} />
    </View>
  );
}
