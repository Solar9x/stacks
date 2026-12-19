'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { Halo, Icon, toneInk } from './Icon';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { C, onStyles } from '../lib/feedback';
import { alpha } from '../lib/themes';

// Tagesziel auf der Übersicht: eigene Karte mit Fortschrittsring, freundlichem Satz und kleiner Feier, wenn es geschafft ist.
// xp = heute gesammelte XP, goal = Tagesziel (einstellbar unter „Mehr“), onPress = Einstellungen öffnen.

const ND = Platform.OS !== 'web'; // nativer Animations-Treiber, den gibt es im Browser nicht
const SIZE = 78, STROKE = 10, R = (SIZE - STROKE) / 2, LEN = 2 * Math.PI * R;
const GLOW = SIZE + 44; // ruhiges Leuchten hinter dem vollen Ring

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
  const beat = useRef(new Animated.Value(0)).current; // die Flamme in der Mitte atmet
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
  // Nur die Flamme bewegt sich ein wenig. Fahne und Pokal stehen still.
  const burning = !done && xp > 0;
  useEffect(() => {
    if (!burning) { beat.setValue(0); return; }
    const t = (to: number) => Animated.timing(beat, { toValue: to, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: ND });
    const loop = Animated.loop(Animated.sequence([t(1), t(0)]));
    loop.start();
    return () => loop.stop();
  }, [burning]);
  useEffect(() => {
    if (!done) { pop.setValue(0); return; }
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 7, tension: 110, useNativeDriver: ND }).start();
  }, [done]);

  const grad: [string, string] = C.ring;
  const icon = done ? 'trophy' : xp > 0 ? 'flame' : 'flag';
  const iconC = done ? C.green : xp > 0 ? toneInk('ember') : C.mute;
  return (
    <Tap onPress={onPress} style={[G.card, done && G.cardDone]} accessibilityLabel={'Tagesziel: ' + Math.min(xp, goal) + ' von ' + goal + ' XP'}>
      <View style={G.ringBox}>
        {/* Leuchten hinter dem Ring, wenn das Ziel erreicht ist */}
        {done ? <View pointerEvents="none" style={G.halo}><Halo color={grad[1]} size={GLOW} /></View> : null}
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
        <Animated.View style={[G.ringIc, { transform: [{ scale: done ? pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) : beat.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }] }]}>
          <Icon name={icon} size={28} color={iconC} />
        </Animated.View>
      </View>

      <View style={{ flex: 1 }}>
        <View style={G.labelRow}>
          <Text style={G.label}>Dein Tagesziel</Text>
          {done ? <View style={G.doneTag}><Icon name="checkmark" size={13} color={C.onAccent} /><Text style={G.doneTagT}>Geschafft</Text></View> : null}
        </View>
        <Text style={G.big}>{Math.min(xp, goal)}<Text style={G.of}> von {goal} XP</Text></Text>
        <Text style={G.line}>{cheer(xp, goal)}</Text>
        <View style={G.bonus}>
          <Icon name="coins" size={15} color={C.sun} />
          <Text style={G.bonusT}>{done ? '+5 Münzen Tagesbonus' : 'Bonus: +5 Münzen'}</Text>
        </View>
      </View>
    </Tap>
  );
}

const mkG = () => StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: C.card, borderRadius: 26, borderWidth: 1, borderColor: C.line, paddingVertical: 18, paddingHorizontal: 18, marginTop: 14 },
  cardDone: { backgroundColor: C.tint, borderColor: alpha(C.accent, 0.35) },
  ringBox: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', left: (SIZE - GLOW) / 2, top: (SIZE - GLOW) / 2, width: GLOW, height: GLOW },
  ringIc: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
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
