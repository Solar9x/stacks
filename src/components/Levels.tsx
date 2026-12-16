'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, XPBar } from './Extras';
import { PopIn, SpringPressable as Tap } from './Spring';
import { SceneFill } from './ThemeArt';
import { C, onStyles } from '../lib/feedback';
import { LEVELS, levelOf } from '../lib/levels';

const rewardText = (l: any) => (l.coins ? '+' + l.coins + ' Münzen' : 'Startpaket') + (l.itemName ? ' · ' + l.itemName : '');

// Fortschritt bis zum nächsten Level in Prozent
const pctOf = (xp: number, lvl: number) => { const a = LEVELS[lvl - 1], b = LEVELS[lvl]; return b ? Math.max(0, Math.min(100, ((xp - a.at) / (b.at - a.at)) * 100)) : 100; };

// Die Landschaft des Themes mit Level, Überschrift und Balken: oben ist das Bild frei, unten liegt die Schrift auf ruhigem, dunklem Grund.
// Benutzt von der Level-Karte und vom Level-Fenster. right und foot = was oben und unten rechts steht.
function Stage({ lvl, xp, chip, title, right, foot }: { lvl: number; xp: number; chip: string; title: string; right?: any; foot?: any }) {
  const next = LEVELS[lvl];
  return (
    <>
      <View style={L.lcBg}><SceneFill id={C.theme} shade glow /></View>
      <View style={L.lcRow}>
        <View style={L.lcPill}><Ionicons name={LEVELS[lvl - 1].icon as any} size={15} color={C.lime} /><Text style={L.lcPillT} numberOfLines={1}>{chip}</Text></View>
        {right}
      </View>
      <Text style={L.lcT} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{title}</Text>
      <XPBar value={pctOf(xp, lvl)} dark big />
      <View style={[L.lcRow, { marginTop: 2 }]}>
        <Text style={L.lcXp}>{xp}<Text style={L.lcOf}>{next ? ' von ' + next.at + ' XP' : ' XP · Höchstes Level'}</Text></Text>
        {foot}
      </View>
    </>
  );
}

// Die Level-Karte oben auf der Übersicht
export function LevelCard({ lvl, xp, hearts, onPress }: { lvl: number; xp: number; hearts: number; onPress: () => void }) {
  const cur = LEVELS[lvl - 1], next = LEVELS[lvl];
  return (
    <Tap onPress={onPress} style={L.lc} accessibilityLabel={'Level ' + lvl + ', ' + cur.n + ', ' + (next ? xp + ' von ' + next.at + ' XP' : xp + ' XP') + ', ' + hearts + ' Leben. Alle Meilensteine zeigen'}>
      <Stage
        lvl={lvl} xp={xp} chip={'Level ' + lvl} title={cur.n}
        right={<View style={L.lcPill}><Ionicons name="heart" size={15} color="#FF8A7A" /><Text style={L.lcPillT}>{hearts}</Text></View>}
        foot={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Text style={L.lcOf}>Meilensteine</Text><Ionicons name="chevron-forward" size={15} color="#fff" /></View>}
      />
    </Tap>
  );
}

// Fenster, das beim Antippen der Level-Karte aufgeht
export function LevelSheet({ show, onClose, xp, lvl }: any) {
  const cur = LEVELS[lvl - 1], next = LEVELS[lvl], xl = levelOf(xp);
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

            <View style={[L.lc, { marginTop: 16 }]}>
              <Stage lvl={lvl} xp={xp} chip={next ? 'Nächstes Level: ' + next.n : 'Du hast alles geschafft!'} title={next ? 'Noch ' + (next.at - xp) + ' XP' : xp + ' XP gesammelt'} />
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
                    <Text style={[L.chipT, done && { color: now ? C.onLime : C.mint }]}>{now ? 'Aktuell' : done ? 'Erhalten' : 'Noch ' + (l.at - xp) + ' XP'}</Text>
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
        <PopIn style={L.pop}>
          <View style={[L.big, { backgroundColor: l.color }]}><Ionicons name={l.icon as any} size={56} color="#fff" /></View>
          <Text style={L.up}>LEVEL UP!</Text>
          <Text style={L.upH}>Level {info.lv}: {l.n}</Text>
          {info.lines.map((t: string) => (
            <View key={t} style={L.gift}><Ionicons name="gift" size={18} color={C.green} /><Text style={L.giftT}>{t}</Text></View>
          ))}
          <Tap onPress={onClose} style={L.btn}><Text style={L.btnT}>Super!</Text></Tap>
        </PopIn>
      </View>
    </Modal>
  );
}

const onPic = { textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } }; // Schrift auf einem Bild
const mkL = () => StyleSheet.create({
  back: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { maxHeight: '90%', backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ic: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  k: { color: C.green, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  h: { color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.6 },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  // Level-Karte: Pillen auf dem Bild, darunter Schrift und Balken. Die Schrift ist in beiden Modi hell, weil der Grund immer dunkel ist.
  lc: { borderRadius: 26, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 15, backgroundColor: C.dark, shadowColor: C.glow || '#000', shadowOpacity: C.glow ? 0.22 : 0.28, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  lcBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  lcRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  lcPill: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.58)', borderRadius: 99, paddingVertical: 5, paddingLeft: 9, paddingRight: 11, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  lcPillT: { flexShrink: 1, color: '#fff', fontSize: 14.5, fontWeight: '800' },
  lcT: { color: '#fff', fontSize: 26, fontWeight: '900', letterSpacing: -0.6, lineHeight: 31, marginTop: 48, marginBottom: 9, ...onPic },
  lcXp: { color: '#fff', fontSize: 16, fontWeight: '900' },
  lcOf: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '800' },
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
  gift: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.tint, borderRadius: 14, paddingVertical: 9, paddingHorizontal: 12, marginTop: 8, alignSelf: 'stretch' },
  giftT: { color: C.ink, fontWeight: '800', fontSize: 15 },
  btn: { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 20, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2, alignSelf: 'stretch' },
  btnT: { color: C.onAccent, fontSize: 16, fontWeight: '700' },
});
let L: any;
onStyles(() => { L = mkL(); });
