'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { PopIn, SpringPressable } from './Spring';
import { BEAM_H, BEAM_W, BeamsArt, BODY_H, BodyArt, CoinArt, CW, GlowArt, HEAP_H, HeapArt, INNER_H, INNER_W, InnerArt, KeyholeArt, LID_H, LidArt, LOCK, LockArt, MOUTH_H, ShadowArt } from './ChestArt';
import { C, feedback, onStyles, prefs } from '../lib/feedback';

// Schatztruhe zum Antippen: nach einer Lektion und als Bonus-Truhe im Lernpfad. Die Zeichnungen stehen in ChestArt.tsx.
// Geschlossen schwebt sie ruhig, aus dem Spalt dringt Licht. Antippen: Das Schloss dreht sich, die Truhe spannt sich an,
// dann klappt der Deckel an seinem Scharnier nach hinten auf. Licht und Goldmünzen kommen heraus, danach die Belohnungen.
// Alles läuft über transform und opacity auf dem UI-Thread. Ist „Bewegung reduzieren“ an, ist sie einfach sofort offen.
// rewards = Belohnung steht schon fest (Lektion). load = Belohnung wird erst beim Öffnen abgeholt (Bonus-Truhe im Pfad).

export type ChestReward = { icon: string; color: string; ink: string; value: number; label: string };

const SW = 300, SH = 250, RIM = 146; // Bühne: Breite, Höhe und Höhe der Öffnung
const X0 = (SW - CW) / 2;
const OPEN = (112 * Math.PI) / 180; // so weit klappt der Deckel auf
const CHARGE = 620; // ms vom Antippen bis zum Aufspringen
const outC = Easing.bezier(0.23, 1, 0.32, 1), inOut = Easing.inOut(Easing.sin);

// Flugbahnen: vx = seitlich, vy = nach oben, n = halbe Drehungen, s = Größe, d = späterer Start (Anteil)
const COINS = [[-118, 400, 5, 0.9, 0], [96, 430, 6, 1, 0.02], [-62, 470, 7, 0.8, 0.05], [38, 490, 5, 0.95, 0.04], [132, 370, 6, 0.75, 0.08], [-20, 450, 8, 0.7, 0.1], [-146, 360, 7, 0.7, 0.1], [70, 400, 5, 0.65, 0.14], [-88, 440, 6, 0.6, 0.16], [12, 420, 7, 0.85, 0.18]]
  .map(([vx, vy, n, s, d]) => ({ vx, vy, n, s, d }));
// Funken: steigen leicht auf und verglühen
const SPARKS = Array.from({ length: 16 }, (_, i) => { const a = (-168 + (i * 156) / 15) * (Math.PI / 180), r = 78 + ((i * 37) % 64); return { x: Math.cos(a) * r, y: Math.sin(a) * r, s: 3 + (i % 3) * 1.5, d: ((i * 5) % 7) * 0.03 }; });

// Zahl, die hochzählt
function Count({ to, color }: { to: number; color: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t0 = Date.now() + 250, dur = 900;
    const id = setInterval(() => {
      const p = Math.min(1, Math.max(0, (Date.now() - t0) / dur));
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p >= 1) clearInterval(id);
    }, 33);
    return () => clearInterval(id);
  }, [to]);
  return <Text style={[X.rewN, { color }]}>+{n}</Text>;
}

function Coin({ t, c }: { t: SharedValue<number>; c: (typeof COINS)[number] }) {
  const a = useAnimatedStyle(() => {
    const p = Math.max(0, (t.value - c.d) / (1 - c.d));
    const turn = Math.cos(p * c.n * Math.PI);
    return {
      opacity: p <= 0 ? 0 : p < 0.05 ? p / 0.05 : p > 0.78 ? (1 - p) / 0.22 : 1,
      transform: [{ translateX: c.vx * p }, { translateY: -c.vy * p + 480 * p * p }, { rotate: c.vx * p * 0.5 + 'deg' }, { scaleX: c.s * (Math.abs(turn) < 0.14 ? 0.14 : turn) }, { scaleY: c.s }],
    };
  });
  return <Animated.View style={[X.coin, a]}><CoinArt /></Animated.View>;
}
function Spark({ t, c }: { t: SharedValue<number>; c: (typeof SPARKS)[number] }) {
  const a = useAnimatedStyle(() => {
    const p = Math.max(0, (t.value - c.d) / (1 - c.d)), e = 1 - Math.pow(1 - p, 3);
    return { opacity: p <= 0 ? 0 : 1 - p, transform: [{ translateX: c.x * e }, { translateY: c.y * e + 14 * p * p }, { scale: 1 - p * 0.6 }] };
  });
  return <Animated.View style={[X.spark, { width: c.s, height: c.s, borderRadius: c.s }, a]} />;
}

