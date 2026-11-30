'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Choice, QC, Text } from './Extras';
import { QuestionBody, Q_LABEL, qType } from './Questions';
import { SpringPressable as Tap } from './Spring';
import { C, feedback, onStyles } from '../lib/feedback';
import { BOSS_HEARTS, BOSS_HP, POOL, buildPool, damage, multiplier, rightAnswer, timeFor } from '../lib/boss';
import type { MC, Question } from './Lessons';

// Der Boss-Fight: Start-Seite, Kampf, Sieg oder Niederlage.
// Der Kampfstand liegt in einer Ref (F), damit Timer und Animationen immer den aktuellen Stand sehen.
type Fight = {
  phase: 'intro' | 'fight' | 'win' | 'lose';
  deck: Question[]; n: number; asked: number; // Fragenstapel, Nummer im Stapel, wie viele Fragen schon dran waren
  hp: number; hearts: number; combo: number; best: number; hits: number;
  res: null | 'hit' | 'miss'; pick: number | null; note: string;
  dmg: number; mult: number; xp: number; coins: number; rec: boolean; done: boolean; paid: boolean | null;
};
const fresh = (): Fight => ({ phase: 'intro', deck: [], n: 0, asked: 0, hp: BOSS_HP, hearts: BOSS_HEARTS, combo: 0, best: 0, hits: 0, res: null, pick: null, note: '', dmg: 0, mult: 1, xp: 0, coins: 0, rec: false, done: false, paid: null });

// Wackeln: der Wert springt nacheinander zu den Zahlen in xs
const wobble = (v: any, xs: number[], ms: number) =>
  Animated.sequence(xs.map((x) => Animated.timing(v, { toValue: x, duration: ms, useNativeDriver: true }))).start();

const RULES: [string, string][] = [
  ['flash', 'Jede richtige Antwort trifft den Boss.'],
  ['flame', 'Mehrere richtige hintereinander geben mehr Schaden. Das ist die Combo.'],
  ['heart', 'Jede falsche Antwort kostet ein Herz aus deinem Vorrat. In diesem Kampf sind es höchstens ' + BOSS_HEARTS + '.'],
  ['time', 'Für jede Frage hast du 20 Sekunden. Lückentext bekommt etwas länger.'],
];

