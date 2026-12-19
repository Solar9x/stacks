'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Badge, Text, XPBar } from './Extras';
import { FadeUp, PopIn, SpringPressable } from './Spring';
import { C, onStyles, prefs } from '../lib/feedback';
import { alpha } from '../lib/themes';
import { today } from '../lib/store';

// Ränge: Du sammelst Punkte und steigst von Holz bis Meister auf. Bewusst ohne Rangliste mit anderen:
// keine Daten werden geteilt, keine erfundenen Mitspieler. Du vergleichst dich nur mit dir selbst.

const ND = Platform.OS !== 'web'; // nativer Animations-Treiber, den gibt es im Browser nicht
export const RANKS = [
  { n: 'Holz', c: '#9A6B3F', ic: 'trophy', at: 0, s: 'Jeder fängt mal an.' },
  { n: 'Bronze', c: '#CD7F32', ic: 'medal', at: 100, s: 'Die ersten Schritte sitzen.' },
  { n: 'Silber', c: '#9AA5B1', ic: 'medal', at: 250, s: 'Du bleibst dran.' },
  { n: 'Gold', c: '#F2B01E', ic: 'trophy', at: 500, s: 'Richtig stark unterwegs.' },
  { n: 'Platin', c: '#4CC3D1', ic: 'ribbon', at: 900, s: 'Du kennst dich aus.' },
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
const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16), f = (c: number) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt))));
  return '#' + [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)].map((c) => c.toString(16).padStart(2, '0')).join('');
};

function RankIcon({ i, size, color = '#fff' }: { i: number; size: number; color?: string }) {
  const r = RANKS[i];
  return r.ic === 'crown' ? <Badge id="crown" size={size} /> : <Ionicons name={r.ic as any} size={size} color={color} />;
}

// Rang-Emblem für „Dein Weg“: glänzende Medaille in der Farbe des Rangs mit Rand und Lichtkante.
// Gesperrt: dieselbe Medaille, aber gedimmt und mit kleinem Schloss, damit man schon sieht, worauf man hinarbeitet.
// uid = Anfang der Verlaufs-IDs, damit sich zwei Medaillen auf einer Seite (Pille oben, Liste im Fenster) nicht in die Quere kommen.
function RankMedal({ i, size, locked, uid = 'rm' }: { i: number; size: number; locked?: boolean; uid?: string }) {
  const r = RANKS[i], id = uid + i + (locked ? 'l' : '');
  const lock = Math.round(size * 0.44);
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, opacity: locked ? (prefs.dark ? 0.5 : 0.62) : 1 }}>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={id + 'a'} x1="0" y1="0" x2="0.3" y2="1"><Stop offset="0" stopColor={shade(r.c, 0.45)} /><Stop offset="1" stopColor={shade(r.c, -0.35)} /></LinearGradient>
            <LinearGradient id={id + 'b'} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={shade(r.c, 0.08)} /><Stop offset="1" stopColor={shade(r.c, -0.28)} /></LinearGradient>
          </Defs>
          <Circle cx="50" cy="50" r="49" fill={`url(#${id}a)`} />
          <Circle cx="50" cy="50" r="40" fill={`url(#${id}b)`} />
          <Circle cx="50" cy="50" r="40" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="2" />
          <Path d="M17 40 A35 35 0 0 1 83 40 A50 26 0 0 0 17 40 Z" fill="#fff" opacity={0.22} />
        </Svg>
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}><RankIcon i={i} size={Math.round(size * 0.46)} /></View>
      </View>
      {locked ? (
        <View style={[R.lockBadge, { width: lock, height: lock, borderRadius: lock / 2, right: -3, bottom: -3 }]}>
          <Ionicons name="lock-closed" size={Math.round(lock * 0.55)} color={C.ink} />
        </View>
      ) : null}
    </View>
  );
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
  return <Text style={style}>{n}</Text>;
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
      <RankMedal i={i} size={big ? 26 : 24} uid="rp" />
      <Text style={R.pillT} numberOfLines={1}>{r.n}</Text>
      <Ionicons name="chevron-forward" size={14} color={C.mute} />
    </SpringPressable>
  );
}

