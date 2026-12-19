'use no memo';
// Mini-Übungen mit simulierten Kursen (Regeln und Zahlen: src/lib/drills.ts).
// DrillOffer: das Angebot direkt nach einer richtigen Antwort. DrillSheet: die geführte Übung.
// Fehler in einer Übung kosten keine Leben. Extra-XP gibt es einmal pro Übung.
import { useEffect, useRef, useState } from 'react';
import { Animated as RNAnimated, Easing as RNEasing, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { FadeUp, SpringPressable as Tap } from './Spring';
import { Segmented } from './ui';
import { PullRoot, PullZone, usePullNative, usePullWeb } from './Pull';
import { C, feedback, onStyles } from '../lib/feedback';
import * as Dr from '../lib/drills';

const eur = (n: number, dp = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: dp, maximumFractionDigits: dp }) + ' €';
const pct = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Math.round(n * 100)) + ' %';
const sheetSpring = { damping: 22, stiffness: 220, mass: 0.7 };

// ---------- Angebot nach der richtigen Antwort ----------
export function DrillOffer({ id, solved, onStart, onLater }: { id: string | null; solved: boolean; onStart: () => void; onLater: () => void }) {
  const meta = Dr.drillMeta(id);
  const [shown, setShown] = useState<Dr.DrillMeta | undefined>(meta);
  const y = useSharedValue(420), fade = useSharedValue(0);
  useEffect(() => {
    if (meta) {
      setShown(meta);
      fade.value = withTiming(1, { duration: 220 });
      y.value = withSpring(0, sheetSpring);
    } else {
      fade.value = withTiming(0, { duration: 180 });
      y.value = withTiming(420, { duration: 220, easing: Easing.in(Easing.cubic) });
      const t = setTimeout(() => setShown(undefined), 230);
      return () => clearTimeout(t);
    }
  }, [meta?.id]);
  // Ziehen nach unten am Griff heißt „Später“ (Regeln in Pull.tsx)
  const later = useRef(onLater);
  later.current = onLater;
  const pullClose = () => later.current();
  const pullW = usePullWeb(pullClose, { on: !!shown, key: shown });
  const pan = usePullNative(y, pullClose, { on: !!shown, key: shown });
  const ins = useSafeAreaInsets();
  const back = useAnimatedStyle(() => ({ opacity: fade.value * (1 - Math.min(1, Math.max(0, y.value) / 560)) })); // wird beim Ziehen heller
  const card = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  if (!shown) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onLater} statusBarTranslucent>
      <PullRoot style={{ flex: 1 }}>
      <View ref={pullW.dim} style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <Animated.View style={[O.back, back]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onLater} accessibilityLabel="Später" />
        </Animated.View>
      </View>
      <View style={O.wrap} pointerEvents="box-none">
        <View ref={pullW.sheet}>
        <Animated.View style={[O.card, card, Platform.OS === 'web' && { paddingBottom: 22 + ins.bottom }]}>
          <PullZone pan={pan} zone={pullW.zone} style={O.zone}>
          <View style={O.grip} />
          <View style={O.ic}><Ionicons name={shown.icon as any} size={30} color={C.onAccent} /></View>
          <Text style={O.k}>DAS KANNST DU GLEICH AUSPROBIEREN</Text>
          <Text style={O.h}>Direkt in einer Mini-Simulation testen?</Text>
          </PullZone>
          <Text style={O.p}>{shown.teaser}</Text>
          <View style={O.chips}>
            <Chip icon="time-outline" t="1 Minute" />
            <Chip icon="shield-checkmark-outline" t="nur Spielgeld" />
            <Chip icon="flash" t={solved ? 'schon gelöst' : '+' + Dr.DRILL_XP + ' XP'} strong={!solved} />
          </View>
          <View style={{ alignSelf: 'stretch' }}>
            <Tap onPress={onStart} style={O.go} accessibilityLabel="Jetzt testen">
              <Text style={O.goT}>Jetzt testen</Text>
              <Ionicons name="arrow-forward" size={20} color={C.onAccent} />
            </Tap>
            <Tap onPress={onLater} style={O.later} haptic={false} accessibilityLabel="Später">
              <Text style={O.laterT}>Später</Text>
            </Tap>
          </View>
        </Animated.View>
        </View>
      </View>
      </PullRoot>
    </Modal>
  );
}

function Chip({ icon, t, strong }: { icon: string; t: string; strong?: boolean }) {
  return (
    <View style={[O.chip, strong && { backgroundColor: C.accent, borderColor: C.accent }]}>
      <Ionicons name={icon as any} size={14} color={strong ? C.onAccent : C.mute} />
      <Text style={[O.chipT, strong && { color: C.onAccent }]}>{t}</Text>
    </View>
  );
}

// ---------- Die Übung ----------
type Api = { miss: (hint: string) => void; clear: () => void; solve: () => void };
type BodyProps = { solved: boolean; api: Api };