// Belohnung steigt aus der Truhe und landet an ihrem Platz
function Loot({ i, r }: { i: number; r: ChestReward }) {
  const p = useSharedValue(0), o = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(260 + i * 130, withSpring(1, { duration: 620, dampingRatio: 0.68 }));
    o.value = withDelay(260 + i * 130, withTiming(1, { duration: 160 }));
  }, []);
  const a = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: (1 - p.value) * -130 }, { scale: 0.45 + p.value * 0.55 }] }));
  return (
    <Animated.View style={[X.rew, { backgroundColor: r.color }, a]}>
      <Ionicons name={r.icon as any} size={22} color={r.ink} />
      <View><Count to={r.value} color={r.ink} /><Text style={[X.rewL, { color: r.ink }]}>{r.label}</Text></View>
    </Animated.View>
  );
}

// Belohnung ohne Truhe, zum Beispiel nach einer Lektion: Die Kacheln springen auf, die Zahlen zählen hoch.
// Schatztruhen selbst gibt es nur an ihrem Platz im Lernpfad (ChestModal).
export function RewardRow({ rewards }: { rewards: ChestReward[] }) {
  return <View style={X.rewRow}>{rewards.map((r, i) => <RewardTile key={r.label} i={i} r={r} />)}</View>;
}
function RewardTile({ i, r }: { i: number; r: ChestReward }) {
  const calm = useReducedMotion();
  const p = useSharedValue(calm ? 1 : 0), o = useSharedValue(calm ? 1 : 0);
  useEffect(() => {
    if (calm) return;
    p.value = withDelay(150 + i * 140, withSpring(1, { duration: 520, dampingRatio: 0.7 }));
    o.value = withDelay(150 + i * 140, withTiming(1, { duration: 180 }));
  }, []);
  const a = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: (1 - p.value) * 16 }, { scale: 0.9 + p.value * 0.1 }] }));
  return (
    <Animated.View style={[X.rew, { backgroundColor: r.color }, a]}>
      <Ionicons name={r.icon as any} size={22} color={r.ink} />
      <View><Count to={r.value} color={r.ink} /><Text style={[X.rewL, { color: r.ink }]}>{r.label}</Text></View>
    </Animated.View>
  );
}

