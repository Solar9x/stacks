// Kurzer Lichtschimmer für Embleme (Profil-Badges, Level). shine ist ein Zähler: Steigt er (Kauf, Antippen, neues Level),
// sinkt das Emblem kurz ein, leuchtet auf, und ein Lichtstreif läuft schräg darüber.
// light = Farbe des Scheins, inset = Abstand der Form zum Rand ihres Felds, radius = Rundung der Form (so weit reicht der Streif).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

let seq = 0;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1), EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

export function Shine({ size, shine, light, inset, radius, children }: { size: number; shine: number; light: string; inset: number; radius: number; children: ReactNode }) {
  const [u] = useState(() => 'sh' + ++seq + '-'); // eigener Name für die Verläufe, im Browser gelten Namen für die ganze Seite
  const [armed, setArmed] = useState(false); // Licht-Ebenen erst nach dem ersten Schimmer zeichnen, das spart Arbeit in langen Listen
  const calm = useReducedMotion();
  const sink = useSharedValue(1), glow = useSharedValue(0), sweep = useSharedValue(0);
  const seen = useRef(shine);
  useEffect(() => {
    if (shine === seen.current) return; // nur nach einer Aktion, nicht beim ersten Zeichnen
    seen.current = shine;
    setArmed(true);
    glow.value = withSequence(withTiming(1, { duration: 140, easing: EASE_OUT }), withTiming(0, { duration: 720, easing: EASE_OUT }));
    if (calm) return; // „Bewegung reduzieren“: nur das Aufleuchten, kein Einsinken und kein Streif
    sink.value = withSequence(withTiming(0.9, { duration: 110, easing: EASE_OUT }), withSpring(1, { damping: 10, stiffness: 260, mass: 0.6 }));
    sweep.value = 0;
    sweep.value = withDelay(90, withTiming(1, { duration: 700, easing: EASE_IN_OUT }));
  }, [shine]);
  const box = size - 2 * inset, gs = size * 1.5;
  const body = useAnimatedStyle(() => ({ transform: [{ scale: sink.value }] }));
  const halo = useAnimatedStyle(() => ({ opacity: glow.value, transform: [{ scale: calm ? 1 : 0.9 + glow.value * 0.18 }] }));
  const band = useAnimatedStyle(() => ({ opacity: sweep.value > 0.001 && sweep.value < 0.999 ? 1 : 0, transform: [{ translateX: (sweep.value * 1.7 - 0.85) * box }, { rotate: '22deg' }] }));
  return (
    <View style={{ width: size, height: size }}>
      {armed ? (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (size - gs) / 2, top: (size - gs) / 2, width: gs, height: gs }, halo]}>
          <Svg width={gs} height={gs} viewBox="0 0 100 100">
            <Defs>
              <RadialGradient id={u + 'f'} cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0.5" stopColor={light} stopOpacity={0.95} /><Stop offset="0.62" stopColor={light} stopOpacity={0.6} /><Stop offset="0.8" stopColor={light} stopOpacity={0.18} /><Stop offset="1" stopColor={light} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={50} cy={50} r={50} fill={`url(#${u}f)`} />
          </Svg>
        </Animated.View>
      ) : null}
      <Animated.View style={body}>
        {children}
        {armed && !calm ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: inset, top: inset, width: box, height: box, borderRadius: radius, overflow: 'hidden' }}>
            <Animated.View style={[{ position: 'absolute', top: -box * 0.35, left: box * 0.32, width: box * 0.36, height: box * 1.7 }, band]}>
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id={u + 'b'} x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} /><Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.62} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill={`url(#${u}b)`} />
              </Svg>
            </Animated.View>
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}