export function DrillSheet({ id, solvedBefore, onClose, onSolved }: {
  id: string | null; solvedBefore: boolean; onClose: () => void; onSolved: (id: string) => Promise<number | null>;
}) {
  const meta = Dr.drillMeta(id);
  const [run, setRun] = useState(0); // neue Runde bei jedem Öffnen
  const [hint, setHint] = useState('');
  const [solved, setSolved] = useState(false);
  const [xp, setXp] = useState<number | null | undefined>(undefined); // undefined = noch nicht gemeldet
  const scroll = useRef<any>(null);
  const shake = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => { if (meta) { setRun((r) => r + 1); setHint(''); setSolved(false); setXp(undefined); } }, [meta?.id]);
  if (!meta) return null;

  const api: Api = {
    miss: (h) => {
      setHint(h);
      feedback.bad();
      RNAnimated.sequence([8, -8, 5, -5, 0].map((x) => RNAnimated.timing(shake, { toValue: x, duration: 50, useNativeDriver: Platform.OS !== 'web' }))).start();
    },
    clear: () => setHint(''),
    solve: () => {
      if (solved) return;
      setHint('');
      setSolved(true);
      feedback.ok();
      onSolved(meta.id).then(setXp).catch(() => setXp(null));
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 900);
    },
  };
  const Body = BODIES[meta.id];
  const ios = Platform.OS === 'ios';
  const Frame: any = ios ? View : SafeAreaView;
  return (
    <Modal visible animationType="slide" presentationStyle={ios ? 'pageSheet' : 'fullScreen'} onRequestClose={onClose}>
      <SafeAreaProvider>
        <Frame style={[D.page, ios && { paddingTop: 10 }]} {...(ios ? {} : { edges: ['top', 'bottom'] })}>
          <View style={D.head}>
            <View style={D.label}><Ionicons name="flask" size={13} color={C.lime} /><Text style={D.labelT}>ÜBUNG · SIMULIERTES DEPOT</Text></View>
            <Tap onPress={onClose} style={D.x} accessibilityLabel="Übung schließen"><Ionicons name="close" size={22} color={C.ink} /></Tap>
          </View>
          <ScrollView ref={scroll} contentContainerStyle={D.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <FadeUp i={0}>
              <View style={D.titleRow}>
                <View style={D.titleIc}><Ionicons name={meta.icon as any} size={22} color={C.onAccent} /></View>
                <Text style={D.title}>{meta.title}</Text>
              </View>
            </FadeUp>
            <FadeUp i={1} style={D.task}>
              <Text style={D.taskK}>DEINE AUFGABE</Text>
              <Text style={D.taskT}>{meta.goal}</Text>
              <View style={D.steps}>
                {meta.steps.map((st, i) => (
                  <View key={i} style={D.step}>
                    <View style={D.stepN}><Text style={D.stepNT}>{i + 1}</Text></View>
                    <Text style={D.stepT}>{st}</Text>
                  </View>
                ))}
              </View>
            </FadeUp>
            <FadeUp i={2} style={{ marginTop: 18 }}>
              <Body key={meta.id + run} solved={solved} api={api} />
            </FadeUp>
            {hint ? (
              <RNAnimated.View style={[D.miss, { transform: [{ translateX: shake }] }]}>
                <Ionicons name="bulb" size={20} color={C.coral} />
                <View style={{ flex: 1 }}>
                  <Text style={D.missK}>NOCH NICHT GANZ</Text>
                  <Text style={D.missT}>{hint}</Text>
                  <Text style={D.missS}>Versuch es nochmal. Hier kostet ein Fehler kein Leben.</Text>
                </View>
              </RNAnimated.View>
            ) : null}
            {solved ? (
              <FadeUp i={4} style={D.win}>
                <View style={D.winHead}>
                  <View style={D.winIc}><Ionicons name="checkmark" size={22} color="#0B1A12" /></View>
                  <Text style={D.winH}>Geschafft!</Text>
                  {xp !== undefined ? <XpPill xp={xp} before={solvedBefore} /> : null}
                </View>
                <Text style={D.winK}>WARUM DAS SO IST</Text>
                <Text style={D.winT}>{meta.explain}</Text>
                <Tap onPress={onClose} style={D.back} accessibilityLabel="Zurück zur Lektion">
                  <Text style={D.backT}>Zurück zur Lektion</Text>
                </Tap>
              </FadeUp>
            ) : null}
            <Text style={D.note}>Alle Zahlen sind ausgedacht. Es geht um die Entscheidung, nicht um Glück. Keine Anlageberatung.</Text>
          </ScrollView>
        </Frame>
      </SafeAreaProvider>
    </Modal>
  );
}

