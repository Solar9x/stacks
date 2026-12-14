'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Text } from './Extras';
import { PopIn, SpringPressable } from './Spring';
import { C, feedback, onStyles, sound } from '../lib/feedback';

// Schatztruhe zum Antippen: nach einer Lektion und als Bonus-Truhe im Lernpfad.
// Geschlossen hüpft sie leicht und funkelt. Antippen: Sie wackelt, der Deckel springt auf, Licht und Münzen fliegen heraus,
// dann erscheinen die Belohnungen. Selbst gezeichnet (keine Emojis, keine Bilder).
// rewards = Belohnung steht schon fest (Lektion). load = Belohnung wird erst beim Öffnen abgeholt (Bonus-Truhe im Pfad).

export type ChestReward = { icon: string; color: string; ink: string; value: number; label: string };
const ND = Platform.OS !== 'web'; // nativer Animations-Treiber, den gibt es im Browser nicht
const W = 150; // Breite der Truhe
const COINS = Array.from({ length: 12 }, (_, i) => ({ a: (-160 + (i * 140) / 11) * (Math.PI / 180), d: 70 + (i % 3) * 22, s: 0.7 + (i % 4) * 0.12 }));
const RAYS = Array.from({ length: 10 }, (_, i) => i * 18);

// Holzkiste mit Goldbeschlägen
function Body() {
  return (
    <Svg width={W} height={86}>
      <Defs><LinearGradient id="chestBody" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#C77F40" /><Stop offset="1" stopColor="#7A421E" /></LinearGradient></Defs>
      <Rect x="0" y="0" width={W} height="86" rx="14" fill="url(#chestBody)" />
      <Rect x="0" y="30" width={W} height="2" fill="rgba(0,0,0,0.16)" /><Rect x="0" y="58" width={W} height="2" fill="rgba(0,0,0,0.16)" />
      <Rect x="16" y="0" width="16" height="86" fill="#FFC94A" stroke="#C48A1B" strokeWidth="2" />
      <Rect x="118" y="0" width="16" height="86" fill="#FFC94A" stroke="#C48A1B" strokeWidth="2" />
      <Rect x="59" y="4" width="32" height="36" rx="8" fill="#FFD86B" stroke="#C48A1B" strokeWidth="2.5" />
      <Circle cx="75" cy="18" r="5" fill="#5A3412" /><Rect x="73" y="20" width="4" height="10" rx="2" fill="#5A3412" />
      <Rect x="6" y="6" width="6" height="74" rx="3" fill="rgba(255,255,255,0.12)" />
    </Svg>
  );
}
// Gewölbter Deckel
function Lid() {
  return (
    <Svg width={W} height={60}>
      <Defs><LinearGradient id="chestLid" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#E0954F" /><Stop offset="1" stopColor="#9C5628" /></LinearGradient></Defs>
      <Path d={`M0 60 L0 32 Q0 0 32 0 L${W - 32} 0 Q${W} 0 ${W} 32 L${W} 60 Z`} fill="url(#chestLid)" />
      <Rect x="16" y="2" width="16" height="58" fill="#FFC94A" stroke="#C48A1B" strokeWidth="2" />
      <Rect x="118" y="2" width="16" height="58" fill="#FFC94A" stroke="#C48A1B" strokeWidth="2" />
      <Rect x="0" y="50" width={W} height="10" rx="3" fill="#F2B233" stroke="#C48A1B" strokeWidth="2" />
      <Path d={`M40 10 Q75 2 110 10`} stroke="rgba(255,255,255,0.35)" strokeWidth="5" strokeLinecap="round" fill="none" />
    </Svg>
  );
}

// Zahl, die hochzählt
function Count({ to }: { to: number }) {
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
  return <Text style={X.rewN}>+{n}</Text>;
}

