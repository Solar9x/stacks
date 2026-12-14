import { useEffect, useRef } from 'react';
import { Animated as RNAnimated, Easing as RNEasing, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { feedback } from '../lib/feedback';

const pressIn = { damping: 22, stiffness: 520, mass: 0.35 };
const pressOut = { damping: 16, stiffness: 260, mass: 0.45 };

// Diese Angaben bestimmen, wo und wie breit der Knopf im Eltern-Element sitzt. Sie gehören an den äußeren Tipp-Bereich,
// sonst bleibt zum Beispiel ein Knopf mit alignSelf: 'stretch' schmal und nur so breit wie sein Text.
const OUTER = ['alignSelf', 'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'width', 'minWidth', 'maxWidth', 'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical', 'position', 'top', 'left', 'right', 'bottom', 'zIndex'];
function splitStyle(style: any) {
  const all = StyleSheet.flatten(style) || {};
  const outer: any = {}, inner: any = {};
  for (const k of Object.keys(all)) (OUTER.includes(k) ? outer : inner)[k] = (all as any)[k];
  // Soll der Knopf wachsen, muss auch die Fläche darin mitwachsen
  if (outer.flex != null) inner.flex = 1;
  if (outer.flexGrow != null) inner.flexGrow = 1;
  return { outer, inner, opacity: all.opacity };
}

// Leichtes Eindrücken statt eines harten Sprungs
export function SpringPressable({ onPress, style, children, disabled, haptic = true, accessibilityLabel }: any) {
  const scale = useSharedValue(1);
  const dim = useSharedValue(1);
  const { outer, inner, opacity: o } = splitStyle(style);
  // Eine Transparenz aus style (zum Beispiel bei gesperrten Knöpfen) bleibt erhalten und wird nur beim Drücken weiter gedimmt
  const base = typeof o === 'number' ? o : 1;
  // Sichtbar gesperrt (deaktiviert und abgedunkelt): Antippen macht nichts, gibt aber ein kurzes „geht nicht“ als Ton und Vibration
  const nope = !!disabled && base < 1;
  const anim = useAnimatedStyle(() => ({ opacity: dim.value * base, transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      disabled={!!disabled && !nope}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      style={[outer, Platform.OS === 'web' ? ({ cursor: disabled ? 'default' : 'pointer' } as any) : null]}
      onPressIn={() => {
        if (nope) return;
        scale.value = withSpring(0.975, pressIn);
        dim.value = withTiming(0.9, { duration: 90 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, pressOut);
        dim.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) });
      }}
      onPress={() => { if (nope) { feedback.nope(); return; } if (haptic) feedback.tap(); onPress?.(); }}
    >
      <Animated.View style={[inner, anim]}>{children}</Animated.View>
    </Pressable>
  );
}

// Sanftes Einblenden von unten, gestaffelt über i (wie die Kacheln auf der Übersicht).
// Nutzt den nativen Animations-Treiber, damit es auch auf älteren Handys flüssig bleibt.
export function FadeUp({ i = 0, children, style }: { i?: number; children: any; style?: any }) {
  const v = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    RNAnimated.timing(v, { toValue: 1, duration: 380, delay: Math.min(i, 12) * 35, easing: RNEasing.out(RNEasing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, []);
  return <RNAnimated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>{children}</RNAnimated.View>;
}

// Weiches Aufploppen beim Erscheinen. Ersetzt Reanimated-„entering“ in Fenstern (Modal):
// Dort bleibt der Inhalt mit der neuen Architektur auf dem iPhone manchmal unsichtbar, und das durchsichtige
// Fenster fängt trotzdem alle Berührungen ab. Für den Nutzer sieht das aus, als wäre die App eingefroren.
export function PopIn({ children, style }: { children: any; style?: any }) {
  const s = useSharedValue(0.82), o = useSharedValue(0);
  useEffect(() => {
    s.value = withSpring(1, { damping: 12, stiffness: 190, mass: 0.7 });
    o.value = withTiming(1, { duration: 180 });
  }, []);
  const a = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: s.value }] }));
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

// Feedback für eine Antwort. state: 'ok' = richtig, 'bad' = falsch, 'dim' = nicht gewählt, '' = neutral.
// Richtig: kurzes weiches Aufspringen und ein grüner Ring, der ausleuchtet.
// Falsch: weiches Wackeln mit abklingendem Ausschlag und ein roter Ring, ohne hektisches Ruckeln.
export function FeedbackFx({ state, children, radius = 16, style }: { state?: string; children: any; radius?: number; style?: any }) {
  const pop = useSharedValue(1), sx = useSharedValue(0), glow = useSharedValue(0), dim = useSharedValue(1);
  useEffect(() => {
    if (state === 'ok') {
      pop.value = withSequence(withTiming(1.045, { duration: 150, easing: Easing.out(Easing.cubic) }), withSpring(1, { damping: 10, stiffness: 230, mass: 0.6 }));
      glow.value = withSequence(withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 950, easing: Easing.out(Easing.quad) }));
    } else if (state === 'bad') {
      sx.value = withSequence(...[9, -7, 5, -3, 1.5, 0].map((v) => withTiming(v, { duration: 62, easing: Easing.inOut(Easing.sin) })));
      glow.value = withSequence(withTiming(1, { duration: 120 }), withTiming(0, { duration: 700, easing: Easing.out(Easing.quad) }));
    }
    dim.value = withTiming(state === 'dim' ? 0.4 : 1, { duration: 260, easing: Easing.out(Easing.cubic) });
  }, [state]);
  const body = useAnimatedStyle(() => ({ opacity: dim.value, transform: [{ translateX: sx.value }, { scale: pop.value }] }));
  const ring = useAnimatedStyle(() => ({ opacity: glow.value, transform: [{ scale: 1.06 - glow.value * 0.06 }] }));
  const col = state === 'bad' ? '#FF7A6E' : '#5DDE9A';
  return (
    <Animated.View style={[style, body]}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -4, left: -4, right: -4, bottom: -4, borderRadius: radius + 4, borderWidth: 3, borderColor: col }, ring]} />
      {children}
    </Animated.View>
  );
}

// XP-Balken, der flüssig zum neuen Wert läuft
export function XPBar({ value, max = 100, dark }: { value: number; max?: number; dark?: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(Math.max(0, Math.min(1, value / max)), { duration: 720, easing: Easing.out(Easing.cubic) });
  }, [value, max]);
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View style={[st.track, dark && st.trackDark]}>
      <Animated.View style={[st.fill, dark && st.fillDark, fill]} />
    </View>
  );
}

const st = StyleSheet.create({
  track: { height: 6, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 99, overflow: 'hidden', marginBottom: 6 },
  trackDark: { backgroundColor: 'rgba(255,255,255,0.16)' },
  fill: { height: '100%', backgroundColor: '#D6F25A', borderRadius: 99 },
  fillDark: { backgroundColor: '#D6F25A' },
});