function XpPill({ xp, before }: { xp: number | null; before: boolean }) {
  const s = useSharedValue(0.6);
  useEffect(() => { s.value = withSpring(1, { damping: 9, stiffness: 260 }); }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const t = xp && xp > 0 ? '+' + xp + ' XP' : before || xp === 0 ? 'schon gelöst' : 'gelöst';
  return <Animated.View style={[D.xp, !(xp && xp > 0) && { backgroundColor: C.tile }, st]}><Text style={[D.xpT, !(xp && xp > 0) && { color: C.mute }]}>{t}</Text></Animated.View>;
}

// ---------- Bausteine ----------
// Gesperrt = ausgegraut. Die Transparenz sitzt auf einer Hülle, weil die Feder-Animation von Tap
// ihre eigene Transparenz setzt und eine Transparenz im style überschreiben würde.
const Dim = ({ off, to = 0.4, children }: { off?: boolean; to?: number; children: any }) => <View style={off ? { opacity: to } : undefined}>{children}</View>;

function PrimaryBtn({ t, go, off, icon }: { t: string; go: () => void; off?: boolean; icon?: string }) {
  return (
    <Dim off={off} to={0.45}>
      <Tap onPress={off ? undefined : go} disabled={off} style={D.primary} accessibilityLabel={t}>
        <Text style={D.primaryT}>{t}</Text>
        {icon ? <Ionicons name={icon as any} size={19} color={C.onAccent} /> : null}
      </Tap>
    </Dim>
  );
}

function RoundBtn({ icon, go, off, label }: { icon: string; go: () => void; off?: boolean; label: string }) {
  return (
    <Dim off={off} to={0.3}>
      <Tap onPress={off ? undefined : go} disabled={off} style={D.round} accessibilityLabel={label}>
        <Ionicons name={icon as any} size={20} color={C.ink} />
      </Tap>
    </Dim>
  );
}

// Zählt weich zum neuen Wert, wie eine Anzeige im Depot
function Count({ v, from, dp = 0, style }: { v: number; from?: number; dp?: number; style?: any }) {
  const a = useRef(new RNAnimated.Value(from ?? v)).current;
  const [t, setT] = useState(from ?? v);
  useEffect(() => {
    const l = a.addListener(({ value }) => setT(value));
    RNAnimated.timing(a, { toValue: v, duration: 900, easing: RNEasing.out(RNEasing.cubic), useNativeDriver: false }).start();
    return () => a.removeListener(l);
  }, [v]);
  return <Text style={style}>{eur(t, dp)}</Text>;
}

// Balken, der weich auf seine neue Breite federt
function GrowBar({ p, color, h = 12 }: { p: number; color: string; h?: number }) {
  const w = useSharedValue(0);
  useEffect(() => { w.value = withSpring(Math.max(0, Math.min(1, p)), { damping: 18, stiffness: 170 }); }, [p]);
  const st = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return <View style={[D.track, { height: h }]}><Animated.View style={[{ height: '100%', borderRadius: 99, backgroundColor: color }, st]} /></View>;
}

// Kleiner Linien-Chart. upto = wie viele Punkte sichtbar sind, onTap macht die Monate antippbar.
function MiniChart({ values, upto, color, h = 170, labels, selected, marks, onTap }: {
  values: number[]; upto?: number; color: string; h?: number; labels?: string[]; selected?: number | null;
  marks?: { i: number; t: string; c: string }[]; onTap?: (i: number) => void;
}) {
  const [w, setW] = useState(0);
  const n = values.length, vis = Math.max(1, Math.min(n, upto ?? n));
  const lo = Math.min(...values), hi = Math.max(...values), pad = 14, top = 26, bottom = labels ? 26 : 12;
  const x = (i: number) => pad + (i / (n - 1)) * (w - pad * 2);
  const y = (v: number) => top + (1 - (v - lo) / Math.max(1e-9, hi - lo)) * (h - top - bottom);
  const pts = values.slice(0, vis).map((v, i) => [x(i), y(v)] as const);
  const line = pts.map(([px, py], i) => (i ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1)).join(' ');
  const area = pts.length > 1 ? line + ` L ${pts[pts.length - 1][0].toFixed(1)} ${h - bottom} L ${pts[0][0].toFixed(1)} ${h - bottom} Z` : '';
  const gid = 'g' + color.replace('#', '');
  return (
    <View style={{ height: h }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Svg width={w} height={h}>
          <Defs>
            <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.28} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {area ? <Path d={area} fill={`url(#${gid})`} /> : null}
          <Path d={line} stroke={color} strokeWidth={3} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {selected != null && selected < vis ? <Line x1={x(selected)} x2={x(selected)} y1={top - 6} y2={h - bottom} stroke={C.mute} strokeDasharray="4 4" strokeWidth={1} /> : null}
          {pts.map(([px, py], i) => (
            <Circle key={i} cx={px} cy={py} r={selected === i ? 7 : onTap ? 4.5 : i === vis - 1 ? 5 : 0} fill={selected === i ? C.accent : color} stroke={C.card} strokeWidth={2} />
          ))}
        </Svg>
      )}
      {w > 0 && marks?.map((m) => m.i < vis ? (
        <View key={m.i + m.t} pointerEvents="none" style={[D.mark, { left: Math.max(0, Math.min(w - 96, x(m.i) - 48)), top: Math.max(0, y(values[m.i]) - 30), borderColor: m.c }]}>
          <Text style={[D.markT, { color: m.c }]} numberOfLines={1}>{m.t}</Text>
        </View>
      ) : null)}
      {w > 0 && labels ? (
        <View style={[D.xLabels, { left: 0, right: 0 }]} pointerEvents="none">
          {labels.map((l, i) => (i % (n > 8 ? 2 : 1) === 0 || i === n - 1 ? <Text key={i} style={[D.xLabel, { left: x(i) - 16 }]}>{l}</Text> : null))}
        </View>
      ) : null}
      {w > 0 && onTap ? values.map((_, i) => (
        <Pressable key={i} onPress={() => onTap(i)} accessibilityLabel={labels ? labels[i] : 'Punkt ' + (i + 1)}
          style={{ position: 'absolute', top: 0, bottom: 0, left: x(i) - (w - pad * 2) / (n - 1) / 2, width: (w - pad * 2) / (n - 1) }} />
      )) : null}
    </View>
  );
}

