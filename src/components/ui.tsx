'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { C, onStyles } from '../lib/feedback';
import { btnLift } from '../lib/surface';
import type { Freshness, QuoteResult } from '../lib/api';
import { API_URL } from '../lib/api';
import type { LogoMapping } from '../lib/logos';
import { FRESH, pct, sign, stamp } from '../lib/format';

// Gemeinsame Bausteine für Märkte, Aktien-Details und Depot

const MARK_COLORS = ['#0F5B43', '#2F80ED', '#8B5CF6', '#E8A100', '#EF5A45', '#1F9D6B', '#0B4F8A', '#B5461B'];
// Kürzel-Kachel statt Firmenlogo: lädt nichts von fremden Servern und sieht überall gleich aus
export function Mark({ symbol, etf, size = 44, category }: { symbol?: string; etf?: boolean; size?: number; category?: LogoMapping['category'] }) {
  const label = symbol || (category === 'fx' ? 'FX' : category === 'index' ? 'IX' : category === 'crypto' ? 'K' : '•');
  const h = [...label].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const bg = MARK_COLORS[h % MARK_COLORS.length];
  const letters = label.replace(/[^A-Za-z0-9]/g, '');
  const t = letters.slice(0, letters.length > 4 ? 3 : 4).toUpperCase();
  const icon = t.length >= 2 ? null : etf || category === 'fund' ? 'layers' : category === 'crypto' ? 'ellipse' : category === 'fx' ? 'swap-horizontal' : category === 'index' ? 'stats-chart' : null;
  return (
    <View style={[u.mark, { width: size, height: size, borderRadius: size * 0.24, backgroundColor: bg }]}>
      {icon ? <Ionicons name={icon as any} size={size * 0.46} color="#fff" /> : <Text style={[u.markT, { fontSize: size * (t.length > 3 ? 0.27 : 0.32) }]}>{t || '•'}</Text>}
    </View>
  );
}

// The only logo renderer. Images come from verified server mappings; anything else stays a neutral mark.
export function AssetLogo({ logo, symbol, category, size = 44 }: { logo?: LogoMapping | null; symbol?: string; category?: LogoMapping['category']; size?: number }) {
  const [broken, setBroken] = useState(false);
  const cat = logo?.category ?? category;
  const images = !broken && logo?.state === 'verified' ? logo.images : [];
  if (images.length >= 2) {
    const half = Math.round(size * 0.62);
    return (
      <View style={{ width: size, height: size }}>
        {images.slice(0, 2).map((img, i) => (
          <Image key={img.url} source={{ uri: API_URL + img.url }} accessibilityLabel={logo?.label} onError={() => setBroken(true)} resizeMode="cover"
            style={{ position: 'absolute', width: half, height: half, borderRadius: half / 2, borderWidth: 1, borderColor: C.line, backgroundColor: C.tile, left: i ? size - half : 0, top: i ? size - half : 0 }} />
        ))}
      </View>
    );
  }
  if (images.length === 1) {
    return (
      <View style={[u.mark, { width: size, height: size, borderRadius: size * 0.24, backgroundColor: C.tile, overflow: 'hidden', borderWidth: 1, borderColor: C.line }]}>
        <Image source={{ uri: API_URL + images[0].url }} accessibilityLabel={logo?.label || symbol} onError={() => setBroken(true)} resizeMode="contain" style={{ width: size - 12, height: size - 12 }} />
      </View>
    );
  }
  return <Mark symbol={logo?.label || symbol} category={cat} etf={cat === 'fund'} size={size} />;
}

const FRESH_COLOR = (): Record<Freshness, string> => ({ realtime: C.mint, delayed: '#E8A100', stale: C.coral, closed: C.mute });
export function FreshBadge({ q, long }: { q: QuoteResult; long?: boolean }) {
  if (!q.ok) return null;
  const col = FRESH_COLOR()[q.freshness];
  return (
    <View style={u.freshRow}>
      <View style={[u.dot, { backgroundColor: col }]} />
      <Text style={[u.freshT, { color: col }]}>{FRESH[q.freshness].label}</Text>
      {long ? <Text style={u.freshS}>· Stand {stamp(q.quote.asOf, q.freshness === 'realtime')}</Text> : null}
      {q.fallback ? <Text style={[u.freshS, { color: C.coral }]}>· Anbieter gerade nicht erreichbar</Text> : null}
    </View>
  );
}

export function Change({ v, size = 14, abs }: { v: string | null; size?: number; abs?: string }) {
  if (v === null) return <Text style={[u.chg, { fontSize: size, color: C.mute }]}>–</Text>;
  const sg = sign(v), col = sg > 0 ? C.mint : sg < 0 ? C.coral : C.mute;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {sg !== 0 && <Ionicons name={sg > 0 ? 'caret-up' : 'caret-down'} size={size} color={col} />}
      <Text style={[u.chg, { fontSize: size, color: col }]}>{abs ? abs + ' (' : ''}{pct(v, { fromPercent: true, sign: false }).replace('-', '')}{abs ? ')' : ''}</Text>
    </View>
  );
}