export function TreasureChest({ rewards, load, onOpened, hint = 'Tippe auf die Truhe!' }: {
  rewards?: ChestReward[]; load?: () => Promise<ChestReward[] | null>; onOpened?: (r: ChestReward[]) => void; hint?: string;
}) {
  const [state, setState] = useState<'closed' | 'opening' | 'open'>('closed');
  const [got, setGot] = useState<ChestReward[]>(rewards || []);
  const calm = useReducedMotion();
  const alive = useRef(true);
  const idle = useSharedValue(0); // ruhiges Schweben, solange sie zu ist
  const sheen = useSharedValue(0); // Lichtreflex, der ab und zu über den Lack zieht
  const press = useSharedValue(0);
  const charge = useSharedValue(0); // anspannen: Licht im Spalt wird hell, die Truhe bebt fein
  const key = useSharedValue(0); // Schlüsselloch dreht sich einmal herum
  const lid = useSharedValue(0); // 0 = zu, 1 = offen
  const hop = useSharedValue(0); // Rückstoß beim Aufspringen
  const light = useSharedValue(0); // Licht aus der Öffnung
  const fly = useSharedValue(0); // Münzen und Funken
  const wave = useSharedValue(0); // Lichtring
  const sway = useSharedValue(0); // Lichtfächer wandert langsam hin und her

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (state === 'closed') {
      idle.value = withRepeat(withTiming(1, { duration: 2200, easing: inOut }), -1, true);
      sheen.value = withRepeat(withDelay(1500, withTiming(1, { duration: 1300, easing: inOut })), -1, false);
    } else {
      cancelAnimation(idle); cancelAnimation(sheen);
      idle.value = withTiming(0, { duration: 260 }); sheen.value = 0;
    }
    if (state === 'open') sway.value = withRepeat(withTiming(1, { duration: 3600, easing: inOut }), -1, true);
  }, [state]);

  const open = async () => {
    if (state !== 'closed') return;
    setState('opening');
    feedback.tap();
    key.value = withDelay(60, withSpring(1, { duration: 520, dampingRatio: 0.75 }));
    charge.value = withTiming(1, { duration: CHARGE, easing: Easing.in(Easing.quad) });
    // Während sich die Truhe anspannt, wird die Belohnung abgeholt, falls nötig
    const wait = new Promise<void>((res) => setTimeout(res, calm ? 120 : CHARGE));
    let r = rewards || [];
    if (load) {
      const [loaded] = await Promise.all([load(), wait]);
      if (!alive.current) return;
      if (!loaded) { key.value = withTiming(0, { duration: 240 }); charge.value = withTiming(0, { duration: 240 }); setState('closed'); return; }
      r = loaded;
    } else await wait;
    if (!alive.current) return;
    setGot(r);
    setState('open');
    feedback.chest();
    charge.value = withTiming(0, { duration: 160 });
    lid.value = withSpring(1, { duration: 720, dampingRatio: 0.52 });
    hop.value = withSequence(withTiming(-14, { duration: 150, easing: outC }), withSpring(0, { duration: 520, dampingRatio: 0.45 }));
    light.value = withSequence(withTiming(1.25, { duration: 200, easing: outC }), withTiming(1, { duration: 700, easing: inOut }));
    wave.value = withTiming(1, { duration: 900, easing: outC });
    fly.value = withTiming(1, { duration: 1700, easing: Easing.linear });
    setTimeout(() => onOpened?.(r), 700);
  };

  // ---- Bewegung der Teile ----
  const chest = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.sin(charge.value * 52) * charge.value * 1.8 },
      { translateY: hop.value - idle.value * 5 + charge.value * 2 },
      { scaleX: 1 - press.value * 0.04 + charge.value * 0.018 },
      { scaleY: 1 - press.value * 0.04 - charge.value * 0.045 },
    ],
  }));
  const ground = useAnimatedStyle(() => ({ opacity: 1 - idle.value * 0.25 + hop.value * 0.03, transform: [{ scale: 1 - idle.value * 0.05 + hop.value * 0.008 }] }));
  // Scharnier hinten oben: Die Vorderkante des Deckels wandert auf einem Kreisbogen nach oben und hinten.
  // Außen sieht man dabei immer weniger (wird flach), dafür kommt die Innenseite zum Vorschein.
  const outside = useAnimatedStyle(() => {
    const th = lid.value * OPEN, rise = INNER_H * Math.sin(th) - MOUTH_H * Math.cos(th) + MOUTH_H;
    const s = th >= Math.PI / 2 ? 0 : Math.max(0, 1 - Math.sin(Math.max(0, th)));
    return { opacity: s < 0.02 ? 0 : 1, transform: [{ translateY: -rise + (LID_H * (1 - s)) / 2 }, { scaleX: 1 - 0.065 * (1 - Math.cos(th)) }, { scaleY: s }] };
  });
  const inside = useAnimatedStyle(() => {
    const th = lid.value * OPEN, s = Math.max(0, INNER_H * Math.sin(th) - MOUTH_H * Math.cos(th)) / INNER_H;
    return { opacity: s < 0.02 ? 0 : 1, transform: [{ translateY: (INNER_H * (1 - s)) / 2 }, { scaleY: s }] };
  });
  const heap = useAnimatedStyle(() => { const s = Math.min(1, Math.max(0, lid.value * 1.6)); return { opacity: lid.value > 0.03 ? 1 : 0, transform: [{ translateY: (HEAP_H * (1 - s)) / 2 }, { scaleY: s }] }; });
  const hole = useAnimatedStyle(() => ({ transform: [{ rotate: key.value * 360 + 'deg' }] }));
  const lockGlow = useAnimatedStyle(() => ({ opacity: 0.35 + idle.value * 0.3 + charge.value * 0.6 }));
  const seam = useAnimatedStyle(() => ({ opacity: lid.value > 0.05 ? 0 : 0.45 + idle.value * 0.35 + charge.value * 0.5, transform: [{ scaleX: 0.94 + charge.value * 0.06 }, { scaleY: 1 + charge.value * 1.6 }] }));
  const aura = useAnimatedStyle(() => ({ opacity: Math.min(1, 0.42 + idle.value * 0.14 + charge.value * 0.5 + light.value * 0.7), transform: [{ scale: 0.72 + charge.value * 0.12 + light.value * 0.4 }] }));
  const core = useAnimatedStyle(() => ({ opacity: Math.min(1, light.value * 0.85), transform: [{ scaleX: light.value * 1.25 }, { scaleY: 0.2 + light.value * 0.5 }] }));
  const fanA = useAnimatedStyle(() => ({ opacity: Math.min(1, light.value), transform: [{ translateY: BEAM_H / 2 }, { rotate: -3 + sway.value * 6 + 'deg' }, { scaleY: 0.5 + light.value * 0.5 }, { translateY: -BEAM_H / 2 }] }));
  const fanB = useAnimatedStyle(() => ({ opacity: Math.min(1, light.value) * (0.65 + sway.value * 0.35), transform: [{ translateY: BEAM_H / 2 }, { rotate: 4 - sway.value * 8 + 'deg' }, { scaleY: 0.45 + light.value * 0.55 }, { translateY: -BEAM_H / 2 }] }));
  const ring = useAnimatedStyle(() => ({ opacity: wave.value > 0 ? (1 - wave.value) * 0.7 : 0, transform: [{ scale: 0.25 + wave.value * 1.5 }] }));
  const shine = useAnimatedStyle(() => ({ opacity: sheen.value > 0 && sheen.value < 1 ? 1 : 0, transform: [{ translateX: -70 + sheen.value * (CW + 140) }, { skewX: '-20deg' }] }));

  const dark = prefs.dark, ray = dark ? '#F7DE8A' : '#EBB93C', halo = dark ? '#E2E070' : '#E9BE4B';
  return (
    <View style={X.wrap}>
      <Pressable onPress={open} disabled={state !== 'closed'} accessibilityRole="button" accessibilityLabel="Schatztruhe öffnen" style={X.stage}
        onPressIn={() => { press.value = withSpring(1, { duration: 160, dampingRatio: 1 }); }} onPressOut={() => { press.value = withSpring(0, { duration: 400, dampingRatio: 0.5 }); }}>
        <Animated.View pointerEvents="none" style={[X.aura, aura]}><GlowArt id="tcAura" size={320} c={halo} a={dark ? 0.42 : 0.5} /></Animated.View>
        <Animated.View pointerEvents="none" style={[X.ring, { borderColor: halo }, ring]} />
        <Animated.View pointerEvents="none" style={[X.ground, ground]}><ShadowArt a={dark ? 0.75 : 0.32} /></Animated.View>
        <Animated.View pointerEvents="none" style={[X.chest, chest]}>
          <Animated.View style={[X.inside, inside]}><InnerArt /></Animated.View>
          <Animated.View style={[X.core, core]}><GlowArt id="tcCore" size={200} c="#FFFBE0" a={1} /></Animated.View>
          <Animated.View style={[X.fan, fanA]}><BeamsArt id="tcFa" c={ray} a={dark ? 0.2 : 0.3} list={[[-29, 165, 26], [-10, 205, 24], [13, 195, 28], [31, 155, 24]]} /></Animated.View>
          <Animated.View style={[X.fan, fanB]}><BeamsArt id="tcFb" c={ray} a={dark ? 0.14 : 0.22} list={[[-20, 190, 34], [2, 210, 32], [22, 185, 36]]} /></Animated.View>
          <Animated.View style={[X.heap, heap]}><HeapArt /></Animated.View>
          <View style={X.body}><BodyArt /></View>
          <Animated.View style={[X.lid, outside]}><LidArt /></Animated.View>
          <Animated.View style={[X.seam, seam]} />
          <View style={X.clip}><Animated.View style={[X.shine, shine]} /></View>
          <View style={X.lock}>
            <LockArt />
            <Animated.View style={[X.lockGlow, lockGlow]}><GlowArt id="tcLock" size={48} c="#D6F25A" a={0.6} /></Animated.View>
            <Animated.View style={[X.hole, hole]}><KeyholeArt /></Animated.View>
          </View>
          <View style={X.origin}>
            {SPARKS.map((c, i) => <Spark key={i} t={fly} c={c} />)}
            {COINS.map((c, i) => <Coin key={i} t={fly} c={c} />)}
          </View>
        </Animated.View>
      </Pressable>
      {/* feste Höhe, damit beim Öffnen nichts verrutscht */}
      <View style={X.foot}>
        {state !== 'open' ? <Text style={[X.hint, state === 'opening' && { opacity: 0 }]}>{hint}</Text> : got.map((r, i) => <Loot key={r.label} i={i} r={r} />)}
      </View>
    </View>
  );
}