// ---------- 1. Streuen ----------
function SpreadDrill({ solved, api }: BodyProps) {
  const S = Dr.SPREAD;
  const [alloc, setAlloc] = useState<Record<string, number>>(() => Object.fromEntries(S.firms.map((f) => [f.id, 0])));
  const sum = Object.values(alloc).reduce((a, b) => a + b, 0), left = S.budget - sum;
  const add = (id: string, d: number) => { feedback.tap(); api.clear(); setAlloc((a) => ({ ...a, [id]: Math.max(0, a[id] + d) })); };
  const out = Dr.spreadOutcome(alloc);
  return (
    <View>
      <View style={D.card}>
        <View style={D.rowBetween}>
          <Text style={D.k}>{solved ? 'DEIN DEPOT NACH DER NACHRICHT' : 'NOCH ZU VERTEILEN'}</Text>
          {solved ? <Count v={out.after} from={S.budget} style={D.bigN} /> : <Text style={[D.bigN, left === 0 && { color: C.mint }]}>{eur(left)}</Text>}
        </View>
        <View style={D.stack}>
          {S.firms.map((f) => <StackPart key={f.id} p={(alloc[f.id] || 0) / S.budget} color={f.color} />)}
        </View>
      </View>
      {solved ? (
        <FadeUp i={1} style={D.news}>
          <Ionicons name="newspaper" size={20} color={C.coral} />
          <Text style={D.newsT}>{S.event}</Text>
        </FadeUp>
      ) : null}
      {S.firms.map((f, i) => {
        const v = alloc[f.id] || 0;
        return (
          <View key={f.id} style={D.firm}>
            <View style={[D.firmIc, { backgroundColor: f.color }]}><Ionicons name={f.icon as any} size={18} color="#fff" /></View>
            <View style={{ flex: 1 }}>
              <Text style={D.firmN}>{f.name}</Text>
              <Text style={D.firmS}>{solved ? (v ? eur(v) + ' → ' + eur(Math.round(v * (1 + f.move))) : 'nicht gekauft') : f.what}</Text>
            </View>
            {solved ? (
              <Text style={[D.firmMove, { color: f.move < 0 ? C.coral : C.mint }]}>{pct(f.move)}</Text>
            ) : (
              <View style={D.stepper}>
                <RoundBtn icon="remove" label={f.name + ' weniger'} off={v <= 0} go={() => add(f.id, -S.step)} />
                <Text style={D.stepV}>{eur(v)}</Text>
                <RoundBtn icon="add" label={f.name + ' mehr'} off={left <= 0} go={() => add(f.id, S.step)} />
              </View>
            )}
          </View>
        );
      })}
      {solved ? (
        <FadeUp i={2} style={D.compare}>
          <Compare label="Alles in Sprintwerk" v={out.allIn} bad />
          <Compare label="Dein verteiltes Depot" v={out.after} />
        </FadeUp>
      ) : (
        <PrimaryBtn t="Depot kaufen" icon="cart" go={() => { const c = Dr.checkSpread(alloc); c.ok ? api.solve() : api.miss(c.hint); }} />
      )}
    </View>
  );
}

function StackPart({ p, color }: { p: number; color: string }) {
  const w = useSharedValue(0);
  useEffect(() => { w.value = withSpring(p, { damping: 18, stiffness: 180 }); }, [p]);
  const st = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return <Animated.View style={[{ height: '100%', backgroundColor: color }, st]} />;
}

// Vergleichszeile: bad = schlechtere Wahl (rot), plain = nur eine Zahl ohne Wertung, sonst die gute Wahl (grün)
function Compare({ label, v, bad, plain }: { label: string; v: number; bad?: boolean; plain?: boolean }) {
  const col = plain ? C.ink : bad ? C.coral : C.mint;
  return (
    <View style={[D.cmp, { borderColor: plain ? C.line : col }]}>
      <Text style={D.cmpL}>{label}</Text>
      <Count v={v} from={0} style={[D.cmpV, { color: col }]} />
    </View>
  );
}

// ---------- 2. Chart lesen ----------
function ChartDrill({ solved, api }: BodyProps) {
  const K = Dr.CHART;
  const [pick, setPick] = useState<number | null>(null);
  const [lowOk, setLowOk] = useState(false);
  const [trend, setTrend] = useState<string | null>(null);
  const low = Dr.chartLow();
  const tap = (i: number) => {
    if (lowOk || solved) return;
    feedback.tap(); setPick(i);
    const c = Dr.checkChartLow(i);
    if (c.ok) { api.clear(); setLowOk(true); } else api.miss(c.hint);
  };
  const choose = (id: string) => {
    if (solved) return;
    setTrend(id);
    const c = Dr.checkChartTrend(id);
    c.ok ? api.solve() : api.miss(c.hint);
  };
  const marks = [
    ...(lowOk ? [{ i: low, t: 'Tief ' + eur(K.prices[low]), c: C.coral }] : []),
    ...(solved ? [{ i: 0, t: 'Start ' + eur(K.prices[0]), c: C.mute }, { i: K.prices.length - 1, t: 'Ende ' + eur(K.prices[K.prices.length - 1]), c: C.mint }] : []),
  ];
  return (
    <View>
      <View style={D.card}>
        <View style={D.rowBetween}>
          <View><Text style={D.k}>{K.firm.toUpperCase()} · 1 JAHR</Text><Text style={D.cardSub}>Kurs am Monatsende</Text></View>
          {solved ? <Text style={[D.firmMove, { color: C.mint }]}>+25 %</Text> : null}
        </View>
        <MiniChart values={K.prices} color="#2F80ED" labels={K.months} selected={lowOk ? low : pick} marks={marks} onTap={lowOk ? undefined : tap} />
      </View>
      <Text style={D.q}>{lowOk ? '2. Wie hat sich der Kurs von Januar bis Dezember entwickelt?' : '1. Tippe im Chart auf den Monat mit dem tiefsten Kurs.'}</Text>
      {lowOk ? (
        <FadeUp>
          {K.trends.map((o) => (
            <Option key={o.id} t={o.t} on={trend === o.id} ok={solved && trend === o.id} off={solved} go={() => choose(o.id)} />
          ))}
        </FadeUp>
      ) : pick != null ? <Text style={D.cardSub}>Gewählt: {K.months[pick]}, {eur(K.prices[pick])}</Text> : null}
    </View>
  );
}

function Option({ t, sub, on, ok, off, go }: { t: string; sub?: string; on?: boolean; ok?: boolean; off?: boolean; go: () => void }) {
  return (
    <Dim off={off && !on} to={0.45}>
    <Tap onPress={off ? undefined : go} disabled={off} style={[D.opt, on && { borderColor: ok ? C.mint : C.accent, borderWidth: 2 }]} accessibilityLabel={t}>
      <View style={[D.optDot, on && { backgroundColor: ok ? C.mint : C.accent, borderColor: ok ? C.mint : C.accent }]}>{on ? <Ionicons name={ok ? 'checkmark' : 'ellipse'} size={ok ? 14 : 8} color={C.onAccent} /> : null}</View>
      <View style={{ flex: 1 }}>
        <Text style={D.optT}>{t}</Text>
        {sub ? <Text style={D.optS}>{sub}</Text> : null}
      </View>
    </Tap>
    </Dim>
  );
}

