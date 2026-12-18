'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { Modal, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, XPBar } from './Extras';
import { PopIn, SpringPressable as Tap } from './Spring';
import { C, onStyles } from '../lib/feedback';
import { ACH_CATS, achShown, progress } from '../lib/achievements';
import type { Ach, AchCtx } from '../lib/achievements';

// ---------- Die Erfolge-Seite (steht in MainApp wie eine Lektion im Scroll-Bereich) ----------
export function AchievementsScreen({ onBack, ctx, unlocked }: { onBack: () => void; ctx: AchCtx; unlocked: string[] }) {
  const list = achShown(unlocked);
  const have = list.filter((a) => unlocked.includes(a.id)).length;
  return (
    <View>
      <View style={A.top}>
        <Tap onPress={onBack} style={A.bk}><Ionicons name="chevron-back" size={22} color={C.ink} /></Tap>
        <View style={{ flex: 1 }}>
          <Text style={A.title}>Erfolge</Text>
          <Text style={A.sub}>Sammle Abzeichen und verdiene Münzen.</Text>
        </View>
      </View>

      <View style={A.sum}>
        <Text style={A.sumL}>ABZEICHEN</Text>
        <Text style={A.sumN}>{have} / {list.length}</Text>
        <XPBar value={have} max={list.length} dark />
      </View>

      {ACH_CATS.map((cat) => {
        const rows = list.filter((a) => a.cat === cat.id);
        return rows.length ? (
          <View key={cat.id}>
            <Text style={A.sec}>{cat.n}</Text>
            {rows.map((a) => <Row key={a.id} a={a} ctx={ctx} got={unlocked.includes(a.id)} />)}
          </View>
        ) : null;
      })}
      <Text style={A.note}>Münzen gibt es automatisch, sobald du ein Abzeichen freischaltest.</Text>
    </View>
  );
}

function Row({ a, ctx, got }: { a: Ach; ctx: AchCtx; got: boolean }) {
  const [cur, max] = progress(a, ctx);
  return (
    <View style={[A.row, got && { borderColor: a.color, borderWidth: 2 }]}>
      <View style={[A.ic, { backgroundColor: got ? a.color : C.tile }]}>
        <Ionicons name={(got ? a.icon : 'lock-closed') as any} size={22} color={got ? '#fff' : C.mute} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={A.rt}>{a.n}</Text>
        <Text style={A.rs}>{a.d}</Text>
        {!got && max > 1 ? (
          <View style={{ marginTop: 8 }}>
            <XPBar value={cur} max={max} />
            <Text style={A.rp}>{cur} / {max}</Text>
          </View>
        ) : null}
        <Text style={[A.rw, !got && { color: C.mute }]}>{got ? 'Erhalten: +' : '+'}{a.coins} Münzen</Text>
      </View>
      {got ? <Ionicons name="checkmark-circle" size={26} color={C.mint} /> : null}
    </View>
  );
}

// ---------- Glückwunsch-Fenster (ein oder mehrere neue Abzeichen auf einmal) ----------
export function AchPopup({ list, onClose }: { list: Ach[] | null; onClose: () => void }) {
  if (!list || !list.length) return null;
  const one = list.length === 1, a = list[0];
  const coins = list.reduce((t, x) => t + x.coins, 0);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={A.center}>
        <PopIn style={A.pop}>
          <View style={[A.big, { backgroundColor: one ? a.color : C.accent }]}>
            <Ionicons name={(one ? a.icon : 'ribbon') as any} size={52} color={one ? '#fff' : C.onAccent} />
          </View>
          <Text style={A.up}>{one ? 'NEUES ABZEICHEN' : list.length + ' NEUE ABZEICHEN'}</Text>
          {one ? (
            <>
              <Text style={A.upH}>{a.n}</Text>
              <Text style={A.upD}>{a.d}</Text>
            </>
          ) : (
            <View style={{ alignSelf: 'stretch', marginTop: 12 }}>
              {list.slice(0, 5).map((x) => (
                <View key={x.id} style={A.gift}>
                  <View style={[A.mini, { backgroundColor: x.color }]}><Ionicons name={x.icon as any} size={16} color="#fff" /></View>
                  <Text style={A.giftT}>{x.n}</Text>
                </View>
              ))}
              {list.length > 5 ? <Text style={A.upD}>und {list.length - 5} weitere</Text> : null}
            </View>
          )}
          {coins > 0 ? (
            <View style={A.coin}><Ionicons name="cash" size={18} color={C.green} /><Text style={A.coinT}>+{coins} Münzen</Text></View>
          ) : null}
          <Tap onPress={onClose} style={A.btn}><Text style={A.btnT}>Super!</Text></Tap>
        </PopIn>
      </View>
    </Modal>
  );
}

const mkA = () => StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  bk: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: '900', letterSpacing: -1, color: C.ink },
  sub: { fontSize: 14, color: C.mute, fontWeight: '500', marginTop: 2 },
  sum: { backgroundColor: C.deep, borderRadius: 26, padding: 18, marginTop: 4 },
  sumL: { color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  sumN: { color: '#fff', fontSize: 40, fontWeight: '900', letterSpacing: -1.5, marginVertical: 2 },
  sec: { color: C.ink, fontSize: 20, fontWeight: '900', letterSpacing: -0.4, marginTop: 22, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
  ic: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  rt: { color: C.ink, fontSize: 16, fontWeight: '800' },
  rs: { color: C.mute, fontSize: 13.5, fontWeight: '600', marginTop: 1 },
  rp: { color: C.mute, fontSize: 12, fontWeight: '800', letterSpacing: 0.4 },
  rw: { color: C.green, fontSize: 13, fontWeight: '800', marginTop: 4 },
  note: { textAlign: 'center', color: C.mute, fontSize: 12.5, marginTop: 18 },
  // Glückwunsch-Fenster (gleicher Aufbau wie das Level-Up-Fenster)
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)', padding: 24 },
  pop: { width: '100%', backgroundColor: C.card, borderRadius: 32, padding: 24, alignItems: 'center' },
  big: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center', marginTop: -70, borderWidth: 6, borderColor: C.card },
  up: { color: C.green, fontSize: 14, fontWeight: '900', letterSpacing: 2, marginTop: 14 },
  upH: { color: C.ink, fontSize: 28, fontWeight: '900', letterSpacing: -0.8, textAlign: 'center', marginTop: 4 },
  upD: { color: C.mute, fontSize: 15, fontWeight: '600', textAlign: 'center', marginTop: 6 },
  gift: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.tint, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12, marginTop: 8 },
  mini: { width: 28, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  giftT: { color: C.ink, fontWeight: '800', fontSize: 15 },
  coin: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.tint, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14, marginTop: 14 },
  coinT: { color: C.ink, fontWeight: '800', fontSize: 15 },
  btn: { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 20, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2, alignSelf: 'stretch' },
  btnT: { color: C.onAccent, fontSize: 16, fontWeight: '700' },
});
let A: any;
onStyles(() => { A = mkA(); });