// Bonus-Truhe aus dem Lernpfad in einem eigenen Fenster. Erst beim Antippen wird die Belohnung abgeholt.
export function ChestModal({ show, load, onClose }: { show: boolean; load: () => Promise<ChestReward[] | null>; onClose: () => void }) {
  const [done, setDone] = useState(false);
  useEffect(() => { if (show) setDone(false); }, [show]);
  if (!show) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={X.back}>
        <PopIn style={X.card}>
          <Text style={X.kick}>Bonus-Schatztruhe</Text>
          <Text style={X.h}>{done ? 'Geschafft!' : 'Für deinen Fortschritt'}</Text>
          <TreasureChest load={load} onOpened={() => setDone(true)} />
          {done ? (
            <SpringPressable onPress={onClose} style={X.ok}><Text style={X.okT}>Super!</Text></SpringPressable>
          ) : (
            <SpringPressable onPress={onClose} style={X.later} haptic={false}><Text style={X.laterT}>Später</Text></SpringPressable>
          )}
        </PopIn>
      </View>
    </Modal>
  );
}

const mkX = () => StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 420, backgroundColor: C.card, borderRadius: 30, padding: 20, alignItems: 'center' },
  kick: { color: '#E8A100', fontSize: 13.5, fontWeight: '900' },
  h: { color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.6, marginTop: 2 },
  ok: { alignSelf: 'stretch', backgroundColor: C.accent, borderRadius: 16, paddingVertical: 15, alignItems: 'center', marginTop: 16 },
  okT: { color: C.onAccent, fontSize: 16.5, fontWeight: '900' },
  later: { paddingVertical: 12, marginTop: 6 },
  laterT: { color: C.mute, fontSize: 15, fontWeight: '800' },
  wrap: { alignItems: 'center', marginTop: 8 },
  stage: { width: SW, height: SH },
  aura: { position: 'absolute', left: (SW - 320) / 2, top: RIM - 170, width: 320, height: 320 },
  ring: { position: 'absolute', left: SW / 2 - 90, top: RIM - 96, width: 180, height: 180, borderRadius: 90, borderWidth: 2 },
  ground: { position: 'absolute', left: (SW - CW - 40) / 2, top: RIM + BODY_H - 14 },
  chest: { position: 'absolute', left: 0, top: 0, width: SW, height: SH },
  inside: { position: 'absolute', left: (SW - INNER_W) / 2, top: RIM - MOUTH_H - INNER_H, width: INNER_W, height: INNER_H },
  core: { position: 'absolute', left: SW / 2 - 100, top: RIM - 112, width: 200, height: 200 },
  fan: { position: 'absolute', left: (SW - BEAM_W) / 2, top: RIM - 4 - BEAM_H, width: BEAM_W, height: BEAM_H },
  heap: { position: 'absolute', left: X0, top: RIM - HEAP_H + 2, width: CW, height: HEAP_H },
  body: { position: 'absolute', left: X0, top: RIM },
  lid: { position: 'absolute', left: X0, top: RIM - LID_H, width: CW, height: LID_H },
  seam: { position: 'absolute', left: X0 + 4, top: RIM - 1, width: CW - 8, height: 2, borderRadius: 1, backgroundColor: '#F4FFB0', shadowColor: '#D6F25A', shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  clip: { position: 'absolute', left: X0, top: RIM - LID_H, width: CW, height: LID_H + BODY_H, borderTopLeftRadius: 30, borderTopRightRadius: 30, borderBottomLeftRadius: 18, borderBottomRightRadius: 18, overflow: 'hidden' },
  shine: { position: 'absolute', top: -10, bottom: -10, left: 0, width: 34, backgroundColor: 'rgba(255,255,255,0.16)' },
  lock: { position: 'absolute', left: (SW - LOCK) / 2, top: RIM - LOCK / 2 + 8, width: LOCK, height: LOCK, alignItems: 'center', justifyContent: 'center' },
  lockGlow: { position: 'absolute', left: (LOCK - 48) / 2, top: (LOCK - 48) / 2 },
  hole: { position: 'absolute', left: (LOCK - 20) / 2, top: (LOCK - 20) / 2, width: 20, height: 20 },
  origin: { position: 'absolute', left: SW / 2, top: RIM - 8, width: 0, height: 0 },
  coin: { position: 'absolute', left: -13, top: -13, width: 26, height: 26 },
  spark: { position: 'absolute', left: -2, top: -2, backgroundColor: prefs.dark ? '#FBF0B8' : '#E0A92E' },
  hint: { color: C.mute, fontSize: 15, fontWeight: '800' },
  foot: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 6, minHeight: 66 },
  rewRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 22 },
  rew: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20, paddingVertical: 10, paddingHorizontal: 16, minWidth: 130 },
  rewN: { fontSize: 24, fontWeight: '900', letterSpacing: -0.5, lineHeight: 27 },
  rewL: { fontSize: 13, fontWeight: '800' },
});
let X: any;
onStyles(() => { X = mkX(); });