// ---------- 3. Panik ----------
function PanicDrill({ solved, api }: BodyProps) {
  const P = Dr.PANIC;
  const [pick, setPick] = useState<string | null>(null);
  const [upto, setUpto] = useState(P.shown);
  useEffect(() => {
    if (!solved) return;
    const t = setInterval(() => setUpto((u) => { if (u >= P.path.length) { clearInterval(t); return u; } return u + 1; }), 260);
    return () => clearInterval(t);
  }, [solved]);
  const now = P.path[Math.min(upto, P.path.length) - 1];
  const out = Dr.panicOutcome(pick || 'hold');
  const done = solved && upto >= P.path.length;
  const choose = (id: string) => {
    if (solved) return;
    feedback.tap(); setPick(id);
    const c = Dr.checkPanic(id);
    c.ok ? api.solve() : api.miss(c.hint);
  };
  return (
    <View>
      <View style={D.card}>
        <View style={D.rowBetween}>
          <View><Text style={D.k}>DEIN WELT-FONDS</Text><Text style={D.cardSub}>{solved ? 'Monat ' + upto + ' von ' + P.path.length : 'Nach drei Monaten Krise'}</Text></View>
          <View style={{ alignItems: 'flex-end' }}>
            <Count v={now} style={D.bigN} />
            <Text style={[D.firmMove, { color: now < P.start ? C.coral : C.mint }]}>{pct(now / P.start - 1)}</Text>
          </View>
        </View>
        <MiniChart values={P.path} upto={upto} color={upto <= P.shown ? C.coral : C.mint} h={150} />
      </View>
      {!solved ? (
        <View style={D.news}>
          <Ionicons name="newspaper" size={20} color={C.coral} />
          <Text style={D.newsT}>Nachricht: Weltweite Krise, die Kurse fallen stark. Viele verkaufen gerade.</Text>
        </View>
      ) : null}
      <Text style={D.q}>Was tust du?</Text>
      {P.options.map((o) => (
        <Option key={o.id} t={o.t} sub={o.sub} on={pick === o.id} ok={solved && pick === o.id} off={solved} go={() => choose(o.id)} />
      ))}
      {done ? (
        <FadeUp style={D.compare}>
          <Compare label="Im Tief verkauft" v={out.sold} bad />
          <Compare label={pick === 'plan' ? 'Gehalten mit Sparplan' : 'Ruhig gehalten'} v={pick === 'plan' ? out.plan : out.held} />
          {pick === 'plan' ? <Text style={D.cardSub}>Davon hast du {eur(out.paid)} mit dem Sparplan neu eingezahlt.</Text> : null}
        </FadeUp>
      ) : null}
    </View>
  );
}

// ---------- 4. Limitorder ----------
function LimitDrill({ solved, api }: BodyProps) {
  const L = Dr.LIMIT;
  const [type, setType] = useState<'market' | 'limit'>('market');
  const [limit, setLimit] = useState(L.now);
  const [day, setDay] = useState(-1); // Tag in der Wochen-Animation, -1 = noch keine Order
  const [fill, setFill] = useState<{ day: number; px: number } | null | undefined>(undefined);
  const busy = day >= 0 && fill === undefined;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []); // beim Schließen stoppen
  const place = () => {
    feedback.tap(); api.clear();
    const f = Dr.limitFill(type, limit);
    const stop = f ? f.day : L.week.length - 1;
    setFill(undefined); setDay(0);
    let d = 0;
    if (timer.current) clearInterval(timer.current);
    const t = setInterval(() => {
      if (d >= stop) {
        clearInterval(t);
        timer.current = null;
        setFill(f);
        const c = Dr.checkLimit(type, limit);
        c.ok ? api.solve() : api.miss(c.hint);
        return;
      }
      d++; setDay(d);
    }, 420);
    timer.current = t;
  };
  const statusT = fill === undefined ? (day >= 0 ? 'Order läuft …' : '') : fill ? 'Ausgeführt am ' + ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'][fill.day] + ' zu ' + eur(fill.px, 2) : 'Nicht ausgeführt';
  return (
    <View>
      <View style={D.card}>
        <View style={D.rowBetween}>
          <View><Text style={D.k}>{L.firm.toUpperCase()} · DIESE WOCHE</Text><Text style={D.cardSub}>Dein Ziel: höchstens {eur(L.max)}</Text></View>
          <View style={{ alignItems: 'flex-end' }}><Text style={D.cardSub}>jetzt</Text><Text style={D.bigN}>{eur(L.now, 2)}</Text></View>
        </View>
        <View style={D.week}>
          {L.week.map((p, i) => {
            const reached = day >= i, here = day === i, filled = fill && fill.day === i;
            const under = type === 'limit' && p <= limit;
            return (
              <View key={i} style={[D.dayBox, reached && { borderColor: C.line, opacity: 1 }, here && !fill && { borderColor: C.accent }, filled && (solved ? { borderColor: C.mint, backgroundColor: C.okBg } : { borderColor: C.coral, backgroundColor: C.badBg })]}>
                <Text style={D.dayN}>{L.days[i]}</Text>
                <Text style={[D.dayP, reached && under && { color: C.mint }]}>{reached ? eur(p, p % 1 ? 2 : 0) : '?'}</Text>
                {filled ? <Ionicons name={solved ? 'checkmark-circle' : 'alert-circle'} size={16} color={solved ? C.mint : C.coral} /> : <View style={{ height: 16 }} />}
              </View>
            );
          })}
        </View>
        {/* Grün nur, wenn die Order die Aufgabe erfüllt. Ausgeführt, aber zu teuer, ist rot. */}
        {statusT ? <Text style={[D.status, { color: fill ? (solved ? C.mint : C.coral) : fill === null ? C.coral : C.mute }]}>{statusT}</Text> : null}
      </View>
      {!solved ? (
        <>
          <Text style={D.q}>Welche Order gibst du auf?</Text>
          <Segmented items={[['market', 'Marktorder'], ['limit', 'Limitorder']]} value={type} onChange={(v) => { if (busy) return; feedback.tap(); api.clear(); setType(v as any); setDay(-1); setFill(undefined); }} />
          <Text style={D.cardSub}>{type === 'market' ? 'Kauft sofort zum aktuellen Preis.' : 'Kauft nur zu deinem Höchstpreis oder günstiger.'}</Text>
          {type === 'limit' ? (
            <View style={D.limitBox}>
              <Text style={D.k}>DEIN LIMIT</Text>
              <View style={D.stepper}>
                <RoundBtn icon="remove" label="Limit senken" off={busy || limit <= L.min} go={() => { feedback.tap(); setLimit((v) => Math.max(L.min, v - L.step)); setDay(-1); setFill(undefined); }} />
                <Text style={D.limitV}>{eur(limit, 2)}</Text>
                <RoundBtn icon="add" label="Limit erhöhen" off={busy || limit >= L.maxLimit} go={() => { feedback.tap(); setLimit((v) => Math.min(L.maxLimit, v + L.step)); setDay(-1); setFill(undefined); }} />
              </View>
            </View>
          ) : null}
          <PrimaryBtn t={busy ? 'Order läuft …' : day >= 0 ? 'Nochmal versuchen' : 'Order aufgeben'} icon="paper-plane" off={busy} go={place} />
        </>
      ) : null}
    </View>
  );
}

