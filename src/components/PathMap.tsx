'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path } from 'react-native-svg';
import { Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { Grad } from './ThemeArt';
import { C, onStyles } from '../lib/feedback';
import { alpha, legible } from '../lib/themes';
import { GEO, centers, curve } from '../lib/chapters';
import type { Chapter, ChapterStat, PNode } from '../lib/chapters';

// ---------- Kapitel-Tabs (oben, bleiben beim Scrollen kleben) ----------
export function ChapterTabs({ chapters, stats, activeId, onSelect }: { chapters: Chapter[]; stats: ChapterStat[]; activeId: string; onSelect: (id: string) => void }) {
  const sv = useRef<any>(null), ready = useRef(false);
  const at = Math.max(0, chapters.findIndex((c) => c.id === activeId));
  // Das aktive Kapitel in die Mitte holen: beim Öffnen sofort, beim Wechseln weich (140 = Breite eines Tabs mit Abstand)
  const show = (animated: boolean) => sv.current?.scrollTo({ x: Math.max(0, at * 140 - 109), animated });
  useEffect(() => { if (ready.current) show(true); }, [at]);
  return (
    <ScrollView ref={sv} horizontal showsHorizontalScrollIndicator={false} style={PM.tabScroll} contentContainerStyle={PM.tabs} onContentSizeChange={() => { if (!ready.current) { ready.current = true; show(false); } }}>
      {chapters.map((c, i) => {
        const on = c.id === activeId, st = stats[i], fin = st.total > 0 && st.done === st.total, ink = c.ink || '#FFFFFF';
        return (
          <Tap key={c.id} onPress={() => onSelect(c.id)} style={[PM.tab, on && { backgroundColor: c.color, borderColor: c.edge }, !st.open && !on && { opacity: 0.55 }]}>
            <View style={PM.tabTop}>
              <Ionicons name={(fin ? 'checkmark-circle' : !st.open ? 'lock-closed' : c.icon) as any} size={16} color={on ? ink : fin ? C.mint : C.mute} />
              <Text style={[PM.tabT, on && { color: ink }]} numberOfLines={1}>Kapitel {i + 1}</Text>
            </View>
            <Text style={[PM.tabS, on && { color: alpha(ink, 0.88) }]} numberOfLines={1}>{st.done} von {st.total}</Text>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

// ---------- "Weiter lernen"-Banner oben auf der Startseite ----------
export function NextBanner({ icon, label, title, sub, onPress }: { icon: string; label: string; title: string; sub: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} style={PM.next}>
      <Grad colors={C.cta} dir="xy" radius={20} />
      <View style={PM.nextIc}><Ionicons name={icon as any} size={28} color={C.lime} /></View>
      <View style={{ flex: 1 }}>
        <Text style={PM.nextL}>{label}</Text>
        <Text style={PM.nextT} numberOfLines={2}>{title}</Text>
        <Text style={PM.nextS} numberOfLines={2}>{sub}</Text>
      </View>
      <View style={PM.nextGo}><Ionicons name="arrow-forward" size={22} color={C.lime} /></View>
    </Tap>
  );
}

// ---------- Banner über dem Pfad ----------
export function ChapterBanner({ ch, n, stat }: { ch: Chapter; n: number; stat: ChapterStat }) {
  const pct = stat.total ? (stat.done / stat.total) * 100 : 0;
  const ink = ch.ink || '#FFFFFF', soft = { backgroundColor: alpha(ink, 0.18) };
  return (
    <View style={[PM.banner, { backgroundColor: ch.color }]}>
      <Grad colors={[ch.color, ch.color, ch.edge]} dir="xy" radius={22} />
      <View style={PM.bnRow}>
        <View style={[PM.bnIc, soft]}><Ionicons name={ch.icon as any} size={26} color={ink} /></View>
        <View style={{ flex: 1 }}>
          <Text style={[PM.bnK, { color: alpha(ink, 0.88) }]}>KAPITEL {n}</Text>
          <Text style={[PM.bnT, { color: ink }]}>{ch.n}</Text>
        </View>
        <View style={[PM.bnCount, soft]}><Text style={[PM.bnCountT, { color: ink }]}>{stat.done}/{stat.total}</Text></View>
      </View>
      <Text style={[PM.bnSub, { color: alpha(ink, 0.94) }]}>{ch.sub}</Text>
      <View style={[PM.bnTrack, { backgroundColor: alpha(ink, 0.25) }]}><View style={[PM.bnFill, { width: (pct + '%') as any, backgroundColor: ink }]} /></View>
    </View>
  );
}

// ---------- Aussehen der Knoten ----------
type Face = { bg: string; bc: string; edge: string; icon: string; ic: string; op: number; chip: number };
// Farben des gerade gezeigten Kapitels (wird von PathMap gesetzt): c = Fläche, e = Kante, ink = Symbol darauf,
// line = dieselbe Farbe, aber so hell oder dunkel, dass man Linien und Symbole auch auf der Seite gut sieht
const PCOL = { c: '', e: '', ink: '', line: '' };
function face(nd: PNode): Face {
  const col = PCOL.c, ed = PCOL.e, ink = PCOL.ink, line = PCOL.line;
  const dim: Face = { bg: C.tile, bc: C.tile3, edge: C.tile3, icon: 'lock-closed', ic: C.mute, op: 0.8, chip: 0.6 };
  switch (nd.state) {
    case 'done': return { bg: col, bc: col, edge: ed, icon: 'checkmark', ic: ink, op: 1, chip: 1 };
    case 'current': return { bg: col, bc: col, edge: ed, icon: nd.icon, ic: ink, op: 1, chip: 1 };
    case 'open': return { bg: C.card, bc: line, edge: line, icon: nd.icon, ic: line, op: 1, chip: 1 };
    case 'soon': return { ...dim, icon: 'hourglass' };
    case 'ready': return nd.kind === 'boss'
      ? { bg: '#EF5A45', bc: '#EF5A45', edge: '#B8402F', icon: 'skull', ic: '#fff', op: 1, chip: 1 }
      : { bg: '#E8A100', bc: '#E8A100', edge: '#B07A00', icon: 'gift', ic: '#fff', op: 1, chip: 1 };
    case 'claimed': return { bg: C.tile, bc: C.tile3, edge: C.tile3, icon: 'gift', ic: C.mute, op: 1, chip: 0.75 };
    default: return dim; // locked
  }
}

// Pulsierender Ring um die aktuelle Lektion
function Pulse({ size }: { size: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 4, borderColor: PCOL.line,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
      }}
    />
  );
}

// Fortschritts-Ring um die aktuelle Lektion (prog von 0 bis 1)
const RR = 44, CIRC = 2 * Math.PI * RR;
function Ring({ prog }: { prog: number }) {
  const p = Math.max(0, Math.min(1, prog)), c = GEO.BOX / 2;
  return (
    <Svg width={GEO.BOX} height={GEO.BOX} style={{ position: 'absolute' }} pointerEvents="none">
      <Circle cx={c} cy={c} r={RR} stroke={C.line} strokeWidth={6} fill="none" />
      {p > 0 ? <Circle cx={c} cy={c} r={RR} stroke={C.accent2} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={CIRC * p + ' ' + CIRC} transform={'rotate(-90 ' + c + ' ' + c + ')'} /> : null}
    </Svg>
  );
}

function NodeView({ nd, onPress }: { nd: PNode; onPress: (n: PNode) => void }) {
  const cur = nd.state === 'current', f = face(nd);
  const size = cur ? 80 : nd.kind === 'lesson' ? 72 : 60;
  const locked = nd.state === 'locked' || nd.state === 'soon';
  return (
    <Tap onPress={() => onPress(nd)} haptic={!locked} style={PM.item}>
      <View style={PM.box}>
        {cur ? <Pulse size={size} /> : null}
        {cur ? <Ring prog={nd.prog || 0} /> : null}
        <View style={[PM.node, { width: size, height: size, borderRadius: size / 2, backgroundColor: f.bg, borderColor: f.bc, borderBottomColor: f.edge, opacity: f.op }]}>
          <Ionicons name={f.icon as any} size={cur ? 36 : nd.kind === 'lesson' ? 32 : 28} color={f.ic} />
        </View>
        {cur ? <View style={PM.tag}><Text style={PM.tagT}>{nd.prog ? 'WEITER' : 'START'}</Text></View> : null}
        {nd.state === 'claimed' ? <View style={PM.badge}><Ionicons name="checkmark" size={14} color="#fff" /></View> : null}
      </View>
      {/* Gesperrt = nur die Schrift ist blasser. Das Schild selbst bleibt deckend, sonst scheint die Pfad-Linie durch den Text */}
      <View style={[PM.chip, cur && PM.chipCur]}>
        <Text style={[PM.chipT, { opacity: f.chip }]} numberOfLines={2}>{nd.title}</Text>
        <Text style={[PM.chipS, cur && { color: C.green }, { opacity: f.chip }]} numberOfLines={nd.kind === 'lesson' ? 1 : 2}>{nd.short ?? nd.sub}</Text>
      </View>
    </Tap>
  );
}

// ---------- Der Pfad: Knoten im Zickzack, verbunden durch Kurven ----------
// In der Kapitelfarbe = schon erreicht, gepunktet = noch gesperrt
export function PathMap({ nodes, onPress, ch }: { nodes: PNode[]; onPress: (n: PNode) => void; ch: Chapter }) {
  PCOL.c = ch.color; PCOL.e = ch.edge; PCOL.ink = ch.ink || '#FFFFFF'; PCOL.line = legible(ch.color, C.card, 3.2);
  const [w, setW] = useState(Math.max(260, Dimensions.get('window').width - 40));
  const pts = centers(nodes.length, w);
  return (
    <View style={{ height: nodes.length * GEO.ROW + 8, marginTop: 8 }} onLayout={(e) => { const x = Math.round(e.nativeEvent.layout.width); if (x && x !== w) setW(x); }}>
      <Svg width={w} height={nodes.length * GEO.ROW} style={StyleSheet.absoluteFill} pointerEvents="none">
        {/* Breite „Straße“ unter dem ganzen Pfad, damit man die Richtung auch bei gesperrten Stücken sieht */}
        {pts.slice(0, -1).map((a, i) => (
          <Path key={'b' + i} d={curve(a, pts[i + 1])} fill="none" stroke={C.tile2} strokeWidth={22} strokeLinecap="round" />
        ))}
        {/* Darauf: geschaffte Stücke in der Kapitelfarbe, gesperrte als gepunktete Markierung */}
        {pts.slice(0, -1).map((a, i) => {
          const nx = nodes[i + 1].state, reached = nx !== 'locked' && nx !== 'soon';
          return (
            <Path key={i} d={curve(a, pts[i + 1])} fill="none" stroke={reached ? PCOL.line : C.mute} strokeOpacity={reached ? 1 : 0.55}
              strokeWidth={reached ? 10 : 5} strokeLinecap="round" strokeDasharray={reached ? undefined : '1 12'} />
          );
        })}
      </Svg>
      {nodes.map((nd, i) => (
        <View key={nd.key} style={{ position: 'absolute', top: i * GEO.ROW, left: 0, right: 0, alignItems: 'center' }}>
          <View style={{ transform: [{ translateX: pts[i].x - w / 2 }] }}><NodeView nd={nd} onPress={onPress} /></View>
        </View>
      ))}
    </View>
  );
}

const mkPM = () => StyleSheet.create({
  // Tabs
  tabScroll: { backgroundColor: C.bg, flexGrow: 0 },
  tabs: { flexDirection: 'row', gap: 8, paddingTop: 6, paddingBottom: 10 },
  tab: { minWidth: 132, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingVertical: 9, paddingHorizontal: 12 },
  tabTop: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tabT: { color: C.ink, fontSize: 13, fontWeight: '700' },
  tabS: { color: C.mute, fontSize: 12, fontWeight: '700', marginTop: 2 },
  // "Weiter lernen"-Banner
  next: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.lime, borderRadius: 20, padding: 14, marginTop: 12, shadowColor: C.cta[1], shadowOpacity: 0.28, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  nextIc: { width: 54, height: 54, borderRadius: 18, backgroundColor: C.onLime, alignItems: 'center', justifyContent: 'center' },
  nextL: { color: C.onLime, opacity: 0.78, fontSize: 12, fontWeight: '800', letterSpacing: 1.3 },
  nextT: { color: C.onLime, fontSize: 19, fontWeight: '900', letterSpacing: -0.4, lineHeight: 23 },
  nextS: { color: C.onLime, opacity: 0.8, fontSize: 13.5, fontWeight: '700', marginTop: 1 },
  nextGo: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.onLime, alignItems: 'center', justifyContent: 'center' },
  // Banner
  banner: { borderRadius: 22, padding: 18, marginTop: 4 },
  bnRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bnIc: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  bnK: { fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
  bnT: { fontSize: 24, fontWeight: '900', letterSpacing: -0.6 },
  bnCount: { borderRadius: 99, paddingVertical: 5, paddingHorizontal: 11 },
  bnCountT: { fontSize: 14, fontWeight: '900' },
  bnSub: { fontSize: 14.5, fontWeight: '600', lineHeight: 20, marginTop: 12 },
  bnTrack: { height: 10, borderRadius: 6, overflow: 'hidden', marginTop: 12 },
  bnFill: { height: '100%', borderRadius: 6 },
  // Knoten
  item: { alignItems: 'center' },
  box: { width: GEO.BOX, height: GEO.BOX, alignItems: 'center', justifyContent: 'center' },
  node: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  tag: { position: 'absolute', top: -2, backgroundColor: C.accent, borderRadius: 99, paddingVertical: 3, paddingHorizontal: 10 },
  tagT: { color: C.onAccent, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  badge: { position: 'absolute', right: 16, top: 18, width: 22, height: 22, borderRadius: 11, backgroundColor: C.mint, borderWidth: 2, borderColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  chip: { maxWidth: GEO.CHIP, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingVertical: 6, paddingHorizontal: 10, alignItems: 'center' },
  chipCur: { backgroundColor: C.tint, borderColor: C.green },
  chipT: { color: C.ink, fontSize: 14, fontWeight: '800', textAlign: 'center', lineHeight: 18 },
  chipS: { color: C.mute, fontSize: 12, fontWeight: '700', marginTop: 1, textAlign: 'center' },
});
let PM: any;
onStyles(() => { PM = mkPM(); });