const RAYS = Array.from({ length: 12 }, (_, k) => k * 15);
const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export function Ranks({ P }: { P: any }) {
  const { pts, i, parts } = rankOf(P), r = RANKS[i], nx = RANKS[i + 1];
  const spin = useRef(new Animated.Value(0)).current, bob = useRef(new Animated.Value(0)).current, pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 12000, easing: Easing.linear, useNativeDriver: ND }));
    const t = (v: Animated.Value, to: number, d: number) => Animated.timing(v, { toValue: to, duration: d, easing: Easing.inOut(Easing.sin), useNativeDriver: ND });
    const b = Animated.loop(Animated.sequence([t(bob, 1, 1400), t(bob, 0, 1400)]));
    const p = Animated.loop(Animated.sequence([t(pulse, 1, 900), t(pulse, 0, 900)]));
    a.start(); b.start(); p.start();
    return () => { a.stop(); b.stop(); p.stop(); };
  }, []);

  // Diese Woche: Tage deiner Serie (Montag bis Sonntag)
  const now = today(), wd = (new Date().getDay() + 6) % 7; // 0 = Montag
  const inStreak = (d: number) => P.streak > 0 && d <= (P.lastDay || 0) && d > (P.lastDay || 0) - P.streak;
  const week = WD.map((n, k) => { const d = now - wd + k; return { n, d, on: inStreak(d), isToday: d === now, future: d > now }; });
  const weekGoal = (P.dailyGoal || 30) * 5;
  const weekDone = P.weekXp >= weekGoal;

  const sources: [string, string, string, number, string][] = [
    ['flash', C.lime, 'XP aus Lektionen', parts.xp, 'Jede Lektion bringt XP'],
    ['help-circle', '#5DB8FF', 'Quizze', parts.quiz, (P.quizzes || 0) + ' × 10 Punkte'],
    ['flame', '#FF8A3D', 'Streak-Tage', parts.streak, (P.streak || 0) + ' × 5 Punkte'],
    ['bag-handle', '#C08BFF', 'Shop-Items', parts.items, (P.owned || []).length + ' × 10 Punkte'],
  ];

  return (
    <View>
      {/* Dein Rang: Medaille mit Lichtstrahlen, Punkte zählen hoch */}
      <View style={R.hero}>
        <Bg id={'rk' + i} a={shade(r.c, -0.35)} b={shade(r.c, -0.78)} />
        <View style={R.heroIn}>
          <View style={R.medalBox}>
            <Animated.View pointerEvents="none" style={[R.rays, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
              {RAYS.map((d) => <View key={d} style={[R.ray, { transform: [{ rotate: d + 'deg' }] }]} />)}
            </Animated.View>
            <Animated.View style={{ transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [3, -6] }) }] }}>
              <PopIn style={[R.medal, { backgroundColor: r.c, shadowColor: r.c }]}>
                <View style={R.medalIn}><RankIcon i={i} size={54} /></View>
              </PopIn>
            </Animated.View>
          </View>
          <Text style={R.kick}>Dein Rang</Text>
          <Text style={R.rank}>{r.n}</Text>
          <Text style={R.motto}>{r.s}</Text>
          <View style={R.ptsRow}><Count to={pts} style={R.pts} /><Text style={R.ptsL}> Punkte</Text></View>
          {nx ? (
            <View style={{ alignSelf: 'stretch', marginTop: 12 }}>
              <View style={R.nextRow}>
                <Text style={R.nextT}>Noch {nx.at - pts} Punkte bis {nx.n}</Text>
                <View style={[R.nextIc, { backgroundColor: nx.c }]}><RankIcon i={i + 1} size={16} /></View>
              </View>
              <XPBar value={pts - r.at} max={nx.at - r.at} dark />
            </View>
          ) : <View style={R.maxTag}><Ionicons name="sparkles" size={16} color={C.onLime} /><Text style={R.maxT}>Höchster Rang erreicht!</Text></View>}
        </View>
      </View>

      {/* Woher deine Punkte kommen */}
      <Text style={R.sec}>So sammelst du Punkte</Text>
      <View style={R.grid}>
        {sources.map(([ic, col, t, v, sub], k) => (
          <FadeUp key={t} i={k + 2} style={R.tile}>
            <View style={[R.tileIc, { backgroundColor: col }]}><Ionicons name={ic as any} size={18} color="#10201A" /></View>
            <Text style={R.tileN}>+{v}</Text>
            <Text style={R.tileT}>{t}</Text>
            <Text style={R.tileS}>{sub}</Text>
          </FadeUp>
        ))}
      </View>
      {nx ? <View style={R.tip}><Ionicons name="bulb" size={18} color={C.green} /><Text style={R.tipT}>Schnellster Weg zu {nx.n}: eine neue Lektion. Sie bringt meist 40 bis 80 Punkte.</Text></View> : null}

      {/* Dein Weg durch die Ränge */}
      <Text style={R.sec}>Dein Weg</Text>
      <View>
        <View style={R.road} />
        <View style={[R.roadFill, { height: (i / (RANKS.length - 1)) * 100 + '%' as any }]} />
        {RANKS.map((q, k) => {
          const done = k < i, here = k === i, next = k === i + 1, locked = k > i;
          return (
            <FadeUp key={q.n} i={k + 3}>
              <View style={[R.step, here && { borderColor: q.c, borderWidth: 2.5 }, next && { borderColor: shade(q.c, -0.2), borderStyle: 'dashed' }]}>
                <View style={R.nodeBox}>
                  {here ? <Animated.View style={[R.nodeRing, { borderColor: q.c, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0.2] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }] }]} /> : null}
                  <RankMedal i={k} size={44} locked={locked} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[R.stepT, locked && { color: next ? C.ink : C.mute }]}>{q.n}</Text>
                  <Text style={R.stepS}>{here ? 'Du bist hier' : done ? 'Geschafft' : next ? 'Nächstes Ziel · ab ' + q.at + ' Punkten' : 'ab ' + q.at + ' Punkten'}</Text>
                  {next ? <View style={{ marginTop: 7 }}><Grow p={(pts - RANKS[i].at) / (q.at - RANKS[i].at)} color={q.c} h={7} track={C.line} /></View> : null}
                </View>
                {here ? <View style={[R.hereTag, { backgroundColor: q.c }]}><Text style={R.hereT}>Jetzt</Text></View>
                  : done ? <Ionicons name="checkmark-circle" size={24} color={C.mint} />
                  : <View style={[R.needTag, next && { backgroundColor: shade(q.c, -0.55) }]}><Text style={[R.need, next && { color: '#fff' }]}>{q.at - pts} fehlen</Text></View>}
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
              <View style={[R.day, d.on && R.dayOn, d.isToday && !d.on && R.dayToday, d.future && { opacity: 0.45 }]}>
                <Ionicons name={d.on ? 'flame' : d.future ? 'ellipse-outline' : 'flame-outline'} size={18} color={d.on ? '#fff' : C.mute} />
              </View>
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
        <View style={R.streakIc}><Ionicons name="flame" size={30} color="#fff" /></View>
        <View style={{ flex: 1 }}>
          <Text style={R.streakN}>{P.streak} {P.streak === 1 ? 'Tag' : 'Tage'} in Folge</Text>
          <Text style={R.streakS}>{P.streak ? 'Lerne heute etwas, damit die Flamme weiterbrennt.' : 'Starte heute eine neue Serie!'}</Text>
        </View>
        <View style={R.freeze}><Ionicons name="snow" size={16} color="#1C7ED6" /><Text style={R.freezeT}>{P.freezes}</Text></View>
      </View>
      <Text style={R.foot}>Hier vergleichst du dich nur mit dir selbst. Es gibt keine öffentliche Rangliste.</Text>
    </View>
  );
}

