'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Emblem, GlassTile, Halo, Icon, matOf, toneInk, type Tone } from './Icon';
import { Text, XPBar } from './Extras';
import { FadeUp, PopIn, SpringPressable } from './Spring';
import { C, onStyles, prefs } from '../lib/feedback';
import { nf } from '../lib/levels';
import { alpha, legible, mix } from '../lib/themes';
import { today } from '../lib/store';

// Ränge: Du sammelst Punkte und steigst von Holz bis Meister auf. Bewusst ohne Rangliste mit anderen:
// keine Daten werden geteilt, keine erfundenen Mitspieler. Du vergleichst dich nur mit dir selbst.

export const RANKS = [
  { n: 'Holz', c: '#A97B4C', ic: 'leaf', at: 0, s: 'Jeder fängt mal an.' },
  { n: 'Bronze', c: '#CD7F32', ic: 'medal', at: 100, s: 'Die ersten Schritte sitzen.' },
  { n: 'Silber', c: '#A7B2BE', ic: 'ribbon', at: 250, s: 'Du bleibst dran.' },
  { n: 'Gold', c: '#F2B01E', ic: 'trophy', at: 500, s: 'Richtig stark unterwegs.' },
  { n: 'Platin', c: '#4CC3D1', ic: 'star', at: 900, s: 'Du kennst dich aus.' },
  { n: 'Diamant', c: '#4FA3F7', ic: 'diamond', at: 1500, s: 'Fast schon ein Profi.' },
  { n: 'Meister', c: '#EF5A45', ic: 'crown', at: 2500, s: 'Ganz oben angekommen.' },
];
// Punkte = XP + 10 pro Quiz + 10 pro Item + 5 pro Streak-Tag
export const rankOf = (P: any) => {
  const parts = { xp: P.xp || 0, quiz: (P.quizzes || 0) * 10, items: (P.owned || []).length * 10, streak: (P.streak || 0) * 5 };
  const pts = parts.xp + parts.quiz + parts.items + parts.streak;
  let i = 0;
  RANKS.forEach((r, k) => { if (pts >= r.at) i = k; });
  return { pts, i, parts };
};

