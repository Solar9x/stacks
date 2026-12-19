'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { Modal, StyleSheet, View } from 'react-native';
import { GlassTile, Icon, toneInk, type Tone } from './Icon';
import { Text, XPBar } from './Extras';
import { PopIn, SpringPressable as Tap } from './Spring';
import { C, onStyles } from '../lib/feedback';
import { ACH_CATS, achShown, progress } from '../lib/achievements';
import type { Ach, AchCtx } from '../lib/achievements';

const toneOfCat = (id: string): Tone => ACH_CATS.find((c) => c.id === id)?.tone || 'gold';

// ---------- Die Erfolge-Seite (steht in MainApp wie eine Lektion im Scroll-Bereich) ----------
export function AchievementsScreen({ onBack, ctx, unlocked }: { onBack: () => void; ctx: AchCtx; unlocked: string[] }) {
  const list = achShown(unlocked);
  const have = list.filter((a) => unlocked.includes(a.id)).length;
  return (
    <View>
      <View style={A.top}>
        <Tap onPress={onBack} style={A.bk}><Icon name="chevron-back" size={22} color={C.ink} /></Tap>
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
  const [cur, max] = progress(a, ctx), tone = toneOfCat(a.cat);
  return (
    <View style={A.row}>
      <GlassTile icon={a.icon} tone={tone} lock={!got} size={50} />
      <View style={{ flex: 1 }}>
        <Text style={A.rt}>{a.n}</Text>
        <Text style={A.rs}>{a.d}</Text>
        {!got && max > 1 ? <View style={{ marginTop: 6 }}><XPBar value={cur} max={max} /></View> : null}
        <View style={A.foot}>
          <Text style={[A.rw, got && { color: C.mute }]}>{got ? 'Erhalten: +' : '+'}{a.coins} Münzen</Text>
          {!got && max > 1 ? <Text style={A.rp}>{cur} von {max}</Text> : null}
        </View>
      </View>
      {got ? <Icon name="checkmark-circle" size={22} color={toneInk(tone)} /> : null}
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
          <GlassTile icon={one ? a.icon : 'ribbon'} tone={one ? toneOfCat(a.cat) : 'gold'} size={104} />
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
                  <GlassTile icon={x.icon} tone={toneOfCat(x.cat)} size={34} />
                  <Text style={A.giftT}>{x.n}</Text>
                </View>
              ))}
              {list.length > 5 ? <Text style={A.upD}>und {list.length - 5} weitere</Text> : null}
            </View>
          )}
          {coins > 0 ? (
            <View style={A.coin}><Icon name="coins" size={18} color={C.sun} /><Text style={A.coinT}>+{coins} Münzen</Text></View>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
  rt: { color: C.ink, fontSize: 16, fontWeight: '800' },
  rs: { color: C.mute, fontSize: 13.5, fontWeight: '600', marginTop: 1 },
  foot: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 4 },
  rp: { color: C.mute, fontSize: 13, fontWeight: '800' },
  rw: { color: C.ink, fontSize: 13, fontWeight: '800' },
  note: { textAlign: 'center', color: C.mute, fontSize: 12.5, marginTop: 18 },
  // Glückwunsch-Fenster (gleicher Aufbau wie das Level-Up-Fenster)
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)', padding: 24 },
  pop: { width: '100%', maxWidth: 420, backgroundColor: C.card, borderRadius: 32, borderWidth: 1, borderColor: C.line, padding: 24, paddingTop: 30, alignItems: 'center' },
  up: { color: C.green, fontSize: 14, fontWeight: '900', letterSpacing: 2, marginTop: 18 },
  upH: { color: C.ink, fontSize: 28, fontWeight: '900', letterSpacing: -0.8, textAlign: 'center', marginTop: 4 },
  upD: { color: C.mute, fontSize: 15, fontWeight: '600', textAlign: 'center', marginTop: 6 },
  gift: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.tile, borderRadius: 16, paddingVertical: 9, paddingHorizontal: 12, marginTop: 8 },
  giftT: { color: C.ink, fontWeight: '800', fontSize: 15 },
  coin: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: C.tile, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14, marginTop: 14 },
  coinT: { color: C.ink, fontWeight: '800', fontSize: 15 },
  btn: { backgroundColor: C.accent, borderRadius: 18, paddingVertical: 15, alignItems: 'center', marginTop: 20, alignSelf: 'stretch' },
  btnT: { color: C.onAccent, fontSize: 16.5, fontWeight: '900' },
});
let A: any;
onStyles(() => { A = mkA(); });
