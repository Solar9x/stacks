'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { C } from '../lib/feedback';

// Die Quiz-Ansicht der Lektionen im Lernpfad: Antwortbalken, Auftritt der Frage und Fortschritt oben.
// Boss-Fight und Story nutzen weiter den neutralen Knopf Choice aus Extras.
// Ist auf dem Gerät „Bewegung reduzieren“ an, springen alle Animationen direkt ans Ziel (macht Reanimated selbst).

// Farbe und Unterkante je Platz (A, B, C, D). Sie hängen nur am Platz und verraten nichts über die Lösung.
const COLORS: [string, string][] = [['#2F80ED', '#1F5FBF'], ['#EF5A45', '#C23F2E'], ['#E8A100', '#B87F00'], ['#6F7A72', '#4F5A54']];
const OK: [string, string] = ['#1F9D6B', '#157A52'], BAD: [string, string] = ['#B3261E', '#7A1913'];
const R = 18, EDGE = 4;
const out = Easing.out(Easing.cubic);

// Gleitet von unten herein und federt einmal weich aus. delay = Verzögerung in ms (für gestaffelte Auftritte)
export function RiseIn({ delay = 0, from = 22, children, style }: { delay?: number; from?: number; children: any; style?: any }) {
  const y = useSharedValue(from), o = useSharedValue(0), s = useSharedValue(0.97);
  useEffect(() => {
    const spring = { damping: 17, stiffness: 210, mass: 0.7 };
    y.value = withDelay(delay, withSpring(0, spring));
    s.value = withDelay(delay, withSpring(1, spring));
    o.value = withDelay(delay, withTiming(1, { duration: 200, easing: out }));
  }, []);
  const a = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }, { scale: s.value }] }));
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

// Antwortbalken. state: 'ok' = richtig, 'bad' = falsch, 'dim' = nicht gewählt, '' = offen.
// tries = Zahl der Fehler: So wackelt derselbe Balken auch, wenn man ihn noch einmal falsch antippt.
export function AnswerBar({ i, text, state, tries, disabled, onPress }: { i: number; text: string; state: '' | 'ok' | 'bad' | 'dim'; tries: number; disabled?: boolean; onPress: () => void }) {
  const press = useSharedValue(0), hover = useSharedValue(0);
  const ok = useSharedValue(0), bad = useSharedValue(0), dim = useSharedValue(0);
  const x = useSharedValue(0), pop = useSharedValue(1), flash = useSharedValue(0), ring = useSharedValue(1);
  const [bg, edge] = COLORS[i % COLORS.length];

  useEffect(() => {
    const to = (on: boolean) => withTiming(on ? 1 : 0, { duration: 220, easing: out });
    ok.value = to(state === 'ok');
    bad.value = to(state === 'bad');
    dim.value = withTiming(state === 'dim' ? 1 : 0, { duration: 300, easing: out });
  }, [state]);
  useEffect(() => {
    if (state === 'ok') {
      // Zwei ruhige Pulse, ein kurzes Aufleuchten und ein Ring, der nach außen läuft
      pop.value = withSequence(withTiming(1.025, { duration: 140, easing: out }), withTiming(1, { duration: 200 }), withTiming(1.012, { duration: 180 }), withTiming(1, { duration: 260 }));
      flash.value = withSequence(withTiming(0.32, { duration: 110 }), withTiming(0, { duration: 520, easing: out }));
      ring.value = 0;
      ring.value = withTiming(1, { duration: 750, easing: out });
    } else if (state === 'bad') {
      x.value = withSequence(...[-6, 5, -3.5, 2, 0].map((v) => withTiming(v, { duration: 58, easing: Easing.inOut(Easing.sin) })));
    }
  }, [state, state === 'bad' ? tries : 0]);

  const body = useAnimatedStyle(() => ({ opacity: 1 - dim.value * 0.62, transform: [{ translateX: x.value }, { scale: pop.value * (1 - press.value * 0.025) * (1 - dim.value * 0.015) }] }));
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: press.value * (EDGE - 1) }] }));
  const okA = useAnimatedStyle(() => ({ opacity: ok.value }));
  const badA = useAnimatedStyle(() => ({ opacity: bad.value }));
  const shade = useAnimatedStyle(() => ({ opacity: press.value * 0.14 }));
  const light = useAnimatedStyle(() => ({ opacity: Math.max(flash.value, hover.value * 0.1) }));
  const ringA = useAnimatedStyle(() => ({ opacity: (1 - ring.value) * 0.8, transform: [{ scaleX: 1 + ring.value * 0.035 }, { scaleY: 1 + ring.value * 0.2 }] }));
  const okI = useAnimatedStyle(() => ({ opacity: ok.value, transform: [{ scale: 0.5 + ok.value * 0.5 }] }));
  const badI = useAnimatedStyle(() => ({ opacity: bad.value, transform: [{ scale: 0.5 + bad.value * 0.5 }] }));

  return (
    <RiseIn delay={110 + i * 70} style={{ marginTop: 12 }}>
      <Animated.View style={body}>
        <Animated.View pointerEvents="none" style={[st.ring, ringA]} />
        <Pressable
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={'ABCD'[i] + ': ' + text + (state === 'ok' ? ', richtig' : state === 'bad' ? ', falsch' : '')}
          accessibilityState={{ disabled: !!disabled }}
          style={Platform.OS === 'web' ? ({ cursor: disabled ? 'default' : 'pointer' } as any) : null}
          onHoverIn={() => { hover.value = withTiming(1, { duration: 140 }); }}
          onHoverOut={() => { hover.value = withTiming(0, { duration: 200 }); }}
          onPressIn={() => { press.value = withTiming(1, { duration: 80, easing: out }); }}
          onPressOut={() => { press.value = withSpring(0, { damping: 14, stiffness: 320, mass: 0.5 }); }}
          onPress={onPress}
        >
          {/* Unterkante: bleibt stehen, die Fläche darüber drückt sich hinein */}
          <View style={[st.edge, { backgroundColor: edge }]}>
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: OK[1] }, okA]} />
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: BAD[1] }, badA]} />
          </View>
          <Animated.View style={[st.face, { backgroundColor: bg }, face]}>
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: OK[0] }, okA]} />
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: BAD[0] }, badA]} />
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#fff' }, light]} />
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, shade]} />
            <View style={st.letter}><Text style={st.letterT}>{'ABCD'[i]}</Text></View>
            <Text style={st.text}>{text}</Text>
            {/* Platz fürs Symbol ist immer da, damit der Text beim Auflösen nicht springt */}
            <View style={st.icon}>
              <Animated.View style={[st.iconIn, okI]}><Ionicons name="checkmark-circle" size={26} color="#fff" /></Animated.View>
              <Animated.View style={[st.iconIn, badI]}><Ionicons name="close-circle" size={26} color="#fff" /></Animated.View>
            </View>
          </Animated.View>
        </Pressable>
      </Animated.View>
    </RiseIn>
  );
}