// ---------- 5. Sparplan ----------
function SavingsDrill({ solved, api }: BodyProps) {
  const S = Dr.SAVINGS, shares = Dr.savingsShares();
  const [bought, setBought] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const total = shares.slice(0, bought).reduce((a, b) => a + b, 0);
  const maxShare = Math.max(...shares);
  const buy = () => { feedback.tap(); setBought((b) => Math.min(S.prices.length, b + 1)); };
  const choose = (i: number) => {
    if (bought < S.prices.length || solved) return;
    feedback.tap(); setPick(i);
    const c = Dr.checkSavings(i);
    c.ok ? api.solve() : api.miss(c.hint);
  };
  const ask = bought >= S.prices.length;
  return (
    <View>
      <View style={D.card}>
        <View style={D.rowBetween}>
          <View><Text style={D.k}>DEIN SPARPLAN</Text><Text style={D.cardSub}>{eur(S.rate)} pro Monat</Text></View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={D.bigN}>{total.toLocaleString('de-DE', { maximumFractionDigits: 2 })}</Text>
            <Text style={D.cardSub}>Anteile</Text>
          </View>
        </View>
      </View>
      {S.prices.map((p, i) => {
        const has = i < bought, next = i === bought && !ask;
        // Erst nach dem vierten Kauf ist die ganze Zeile antippbar (für die Frage). Vorher nur der Kaufen-Knopf.
        const Row: any = ask && !solved ? Tap : View;
        return (
          <Row key={i} {...(ask && !solved ? { onPress: () => choose(i), accessibilityLabel: S.months[i] } : {})} style={[D.month, next && { borderColor: C.accent, borderWidth: 2 }, pick === i && { borderColor: solved ? C.mint : C.accent, borderWidth: 2 }]}>
            <View style={{ width: 104 }}>
              <Text style={D.firmN}>{S.months[i]}</Text>
              <Text style={D.firmS}>{eur(p)} pro Anteil</Text>
            </View>
            <View style={{ flex: 1 }}>
              {has ? (
                <FadeUp>
                  <GrowBar p={shares[i] / maxShare} color={solved && p === Math.min(...S.prices) ? C.mint : '#2F80ED'} />
                  <Text style={D.shareT}>+{shares[i].toLocaleString('de-DE', { maximumFractionDigits: 3 })} Anteile</Text>
                </FadeUp>
              ) : next ? (
                <Tap onPress={buy} style={D.buy} accessibilityLabel={'Im ' + S.months[i] + ' kaufen'}>
                  <Ionicons name="cart" size={16} color={C.onAccent} />
                  <Text style={D.buyT}>Kaufen für {eur(S.rate)}</Text>
                </Tap>
              ) : <Text style={D.firmS}>kommt noch</Text>}
            </View>
          </Row>
        );
      })}
      {ask ? <FadeUp><Text style={D.q}>In welchem Monat hast du die meisten Anteile bekommen? Tippe auf den Monat.</Text></FadeUp> : null}
      {solved ? (
        <FadeUp style={D.compare}>
          <Text style={D.cardSub}>Am Ende kostet ein Anteil wieder {eur(S.prices[S.prices.length - 1])}, genau wie im Januar.</Text>
          <Compare label="Eingezahlt" v={S.rate * S.prices.length} plain />
          <Compare label="Wert deiner Anteile" v={Math.round(total * S.prices[S.prices.length - 1])} />
        </FadeUp>
      ) : null}
    </View>
  );
}

