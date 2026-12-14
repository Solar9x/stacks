'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { Text } from './Extras';
import { C, onStyles } from '../lib/feedback';
import type { Candle } from '../lib/api';
import { money } from '../lib/format';

const APath = Animated.createAnimatedComponent(Path);

type Pt = { t: number; o: number; h: number; l: number; c: number };

const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const two = (x: number) => String(x).padStart(2, '0');
// Datum am Marker: Wochentag und Datum (bei Kursen innerhalb eines Tages auch die Uhrzeit)
const tipDate = (t: number, intraday: boolean) => {
  const d = new Date(t);
  return WD[d.getDay()] + ', ' + two(d.getDate()) + '.' + two(d.getMonth() + 1) + '.' + d.getFullYear() + (intraday ? ' · ' + two(d.getHours()) + ':' + two(d.getMinutes()) : '');
};
const TIP_W = 150;

// Interaktiver Kurs-Chart: Linie oder Kerzen. Finger oder Maus setzen einen Marker; am Marker stehen Datum, Preis
// und die Veränderung seit Beginn des Zeitraums. sticky = der Marker bleibt nach dem Loslassen stehen (zum Lesen auf dem Handy).
export function PriceChart({ candles, currency, base, height = 200, mode = 'line', onScrub, fmtTime, sticky = false }: {
  candles: Candle[]; currency: string; base?: number | null; height?: number; mode?: 'line' | 'candles';
  onScrub?: (c: Pt | null) => void; fmtTime: (t: number) => string; sticky?: boolean;
}) {
  const [w, setW] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => { setHover(null); }, [candles]); // neuer Zeitraum: Marker weg
  const stickyRef = useRef(sticky);
  stickyRef.current = sticky;
  const draw = useSharedValue(0);
  const reveal = useSharedValue(0);
  const pts: Pt[] = useMemo(() => candles.map((k) => ({ t: k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c })).filter((p) => Number.isFinite(p.c)), [candles]);
  const live = useRef({ w, n: pts.length });
  live.current = { w, n: pts.length };

  const pick = (x: number) => {
    const { w: ww, n } = live.current;
    if (!n || !ww) return;
    const i = Math.max(0, Math.min(n - 1, Math.round(((x - PADX) / (ww - PADX * 2)) * (n - 1))));
    setHover(i);
    onScrubRef.current?.(ptsRef.current[i] ?? null);
  };
  const onScrubRef = useRef(onScrub);
  onScrubRef.current = onScrub;
  const ptsRef = useRef(pts);
  ptsRef.current = pts;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: (e) => pick(e.nativeEvent.locationX),
    onPanResponderMove: (e) => pick(e.nativeEvent.locationX),
    onPanResponderRelease: () => { if (stickyRef.current) return; setHover(null); onScrubRef.current?.(null); },
    onPanResponderTerminate: () => { setHover(null); onScrubRef.current?.(null); },
    onPanResponderTerminationRequest: () => true,
  })).current;

  const H = height, top = 12, bottom = 22, ih = H - top - bottom;
  const n = pts.length;
  const lo = n ? Math.min(...pts.map((p) => (mode === 'candles' ? p.l : p.c)), base ?? Infinity) : 0;
  const hi = n ? Math.max(...pts.map((p) => (mode === 'candles' ? p.h : p.c)), base ?? -Infinity) : 1;
  const rg = hi - lo || Math.abs(hi) * 0.01 || 1;
  const X = (i: number) => (n > 1 ? PADX + (i / (n - 1)) * (w - PADX * 2) : w / 2);
  const Y = (v: number) => top + (1 - (v - lo) / rg) * ih;
  const first = pts[0]?.c, last = pts[n - 1]?.c;
  const ref = base ?? first;
  const up = last !== undefined && ref !== undefined ? last >= ref : true;
  const col = up ? C.mint : C.coral;

  let path = '';
  let lineLen = 1;
  if (n && w) {
    path = pts.map((p, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.c).toFixed(1)).join(' ');
    for (let i = 1; i < n; i++) lineLen += Math.hypot(X(i) - X(i - 1), Y(pts[i].c) - Y(pts[i - 1].c));
  }
  const seen = useRef('');
  if (seen.current !== path) {
    seen.current = path;
    draw.value = lineLen;
    reveal.value = 0;
  }
  useEffect(() => {
    draw.value = withTiming(0, { duration: 720, easing: Easing.out(Easing.cubic) });
    reveal.value = withTiming(1, { duration: 680, easing: Easing.out(Easing.cubic) });
  }, [path]);
  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: draw.value }));
  const fillProps = useAnimatedProps(() => ({ opacity: reveal.value }));
  const hp = hover !== null ? pts[hover] : null;
  const cw = n ? Math.max(1, Math.min(10, ((w - PADX * 2) / n) * 0.6)) : 1;

  // Interaktion auf dem Web: Mausbewegung über dem Chart
  const webHover: any = { onMouseMove: (e: any) => { const r = e.currentTarget.getBoundingClientRect?.(); if (r) pick(e.clientX - r.left); }, onMouseLeave: () => { setHover(null); onScrubRef.current?.(null); } };

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H }} {...pan.panHandlers} {...webHover}>
      {w > 0 && n > 0 && (
        <Svg width={w} height={H}>
          <Defs>
            <LinearGradient id="pcFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={col} stopOpacity="0.22" />
              <Stop offset="1" stopColor={col} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          {[0, 0.5, 1].map((f) => <Line key={f} x1={0} x2={w} y1={top + f * ih} y2={top + f * ih} stroke={C.line} strokeWidth={1} />)}
          {ref !== undefined && <Line x1={0} x2={w} y1={Y(ref)} y2={Y(ref)} stroke={C.mute} strokeOpacity={0.6} strokeDasharray="3 5" />}
          {mode === 'line' ? (
            <>
              {n > 1 && <APath animatedProps={fillProps} d={path + ` L${X(n - 1)} ${top + ih} L${X(0)} ${top + ih} Z`} fill="url(#pcFill)" />}
              <APath animatedProps={lineProps} d={path} stroke={col} strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" fill="none" strokeDasharray={`${lineLen} ${lineLen}`} />
            </>
          ) : (
            pts.map((p, i) => {
              const g = p.c >= p.o, cc = g ? C.mint : C.coral, y1 = Y(Math.max(p.o, p.c)), y2 = Y(Math.min(p.o, p.c));
              return (
                <G key={p.t}>
                  <Line x1={X(i)} x2={X(i)} y1={Y(p.h)} y2={Y(p.l)} stroke={cc} strokeWidth={1} />
                  <Rect x={X(i) - cw / 2} y={y1} width={cw} height={Math.max(1, y2 - y1)} fill={cc} />
                </G>
              );
            })
          )}
          {hp ? (
            <>
              <Line x1={X(hover!)} x2={X(hover!)} y1={top} y2={top + ih} stroke={C.ink} strokeOpacity={0.5} strokeWidth={1} />
              <Circle cx={X(hover!)} cy={Y(hp.c)} r={5} fill={C.card} stroke={col} strokeWidth={2.5} />
            </>
          ) : mode === 'line' ? (
            <Circle cx={X(n - 1)} cy={Y(last!)} r={4} fill={col} />
          ) : null}
        </Svg>
      )}
      {w > 0 && n > 0 && !hp && (
        <>
          <Text style={[c.axis, { top: top - 11, right: 0 }]}>{money(hi, currency)}</Text>
          <Text style={[c.axis, { top: top + ih - 14, right: 0 }]}>{money(lo, currency)}</Text>
        </>
      )}
      {w > 0 && n > 0 && (
        <>
          <Text style={[c.axis, { bottom: 0, left: 0 }]}>{fmtTime(pts[0].t)}</Text>
          <Text style={[c.axis, { bottom: 0, right: 0 }]}>{fmtTime(pts[n - 1].t)}</Text>
        </>
      )}
      {/* Schild am Marker: genaues Datum, Preis und Veränderung seit Beginn des Zeitraums */}
      {hp && w > 0 ? (() => {
        const intraday = n > 1 && pts[n - 1].t - pts[0].t < 3 * 864e5;
        const ch = first ? hp.c / first - 1 : 0;
        const price = money(hp.c, currency);
        const chT = (ch >= 0 ? '+' : '') + (ch * 100).toFixed(1).replace('.', ',') + ' %';
        // Hohe Kurse wie Bitcoin brauchen ein breiteres Schild, damit nichts umbricht
        const tw = Math.min(w, Math.max(TIP_W, Math.round(price.length * 9.8 + chT.length * 7.6 + 32)));
        const x = X(hover!), left = Math.max(0, Math.min(w - tw, x - tw / 2));
        return (
          <View pointerEvents="none" style={[c.tip, { width: tw, left, top: Y(hp.c) < top + 52 ? Math.min(ih - 30, Y(hp.c) + 12) : 0 }]}>
            <Text style={c.tipD} numberOfLines={1}>{tipDate(hp.t, intraday)}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Text style={c.tipP} numberOfLines={1}>{price}</Text>
              <Text style={[c.tipC, { color: ch >= 0 ? '#5DDE9A' : '#FF8A7A' }]} numberOfLines={1}>{chT}</Text>
            </View>
          </View>
        );
      })() : null}
      {n === 0 && <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><Text style={c.empty}>Keine Kursdaten für diesen Zeitraum</Text></View>}
    </View>
  );
}
const PADX = 4;

const mkC = () => StyleSheet.create({
  axis: { position: 'absolute', fontSize: 11, color: C.mute, fontWeight: '700', backgroundColor: C.card, paddingHorizontal: 3, fontVariant: ['tabular-nums'] },
  empty: { color: C.mute, fontWeight: '700' },
  // Schild am Marker (immer dunkel, damit es sich vom Chart abhebt)
  tip: { position: 'absolute', width: TIP_W, backgroundColor: '#0F1512', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', paddingVertical: 6, paddingHorizontal: 10, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  tipD: { color: 'rgba(255,255,255,0.72)', fontSize: 11.5, fontWeight: '800' },
  tipP: { color: '#fff', fontSize: 16, fontWeight: '900', fontVariant: ['tabular-nums'] },
  tipC: { fontSize: 12, fontWeight: '900' },
});
let c: any;
onStyles(() => { c = mkC(); });
