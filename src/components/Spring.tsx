import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { feedback } from '../lib/feedback';

const pressIn = { damping: 22, stiffness: 520, mass: 0.35 };
const pressOut = { damping: 16, stiffness: 260, mass: 0.45 };

// Leichtes Eindrücken statt eines harten Sprungs
export function SpringPressable({ onPress, style, children, disabled, haptic = true, accessibilityLabel }: any) {
  const scale = useSharedValue(1);
  const dim = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ opacity: dim.value, transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      style={Platform.OS === 'web' ? ({ cursor: disabled ? 'default' : 'pointer' } as any) : undefined}
      onPressIn={() => {
        scale.value = withSpring(0.975, pressIn);
        dim.value = withTiming(0.9, { duration: 90 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, pressOut);
        dim.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) });
      }}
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