// show = Fenster offen, getQs() = alle Quizfragen der freigeschalteten Lektionen
export default function BossFight({ show, bossId, lives, onClose, getQs, P, onResult, onLife }: any) {
  const F = useRef<Fight>(fresh());
  const props = useRef({ P, onResult, getQs, bossId, onLife, lives });
  props.current = { P, onResult, getQs, bossId, onLife, lives };
  const [, bump] = useState(0);
  const render = () => bump((v) => v + 1);
  const timers = useRef<any[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  const shake = useRef(new Animated.Value(0)).current; // ganzer Bildschirm wackelt
  const flash = useRef(new Animated.Value(0)).current; // roter Blitz bei Fehlern
  const bossX = useRef(new Animated.Value(0)).current; // Boss wackelt bei Treffern
  const bossFlash = useRef(new Animated.Value(0)).current; // Boss blitzt weiß
  const pop = useRef(new Animated.Value(0)).current; // Schadenszahl fliegt hoch
  const pulse = useRef(new Animated.Value(1)).current; // Combo-Anzeige pocht
  const hpAnim = useRef(new Animated.Value(BOSS_HP)).current; // Lebensbalken des Bosses
  const timer = useRef(new Animated.Value(1)).current; // Zeitbalken der Frage

  // Beim Öffnen immer frisch beginnen, beim Schließen alles anhalten
  useEffect(() => {
    if (show) { const f = fresh(); f.hearts = Math.max(1, Math.min(BOSS_HEARTS, props.current.lives || BOSS_HEARTS)); F.current = f; hpAnim.setValue(BOSS_HP); render(); }
    return () => { timer.stopAnimation(); timers.current.forEach(clearTimeout); timers.current = []; };
  }, [show]);

  // ---------- Effekte ----------
  const hitFx = () => {
    wobble(bossX, [14, -14, 10, -10, 5, 0], 45);
    bossFlash.setValue(1);
    Animated.timing(bossFlash, { toValue: 0, duration: 380, useNativeDriver: true }).start();
    pop.setValue(0);
    Animated.timing(pop, { toValue: 1, duration: 950, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    Animated.timing(hpAnim, { toValue: F.current.hp, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    Animated.sequence([
      Animated.timing(pulse, { toValue: 1.3, duration: 110, useNativeDriver: true }),
      Animated.spring(pulse, { toValue: 1, useNativeDriver: true }),
    ]).start();
  };
  const missFx = () => {
    wobble(shake, [18, -18, 14, -14, 8, -8, 0], 50);
    flash.setValue(1);
    Animated.timing(flash, { toValue: 0, duration: 650, useNativeDriver: true }).start();
  };

  // ---------- Ablauf ----------
  const startTimer = () => {
    const f = F.current;
    timer.setValue(1);
    Animated.timing(timer, { toValue: 0, duration: timeFor(f.deck[f.n]), easing: Easing.linear, useNativeDriver: false }).start(({ finished }: any) => {
      if (finished) resolve(false, 'Zeit abgelaufen. ');
    });
  };

  // Antwort auswerten: richtig = Schaden für den Boss, falsch = ein Herz weniger
  const resolve = (ok: boolean, prefix = '') => {
    const f = F.current;
    if (f.phase !== 'fight' || f.res) return;
    timer.stopAnimation();
    if (ok) {
      f.combo += 1; f.best = Math.max(f.best, f.combo); f.hits += 1;
      f.mult = multiplier(f.combo); f.dmg = damage(f.combo);
      f.hp = Math.max(0, f.hp - f.dmg);
      f.res = 'hit';
      if (f.mult === 3) feedback.levelUp(); else feedback.ok();
      hitFx();
    } else {
      f.combo = 0; f.hearts -= 1; f.res = 'miss';
      f.note = prefix + 'Richtig war: ' + rightAnswer(f.deck[f.n]);
      feedback.bad();
      missFx();
      Promise.resolve(props.current.onLife?.()).then((res: any) => {
        if (res?.profile?.hearts === 0) F.current.hearts = 0;
      });
    }
    render();
    later(next, ok ? 1100 : 2200);
  };

  const next = () => {
    const f = F.current;
    if (f.phase !== 'fight') return;
    if (f.hp <= 0) return end(true);
    if (f.hearts <= 0) return end(false);
    f.n += 1; f.asked += 1; f.res = null; f.pick = null; f.note = '';
    if (f.n >= f.deck.length) { f.deck = buildPool(props.current.getQs(), POOL); f.n = 0; } // Stapel leer: neu mischen
    render();
    startTimer();
  };

  const end = (win: boolean) => {
    const f = F.current;
    if (f.done) return;
    f.done = true; f.phase = win ? 'win' : 'lose';
    const cur = props.current;
    f.rec = f.best > (cur.P.bossBest || 0);
    if (win) feedback.levelUp(); else feedback.bad();
    render();
    // Der Server prüft das Ergebnis und bucht die Belohnung (mit Pause zwischen zwei Kämpfen)
    Promise.resolve(cur.onResult({ won: win, hearts: Math.max(0, f.hearts), hits: f.hits, best: f.best, bossId: cur.bossId })).then((res: any) => {
      if (F.current !== f) return;
      f.xp = res ? res.events.xp : 0; f.coins = res ? res.events.coins : 0;
      f.paid = !!res;
      render();
    });
  };

  const start = () => {
    const f = fresh();
    f.phase = 'fight'; f.asked = 1;
    f.deck = buildPool(props.current.getQs(), POOL);
    F.current = f;
    hpAnim.setValue(BOSS_HP);
    render();
    startTimer();
  };

  // ---------- Anzeige ----------
  const f = F.current;
  const q = f.deck[f.n];
  const kind = q ? qType(q) : 'mc';
  const record = P.bossBest || 0;
  const back = <Tap onPress={onClose} style={B.back}><Ionicons name="chevron-back" size={28} color={C.ink} /></Tap>;

  let body: any;
  if (f.phase === 'intro') {
    body = (
      <ScrollView contentContainerStyle={B.pad} showsVerticalScrollIndicator={false}>
        <View style={B.topRow}>{back}</View>
        <View style={B.center}>
          <View style={B.bigIc}><Ionicons name="skull" size={56} color="#fff" /></View>
          <Text style={B.h1}>Boss-Fight</Text>
          <Text style={B.p}>Besiege den Börsen-Crash! Die Fragen kommen aus deinen Lektionen und aus dem Glossar, bei jedem Kampf neu gemischt.</Text>
        </View>
        {RULES.map(([ic, t]) => (
          <View key={ic} style={B.rule}>
            <View style={B.ruleIc}><Ionicons name={ic as any} size={22} color={C.green} /></View>
            <Text style={B.ruleT}>{t}</Text>
          </View>
        ))}
        {record > 0 ? <Text style={B.rec}>Deine beste Combo: {record} in Folge</Text> : null}
        <Tap onPress={start} style={B.btn}><Text style={B.btnT}>Kampf starten</Text></Tap>
      </ScrollView>
    );
  } else if (f.phase === 'fight' && q) {
    const say = f.hp > 60 ? 'Der Boss ist noch stark.' : f.hp > 30 ? 'Der Boss wackelt!' : 'Gleich geschafft!';
    body = (
      <ScrollView contentContainerStyle={B.pad} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={B.topRow}>
          {back}
          <View style={{ flex: 1 }} />
          <View style={B.hearts}>
            {Array.from({ length: BOSS_HEARTS }).map((_, i) => (
              <Ionicons key={i} name={(i < f.hearts ? 'heart' : 'heart-outline') as any} size={28} color={i < f.hearts ? '#FF8A7A' : C.mute} />
            ))}
          </View>
        </View>

        <Animated.View style={[B.boss, { transform: [{ translateX: bossX }] }]}>
          <View style={B.bossRow}>
            <View style={B.bossIc}><Ionicons name="skull" size={30} color="#fff" /></View>
            <View style={{ flex: 1 }}>
              <Text style={B.bossL}>BOSS</Text>
              <Text style={B.bossN}>Der Börsen-Crash</Text>
            </View>
            <Text style={B.hpN}>{f.hp} / {BOSS_HP}</Text>
          </View>
          <View style={B.hpTrack}>
            <Animated.View style={[B.hpFill, { width: hpAnim.interpolate({ inputRange: [0, BOSS_HP], outputRange: ['0%', '100%'] }) }]} />
          </View>
          <Text style={B.hpSay}>{say}</Text>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, B.bossFlash, { opacity: bossFlash }]} />
          <Animated.View
            pointerEvents="none"
            style={[B.dmg, {
              opacity: pop.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [0, -34] }) },
                { scale: pop.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.6, 1.35, 1] }) },
              ],
            }]}>
            <Text style={B.dmgT}>-{f.dmg}</Text>
          </Animated.View>
        </Animated.View>

        {f.combo >= 2 ? (
          <Animated.View style={[B.combo, { transform: [{ scale: pulse }] }]}>
            <Ionicons name="flame" size={18} color="#10201A" />
            <Text style={B.comboT}>{f.combo} in Folge: x{f.mult} Schaden</Text>
          </Animated.View>
        ) : null}

        <View style={B.timerTrack}>
          <Animated.View
            style={{
              height: '100%', borderRadius: 9,
              width: timer.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
              backgroundColor: timer.interpolate({ inputRange: [0, 0.3, 1], outputRange: ['#EF5A45', '#E8A100', '#1F9D6B'] }),
            }}
          />
        </View>

        <View style={B.qCard}>
          <Text style={B.qL}>FRAGE {f.asked}{kind !== 'mc' ? ' · ' + Q_LABEL[kind] : ''}</Text>
          <Text style={B.qT}>{q.q}</Text>
        </View>

        {kind === 'mc' ? (
          <View>
            {(q as MC).o.map((o, i) => (
              <Choice
                key={f.asked + o} letter={'ABCD'[i]} text={o} color={QC[i][0]} edge={QC[i][1]} disabled={!!f.res}
                state={f.res ? (i === (q as MC).a ? 'ok' : f.pick === i ? 'bad' : 'dim') : ''}
                onPress={() => { f.pick = i; resolve(i === (q as MC).a); }}
              />
            ))}
          </View>
        ) : (
          <View pointerEvents={f.res ? 'none' : 'auto'}>
            <QuestionBody key={f.asked} q={q} onWrong={() => resolve(false)} onSolved={() => resolve(true)} />
          </View>
        )}

        {f.res === 'hit' ? <Text style={B.fbOk}>Treffer! {f.dmg} Schaden</Text> : null}
        {f.res === 'miss' ? <Text style={B.fbBad}>{f.note}</Text> : null}
      </ScrollView>
    );
  } else {
    const win = f.phase === 'win';
    body = (
      <ScrollView contentContainerStyle={B.pad} showsVerticalScrollIndicator={false}>
        <View style={B.center}>
          <View style={[B.bigIc, { backgroundColor: win ? C.green : '#EF5A45' }]}>
            <Ionicons name={(win ? 'trophy' : 'sad') as any} size={56} color="#fff" />
          </View>
          <Text style={B.h1}>{win ? 'Boss besiegt!' : 'Der Boss hat gewonnen'}</Text>
          <Text style={B.p}>{win ? 'Stark gekämpft! Du hast den Börsen-Crash gestoppt.' : 'Nicht schlimm. Lies nach einem Fehler die richtige Antwort, dann klappt es beim nächsten Mal.'}</Text>
          <View style={B.stats}>
            {[[String(f.hits), 'TREFFER'], [String(f.best), 'BESTE COMBO'], [String(f.hearts), 'HERZEN']].map(([n, l]) => (
              <View key={l} style={B.stat}><Text style={B.statN}>{n}</Text><Text style={B.statL}>{l}</Text></View>
            ))}
          </View>
          {f.rec ? <Text style={B.rec}>Neuer Rekord: {f.best} in Folge</Text> : null}
          {f.paid === null ? (
            <Text style={B.p}>Belohnung wird gespeichert …</Text>
          ) : f.paid && (f.xp || f.coins) ? (
            <View style={B.gain}>
              <Ionicons name="cash" size={18} color={C.green} />
              <Text style={B.gainT}>{f.xp ? '+' + f.xp + ' XP und ' : ''}+{f.coins} Münzen</Text>
            </View>
          ) : f.paid ? (
            <Text style={B.p}>Belohnungen gibt es nach einer kurzen Pause wieder (höchstens 10 pro Tag). Üben lohnt sich trotzdem.</Text>
          ) : null}
          <Tap onPress={start} style={B.btn}><Text style={B.btnT}>Nochmal kämpfen</Text></Tap>
          <Tap onPress={onClose} style={[B.btn, B.btnAlt]}><Text style={[B.btnT, { color: C.green }]}>Fertig</Text></Tap>
        </View>
      </ScrollView>
    );
  }

  return (
    <Modal visible={show} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={B.page}>
        <Animated.View style={{ flex: 1, transform: [{ translateX: shake }] }}>{body}</Animated.View>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(239,90,69,0.35)', opacity: flash }]} />
      </SafeAreaView>
    </Modal>
  );
}