// Fortschritt oben: läuft vom letzten Stand weiter und leuchtet kurz auf, wenn es vorangeht. value = 0 bis 100
export function QuizProgress({ value }: { value: number }) {
  const [start] = useState(value);
  const p = useSharedValue(value / 100), glow = useSharedValue(0);
  useEffect(() => {
    if (value === start) return;
    p.value = withSpring(Math.min(1, value / 100), { damping: 20, stiffness: 120, mass: 0.8, overshootClamping: true });
    glow.value = withSequence(withTiming(0.55, { duration: 160 }), withTiming(0, { duration: 650, easing: out }));
  }, [value]);
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  const light = useAnimatedStyle(() => ({ opacity: glow.value }));
  return (
    <View style={[st.track, { backgroundColor: C.line }]}>
      <Animated.View style={[st.fill, { backgroundColor: C.green }, fill]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#fff' }, light]} />
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  ring: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: R, borderWidth: 3, borderColor: '#5DDE9A' },
  edge: { position: 'absolute', top: EDGE * 2, left: 0, right: 0, bottom: 0, borderRadius: R, overflow: 'hidden' },
  face: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, marginBottom: EDGE, borderRadius: R, paddingVertical: 14, paddingHorizontal: 14, overflow: 'hidden' },
  letter: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.24)', alignItems: 'center', justifyContent: 'center' },
  letterT: { color: '#fff', fontWeight: '900', fontSize: 16 },
  text: { flex: 1, color: '#fff', fontSize: 17, fontWeight: '800', lineHeight: 23 },
  icon: { width: 26, height: 26 },
  iconIn: { position: 'absolute', top: 0, left: 0 },
  track: { height: 12, borderRadius: 9, overflow: 'hidden', marginBottom: 6 },
  fill: { height: '100%', borderRadius: 9, overflow: 'hidden' },
});
