'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { C, onStyles, prefs } from '../lib/feedback';

// Tagesziel auf der Übersicht: eigene Karte mit Fortschrittsring, freundlichem Satz und kleiner Feier, wenn es geschafft ist.
// xp = heute gesammelte XP, goal = Tagesziel (einstellbar unter „Mehr“), onPress = Einstellungen öffnen.

const ND = Platform.OS !== 'web'; // nativer Animations-Treiber, den gibt es im Browser nicht
const SIZE = 78, STROKE = 10, R = (SIZE - STROKE) / 2, LEN = 2 * Math.PI * R;
const SPARKS = [[-44, -30], [44, -28], [-46, 22], [46, 26], [0, -50], [0, 50]]; // Funkel-Sterne rund um den Ring

// Ein Satz, der zum Stand passt
function cheer(xp: number, goal: number) {
  if (xp >= goal) return 'Geschafft! Stark, dass du heute dran warst.';
  if (xp <= 0) return 'Starte mit einer Lektion. Jedes XP zählt.';
  const left = goal - xp;
  return xp / goal >= 0.6 ? 'Nur noch ' + left + ' XP, gleich hast du es!' : 'Noch ' + left + ' XP bis zu deinem Ziel.';
}

export function DailyGoal({ xp, goal, onPress }: { xp: number; goal: number; onPress?: () => void }) {
  const done = xp >= goal;
  const p = Math.max(0, Math.min(1, xp / goal));
  const beat = useRef(new Animated.Value(0)).current; // Symbol in der Mitte wippt
  const pop = useRef(new Animated.Value(done ? 1 : 0)).current; // Feier, wenn das Ziel erreicht ist
  const first = useRef(true);
  // Ring füllt sich weich bis zum aktuellen Stand. Bewusst ohne animierte SVG-Komponente: die meldet im Browser Fehler.
  const [shown, setShown] = useState(0);
  const shownRef = useRef(0);
  useEffect(() => {
    const from = shownRef.current, dur = first.current ? 1100 : 800, t0 = Date.now() + (first.current ? 350 : 0);
    first.current = false;
    let raf = 0;
    const step = () => {
      const k = Math.min(1, Math.max(0, (Date.now() - t0) / dur));
      const val = from + (p - from) * (1 - Math.pow(1 - k, 3));
      shownRef.current = val;
      setShown(val);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [p]);
  // Flamme flackert leicht, Pokal wippt: kleine Bewegung, damit die Karte lebendig wirkt
  useEffect(() => {
    const t = (to: number) => Animated.timing(beat, { toValue: to, duration: done ? 900 : 650, easing: Easing.inOut(Easing.sin), useNativeDriver: ND });
    const loop = Animated.loop(Animated.sequence([t(1), t(0)]));
    loop.start();
    return () => loop.stop();
  }, [done]);
  useEffect(() => {
    if (!done) { pop.setValue(0); return; }
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 110, useNativeDriver: ND }).start();
  }, [done]);

  const dark = prefs.dark;
  const grad: [string, string] = dark ? ['#D6F25A', '#5DDE9A'] : ['#8FD14F', '#1F9D6B'];
  const icon = done ? 'trophy' : xp > 0 ? 'flame' : 'flag';
  const iconC = done ? (dark ? '#D6F25A' : '#1F9D6B') : xp > 0 ? '#FF8A3D' : C.mute;
  return (
    <Tap onPress={onPress} style={[G.card, done && G.cardDone]} accessibilityLabel={'Tagesziel: ' + Math.min(xp, goal) + ' von ' + goal + ' XP'}>
      <View style={G.ringBox}>
        {/* Leuchten hinter dem Ring, wenn das Ziel erreicht ist */}
        <Animated.View pointerEvents="none" style={[G.halo, { backgroundColor: grad[1], opacity: done ? beat.interpolate({ inputRange: [0, 1], outputRange: [0.14, 0.3] }) : 0, transform: [{ scale: beat.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.06] }) }] }]} />
        <Svg width={SIZE} height={SIZE}>
          <Defs><LinearGradient id="dgRing" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={grad[0]} /><Stop offset="1" stopColor={grad[1]} /></LinearGradient></Defs>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={C.line} strokeWidth={STROKE} fill="none" />
          {shown > 0.001 ? (
            <Circle
              cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="url(#dgRing)" strokeWidth={STROKE} fill="none" strokeLinecap="round"
              strokeDasharray={LEN + ' ' + LEN} strokeDashoffset={LEN * (1 - shown)}
              transform={'rotate(-90 ' + SIZE / 2 + ' ' + SIZE / 2 + ')'}
            />
          ) : null}
        </Svg>
        <Animated.View style={[G.ringIc, { transform: [{ scale: done ? pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) : beat.interpolate({ inputRange: [0, 1], outputRange: [1, xp > 0 ? 1.1 : 1.03] }) }, { rotate: beat.interpolate({ inputRange: [0, 1], outputRange: done ? ['-6deg', '6deg'] : ['0deg', '0deg'] }) }] }]}>
          <Ionicons name={icon as any} size={28} color={iconC} />
        </Animated.View>
        {done ? SPARKS.map(([x, y], i) => (
          <Animated.View key={i} pointerEvents="none" style={[G.spark, { opacity: beat.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [0.2, 1] : [1, 0.2] }), transform: [{ translateX: x }, { translateY: y }, { scale: pop }] }]}>
            <Ionicons name="sparkles" size={i % 3 ? 12 : 15} color={grad[0]} />
          </Animated.View>
        )) : null}
      </View>

      <View style={{ flex: 1 }}>
        <View style={G.labelRow}>
          <Text style={G.label}>Dein Tagesziel</Text>
          {done ? <View style={G.doneTag}><Ionicons name="checkmark" size={13} color={C.onAccent} /><Text style={G.doneTagT}>Geschafft</Text></View> : null}
        </View>
        <Text style={G.big}>{Math.min(xp, goal)}<Text style={G.of}> von {goal} XP</Text></Text>
        <Text style={G.line}>{cheer(xp, goal)}</Text>
        <View style={G.bonus}>
          <Ionicons name="cash" size={14} color={dark ? C.lime : C.green} />
          <Text style={G.bonusT}>{done ? '+5 Münzen Tagesbonus' : 'Bonus: +5 Münzen'}</Text>
        </View>
      </View>
    </Tap>
  );
}