// ---------- 6. Rebalancing ----------
function RebalanceDrill({ solved, api }: BodyProps) {
  const R = Dr.REBALANCE;
  const [fund, setFund] = useState(R.fund);
  const cash = R.fund + R.cash - fund, total = R.fund + R.cash, share = fund / total;
  const move = (d: number) => { feedback.tap(); api.clear(); setFund((f) => Math.max(0, Math.min(total, f + d))); };
  const exact = Math.abs(share - R.target) < 0.001;
  return (
    <View>
      <View style={D.card}>
        <Text style={D.k}>DEINE MISCHUNG</Text>
        <View style={D.mixRow}>
          <View style={[D.mixBox, { borderColor: '#2F80ED' }]}>
            <Text style={D.mixL}>ETF</Text>
            <Count v={fund} style={D.mixV} />
            <Text style={[D.mixP, { color: '#2F80ED' }]}>{Math.round(share * 100)} %</Text>
          </View>
          <View style={[D.mixBox, { borderColor: '#1F9D6B' }]}>
            <Text style={D.mixL}>Tagesgeld</Text>
            <Count v={cash} style={D.mixV} />
            <Text style={[D.mixP, { color: '#1F9D6B' }]}>{Math.round((1 - share) * 100)} %</Text>
          </View>
        </View>
        <View style={{ marginTop: 16 }}>
          <View style={[D.stack, { marginTop: 0, backgroundColor: '#1F9D6B' }]}>
            <StackPart p={share} color={exact ? C.mint : '#2F80ED'} />
          </View>
          <View style={[D.target, { left: (R.target * 100 + '%') as any }]} pointerEvents="none" />
          <Text style={[D.targetT, { left: (R.target * 100 - 9 + '%') as any }]}>Plan 70 %</Text>
        </View>
      </View>
      {!solved ? (
        <>
          <View style={D.moveRow}>
            <View style={{ flex: 1 }}><Dim off={fund >= total} to={0.35}>
              <Tap onPress={() => move(R.step)} disabled={fund >= total} style={D.moveBtn} accessibilityLabel="50 Euro in den ETF">
                <Ionicons name="arrow-back" size={18} color={C.ink} />
                <Text style={D.moveT}>{eur(R.step)} in den ETF</Text>
              </Tap>
            </Dim></View>
            <View style={{ flex: 1 }}><Dim off={fund <= 0} to={0.35}>
              <Tap onPress={() => move(-R.step)} disabled={fund <= 0} style={D.moveBtn} accessibilityLabel="50 Euro aufs Tagesgeld">
                <Text style={D.moveT}>{eur(R.step)} aufs Tagesgeld</Text>
                <Ionicons name="arrow-forward" size={18} color={C.ink} />
              </Tap>
            </Dim></View>
          </View>
          <PrimaryBtn t="Fertig" icon="checkmark" go={() => { const c = Dr.checkRebalance(fund, cash); c.ok ? api.solve() : api.miss(c.hint); }} />
        </>
      ) : (
        <FadeUp style={D.news}>
          <Ionicons name="checkmark-circle" size={20} color={C.mint} />
          <Text style={D.newsT}>Du hast {eur(R.fund - fund)} vom ETF aufs Tagesgeld geschoben. Jetzt passt die Mischung wieder zu deinem Plan.</Text>
        </FadeUp>
      )}
    </View>
  );
}

const BODIES: Record<Dr.DrillId, (p: BodyProps) => any> = {
  streuen: SpreadDrill, chart: ChartDrill, panik: PanicDrill, limit: LimitDrill, sparplan: SavingsDrill, rebalance: RebalanceDrill,
};

// ---------- Styles ----------
const mkO = () => StyleSheet.create({
  back: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)' },
  wrap: { flex: 1, justifyContent: 'flex-end' },
  card: { backgroundColor: C.card, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 22, paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 34 : 22, alignItems: 'center', width: '100%', maxWidth: 560, alignSelf: 'center', borderWidth: 1, borderColor: C.line },
  grip: { width: 40, height: 5, borderRadius: 3, backgroundColor: C.line, marginBottom: 18 },
  zone: { alignSelf: 'stretch', alignItems: 'center', marginTop: -10, paddingTop: 10, marginHorizontal: -22, paddingHorizontal: 22 }, // Griff und Überschrift: hier zieht man
  ic: { width: 64, height: 64, borderRadius: 22, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  k: { color: C.mute, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 16 },
  h: { color: C.ink, fontSize: 24, fontWeight: '900', letterSpacing: -0.5, textAlign: 'center', marginTop: 6 },
  p: { color: C.mute, fontSize: 15.5, lineHeight: 22, textAlign: 'center', marginTop: 8, maxWidth: 420 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 16 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 99, borderWidth: 1, borderColor: C.line, backgroundColor: C.tile, paddingVertical: 6, paddingHorizontal: 10 },
  chipT: { color: C.mute, fontSize: 12.5, fontWeight: '800' },
  go: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.accent, borderRadius: 18, paddingVertical: 16, marginTop: 22 },
  goT: { color: C.onAccent, fontSize: 17, fontWeight: '900' },
  later: { alignItems: 'center', paddingVertical: 14, marginTop: 4 },
  laterT: { color: C.mute, fontSize: 16, fontWeight: '800' },
});