export function Segmented<T extends string>({ items, value, onChange, small }: { items: [T, string][]; value: T; onChange: (v: T) => void; small?: boolean }) {
  const [w, setW] = useState(0);
  const idx = Math.max(0, items.findIndex(([k]) => k === value));
  const x = useSharedValue(idx);
  useEffect(() => { x.value = withTiming(idx, { duration: 280, easing: Easing.out(Easing.cubic) }); }, [idx]);
  const pad = small ? 3 : 4;
  const pill = useAnimatedStyle(() => {
    const inner = Math.max(0, w - pad * 2);
    const cw = inner / Math.max(1, items.length);
    return { width: cw, transform: [{ translateX: x.value * cw }] };
  });
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[u.seg, small && { padding: 3 }]}>
      {w > 0 && <Animated.View pointerEvents="none" style={[u.segOn, { position: 'absolute', top: pad, bottom: pad, left: pad }, pill]} />}
      {items.map(([k, l]) => (
        <Pressable key={k} onPress={() => onChange(k)} style={[u.segI, small && { paddingVertical: 6 }]} accessibilityRole="button" accessibilityState={{ selected: value === k }}>
          <Text style={[u.segT, small && { fontSize: 13 }, value === k && { color: C.onAccent }]}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export const Btn = ({ t, go, alt, off, icon, busy, danger }: { t: string; go: () => void; alt?: boolean; off?: boolean; icon?: any; busy?: boolean; danger?: boolean }) => (
  <Tap onPress={go} disabled={off || busy} style={[u.btn, alt && u.btnAlt, danger && u.btnDanger, (off || busy) && { opacity: 0.45 }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      {busy ? <ActivityIndicator color={danger ? '#fff' : alt ? C.green : C.onAccent} /> : icon ? <Ionicons name={icon} size={20} color={danger ? '#fff' : alt ? C.green : C.onAccent} /> : null}
      <Text style={[u.btnT, { color: danger ? '#fff' : alt ? C.green : C.onAccent }]}>{t}</Text>
    </View>
  </Tap>
);

export function Notice({ icon = 'information-circle', tone = 'info', title, children, action }: { icon?: any; tone?: 'info' | 'warn' | 'bad' | 'ok'; title?: string; children?: any; action?: { t: string; go: () => void } }) {
  const bg = tone === 'bad' ? C.badBg : tone === 'ok' ? C.okBg : tone === 'warn' ? '#2A2416' : C.tile;
  const fg = tone === 'bad' ? C.coral : tone === 'ok' ? C.mint : tone === 'warn' ? C.sun : C.green;
  return (
    <View style={[u.notice, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={22} color={fg} />
      <View style={{ flex: 1 }}>
        {title ? <Text style={[u.noticeH, tone === 'warn' && { color: '#F3E6C4' }]}>{title}</Text> : null}
        {typeof children === 'string' ? <Text style={[u.noticeT, tone === 'warn' && { color: '#F3E6C4' }]}>{children}</Text> : children}
        {action ? <Text onPress={action.go} style={[u.noticeA, { color: fg }]}>{action.t}</Text> : null}
      </View>
    </View>
  );
}

export const Disclaimer = ({ extra }: { extra?: string }) => (
  <Text style={u.disc}>
    Simuliertes Depot mit virtuellem Geld. Es werden keine echten Orders ausgeführt und kein echtes Geld bewegt. Keine Anlageberatung. Echtes Investieren ist mit Risiken verbunden, bis hin zum Verlust des eingesetzten Geldes.{extra ? ' ' + extra : ''}
  </Text>
);

export const Section = ({ t, right }: { t: string; right?: any }) => (
  <View style={u.secRow}>
    <Text style={u.sec}>{t}</Text>
    {right}
  </View>
);

export function Loading({ h = 120 }: { h?: number }) {
  return <View style={{ height: h, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.green} /></View>;
}

const mkU = () => StyleSheet.create({
  mark: { alignItems: 'center', justifyContent: 'center' },
  markT: { color: '#fff', fontWeight: '900', letterSpacing: -0.3 },
  freshRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  freshT: { fontSize: 12.5, fontWeight: '800' },
  freshS: { fontSize: 12.5, color: C.mute, fontWeight: '600' },
  chg: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  seg: { flexDirection: 'row', backgroundColor: C.tile, borderRadius: 12, padding: 3, overflow: 'hidden' },
  segI: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center', zIndex: 1 },
  segOn: { backgroundColor: C.accent, borderRadius: 9 },
  segT: { color: C.mute, fontWeight: '700', fontSize: 14 },
  btn: { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 14, ...btnLift },
  btnAlt: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, shadowOpacity: 0, elevation: 0 },
  btnDanger: { backgroundColor: C.coral, shadowColor: '#8E2E22' },
  btnT: { color: C.onAccent, fontSize: 16, fontWeight: '700' },
  notice: { flexDirection: 'row', gap: 10, borderRadius: 16, padding: 14, marginTop: 12, alignItems: 'flex-start' },
  noticeH: { color: C.ink, fontWeight: '800', fontSize: 15, marginBottom: 2 },
  noticeT: { color: C.ink, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  noticeA: { fontWeight: '800', fontSize: 14.5, marginTop: 6 },
  disc: { textAlign: 'center', color: C.mute, fontSize: 12, lineHeight: 17, marginTop: 20, paddingHorizontal: 6 },
  secRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 26, marginBottom: 2 },
  sec: { fontSize: 18, fontWeight: '800', color: C.ink, letterSpacing: -0.3 },
});
let u: any;
onStyles(() => { u = mkU(); });