const mkG = () => StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: C.card, borderRadius: 26, borderWidth: 1, borderColor: C.line, paddingVertical: 18, paddingHorizontal: 18, marginTop: 14 },
  cardDone: { backgroundColor: C.okBg, borderColor: prefs.dark ? 'rgba(214,242,90,0.35)' : 'rgba(31,157,107,0.35)' },
  ringBox: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: SIZE + 22, height: SIZE + 22, borderRadius: (SIZE + 22) / 2 },
  ringIc: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  spark: { position: 'absolute' },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { color: C.mute, fontSize: 14.5, fontWeight: '800' },
  doneTag: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: C.accent, borderRadius: 99, paddingVertical: 3, paddingHorizontal: 8 },
  doneTagT: { color: C.onAccent, fontSize: 12, fontWeight: '800' },
  big: { color: C.ink, fontSize: 27, fontWeight: '900', letterSpacing: -0.6, marginTop: 2 },
  of: { color: C.mute, fontSize: 16, fontWeight: '800', letterSpacing: 0 },
  line: { color: C.ink, fontSize: 14.5, lineHeight: 20, fontWeight: '600', marginTop: 4, opacity: 0.85 },
  bonus: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: C.tile, borderRadius: 99, paddingVertical: 4, paddingHorizontal: 9, marginTop: 8 },
  bonusT: { color: C.mute, fontSize: 12.5, fontWeight: '800' },
});
let G: any;
onStyles(() => { G = mkG(); });
