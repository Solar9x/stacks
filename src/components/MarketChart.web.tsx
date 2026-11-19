'use no memo';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { C, themeBus } from '../lib/feedback';
import { applyLive, INTERVAL_MS, toBars, type Bar, type MarketChartProps } from '../lib/chartSeries';

type Series = { setData: (data: unknown[]) => void; update: (bar: unknown) => void; applyOptions: (options: object) => void };
type Chart = {
  addSeries: (kind: unknown, options?: object) => Series;
  applyOptions: (options: object) => void;
  priceScale: (id: string) => { applyOptions: (options: object) => void };
  timeScale: () => { fitContent: () => void };
  subscribeCrosshairMove: (handler: (param: any) => void) => void;
  unsubscribeCrosshairMove: (handler: (param: any) => void) => void;
  remove: () => void;
};

const candlePoint = (bar: Bar) => ({ time: bar.time, open: bar.open, high: bar.high, low: bar.low, close: bar.close });
const linePoint = (bar: Bar) => ({ time: bar.time, value: bar.close });
const volumePoint = (bar: Bar) => ({ time: bar.time, value: bar.volume, color: bar.close >= bar.open ? C.mint : C.coral });

function chartOptions(width: number, height: number) {
  return {
    width, height, autoSize: false,
    layout: { background: { type: 'solid', color: 'transparent' }, textColor: C.mute, fontFamily: 'Outfit, sans-serif' },
    grid: { vertLines: { visible: false }, horzLines: { visible: false } },
    rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.22 } },
    leftPriceScale: { visible: false },
    timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 4, fixLeftEdge: true },
    crosshair: { vertLine: { color: C.line, labelBackgroundColor: C.ink }, horzLine: { color: C.line, labelBackgroundColor: C.ink } },
    handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
    handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
  };
}

function seriesColors() {
  return {
    candle: { upColor: C.mint, downColor: C.coral, borderVisible: false, wickUpColor: C.mint, wickDownColor: C.coral, priceLineVisible: false },
    line: { color: C.ink, lineWidth: 2, priceLineVisible: false, crosshairMarkerVisible: true },
  };
}

// Browser-only. The library touches the canvas, so it is imported after mount.
export function MarketChart({ candles, mode, interval, live, onCrosshair, height = 260 }: MarketChartProps) {
  const host = useRef<any>(null);
  const chartRef = useRef<Chart | null>(null);
  const candleRef = useRef<Series | null>(null);
  const lineRef = useRef<Series | null>(null);
  const volumeRef = useRef<Series | null>(null);
  const barsRef = useRef<Bar[]>([]);
  const modeRef = useRef(mode);
  const crossRef = useRef(onCrosshair);
  modeRef.current = mode;
  crossRef.current = onCrosshair;

  const paint = (bars: Bar[], fit: boolean) => {
    candleRef.current?.setData(bars.map(candlePoint));
    lineRef.current?.setData(bars.map(linePoint));
    volumeRef.current?.setData(bars.filter((bar) => bar.volume !== null).map(volumePoint));
    if (fit) chartRef.current?.timeScale().fitContent();
  };

  const showMode = (next: 'candles' | 'line') => {
    candleRef.current?.applyOptions({ visible: next === 'candles' });
    lineRef.current?.applyOptions({ visible: next === 'line' });
  };

  useEffect(() => {
    const node = host.current as HTMLElement | null;
    if (!node || typeof document === 'undefined') return;
    let dead = false;
    let chart: Chart | null = null;
    let observer: ResizeObserver | null = null;
    let onMove: ((param: any) => void) | null = null;
    const onTheme = () => {
      const box = node.getBoundingClientRect();
      chart?.applyOptions(chartOptions(box.width, height));
      const colors = seriesColors();
      candleRef.current?.applyOptions(colors.candle);
      lineRef.current?.applyOptions(colors.line);
      paint(barsRef.current, false);
    };
    import('lightweight-charts').then((lib) => {
      if (dead) return;
      const box = node.getBoundingClientRect();
      chart = lib.createChart(node, chartOptions(box.width, height)) as Chart;
      const colors = seriesColors();
      candleRef.current = chart.addSeries(lib.CandlestickSeries, colors.candle);
      lineRef.current = chart.addSeries(lib.LineSeries, colors.line);
      volumeRef.current = chart.addSeries(lib.HistogramSeries, { priceFormat: { type: 'volume' }, priceScaleId: 'volume', priceLineVisible: false });
      chart.priceScale('right').applyOptions({ borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.22 } });
      chart.priceScale('volume').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 }, visible: false });
      chartRef.current = chart;
      showMode(modeRef.current);
      paint(barsRef.current, true);
      onMove = (param) => {
        const active = modeRef.current === 'candles' ? candleRef.current : lineRef.current;
        const row = active ? param?.seriesData?.get(active) : null;
        const price = typeof row?.close === 'number' ? row.close : typeof row?.value === 'number' ? row.value : null;
        if (!param?.point || typeof param.time !== 'number' || price === null) {
          crossRef.current(null);
          return;
        }
        crossRef.current({ t: param.time * 1000, c: price });
      };
      chart.subscribeCrosshairMove(onMove);
      observer = new ResizeObserver(() => {
        const next = node.getBoundingClientRect();
        if (next.width > 0) chart?.applyOptions({ width: next.width, height });
      });
      observer.observe(node);
      themeBus.add(onTheme);
    }).catch(() => {});
    return () => {
      dead = true;
      observer?.disconnect();
      themeBus.delete(onTheme);
      if (chart && onMove) chart.unsubscribeCrosshairMove(onMove);
      chart?.remove();
      chartRef.current = null;
      candleRef.current = null;
      lineRef.current = null;
      volumeRef.current = null;
    };
  }, [height]);

  useEffect(() => {
    barsRef.current = toBars(candles);
    if (chartRef.current) paint(barsRef.current, true);
  }, [candles]);

  useEffect(() => { showMode(mode); }, [mode]);

  useEffect(() => {
    const price = live ? Number(live.price) : NaN;
    const next = applyLive(barsRef.current, Number.isFinite(price) ? { price, asOf: live!.asOf } : null, INTERVAL_MS[interval]);
    if (next.changed === 'none') return;
    barsRef.current = next.bars;
    const last = next.bars[next.bars.length - 1];
    candleRef.current?.update(candlePoint(last));
    lineRef.current?.update(linePoint(last));
    if (last.volume !== null) volumeRef.current?.update(volumePoint(last));
  }, [live, interval]);

  return <View ref={host} style={{ height, width: '100%' }} />;
}
