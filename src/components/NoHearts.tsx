'use no memo';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { C, onStyles } from '../lib/feedback';
import { MAX_HEARTS } from '../lib/hearts';

const mmss = (ms: number) => { const s = Math.ceil(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

// Fenster "Keine Leben mehr": Ohne Leben geht es nicht weiter. Entweder warten (alle 15 Minuten kommt ein Leben zurück)
// oder im Shop mit Münzen auffüllen. Münzen gibt es nur durchs Lernen, nie für echtes Geld.
export function NoHearts({ show, ms, coins, price, onBuy, onShop, onClose, onMarkets }: {
  show: boolean; ms: number; coins: number; price: number;
  onBuy: () => Promise<void>; onShop: () => void; onClose: () => void; onMarkets?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const enough = coins >= price;
  // Das leere Herz pocht leicht, das Fenster federt herein
  const beat = useSharedValue(1), pop = useSharedValue(0.85);
  useEffect(() => {
    if (!show) return;
    pop.value = 0.85; pop.value = withSpring(1, { damping: 12, stiffness: 180 });
    beat.value = withRepeat(withSequence(withTiming(1.08, { duration: 420 }), withTiming(1, { duration: 420 })), -1, false);
  }, [show]);
  const heart = useAnimatedStyle(() => ({ transform: [{ scale: beat.value }] }));
  const card = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }], opacity: Math.min(1, (pop.value - 0.85) / 0.15) }));
  if (!show) return null;
  const buy = async () => { if (busy || !enough) return; setBusy(true); await onBuy(); setBusy(false); };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={H.center}>
        <Animated.View style={[H.pop, card]}>
          <Animated.View style={[H.ic, heart]}><Ionicons name="heart-dislike" size={44} color="#fff" /></Animated.View>
          <Text style={H.h}>Keine Leben mehr</Text>
          <Text style={H.p}>Jede falsche Antwort kostet ein Leben. Ohne Leben kannst du gerade keine Fragen beantworten. Das nächste Leben kommt in</Text>
          <Text style={H.time}>{mmss(ms)}</Text>
          <View style={H.row}>
            {Array.from({ length: MAX_HEARTS }).map((_, i) => <Ionicons key={i} name="heart-outline" size={22} color={C.mute} />)}
          </View>
          <Tap onPress={buy} disabled={busy || !enough} style={[H.btn, H.buy, !enough && { opacity: 0.5 }]} accessibilityLabel={'Leben für ' + price + ' Münzen auffüllen'}>
            <Ionicons name="heart" size={20} color={C.onAccent} />
            <Text style={[H.btnT, { color: C.onAccent }]}>{busy ? 'Wird gekauft …' : 'Auffüllen für ' + price + ' Münzen'}</Text>
          </Tap>
          <Text style={H.small}>{enough ? 'Du hast ' + coins + ' Münzen.' : 'Du hast ' + coins + ' Münzen, dir fehlen noch ' + (price - coins) + '.'}</Text>
          <Tap onPress={onShop} style={[H.btn, H.alt]}><Ionicons name="storefront" size={18} color={C.ink} /><Text style={[H.btnT, { color: C.ink }]}>Zum Shop</Text></Tap>
          {/* Unter „Märkte“ gibt es keine Fragen, darum geht es dort auch ohne Leben */}
          {onMarkets ? <Tap onPress={onMarkets} style={[H.btn, H.alt]}><Ionicons name="pulse" size={18} color={C.ink} /><Text style={[H.btnT, { color: C.ink }]}>Echte Märkte ansehen</Text></Tap> : null}
          <Tap onPress={onClose} style={H.later} haptic={false}><Text style={H.laterT}>Später</Text></Tap>
        </Animated.View>
      </View>
    </Modal>
  );
}

const mkH = () => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: 24 },
  pop: { width: '100%', maxWidth: 440, backgroundColor: C.card, borderRadius: 30, padding: 22, alignItems: 'center' },
  ic: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#EF5A45', alignItems: 'center', justifyContent: 'center', marginTop: -66, borderWidth: 6, borderColor: C.card },
  h: { color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.6, marginTop: 14 },
  p: { color: C.mute, fontSize: 15.5, lineHeight: 22, textAlign: 'center', marginTop: 8 },
  time: { color: C.ink, fontSize: 44, fontWeight: '900', letterSpacing: -1.5, marginTop: 6 },
  row: { flexDirection: 'row', gap: 6, marginTop: 4, marginBottom: 6 },
  btn: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 18, paddingVertical: 15, paddingHorizontal: 14, marginTop: 10 },
  buy: { backgroundColor: C.accent, marginTop: 14 },
  alt: { backgroundColor: C.tile2 },
  btnT: { flexShrink: 1, textAlign: 'center', fontSize: 16.5, fontWeight: '900' },
  small: { color: C.mute, fontSize: 13, marginTop: 6 },
  later: { paddingVertical: 12, marginTop: 4 },
  laterT: { color: C.mute, fontSize: 15.5, fontWeight: '800' },
});
let H: any;
onStyles(() => { H = mkH(); });