// Rang-Medaille: rundes Emblem in der Farbe des Rangs, je höher der Rang, desto mehr Licht.
// Gesperrt: grau mit kleinem Schloss. Das Symbol zeigt schon, worauf man hinarbeitet.
function RankMedal({ i, size, locked, shine }: { i: number; size: number; locked?: boolean; shine?: number }) {
  const d = 0.3 + (i / (RANKS.length - 1)) * 0.6;
  return <Emblem round icon={RANKS[i].ic} size={size} m={matOf(RANKS[i].c)} d={d} fw={size < 40 ? 8 : 5.5} off={locked} shine={shine} glints={size > 60 ? [[80, 17, 6 + d * 3]] : undefined} />;
}
function Bg({ id, a, b }: { id: string; a: string; b: string }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="0.5" y2="1"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></LinearGradient></Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
// Zahl, die hochzählt
function Count({ to, style }: { to: number; style: any }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t0 = Date.now(), dur = 900;
    const id = setInterval(() => { const p = Math.min(1, (Date.now() - t0) / dur); setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p >= 1) clearInterval(id); }, 33);
    return () => clearInterval(id);
  }, [to]);
  return <Text style={style}>{nf(n)}</Text>;
}
// Balken, der weich auf seine Länge wächst
function Grow({ p, color, h = 14, track }: { p: number; color: string; h?: number; track?: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: Math.max(0, Math.min(1, p)), duration: 900, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [p]);
  return (
    <View style={[R.track, { height: h, borderRadius: h / 2 }, track ? { backgroundColor: track } : null]}>
      <Animated.View style={{ height: '100%', borderRadius: h / 2, backgroundColor: color, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
}

// Dein Rang als kleine Pille oben auf der Übersicht: Medaille und Name, der Rand in der Farbe des Rangs.
// Antippen öffnet „Ränge und Woche“. big = so hoch wie Serie und Münzen daneben (breite Ansicht).
export function RankPill({ P, onPress, big }: { P: any; onPress: () => void; big?: boolean }) {
  const { i, pts } = rankOf(P), r = RANKS[i];
  return (
    <SpringPressable onPress={onPress} style={[R.pill, big && R.pillBig, { borderColor: alpha(r.c, prefs.dark ? 0.5 : 0.65) }]} accessibilityLabel={'Dein Rang: ' + r.n + ', ' + pts + ' Punkte. Ränge und Woche öffnen'}>
      <RankMedal i={i} size={big ? 26 : 24} />
      <Text style={R.pillT} numberOfLines={1}>{r.n}</Text>
      <Icon name="chevron-forward" size={14} color={C.mute} />
    </SpringPressable>
  );
}

const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export function Ranks({ P }: { P: any }) {
  const { pts, i, parts } = rankOf(P), r = RANKS[i], nx = RANKS[i + 1];
  // Kurz nach dem Öffnen läuft einmal ein Lichtschimmer über die Medaille, beim Antippen noch einmal
  const [shine, setShine] = useState(0);
  const glow = () => setShine((n) => n + 1);
  useEffect(() => { const t = setTimeout(glow, 520); return () => clearTimeout(t); }, []);

  // Diese Woche: Tage deiner Serie (Montag bis Sonntag)
  const now = today(), wd = (new Date().getDay() + 6) % 7; // 0 = Montag
  const inStreak = (d: number) => P.streak > 0 && d <= (P.lastDay || 0) && d > (P.lastDay || 0) - P.streak;
  const week = WD.map((n, k) => { const d = now - wd + k; return { n, d, on: inStreak(d), isToday: d === now, future: d > now }; });
  const weekGoal = (P.dailyGoal || 30) * 5;
  const weekDone = P.weekXp >= weekGoal;

  const sources: [string, Tone, string, number, string][] = [
    ['flash', 'accent', 'XP aus Lektionen', parts.xp, 'Jede Lektion bringt XP'],
    ['help-circle', 'ice', 'Quizze', parts.quiz, (P.quizzes || 0) + ' × 10 Punkte'],
    ['flame', 'ember', 'Streak-Tage', parts.streak, (P.streak || 0) + ' × 5 Punkte'],
    ['bag-handle', 'violet', 'Shop-Items', parts.items, (P.owned || []).length + ' × 10 Punkte'],
  ];

  return (
    <View>
      {/* Dein Rang: Medaille auf ruhigem Grund in der Farbe des Rangs, Punkte zählen hoch */}
      <View style={R.hero}>
        <Bg id={'rk' + i} a={mix(r.c, '#0B0F13', 0.6)} b={mix(r.c, '#0B0F13', 0.88)} />
        <View style={R.heroIn}>
          <View style={R.medalBox}>
            <Halo color={r.c} size={190} />
            <PopIn><SpringPressable onPress={glow} accessibilityLabel={'Deine Medaille: ' + r.n}><RankMedal i={i} size={118} shine={shine} /></SpringPressable></PopIn>
          </View>
          <Text style={R.kick}>Dein Rang</Text>
          <Text style={R.rank}>{r.n}</Text>
          <Text style={R.motto}>{r.s}</Text>
          <View style={R.ptsRow}><Count to={pts} style={R.pts} /><Text style={R.ptsL}> Punkte</Text></View>
          {nx ? (
            <View style={{ alignSelf: 'stretch', marginTop: 12 }}>
              <View style={R.nextRow}>
                <Text style={R.nextT}>Noch {nf(nx.at - pts)} Punkte bis {nx.n}</Text>
                <RankMedal i={i + 1} size={30} />
              </View>
              <Grow p={(pts - r.at) / (nx.at - r.at)} color={mix(r.c, '#FFFFFF', 0.35)} h={12} />
            </View>
          ) : <View style={R.maxTag}><Icon name="checkmark-circle" size={16} color={C.onLime} /><Text style={R.maxT}>Höchster Rang erreicht!</Text></View>}
        </View>
      </View>

      {/* Woher deine Punkte kommen */}
      <Text style={R.sec}>So sammelst du Punkte</Text>
      <View style={R.grid}>
        {sources.map(([ic, tone, t, v, sub], k) => (
          <FadeUp key={t} i={k + 2} style={R.tile}>
            <GlassTile icon={ic} tone={tone} size={38} />
            <Text style={R.tileN}>+{nf(v)}</Text>
            <Text style={R.tileT}>{t}</Text>
            <Text style={R.tileS}>{sub}</Text>
          </FadeUp>
        ))}
      </View>
      {nx ? <View style={R.tip}><Icon name="bulb" size={18} color={C.green} /><Text style={R.tipT}>Schnellster Weg zu {nx.n}: eine neue Lektion. Sie bringt meist 40 bis 80 Punkte.</Text></View> : null}

      {/* Dein Weg durch die Ränge */}
      <Text style={R.sec}>Dein Weg</Text>
      <View>
        <View style={R.road} />
        <View style={[R.roadFill, { height: (i / (RANKS.length - 1)) * 100 + '%' as any }]} />
        {RANKS.map((q, k) => {
          const done = k < i, here = k === i, next = k === i + 1, locked = k > i;
          return (
            <FadeUp key={q.n} i={k + 3}>
              <View style={[R.step, here && { borderColor: q.c }]}>
                <RankMedal i={k} size={46} locked={locked} />
                <View style={{ flex: 1 }}>
                  <Text style={[R.stepT, locked && { color: next ? C.ink : C.mute }]}>{q.n}</Text>
                  <Text style={R.stepS}>{here ? 'Du bist hier' : done ? 'Geschafft' : 'ab ' + nf(q.at) + ' Punkten'}</Text>
                  {next ? <View style={{ marginTop: 7 }}><Grow p={(pts - RANKS[i].at) / (q.at - RANKS[i].at)} color={q.c} h={7} track={C.line} /></View> : null}
                </View>
                {here ? <View style={[R.needTag, { backgroundColor: alpha(q.c, 0.18) }]}><Text style={[R.need, { color: legible(q.c, C.card, 4.5) }]}>Jetzt</Text></View>
                  : done ? <Icon name="checkmark-circle" size={22} color={C.green} />
                  : <View style={R.needTag}><Text style={[R.need, next && { color: C.ink }]}>{nf(q.at - pts)} fehlen</Text></View>}
              </View>
            </FadeUp>
          );
        })}
      </View>

      {/* Deine Woche */}
      <Text style={R.sec}>Deine Woche</Text>
      <View style={R.card}>
        <View style={R.days}>
          {week.map((d, k) => (
            <FadeUp key={d.n} i={k} style={{ alignItems: 'center', flex: 1 }}>
              {d.on ? <GlassTile icon="flame" tone="ember" size={38} />
                : <View style={[R.day, d.isToday && R.dayToday, d.future && { opacity: 0.5 }]}>{d.future ? null : <Icon name="flame-outline" size={18} color={C.mute} />}</View>}
              <Text style={[R.dayT, d.isToday && { color: C.ink }]}>{d.n}</Text>
            </FadeUp>
          ))}
        </View>
        <View style={R.weekRow}>
          <Text style={R.weekT}>Wochen-XP</Text>
          <Text style={R.weekN}>{Math.min(P.weekXp, weekGoal)} / {weekGoal}</Text>
        </View>
        <XPBar value={P.weekXp} max={weekGoal} />
        <Text style={R.weekS}>{weekDone ? 'Wochenziel geschafft! Stark.' : 'Wochenziel: an 5 Tagen dein Tagesziel schaffen. Montags geht es von vorne los.'}</Text>
      </View>

      <View style={R.streak}>
        <GlassTile icon="flame" tone="ember" size={50} />
        <View style={{ flex: 1 }}>
          <Text style={R.streakN}>{P.streak} {P.streak === 1 ? 'Tag' : 'Tage'} in Folge</Text>
          <Text style={R.streakS}>{P.streak ? 'Lerne heute etwas, damit die Flamme weiterbrennt.' : 'Starte heute eine neue Serie!'}</Text>
        </View>
        <View style={R.freeze} accessible accessibilityLabel={P.freezes + ' Streak-Freeze'}><Icon name="snow" size={16} color={toneInk('ice')} /><Text style={R.freezeT}>{P.freezes}</Text></View>
      </View>
      <Text style={R.foot}>Hier vergleichst du dich nur mit dir selbst. Es gibt keine öffentliche Rangliste.</Text>
    </View>
  );
}

const mkR = () => StyleSheet.create({
  hero: { borderRadius: 30, overflow: 'hidden' },
  heroIn: { alignItems: 'center', padding: 20, paddingTop: 12 },
  medalBox: { width: 190, height: 190, marginVertical: -14, alignItems: 'center', justifyContent: 'center' },
  kick: { color: 'rgba(255,255,255,0.75)', fontSize: 14, fontWeight: '800' },
  rank: { color: '#fff', fontSize: 38, fontWeight: '900', letterSpacing: -1.2, lineHeight: 42 },
  motto: { color: 'rgba(255,255,255,0.85)', fontSize: 15, fontWeight: '700' },
  ptsRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 8, backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 99, paddingVertical: 6, paddingHorizontal: 16 },
  pts: { color: '#fff', fontSize: 24, fontWeight: '900' },
  ptsL: { color: 'rgba(255,255,255,0.8)', fontSize: 15, fontWeight: '800' },
  nextRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 },
  nextT: { color: '#fff', fontSize: 14.5, fontWeight: '800' },
  track: { backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' },
  maxTag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.lime, borderRadius: 99, paddingVertical: 7, paddingHorizontal: 14, marginTop: 12 },
  maxT: { color: C.onLime, fontSize: 14.5, fontWeight: '900' },
  sec: { color: C.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.5, marginTop: 24, marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '47.5%', flexGrow: 1, backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 12 },
  tileN: { color: C.ink, fontSize: 22, fontWeight: '900', marginTop: 8 },
  tileT: { color: C.ink, fontSize: 14, fontWeight: '800' },
  tileS: { color: C.mute, fontSize: 12.5, fontWeight: '600', marginTop: 1 },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.tint, borderRadius: 16, padding: 12, marginTop: 10 },
  tipT: { flex: 1, color: C.ink, fontSize: 14, fontWeight: '700', lineHeight: 19 },
  road: { position: 'absolute', left: 34, top: 26, bottom: 26, width: 2, backgroundColor: C.line },
  roadFill: { position: 'absolute', left: 34, top: 26, width: 2, backgroundColor: C.green, maxHeight: '90%' },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 8 },
  stepT: { color: C.ink, fontSize: 17, fontWeight: '900' },
  stepS: { color: C.mute, fontSize: 13, fontWeight: '700' },
  need: { color: C.mute, fontSize: 12.5, fontWeight: '800' },
  needTag: { borderRadius: 99, paddingVertical: 4, paddingHorizontal: 9, backgroundColor: C.tile },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, paddingVertical: 4, paddingLeft: 4, paddingRight: 8, borderRadius: 99, borderWidth: 1.5 },
  pillBig: { paddingVertical: 5, paddingLeft: 5, paddingRight: 10 },
  pillT: { fontWeight: '800', color: C.ink, fontSize: 15 },
  card: { backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 14 },
  days: { flexDirection: 'row', marginBottom: 14 },
  day: { width: 38, height: 38, borderRadius: 11.4, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' }, // so groß und rund wie die Kachel eines geschafften Tages
  dayToday: { borderWidth: 1.5, borderColor: toneInk('ember') },
  dayT: { color: C.mute, fontSize: 12, fontWeight: '800', marginTop: 4 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  weekT: { color: C.ink, fontSize: 15, fontWeight: '900' },
  weekN: { color: C.ink, fontSize: 15, fontWeight: '900' },
  weekS: { color: C.mute, fontSize: 13, lineHeight: 18, marginTop: 8, fontWeight: '600' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
  streakN: { color: C.ink, fontSize: 17, fontWeight: '900' },
  streakS: { color: C.mute, fontSize: 13, fontWeight: '600', marginTop: 1 },
  freeze: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.tile, borderRadius: 99, paddingVertical: 6, paddingHorizontal: 11 },
  freezeT: { color: C.ink, fontSize: 14, fontWeight: '900' },
  foot: { color: C.mute, fontSize: 12.5, textAlign: 'center', marginTop: 14, marginBottom: 4 },
});
let R: any;
onStyles(() => { R = mkR(); });