const mkB = () => StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  pad: { padding: 20, paddingBottom: 40 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  back: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', shadowColor: '#10201A', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  hearts: { flexDirection: 'row', gap: 4 },
  // Boss
  boss: { backgroundColor: '#1B0F12', borderRadius: 26, borderWidth: 2, borderColor: '#4A1D22', padding: 16, overflow: 'hidden' },
  bossRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bossIc: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#EF5A45', alignItems: 'center', justifyContent: 'center' },
  bossL: { color: '#EF5A45', fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
  bossN: { color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
  hpN: { color: '#fff', fontSize: 15, fontWeight: '800' },
  hpTrack: { height: 16, borderRadius: 9, backgroundColor: '#3A1A1A', overflow: 'hidden', marginTop: 14 },
  hpFill: { height: '100%', borderRadius: 9, backgroundColor: '#EF5A45' },
  hpSay: { color: '#E9C3BE', fontSize: 13, fontWeight: '700', marginTop: 8 },
  bossFlash: { backgroundColor: '#fff', borderRadius: 24 },
  dmg: { position: 'absolute', right: 18, top: 10 },
  dmgT: { color: '#FFC94A', fontSize: 34, fontWeight: '900', letterSpacing: -1 },
  combo: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFC94A', borderRadius: 99, paddingVertical: 7, paddingHorizontal: 14, marginTop: 12 },
  comboT: { color: '#10201A', fontSize: 14, fontWeight: '900' },
  timerTrack: { height: 10, borderRadius: 9, backgroundColor: C.line, overflow: 'hidden', marginTop: 14 },
  qCard: { backgroundColor: C.deep, borderRadius: 22, padding: 20, marginTop: 14, shadowColor: '#06281C', shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3 },
  qL: { color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.3 },
  qT: { color: '#fff', fontSize: 22, fontWeight: '900', lineHeight: 28, letterSpacing: -0.3, marginTop: 6 },
  fbOk: { color: C.mint, fontSize: 17, fontWeight: '800', marginTop: 16, textAlign: 'center' },
  fbBad: { color: C.coral, fontSize: 16, fontWeight: '800', lineHeight: 22, marginTop: 16, textAlign: 'center' },
  // Start-Seite und Ergebnis
  center: { alignItems: 'center' },
  bigIc: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#EF5A45', alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  h1: { fontSize: 32, fontWeight: '900', letterSpacing: -1, color: C.ink, textAlign: 'center', marginTop: 16 },
  p: { fontSize: 16.5, lineHeight: 24, color: C.mute, textAlign: 'center', marginTop: 8, marginBottom: 6 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10, alignSelf: 'stretch' },
  ruleIc: { width: 40, height: 40, borderRadius: 13, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  ruleT: { flex: 1, color: C.ink, fontSize: 15.5, fontWeight: '700', lineHeight: 21 },
  rec: { color: C.green, fontSize: 15, fontWeight: '800', marginTop: 14, textAlign: 'center' },
  btn: { alignSelf: 'stretch', backgroundColor: C.accent, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 16, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  btnAlt: { backgroundColor: C.tile2, borderBottomColor: C.tile3 },
  btnT: { color: C.onAccent, fontSize: 16, fontWeight: '700' },
  stats: { flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 18 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingVertical: 12, alignItems: 'center' },
  statN: { color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.8 },
  statL: { color: C.mute, fontSize: 11.5, fontWeight: '800', letterSpacing: 0.6 },
  gain: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.okBg, borderRadius: 99, paddingVertical: 9, paddingHorizontal: 16, marginTop: 14 },
  gainT: { color: C.ink, fontWeight: '800', fontSize: 15 },
});
let B: any;
onStyles(() => { B = mkB(); });