const mkD = () => StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 8 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.deep, borderRadius: 99, paddingVertical: 6, paddingHorizontal: 11 },
  labelT: { color: C.lime, fontSize: 11, fontWeight: '800', letterSpacing: 1.1 },
  x: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40, width: '100%', maxWidth: 620, alignSelf: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  titleIc: { width: 42, height: 42, borderRadius: 14, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.6 },
  task: { backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 16, marginTop: 16 },
  taskK: { color: C.accent, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 },
  taskT: { color: C.ink, fontSize: 16.5, fontWeight: '800', lineHeight: 23, marginTop: 6 },
  steps: { marginTop: 12, gap: 8 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepN: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  stepNT: { color: C.ink, fontSize: 12, fontWeight: '900' },
  stepT: { flex: 1, color: C.mute, fontSize: 14.5, lineHeight: 20, fontWeight: '600' },
  card: { backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  k: { color: C.mute, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.1 },
  cardSub: { color: C.mute, fontSize: 13.5, fontWeight: '600', marginTop: 3, lineHeight: 19 },
  bigN: { color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.8 },
  stack: { flexDirection: 'row', height: 14, borderRadius: 99, overflow: 'hidden', backgroundColor: C.tile, marginTop: 14 },
  track: { alignSelf: 'stretch', borderRadius: 99, backgroundColor: C.tile, overflow: 'hidden' },
  firm: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
  firmIc: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  firmN: { color: C.ink, fontSize: 15.5, fontWeight: '800' },
  firmS: { color: C.mute, fontSize: 13, fontWeight: '600', marginTop: 1 },
  firmMove: { fontSize: 16, fontWeight: '900' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepV: { color: C.ink, fontSize: 15, fontWeight: '900', minWidth: 58, textAlign: 'center' },
  round: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.tile, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  primary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.accent, borderRadius: 18, paddingVertical: 16, marginTop: 16 },
  primaryT: { color: C.onAccent, fontSize: 17, fontWeight: '900' },
  news: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 12 },
  newsT: { flex: 1, color: C.ink, fontSize: 14.5, fontWeight: '700', lineHeight: 20 },
  compare: { gap: 8, marginTop: 14 },
  cmp: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 16, borderWidth: 1.5, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: C.card },
  cmpL: { color: C.ink, fontSize: 15, fontWeight: '800' },
  cmpV: { fontSize: 18, fontWeight: '900' },
  q: { color: C.ink, fontSize: 17, fontWeight: '900', lineHeight: 23, marginTop: 18, marginBottom: 4 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 8 },
  optDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  optT: { color: C.ink, fontSize: 15.5, fontWeight: '800', lineHeight: 21 },
  optS: { color: C.mute, fontSize: 13, fontWeight: '600', marginTop: 2 },
  mark: { position: 'absolute', width: 96, alignItems: 'center', borderRadius: 99, borderWidth: 1, backgroundColor: C.card, paddingVertical: 2 },
  markT: { fontSize: 11.5, fontWeight: '900' },
  xLabels: { position: 'absolute', bottom: 2, height: 16 },
  xLabel: { position: 'absolute', width: 32, textAlign: 'center', color: C.mute, fontSize: 11, fontWeight: '700' },
  week: { flexDirection: 'row', gap: 6, marginTop: 14 },
  dayBox: { flex: 1, alignItems: 'center', borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: C.tile, paddingVertical: 9, opacity: 0.6, gap: 3 },
  dayN: { color: C.mute, fontSize: 12, fontWeight: '800' },
  dayP: { color: C.ink, fontSize: 13, fontWeight: '900' },
  status: { fontSize: 14.5, fontWeight: '800', marginTop: 12, textAlign: 'center' },
  limitBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 12 },
  limitV: { color: C.ink, fontSize: 20, fontWeight: '900', minWidth: 92, textAlign: 'center' },
  month: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10, minHeight: 64 },
  shareT: { color: C.ink, fontSize: 13, fontWeight: '800', marginTop: 6 },
  buy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.accent, borderRadius: 12, paddingVertical: 10 },
  buyT: { color: C.onAccent, fontSize: 14.5, fontWeight: '900' },
  mixRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  mixBox: { flex: 1, borderRadius: 16, borderWidth: 1.5, padding: 12, backgroundColor: C.tile },
  mixL: { color: C.mute, fontSize: 13, fontWeight: '800' },
  mixV: { color: C.ink, fontSize: 21, fontWeight: '900', marginTop: 2 },
  mixP: { fontSize: 15, fontWeight: '900', marginTop: 1 },
  target: { position: 'absolute', top: -5, width: 3, height: 24, marginLeft: -1.5, borderRadius: 2, backgroundColor: C.ink },
  targetT: { position: 'absolute', top: 22, width: '18%', textAlign: 'center', color: C.ink, fontSize: 11.5, fontWeight: '900' },
  moveRow: { flexDirection: 'row', gap: 10, marginTop: 30 },
  moveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingVertical: 14, paddingHorizontal: 8 },
  moveT: { color: C.ink, fontSize: 13.5, fontWeight: '800', flexShrink: 1, textAlign: 'center' },
  miss: { flexDirection: 'row', gap: 10, backgroundColor: C.badBg, borderRadius: 18, borderWidth: 1, borderColor: C.coral, padding: 14, marginTop: 16 },
  missK: { color: C.coral, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.1 },
  missT: { color: C.ink, fontSize: 15, fontWeight: '700', lineHeight: 21, marginTop: 3 },
  missS: { color: C.mute, fontSize: 13, fontWeight: '600', marginTop: 6 },
  win: { backgroundColor: C.okBg, borderRadius: 22, borderWidth: 1, borderColor: C.mint, padding: 16, marginTop: 18 },
  winHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  winIc: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' },
  winH: { flex: 1, color: C.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.4 },
  winK: { color: C.mint, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2, marginTop: 14 },
  winT: { color: C.ink, fontSize: 15.5, fontWeight: '600', lineHeight: 22, marginTop: 4 },
  xp: { backgroundColor: C.accent, borderRadius: 99, paddingVertical: 6, paddingHorizontal: 12 },
  xpT: { color: C.onAccent, fontSize: 14, fontWeight: '900' },
  back: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.deep, borderRadius: 16, paddingVertical: 15, marginTop: 16 },
  backT: { color: '#fff', fontSize: 16.5, fontWeight: '900' },
  note: { color: C.mute, fontSize: 12, textAlign: 'center', marginTop: 22, lineHeight: 17 },
});
let O: any, D: any;
onStyles(() => { O = mkO(); D = mkD(); });
