'use no memo'; // Damit sich der Dark Mode sofort überall ändert
// Fenster von unten, so hoch wie sein Inhalt (höchstens 90 % des Bildschirms), für die Level und die Worterklärung.
// Zu geht es mit dem X, mit einem Tipp daneben oder durch Ziehen am Griff und an der Kopfzeile. Regeln und Kurve dafür: Pull.tsx.
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { PullRoot, PullZone, usePullNative, usePullWeb } from './Pull';
import { SpringPressable } from './Spring';
import { C, onStyles } from '../lib/feedback';

// page = welcher Inhalt gerade zu sehen ist: Wechselt er, beginnt das Fenster wieder oben
type Props = { open: boolean; onClose: () => void; head: ReactNode; page?: string; children: ReactNode };

export function Sheet(p: Props) {
  return (
    <Modal visible={p.open} animationType="slide" transparent onRequestClose={p.onClose}>
      <Body {...p} />
    </Modal>
  );
}

function Body({ open, onClose, head, page, children }: Props) {
  const h = useWindowDimensions().height, ins = useSafeAreaInsets();
  const y = useSharedValue(0);
  const web = usePullWeb(onClose, { slide: true, on: open });
  const pan = usePullNative(y, onClose, { slide: true, on: open });
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const dim = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, y.value / h) }));
  return (
    <PullRoot style={{ flex: 1 }}>
      <View ref={web.dim} style={StyleSheet.absoluteFill}>
        <Animated.View style={[Z.dim, dim]}><Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Schließen" /></Animated.View>
      </View>
      <View style={Z.wrap} pointerEvents="box-none">
        <View ref={web.sheet}>
          <Animated.View style={[Z.card, { maxHeight: h * 0.9, paddingBottom: 8 + ins.bottom }, move]}>
            <PullZone pan={pan} zone={web.zone} style={Z.zone}><View style={Z.grip} />{head}</PullZone>
            <ScrollView key={page} showsVerticalScrollIndicator={false} style={Z.scroll} contentContainerStyle={Z.body}>{children}</ScrollView>
          </Animated.View>
        </View>
      </View>
    </PullRoot>
  );
}

// Das X oben rechts, in allen Fenstern gleich
export const SheetClose = ({ onPress }: { onPress: () => void }) => (
  <SpringPressable onPress={onPress} hitSlop={6} style={Z.close} accessibilityLabel="Schließen"><Icon name="close" size={22} /></SpringPressable>
);

const mk = () => StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  wrap: { flex: 1, justifyContent: 'flex-end' },
  card: { width: '100%', maxWidth: 640, alignSelf: 'center', backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 12 },
  zone: { marginTop: -12, paddingTop: 12, marginHorizontal: -20, paddingHorizontal: 20, paddingBottom: 12 }, // bis an den Rand greifbar
  scroll: { marginHorizontal: -20 }, // bis an den Rand, damit Schatten nicht abgeschnitten werden
  body: { paddingHorizontal: 20, paddingTop: 4 },
  grip: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.line, marginBottom: 14 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.tile2, alignItems: 'center', justifyContent: 'center' },
});
let Z: any;
onStyles(() => { Z = mk(); });