export function TreasureChest({ rewards, load, onOpened, hint = 'Tippe auf die Truhe!' }: {
  rewards?: ChestReward[]; load?: () => Promise<ChestReward[] | null>; onOpened?: (r: ChestReward[]) => void; hint?: string;
}) {
  const [state, setState] = useState<'closed' | 'opening' | 'open'>('closed');
  const [got, setGot] = useState<ChestReward[]>(rewards || []);
  const bob = useRef(new Animated.Value(0)).current; // Hüpfen, solange sie zu ist
  const wob = useRef(new Animated.Value(0)).current; // Wackeln vor dem Öffnen
  const lid = useRef(new Animated.Value(0)).current; // Deckel springt auf
  const glow = useRef(new Animated.Value(0)).current; // Licht aus der Truhe
  const spin = useRef(new Animated.Value(0)).current; // Strahlen drehen sich
  const coins = useRef(new Animated.Value(0)).current; // Münzen fliegen heraus

  useEffect(() => {
    if (state !== 'closed') return;
    const t = (to: number) => Animated.timing(bob, { toValue: to, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: ND });
    // Hüpfen und ab und zu ungeduldig wackeln
    const loop = Animated.loop(Animated.sequence([t(1), t(0), t(1), t(0), Animated.sequence([10, -10, 8, -8, 0].map((x) => Animated.timing(wob, { toValue: x, duration: 70, useNativeDriver: ND })))]));
    loop.start();
    return () => loop.stop();
  }, [state]);
  useEffect(() => {
    if (state !== 'open') return;
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: ND }));
    loop.start();
    return () => loop.stop();
  }, [state]);

  const open = async () => {
    if (state !== 'closed') return;
    setState('opening');
    feedback.tap();
    // Erst wackeln (dabei die Belohnung abholen, falls nötig), dann aufspringen
    const shake = new Promise<void>((res) => Animated.sequence([12, -12, 10, -10, 8, -8, 4, 0].map((x) => Animated.timing(wob, { toValue: x, duration: 60, useNativeDriver: ND }))).start(() => res()));
    let r = rewards || [];
    if (load) {
      const [loaded] = await Promise.all([load(), shake]);
      if (!loaded) { setState('closed'); return; }
      r = loaded;
    } else await shake;
    setGot(r);
    setState('open');
    sound('coin');
    feedback.levelUp();
    Animated.parallel([
      Animated.spring(lid, { toValue: 1, friction: 5, tension: 90, useNativeDriver: ND }),
      Animated.timing(glow, { toValue: 1, duration: 420, useNativeDriver: ND }),
      Animated.timing(coins, { toValue: 1, duration: 1300, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
    ]).start();
    setTimeout(() => onOpened?.(r), 700);
  };

  const ip = (v: Animated.Value, i: number[], o: any[]) => v.interpolate({ inputRange: i, outputRange: o });
  const isOpen = state === 'open';
  return (
    <View style={X.wrap}>
      <Pressable onPress={open} disabled={state !== 'closed'} accessibilityRole="button" accessibilityLabel="Schatztruhe öffnen" style={X.hit}>
        {/* Lichtstrahlen hinter der offenen Truhe */}
        <Animated.View pointerEvents="none" style={[X.rays, { opacity: glow, transform: [{ rotate: ip(spin, [0, 1], ['0deg', '360deg']) }, { scale: ip(glow, [0, 1], [0.4, 1]) }] }]}>
          {RAYS.map((r) => <View key={r} style={[X.ray, { transform: [{ rotate: r + 'deg' }] }]} />)}
        </Animated.View>
        <Animated.View style={{ transform: [{ translateY: isOpen ? 0 : ip(bob, [0, 1], [0, -7]) }, { rotate: ip(wob, [-12, 12], ['-6deg', '6deg']) }] }}>
          <View style={X.chest}>
            {/* Leuchten aus dem Inneren */}
            <Animated.View pointerEvents="none" style={[X.inner, { opacity: glow, transform: [{ scaleX: ip(glow, [0, 1], [0.3, 1]) }] }]} />
            <View style={X.body}><Body /></View>
            <Animated.View style={[X.lid, { transform: [{ translateY: ip(lid, [0, 1], [0, -40]) }, { translateX: ip(lid, [0, 1], [0, -10]) }, { rotate: ip(lid, [0, 1], ['0deg', '-20deg']) }] }]}><Lid /></Animated.View>
            {/* Münzen fliegen im Bogen heraus */}
            {COINS.map((c, i) => (
              <Animated.View key={i} pointerEvents="none" style={[X.coin, {
                opacity: ip(coins, [0, 0.05, 0.75, 1], [0, 1, 1, 0]),
                transform: [
                  { translateX: ip(coins, [0, 1], [0, Math.cos(c.a) * c.d]) },
                  { translateY: ip(coins, [0, 0.5, 1], [0, Math.sin(c.a) * c.d - 30, Math.sin(c.a) * c.d + 40]) },
                  { scale: c.s },
                ],
              }]}><View style={X.coinIn} /></Animated.View>
            ))}
          </View>
        </Animated.View>
        {state === 'closed' ? (
          <View pointerEvents="none" style={X.sparkles}>
            {[[-96, -8], [96, 6], [-90, 62], [92, 70]].map(([x, y], i) => (
              <Animated.View key={i} style={{ position: 'absolute', transform: [{ translateX: x }, { translateY: y }], opacity: ip(bob, [0, 1], i % 2 ? [1, 0.25] : [0.25, 1]) }}>
                <Ionicons name="sparkles" size={i % 2 ? 16 : 20} color="#FFC94A" />
              </Animated.View>
            ))}
          </View>
        ) : null}
      </Pressable>
      {state === 'closed' ? <Text style={X.hint}>{hint}</Text> : null}
      {isOpen ? (
        <View style={X.rewards}>
          {got.map((r, i) => (
            <PopIn key={r.label} style={[X.rew, { backgroundColor: r.color }]}>
              <Ionicons name={r.icon as any} size={22} color={r.ink} />
              <View><Count to={r.value} /><Text style={[X.rewL, { color: r.ink }]}>{r.label}</Text></View>
            </PopIn>
          ))}
        </View>
      ) : null}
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
  hit: { width: 260, height: 210, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', width: 260, height: 260, alignItems: 'center', justifyContent: 'center' },
  ray: { position: 'absolute', width: 14, height: 260, borderRadius: 7, backgroundColor: 'rgba(255,201,74,0.22)' },
  chest: { width: W, height: 150, marginTop: 20 },
  inner: { position: 'absolute', left: 14, right: 14, top: 44, height: 40, borderRadius: 30, backgroundColor: '#FFE38A', shadowColor: '#FFC94A', shadowOpacity: 0.9, shadowRadius: 24, shadowOffset: { width: 0, height: 0 } },
  body: { position: 'absolute', left: 0, top: 64 },
  lid: { position: 'absolute', left: 0, top: 10 },
  coin: { position: 'absolute', left: W / 2 - 9, top: 56, width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFC94A', borderWidth: 2, borderColor: '#C48A1B', alignItems: 'center', justifyContent: 'center' },
  coinIn: { width: 8, height: 8, borderRadius: 4, borderWidth: 2, borderColor: '#C48A1B' },
  sparkles: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  hint: { color: C.mute, fontSize: 15, fontWeight: '800', marginTop: -6 },
  rewards: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 2 },
  rew: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20, paddingVertical: 10, paddingHorizontal: 16, minWidth: 130 },
  rewN: { color: '#10201A', fontSize: 24, fontWeight: '900', letterSpacing: -0.5, lineHeight: 27 },
  rewL: { fontSize: 13, fontWeight: '800' },
});
let X: any;
onStyles(() => { X = mkX(); });