const mkR = () => StyleSheet.create({
  hero: { borderRadius: 30, overflow: 'hidden' },
  heroIn: { alignItems: 'center', padding: 20, paddingTop: 12 },
  medalBox: { width: 200, height: 170, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  ray: { position: 'absolute', width: 10, height: 220, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.1)' },
  medal: { width: 116, height: 116, borderRadius: 58, alignItems: 'center', justifyContent: 'center', borderWidth: 5, borderColor: 'rgba(255,255,255,0.55)', shadowOpacity: 0.7, shadowRadius: 20, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  medalIn: { width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(0,0,0,0.15)', alignItems: 'center', justifyContent: 'center' },
  kick: { color: 'rgba(255,255,255,0.75)', fontSize: 14, fontWeight: '800' },
  rank: { color: '#fff', fontSize: 38, fontWeight: '900', letterSpacing: -1.2, lineHeight: 42 },
  motto: { color: 'rgba(255,255,255,0.85)', fontSize: 15, fontWeight: '700' },
  ptsRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 8, backgroundColor: 'rgba(0,0,0,0.22)', borderRadius: 99, paddingVertical: 6, paddingHorizontal: 16 },
  pts: { color: '#fff', fontSize: 24, fontWeight: '900' },
  ptsL: { color: 'rgba(255,255,255,0.8)', fontSize: 15, fontWeight: '800' },
  nextRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 },
  nextT: { color: '#fff', fontSize: 14.5, fontWeight: '800' },
  nextIc: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
  track: { backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' },
  maxTag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.lime, borderRadius: 99, paddingVertical: 7, paddingHorizontal: 14, marginTop: 12 },
  maxT: { color: C.onLime, fontSize: 14.5, fontWeight: '900' },
  sec: { color: C.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.5, marginTop: 24, marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '47.5%', flexGrow: 1, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 12 },
  tileIc: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  tileN: { color: C.ink, fontSize: 22, fontWeight: '900', marginTop: 8 },
  tileT: { color: C.ink, fontSize: 14, fontWeight: '800' },
  tileS: { color: C.mute, fontSize: 12.5, fontWeight: '600', marginTop: 1 },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.tint, borderRadius: 16, padding: 12, marginTop: 10 },
  tipT: { flex: 1, color: C.ink, fontSize: 14, fontWeight: '700', lineHeight: 19 },
  road: { position: 'absolute', left: 34, top: 26, bottom: 26, width: 4, borderRadius: 2, backgroundColor: C.line },
  roadFill: { position: 'absolute', left: 34, top: 26, width: 4, borderRadius: 2, backgroundColor: C.accent2, maxHeight: '90%' },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 10, marginTop: 8 },
  nodeBox: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
  nodeRing: { position: 'absolute', width: 46, height: 46, borderRadius: 23, borderWidth: 3 },
  node: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  stepT: { color: C.ink, fontSize: 17, fontWeight: '900' },
  stepS: { color: C.mute, fontSize: 13, fontWeight: '700' },
  hereTag: { borderRadius: 99, paddingVertical: 4, paddingHorizontal: 10 },
  hereT: { color: '#fff', fontSize: 12.5, fontWeight: '900' },
  need: { color: C.mute, fontSize: 12.5, fontWeight: '800' },
  needTag: { borderRadius: 99, paddingVertical: 4, paddingHorizontal: 9, backgroundColor: C.tile },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, paddingVertical: 4, paddingLeft: 4, paddingRight: 8, borderRadius: 99, borderWidth: 1.5 },
  pillBig: { paddingVertical: 5, paddingLeft: 5, paddingRight: 10 },
  pillT: { fontWeight: '800', color: C.ink, fontSize: 15 },
  lockBadge: { position: 'absolute', backgroundColor: C.card, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 14 },
  days: { flexDirection: 'row', marginBottom: 14 },
  day: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: '#FF8A3D' },
  dayToday: { borderWidth: 2, borderColor: '#FF8A3D' },
  dayT: { color: C.mute, fontSize: 12, fontWeight: '800', marginTop: 4 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  weekT: { color: C.ink, fontSize: 15, fontWeight: '900' },
  weekN: { color: C.ink, fontSize: 15, fontWeight: '900' },
  weekS: { color: C.mute, fontSize: 13, lineHeight: 18, marginTop: 8, fontWeight: '600' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
  streakIc: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#FF8A3D', alignItems: 'center', justifyContent: 'center' },
  streakN: { color: C.ink, fontSize: 17, fontWeight: '900' },
  streakS: { color: C.mute, fontSize: 13, fontWeight: '600', marginTop: 1 },
  freeze: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#DDEFFF', borderRadius: 99, paddingVertical: 5, paddingHorizontal: 10 },
  freezeT: { color: '#0B4F8A', fontSize: 14, fontWeight: '900' },
  foot: { color: C.mute, fontSize: 12.5, textAlign: 'center', marginTop: 14, marginBottom: 4 },
});
let R: any;
onStyles(() => { R = mkR(); });
