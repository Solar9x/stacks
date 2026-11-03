'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Text, XPBar } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { C, onStyles } from '../lib/feedback';
import { LEVELS, levelOf } from '../lib/levels';

const rewardText = (l: any) => (l.coins ? '+' + l.coins + ' Münzen' : 'Startpaket') + (l.itemName ? ' · ' + l.itemName : '');

// Fenster, das beim Antippen der Level-Karte aufgeht
export function LevelSheet({ show, onClose, xp, lvl }: any) {
  const cur = LEVELS[lvl - 1], next = LEVELS[lvl], xl = levelOf(xp);
  const p = next ? Math.max(0, Math.min(1, (xp - cur.at) / (next.at - cur.at))) : 1;
  return (
    <Modal visible={show} animationType="slide" transparent onRequestClose={onClose}>
      <View style={L.back}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View style={L.sheet}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={L.head}>
              <View style={[L.ic, { backgroundColor: cur.color }]}><Ionicons name={cur.icon as any} size={26} color="#fff" /></View>
              <View style={{ flex: 1 }}>
                <Text style={L.k}>LEVEL {lvl}</Text>
                <Text style={L.h}>{cur.n}</Text>
              </View>
              <Pressable onPress={onClose} hitSlop={12} style={L.close}><Ionicons name="close" size={20} color={C.ink} /></Pressable>
            </View>

            <View style={L.prog}>
              <Text style={L.pl}>{next ? 'NÄCHSTES LEVEL: ' + next.n.toUpperCase() : 'HÖCHSTES LEVEL'}</Text>
              <Text style={L.pn}>{next ? 'Noch ' + (next.at - xp) + ' XP' : xp + ' XP gesammelt'}</Text>
              <View style={{ height: 10 }} />
              <XPBar value={p * 100} dark />
              <Text style={L.pl}>{next ? xp + ' / ' + next.at + ' XP' : 'Du hast alles geschafft!'}</Text>
            </View>

            <Text style={L.sec}>Alle Meilensteine</Text>
            {LEVELS.map((l, k) => {
              const done = k + 1 <= xl, now = k + 1 === lvl;
              return (
                <View key={l.n} style={[L.row, now && { borderColor: l.color, borderWidth: 2 }]}>
                  <View style={[L.ic2, { backgroundColor: done ? l.color : C.tile }]}>
                    <Ionicons name={(done ? l.icon : 'lock-closed') as any} size={22} color={done ? '#fff' : C.mute} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={L.rt}>Level {k + 1} · {l.n}</Text>
                    <Text style={L.rs}>ab {l.at} XP</Text>
                    <Text style={L.rw}>{rewardText(l)}</Text>
                  </View>
                  <View style={[L.chip, done && { backgroundColor: now ? C.lime : C.okBg }]}>
                    <Text style={[L.chipT, done && { color: now ? '#10201A' : C.mint }]}>{now ? 'Aktuell' : done ? 'Erhalten' : 'Noch ' + (l.at - xp) + ' XP'}</Text>
                  </View>
                </View>
              );
            })}
            <Text style={L.note}>Belohnungen kommen automatisch, sobald du ein Level erreichst.</Text>
            <View style={{ height: 20 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// Glückwunsch-Fenster nach einem Level-Up
export function LevelUp({ info, onClose }: any) {
  if (!info) return null;
  const l = LEVELS[info.lv - 1];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={L.center}>
        <Animated.View entering={ZoomIn.springify().damping(12)} style={L.pop}>
          <View style={[L.big, { backgroundColor: l.color }]}><Ionicons name={l.icon as any} size={56} color="#fff" /></View>
          <Text style={L.up}>LEVEL UP!</Text>
          <Text style={L.upH}>Level {info.lv}: {l.n}</Text>
          {info.lines.map((t: string) => (
            <View key={t} style={L.gift}><Ionicons name="gift" size={18} color={C.green} /><Text style={L.giftT}>{t}</Text></View>
          ))}
          <Tap onPress={onClose} style={L.btn}><Text style={L.btnT}>Super!</Text></Tap>
        </Animated.View>
      </View>
    </Modal>
  );
}

const mkL = () => StyleSheet.create({
  back: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { maxHeight: '90%', backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ic: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  k: { color: C.green, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  h: { color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.6 },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  prog: { backgroundColor: C.deep, borderRadius: 24, padding: 16, marginTop: 16 },
  pl: { color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.1 },
  pn: { color: '#fff', fontSize: 28, fontWeight: '900', letterSpacing: -0.8, marginTop: 2 },
  sec: { color: C.ink, fontSize: 20, fontWeight: '900', letterSpacing: -0.4, marginTop: 22, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
  ic2: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  rt: { color: C.ink, fontSize: 16, fontWeight: '800' },
  rs: { color: C.mute, fontSize: 13, fontWeight: '600', marginTop: 1 },
  rw: { color: C.green, fontSize: 13.5, fontWeight: '800', marginTop: 3 },
  chip: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 99, backgroundColor: C.tile },
  chipT: { color: C.mute, fontSize: 12, fontWeight: '800' },
  note: { textAlign: 'center', color: C.mute, fontSize: 12.5, marginTop: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)', padding: 24 },
  pop: { width: '100%', backgroundColor: C.card, borderRadius: 32, padding: 24, alignItems: 'center' },
  big: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center', marginTop: -70, borderWidth: 6, borderColor: C.card },
  up: { color: C.green, fontSize: 14, fontWeight: '900', letterSpacing: 2, marginTop: 14 },
  upH: { color: C.ink, fontSize: 28, fontWeight: '900', letterSpacing: -0.8, textAlign: 'center', marginTop: 4, marginBottom: 12 },
  gift: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.okBg, borderRadius: 14, paddingVertical: 9, paddingHorizontal: 12, marginTop: 8, alignSelf: 'stretch' },
  giftT: { color: C.ink, fontWeight: '800', fontSize: 15 },
  btn: { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 20, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2, alignSelf: 'stretch' },
  btnT: { color: C.onAccent, fontSize: 16, fontWeight: '700' },
});
let L: any;
onStyles(() => { L = mkL(); });
