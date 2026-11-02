import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { feedback } from '../lib/feedback';

// Button mit federndem Scale-Effekt und Vibration
export function SpringPressable({ onPress, style, children, disabled, haptic = true }: any) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => { scale.value = withSpring(0.95, { damping: 14, stiffness: 420 }); }}
      onPressOut={() => { scale.value = withSpring(1, { damping: 9, stiffness: 260 }); }}
      onPress={() => { if (haptic) feedback.tap(); onPress?.(); }}
    >
      <Animated.View style={[style, anim]}>{children}</Animated.View>
    </Pressable>
  );
}

// XP-Balken, der flüssig zum neuen Wert läuft
export function XPBar({ value, max = 100, dark }: { value: number; max?: number; dark?: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(Math.max(0, Math.min(1, value / max)), { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [value, max]);
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View style={[st.track, dark && st.trackDark]}>
      <Animated.View style={[st.fill, dark && st.fillDark, fill]} />
    </View>
  );
}

const st = StyleSheet.create({
  track: { height: 12, backgroundColor: '#E2DCCD', borderRadius: 9, overflow: 'hidden', marginBottom: 6 },
  trackDark: { backgroundColor: 'rgba(255,255,255,0.18)' },
  fill: { height: '100%', backgroundColor: '#0F5B43', borderRadius: 9 },
  fillDark: { backgroundColor: '#D7F26B' },
});

