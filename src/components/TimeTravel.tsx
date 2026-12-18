'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from './Extras';
import { FadeUp, FeedbackFx, PopIn, SpringPressable as Tap, useFlash } from './Spring';
import { QuizHeart } from './QuizFx';
import { LESSONS } from './Lessons';
import { C, feedback, onStyles, sound } from '../lib/feedback';
import { Hearts, useHearts } from '../lib/hearts';
import { alpha } from '../lib/themes';
import { marketFor } from '../lib/starters';
import { MAX_STARS, MISSIONS, ONE_CARD, allInOne, eur, gradeColor, rightChoices, whatIf, type Decision, type Mission, type Picks } from '../lib/timetravel';

// Zeitreise: Missionen, in denen man in einer Minute erlebt, was an der Börse sonst Monate oder Jahre dauert.
// Die Missionen und alle Zahlen stehen in lib/timetravel.ts. Hier ist nur die Anzeige:
// Startseite mit Zeitportal und Missionen, dann im Vollbild Briefing, Zeitmaschine mit Entscheidung und Auswertung.
// Entscheidungen zählen wie Quizfragen (lib/hearts.ts): ein Versuch, ein Fehler kostet ein Leben, dann leuchtet die Lösung.
// Bei jeder Nachricht hält die Zeitmaschine an und erklärt sie in einem Satz. Weiter geht es erst, wenn du tippst.

const ND = Platform.OS !== 'web'; // nativer Animations-Treiber, den gibt es im Browser nicht
const STEP_MS: Record<string, number> = { Woche: 115, Monat: 300, Jahr: 280 }; // Tempo der Zeitmaschine pro Schritt
const lessonTitle = (id: string) => LESSONS.find((l) => l.id === id)?.title || id;
const change = (a: number, b: number) => (b > 0 ? a / b - 1 : 0);
const pctT = (x: number) => (x >= 0 ? '+' : '') + Math.round(x * 100) + ' %';
const UNIT_N: Record<string, string> = { Woche: 'Wochen', Monat: 'Monate', Jahr: 'Jahre' };

// Farbverlauf als Hintergrund (mit react-native-svg, ohne Zusatzpaket)
function Bg({ id, a, b }: { id: string; a: string; b: string }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="0.4" y2="1"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></LinearGradient></Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

// Das Zeitportal: gestrichelte Ringe drehen sich gegeneinander, in der Mitte leuchtet das Symbol
function Portal({ size, color, icon, fast }: { size: number; color: string; icon: string; fast?: boolean }) {
  const a = useRef(new Animated.Value(0)).current, b = useRef(new Animated.Value(0)).current, p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const spinA = Animated.loop(Animated.timing(a, { toValue: 1, duration: fast ? 2200 : 9000, easing: Easing.linear, useNativeDriver: ND }));
    const spinB = Animated.loop(Animated.timing(b, { toValue: 1, duration: fast ? 3200 : 14000, easing: Easing.linear, useNativeDriver: ND }));
    const t = (to: number) => Animated.timing(p, { toValue: to, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: ND });
    const glow = Animated.loop(Animated.sequence([t(1), t(0)]));
    spinA.start(); spinB.start(); glow.start();
    return () => { spinA.stop(); spinB.stop(); glow.stop(); };
  }, [fast]);
  const rot = (v: Animated.Value, dir: number) => v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', dir * 360 + 'deg'] });
  const ring = (k: number, v: Animated.Value, dir: number, dashed: boolean, op: number) => (
    <Animated.View style={{ position: 'absolute', width: size * k, height: size * k, borderRadius: (size * k) / 2, borderWidth: 3, borderStyle: dashed ? 'dashed' : 'solid', borderColor: color, opacity: op, transform: [{ rotate: rot(v, dir) }] }} />
  );
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.07, 0.2] }), transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.05] }) }] }} />
      {ring(0.96, a, 1, true, 0.75)}
      {ring(0.78, b, -1, true, 0.55)}
      {ring(0.62, a, -1, false, 0.3)}
      <View style={{ width: size * 0.44, height: size * 0.44, borderRadius: size, backgroundColor: color, alignItems: 'center', justifyContent: 'center', shadowColor: color, shadowOpacity: 0.7, shadowRadius: 16, shadowOffset: { width: 0, height: 0 }, elevation: 6 }}>
        <Ionicons name={icon as any} size={Math.round(size * 0.21)} color={C.onLime} />
      </View>
    </View>
  );
}

const Stars = ({ n, size = 15, off }: { n: number; size?: number; off?: string }) => (
  <View style={{ flexDirection: 'row', gap: 2 }}>
    {[1, 2, 3].map((k) => <Ionicons key={k} name={k <= n ? 'star' : 'star-outline'} size={size} color={k <= n ? '#FFC94A' : off || C.mute} />)}
  </View>
);

// Ein großer Stern, der mit Verzögerung aufploppt (Auswertung)
function BigStar({ on, delay }: { on: boolean; delay: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const t = setTimeout(() => { if (on) sound('coin'); }, delay);
    Animated.sequence([Animated.delay(delay), Animated.spring(v, { toValue: 1, friction: 4, tension: 140, useNativeDriver: ND })]).start();
    return () => clearTimeout(t);
  }, []);
  return (
    <Animated.View style={{ opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-40deg', '0deg'] }) }] }}>
      <Ionicons name={on ? 'star' : 'star-outline'} size={50} color={on ? '#FFC94A' : 'rgba(255,255,255,0.35)'} />
    </Animated.View>
  );
}

// Konfetti bei 3 Sternen
const CONF = Array.from({ length: 18 }, (_, i) => ({ x: (i * 41 + 5) % 96, s: (i % 6) * 0.06, r: i % 2 ? 1 : -1 }));
function Confetti() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: ND }).start(); }, []);
  const cols = [C.lime, '#FFC94A', C.accent2, '#2F80ED', '#FF8A7A', '#FFFFFF'];
  return (
    <View pointerEvents="none" style={T.confetti}>
      {CONF.map((c, i) => (
        <Animated.View key={i} style={{ position: 'absolute', top: 0, left: (c.x + '%') as any, width: i % 3 ? 8 : 12, height: i % 3 ? 13 : 8, borderRadius: 2, backgroundColor: cols[i % 6],
          opacity: v.interpolate({ inputRange: [0, c.s + 0.001, c.s + 0.03, 0.9, 1], outputRange: [0, 0, 1, 1, 0] }),
          transform: [{ translateY: v.interpolate({ inputRange: [c.s, c.s + 0.65], outputRange: [-30, 620], extrapolate: 'clamp' }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', c.r * 540 + 'deg'] }) }] }} />
      ))}
    </View>
  );
}

// Kursverlauf bis zum aktuellen Schritt. Die Achse passt sich an das an, was schon passiert ist (die Zukunft bleibt geheim).
function Chart({ v, paid, ghost, i, w, h, color }: { v: number[]; paid?: number[]; ghost?: number[] | null; i: number; w: number; h: number; color: string }) {
  if (w <= 0) return <View style={{ height: h }} />;
  const n = v.length - 1;
  const seen = [...v.slice(0, i + 1), ...(paid ? paid.slice(0, i + 1) : []), ...(ghost ? ghost.slice(0, i + 1) : [])];
  let lo = Math.min(...seen), hi = Math.max(...seen);
  const minSpan = Math.max(hi * 0.12, 60);
  if (hi - lo < minSpan) { const mid = (hi + lo) / 2; lo = mid - minSpan / 2; hi = mid + minSpan / 2; }
  const pad = (hi - lo) * 0.12; lo -= pad; hi += pad;
  const X = (k: number) => 8 + (k / n) * (w - 16), Y = (x: number) => h - 8 - ((x - lo) / (hi - lo)) * (h - 16);
  const line = (arr: number[]) => arr.slice(0, i + 1).map((x, k) => (k ? 'L' : 'M') + X(k).toFixed(1) + ' ' + Y(x).toFixed(1)).join(' ');
  const d = line(v);
  const area = d + ' L' + X(i).toFixed(1) + ' ' + (h - 8) + ' L' + X(0).toFixed(1) + ' ' + (h - 8) + ' Z';
  return (
    <Svg width={w} height={h}>
      <Defs><LinearGradient id="ttArea" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color} stopOpacity={0.4} /><Stop offset="1" stopColor={color} stopOpacity={0} /></LinearGradient></Defs>
      {!paid && v[0] > 0 ? <Line x1={8} x2={w - 8} y1={Y(v[0])} y2={Y(v[0])} stroke="rgba(255,255,255,0.3)" strokeDasharray="4 5" strokeWidth={1.5} /> : null}
      {i > 0 ? <Path d={area} fill="url(#ttArea)" /> : null}
      {paid ? <Path d={line(paid)} stroke="rgba(255,255,255,0.55)" strokeWidth={2} strokeDasharray="5 5" fill="none" /> : null}
      {ghost ? <Path d={line(ghost)} stroke="#9DB4FF" strokeOpacity={0.85} strokeWidth={2.4} strokeDasharray="2 5" strokeLinecap="round" fill="none" /> : null}
      {ghost ? <Circle cx={X(i)} cy={Y(ghost[i])} r={4} fill="#9DB4FF" /> : null}
      <Path d={d} stroke={color} strokeWidth={3.2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={X(i)} cy={Y(v[i])} r={6} fill={color} stroke="#fff" strokeWidth={2.2} />
    </Svg>
  );
}

// Balken für „Was wäre wenn?“: wächst weich auf seine Länge
function GrowBar({ p, color, delay }: { p: number; color: string; delay: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: p, duration: 800, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [p]);
  return <View style={T.barTrack}><Animated.View style={[T.barFill, { backgroundColor: color, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} /></View>;
}

// ---------- Eine Mission im Vollbild ----------
type Phase = 'brief' | 'play' | 'end';
function MissionPlay({ m, best, nr, act, onClose, onLesson, onReal }: { m: Mission; best: number; nr: number; act: any; onClose: () => void; onLesson: (id: string) => void; onReal?: (key: string | null) => void }) {
  const [phase, setPhase] = useState<Phase>('brief');
  const [picks, setPicks] = useState<Picks>({});
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [fast, setFast] = useState(false);
  const [ask, setAsk] = useState<Decision | null>(null);
  const [chosen, setChosen] = useState<string | null>(null); // Antwort auf die offene Entscheidung, danach ist sie gesperrt
  const judged = useRef(''); // zuletzt gewertete Entscheidung
  const [hits, setHits] = useState(0); // Fehler in dieser Reise
  const hv = useHearts(), alive = hv.inf || hv.hearts > 0;
  const good = ask ? rightChoices(m, ask) : [], missed = chosen !== null && !good.includes(chosen);
  const [reward, setReward] = useState<{ xp: number; coins: number } | null>(null);
  const [newsAt, setNewsAt] = useState<number | null>(null); // Nachricht, bei der die Zeitmaschine gerade wartet
  const [cmp, setCmp] = useState(false); // „Was wäre wenn?“ aufgeklappt
  const [w, setW] = useState(0);
  const flash = useRef(new Animated.Value(0)).current; // weißer Blitz beim Zeitsprung
  const run = m.run(picks);
  const last = m.steps;
  const real = onReal ? marketFor(m.lesson) : null; // passender echter Kurs, falls es einen gibt

  // Zeitsprung: Blitz, dann geht es los. Eine Entscheidung ganz am Anfang kommt sofort.
  const launch = () => {
    if (!Hearts.canPlay()) { feedback.nope(); return; } // ohne Leben keine neue Reise
    feedback.levelUp();
    setPicks({}); setI(0); setReward(null); setChosen(null); setHits(0); setNewsAt(null); setCmp(false); judged.current = '';
    flash.setValue(0);
    Animated.sequence([Animated.timing(flash, { toValue: 1, duration: 220, useNativeDriver: ND }), Animated.timing(flash, { toValue: 0, duration: 520, useNativeDriver: ND })]).start();
    setTimeout(() => {
      setPhase('play');
      const first = m.decisions.find((d) => d.at === 0);
      if (first) { setAsk(first); setPlaying(false); } else setPlaying(true);
    }, 230);
  };

  // Die Zeitmaschine läuft: ein Schritt nach dem anderen. Bei einer Entscheidung hält sie an.
  useEffect(() => {
    if (phase !== 'play' || !playing || ask) return;
    if (i >= last) { const t = setTimeout(finish, 700); return () => clearTimeout(t); }
    const t = setTimeout(() => {
      const n = i + 1;
      setI(n);
      if (run.marks.some((k) => k.at === n)) feedback.tap();
      const d = m.decisions.find((x) => x.at === n && !picks[x.id]);
      const k = run.marks.find((x) => x.at === n && x.why);
      if (d) { setPlaying(false); setAsk(d); feedback.tap(); }
      else if (k) { setPlaying(false); setNewsAt(n); } // Nachricht: anhalten und erklären statt blind weiterzuspulen
    }, STEP_MS[m.unit] / (fast ? 3 : 1));
    return () => clearTimeout(t);
  }, [phase, playing, i, ask, fast]);

  // Antwort auf eine Entscheidung: genau ein Versuch, wie bei jeder Frage in divito
  const choose = (d: Decision, id: string) => {
    if (judged.current === d.id) return; // sperrt sofort, auch bei zwei ganz schnellen Tipps
    judged.current = d.id;
    setChosen(id);
    if (good.includes(id)) { feedback.ok(); return; }
    feedback.bad(); setHits((n) => n + 1); Hearts.miss(); // bei 0 öffnet MainApp nach der Mission „Keine Leben mehr“
  };
  // Weiter mit der eigenen Wahl, damit man sieht, was daraus wird. Ohne Leben ist die Reise hier zu Ende.
  const goOn = () => {
    if (!ask || chosen === null) return;
    if (missed && !Hearts.canPlay()) { onClose(); return; }
    const id = chosen;
    setPicks((p) => ({ ...p, [ask.id]: id }));
    setAsk(null); setChosen(null); setPlaying(true);
  };
  // Richtig: kurz feiern, dann fährt die Zeitmaschine von selbst weiter
  useEffect(() => { if (chosen === null || missed) return; const t = setTimeout(goOn, 1500); return () => clearTimeout(t); }, [chosen]);

  const finish = () => {
    setPlaying(false);
    setPhase('end');
    const stars = m.stars(picks);
    if (stars === 3) feedback.levelUp(); else feedback.ok();
    Promise.resolve(act.mission(m.id, stars)).then((r: any) => setReward(r ? { xp: r.events.xp, coins: r.events.coins } : { xp: 0, coins: 0 })).catch(() => setReward({ xp: 0, coins: 0 }));
  };

  const close = <Tap onPress={onClose} style={T.close} accessibilityLabel="Schließen"><Ionicons name="close" size={22} color="#fff" /></Tap>;
  const noLives = (
    <View style={T.noLives}>
      <Ionicons name="heart-dislike" size={22} color="#FF8A7A" />
      <Text style={T.noLivesT}>Deine Leben sind leer. Alle 15 Minuten kommt eins zurück, oder du füllst sie im Shop mit Münzen auf.</Text>
    </View>
  );
  let body: any;

  if (phase === 'brief') {
    body = (
      <ScrollView key="brief" contentContainerStyle={T.pad} showsVerticalScrollIndicator={false}>
        <View style={T.topRow}>{close}<View style={{ flex: 1 }} /><View style={T.heartPill}><QuizHeart hearts={hv.hearts} hits={hits} inf={hv.inf} style={T.heartT} /></View>{best ? <View style={T.bestPill}><Stars n={best} size={14} off="rgba(255,255,255,0.4)" /></View> : null}</View>
        <View style={{ alignItems: 'center', marginTop: 4 }}>
          <PopIn><Portal size={170} color={m.c[0] === '#C23F2E' ? '#FF8A7A' : C.lime} icon={m.icon} /></PopIn>
          <FadeUp i={1}><Text style={T.kicker}>Mission {nr} · Zeitreise</Text></FadeUp>
          <FadeUp i={2}><Text style={T.h1}>{m.n}</Text></FadeUp>
        </View>
        <View style={{ marginTop: 14 }}>
          {m.story.map((s, k) => (
            <FadeUp key={k} i={4 + k * 3}>
              <View style={T.storyRow}><View style={T.storyDot} /><Text style={T.storyT}>{s}</Text></View>
            </FadeUp>
          ))}
        </View>
        <FadeUp i={12}>
          <View style={T.infoRow}>
            <View style={T.info}><Ionicons name="wallet" size={18} color={C.lime} /><Text style={T.infoT}>{m.setup}</Text></View>
            <View style={T.info}><Ionicons name="time" size={18} color={C.lime} /><Text style={T.infoT}>{m.steps} {UNIT_N[m.unit]} im Zeitraffer</Text></View>
          </View>
          <View style={T.goal}><Ionicons name="school" size={20} color={C.onLime} /><View style={{ flex: 1 }}><Text style={T.goalL}>Das übst du</Text><Text style={T.goalT}>{m.goal}</Text></View></View>
          <Text style={T.lessonLink}>Passt zur Lektion „{lessonTitle(m.lesson)}“</Text>
        </FadeUp>
        {alive ? null : noLives}
        <Tap onPress={launch} disabled={!alive} style={[T.go, !alive && { opacity: 0.45 }]}><Ionicons name="flash" size={20} color={C.onLime} /><Text style={T.goT}>Zeitmaschine starten</Text></Tap>
      </ScrollView>
    );
  } else if (phase === 'play') {
    const v = run.v[i], start = run.v[0], paid = run.paid?.[i];
    const ref = paid !== undefined ? paid : start;
    const ch = change(v, ref);
    const up = v >= ref;
    const trend = i >= 3 ? change(run.v[i], run.v[i - 3]) : 0;
    const mood = trend > 0.01 ? ['sunny', '#FFC94A'] : trend < -0.01 ? ['thunderstorm', '#9DB4FF'] : ['partly-sunny', '#D6E2DC'];
    const news = [...run.marks].filter((k) => k.at <= i).slice(-2).reverse();
    const cur = newsAt !== null ? run.marks.find((k) => k.at === newsAt) : null;
    const one = allInOne(m, picks); // alles in einer Firma: Klumpenrisiko-Hinweis
    const lineC = up ? '#5DDE9A' : '#FF7A6E';
    // Vergleichslinie erst nach deiner Entscheidung zeigen (vorher wäre es ein Spoiler)
    const dec = m.decisions.find((x) => x.id === m.compare);
    const g = dec && picks[dec.id] && i > dec.at ? m.ghost?.(picks) : null;
    const ghostV = g ? m.run({ ...picks, ...g.pick }).v : null;
    body = (
      <View key="play" style={[T.pad, { flex: 1 }]}>
        <View style={T.topRow}>
          {close}
          <View style={T.timePill}><Ionicons name="hourglass" size={15} color={C.lime} /><Text style={T.timeT}>{m.label ? m.label(i) : m.unit + ' ' + i}</Text>{!m.label || m.label(i).startsWith(m.unit) ? <Text style={T.timeOf}> / {last}</Text> : null}</View>
          <Tap onPress={() => { feedback.tap(); setFast((f) => !f); }} style={[T.speed, fast && T.speedOn]} accessibilityLabel="Tempo"><Ionicons name="play-forward" size={15} color={fast ? C.onLime : '#fff'} /><Text style={[T.speedT, fast && { color: C.onLime }]}>{fast ? '3x' : '1x'}</Text></Tap>
        </View>
        <View style={T.timeTrack}><View style={[T.timeFill, { width: ((i / last) * 100 + '%') as any }]} /></View>

        <View style={T.valueCard}>
          <Bg id={'ttv' + m.id} a={m.c[0]} b={m.c[1]} />
          <View style={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={T.valL}>Dein Geld</Text>
                <Text style={T.valN}>{eur(v)}</Text>
              </View>
              <View style={[T.mood]}><Ionicons name={mood[0] as any} size={30} color={mood[1]} /></View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <View style={[T.chg, { backgroundColor: up ? 'rgba(93,222,154,0.22)' : 'rgba(255,122,110,0.25)' }]}>
                <Ionicons name={up ? 'trending-up' : 'trending-down'} size={14} color={up ? '#5DDE9A' : '#FF9D8F'} />
                <Text style={[T.chgT, { color: up ? '#5DDE9A' : '#FF9D8F' }]}>{pctT(ch)}</Text>
              </View>
              <Text style={T.valS}>{paid !== undefined ? 'eingezahlt: ' + eur(paid) : 'seit dem Start'}</Text>
            </View>
            <View style={{ marginTop: 10 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
              <Chart v={run.v} paid={run.paid} ghost={ghostV} i={i} w={w} h={one ? 128 : 150} color={lineC} />
            </View>
            {run.paid || g ? (
              <View style={T.legend}>
                <View style={[T.legDot, { backgroundColor: lineC }]} /><Text style={T.legT}>Dein Geld</Text>
                {run.paid ? <><View style={T.legDash} /><Text style={T.legT}>eingezahlt</Text></> : null}
                {g ? <><View style={[T.legDash, { borderColor: '#9DB4FF', borderStyle: 'dotted' }]} /><Text style={T.legT}>{g.label}{ghostV ? ': ' + eur(ghostV[i]) : ''}</Text></> : null}
              </View>
            ) : null}
          </View>
        </View>

        {one ? (
          <FadeUp i={0}>
            <View style={T.oneCard}><Ionicons name="alert-circle" size={20} color="#FFC94A" /><Text style={T.oneT}>{ONE_CARD}</Text></View>
          </FadeUp>
        ) : null}

        <View style={{ marginTop: 10, minHeight: 112 }}>
          {cur ? (
            <PopIn key={'news' + cur.at} style={T.newsBig}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={[T.newsIc, { backgroundColor: cur.up ? 'rgba(93,222,154,0.2)' : 'rgba(255,122,110,0.22)' }]}><Ionicons name={cur.icon as any} size={18} color={cur.up ? C.mint : C.coral} /></View>
                <View style={{ flex: 1 }}><Text style={T.newsL}>Nachricht · {m.label ? m.label(cur.at) : ''}</Text><Text style={T.newsT}>{cur.text}</Text></View>
              </View>
              <Text style={T.newsWhy}><Text style={T.newsWhyL}>Das heißt: </Text>{cur.why}</Text>
            </PopIn>
          ) : news.length ? news.map((k, n) => (
            <FadeUp key={k.at} i={0}>
              <View style={[T.news, n > 0 && { opacity: 0.55 }]}>
                <View style={[T.newsIc, { backgroundColor: k.up ? 'rgba(93,222,154,0.2)' : 'rgba(255,122,110,0.22)' }]}><Ionicons name={k.icon as any} size={18} color={k.up ? C.mint : C.coral} /></View>
                <View style={{ flex: 1 }}><Text style={T.newsL}>{m.label ? m.label(k.at) : ''}</Text><Text style={T.newsT}>{k.text}</Text></View>
              </View>
            </FadeUp>
          )) : <Text style={T.waitT}>Die Zeit läuft. Achte auf die Nachrichten.</Text>}
        </View>

        <View style={{ flex: 1 }} />
        {cur ? (
          <Tap onPress={() => { feedback.tap(); setNewsAt(null); setPlaying(true); }} style={T.go} accessibilityLabel="Verstanden, weiter">
            <Ionicons name="play" size={20} color={C.onLime} />
            <Text style={T.goT}>Verstanden, weiter</Text>
          </Tap>
        ) : <Tap onPress={() => { feedback.tap(); setPlaying((p) => !p); }} style={[T.go, !playing && T.goPaused]} accessibilityLabel={playing ? 'Anhalten' : 'Weiter vorspulen'}>
          <Ionicons name={playing ? 'pause' : 'play'} size={20} color={C.onLime} />
          <Text style={T.goT}>{playing ? 'Anhalten' : 'Weiter vorspulen'}</Text>
        </Tap>}
      </View>
    );
  } else {
    const stars = m.stars(picks);
    const end = run.v[last], paid = run.paid?.[last];
    const alt = whatIf(m, picks);
    const maxEnd = Math.max(...alt.map((a) => a.end), 1);
    const title = stars === 3 ? 'Meisterhaft!' : stars === 2 ? 'Fast perfekt!' : 'Lehrreiche Reise!';
    body = (
      <View key="end" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={T.pad} showsVerticalScrollIndicator={false}>
          <View style={T.topRow}>{close}</View>
          <View style={{ alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 2 }}>{[1, 2, 3].map((k) => <BigStar key={k} on={k <= stars} delay={250 + k * 380} />)}</View>
            <FadeUp i={4}><Text style={T.h1}>{title}</Text></FadeUp>
            <FadeUp i={6}><Text style={T.endSub}>Zurück aus der Zukunft: {m.label ? m.label(last) : last}</Text><Text style={T.endHint}>Sterne gibt es für gute Entscheidungen, nicht für Glück.</Text></FadeUp>
          </View>

          <FadeUp i={8}>
            <View style={T.resCard}>
              <Text style={T.valL}>Am Ende</Text>
              <Text style={T.valN}>{eur(end)}</Text>
              <Text style={T.valS}>{paid !== undefined ? 'Eingezahlt: ' + eur(paid) + ' · ' + pctT(change(end, paid)) : 'Start: ' + eur(run.v[0]) + ' · ' + pctT(change(end, run.v[0]))}</Text>
              <Text style={T.verdict}>{m.verdict(picks)}</Text>
            </View>
          </FadeUp>

          {/* Schlanke Auswertung: Ergebnis (oben), Dividenden-Hinweis und ein Merksatz */}
          <FadeUp i={10}>
            <View style={T.divRow}>
              <View style={T.divIc}><Ionicons name="gift" size={18} color="#FFC94A" /></View>
              <View style={{ flex: 1 }}><Text style={T.divL}>Dividende</Text><Text style={T.divT}>{m.div}</Text></View>
            </View>
          </FadeUp>

          <FadeUp i={12}>
            <View style={T.take}><Ionicons name="bulb" size={22} color={C.onLime} /><View style={{ flex: 1 }}><Text style={T.goalL}>Merksatz</Text><Text style={T.goalT}>{m.takeaway}</Text></View></View>
            <Text style={T.note}>{(m.note ? m.note + ' ' : '') + 'Lern-Beispiel, keine echten Kurse. Keine Anlageberatung.'}</Text>
            {reward === null ? <Text style={T.note}>Belohnung wird gespeichert …</Text>
              : reward.coins || reward.xp ? <PopIn style={T.reward}><Ionicons name="cash" size={18} color="#3A2600" /><Text style={T.rewardT}>{reward.coins ? '+' + reward.coins + ' Münzen' : ''}{reward.coins && reward.xp ? ' · ' : ''}{reward.xp ? '+' + reward.xp + ' XP' : ''}</Text></PopIn>
              : <Text style={T.note}>{best >= 3 ? 'Du hast hier schon alle 3 Sterne. Neue Münzen gibt es in anderen Missionen und Lektionen.' : stars <= best ? 'Für neue Münzen brauchst du mehr Sterne als dein Bestwert.' : ''}</Text>}
          </FadeUp>

          {/* „Was wäre wenn?“ bleibt zugeklappt, damit die Auswertung kurz bleibt. Aufgeklappt zeigt es die anderen Wege. */}
          <FadeUp i={14}>
            <Tap onPress={() => { feedback.tap(); setCmp((c) => !c); }} style={T.cmpBtn} accessibilityLabel={cmp ? 'Vergleich zuklappen' : 'Andere Wege vergleichen'}>
              <Ionicons name="git-compare" size={18} color="#fff" />
              <Text style={T.cmpT}>Was wäre wenn? Andere Wege vergleichen</Text>
              <Ionicons name={cmp ? 'chevron-up' : 'chevron-down'} size={18} color="rgba(255,255,255,0.7)" />
            </Tap>
            {cmp ? (
              <View style={T.whatIf}>
                {alt.map((a, k) => (
                  <View key={a.c.id} style={[T.altRow, a.mine && T.altMine]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={[T.altIc, { backgroundColor: gradeColor(a.stars) }]}><Ionicons name={a.c.icon as any} size={14} color="#fff" /></View>
                      <Text style={T.altT}>{a.c.t}</Text>
                      {a.mine ? <View style={T.mineTag}><Text style={T.mineT}>Deine Wahl</Text></View> : null}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 7 }}>
                      <GrowBar p={a.end / maxEnd} color={gradeColor(a.stars)} delay={150 + k * 150} />
                      <Text style={T.altN}>{eur(a.end)}</Text>
                      <Stars n={a.stars} size={11} off="rgba(255,255,255,0.3)" />
                    </View>
                    {a.paid !== undefined ? <Text style={T.altS}>{'eingezahlt ' + eur(a.paid) + ', ' + (a.end >= a.paid ? 'Plus ' : 'Minus ') + eur(Math.abs(a.end - a.paid))}</Text> : null}
                  </View>
                ))}
              </View>
            ) : null}
          </FadeUp>

          {alive ? null : noLives}
          {stars < 3 ? <Tap onPress={launch} disabled={!alive} style={[T.go, !alive && { opacity: 0.45 }]}><Ionicons name="refresh" size={20} color={C.onLime} /><Text style={T.goT}>Nochmal reisen und anders entscheiden</Text></Tap>
            : <Tap onPress={launch} disabled={!alive} style={[T.go, T.goAlt, !alive && { opacity: 0.45 }]}><Ionicons name="refresh" size={20} color="#fff" /><Text style={[T.goT, { color: '#fff' }]}>Andere Wege ausprobieren</Text></Tap>}
          <Tap onPress={() => onLesson(m.lesson)} style={[T.go, T.goAlt]}><Ionicons name="book" size={18} color="#fff" /><Text style={[T.goT, { color: '#fff' }]}>Lektion „{lessonTitle(m.lesson)}“</Text></Tap>
          {/* Brücke in die echte Welt: hier ausgedacht und vorgespult, dort echt und in normalem Tempo */}
          {real ? <Tap onPress={() => onReal!(real.key)} style={[T.go, T.goAlt]}><Ionicons name="pulse" size={18} color="#fff" /><Text style={[T.goT, { color: '#fff' }]}>{real.label}</Text></Tap> : null}
          <Tap onPress={onClose} style={[T.go, T.goGhost]}><Text style={[T.goT, { color: 'rgba(255,255,255,0.8)' }]}>Fertig</Text></Tap>
        </ScrollView>
        {stars === 3 ? <Confetti /> : null}
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Bg id={'ttbg' + m.id} a={C.night[0]} b={C.night[1]} />
      <SafeAreaView style={{ flex: 1 }}>{body}</SafeAreaView>
      {ask ? (
        // Entscheidung: kein zweites Fenster, sondern eine Ebene im selben Fenster (sonst kann das iPhone einfrieren)
        <View style={T.overlay}>
          <PopIn key={ask.id} style={T.decCard}>
            <View style={[T.decIc, { backgroundColor: m.c[0] }]}><Ionicons name={ask.icon as any} size={30} color="#fff" /></View>
            <View style={T.decHearts}><QuizHeart hearts={hv.hearts} hits={hits} inf={hv.inf} style={T.decHeartT} /></View>
            <Text style={T.decKick}>Entscheidung · {m.label ? m.label(i) : ''}</Text>
            <Text style={T.decH}>{ask.title}</Text>
            <Text style={T.decP}>{ask.text}</Text>
            {/* Vor der Wahl sehen alle Antworten gleich aus. Grün und Rot gibt es erst danach. */}
            {ask.choices.map((c, k) => (
              <FadeUp key={c.id} i={2 + k * 2}>
                <DecChoice
                  t={c.t} sub={c.sub} icon={c.icon} disabled={chosen !== null} onPress={() => choose(ask, c.id)}
                  state={chosen === null ? '' : chosen === c.id ? (missed ? 'bad' : 'ok') : missed && good.includes(c.id) ? 'ok' : 'dim'}
                />
              </FadeUp>
            ))}
            {chosen === null ? (
              <Text style={T.decHint}>Denk an die Lektion. Du hast einen Versuch, ein Fehler kostet ein Leben.</Text>
            ) : (
              <FadeUp i={missed ? 6 : 1}>
                <Text style={[T.decRes, { color: missed ? C.coral : C.mint }]}>{!missed ? 'Richtig!' : alive ? 'Das passt nicht zur Lektion.' : 'Das war dein letztes Leben.'}</Text>
                <Text style={T.decWhy}>{ask.why}</Text>
                {missed ? <Tap onPress={goOn} style={[T.go, { marginTop: 12 }]}><Text style={T.goT}>{alive ? 'Sehen, was daraus wird' : 'Mission beenden'}</Text></Tap> : null}
              </FadeUp>
            )}
          </PopIn>
        </View>
      ) : null}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#fff', opacity: flash }]} />
    </View>
  );
}

// Eine Antwort in der Entscheidungs-Karte. ok = richtig oder Lösung, bad = falsch gewählt (kurz rot, dann blass)
function DecChoice({ t, sub, icon, state, disabled, onPress }: { t: string; sub: string; icon: string; state: string; disabled: boolean; onPress: () => void }) {
  const red = useFlash(state === 'bad');
  const st = state === 'bad' && !red ? 'dim' : state, on = st === 'ok' || st === 'bad';
  const col = on ? '#fff' : C.ink;
  return (
    <FeedbackFx state={st} radius={18} style={{ marginTop: 8 }}>
      <Tap onPress={onPress} disabled={disabled} style={[T.choice, st === 'ok' && T.choiceOk, st === 'bad' && T.choiceBad]} accessibilityLabel={t + (state === 'ok' ? ', richtig' : state === 'bad' ? ', falsch' : '')}>
        <View style={[T.choiceIc, on && { backgroundColor: 'rgba(255,255,255,0.2)' }]}><Ionicons name={icon as any} size={20} color={col} /></View>
        <View style={{ flex: 1 }}><Text style={[T.choiceT, { color: col }]}>{t}</Text><Text style={[T.choiceS, on && { color: 'rgba(255,255,255,0.85)' }]}>{sub}</Text></View>
        <Ionicons name={st === 'ok' ? 'checkmark-circle' : st === 'bad' ? 'close-circle' : 'chevron-forward'} size={on ? 24 : 18} color={on ? '#fff' : C.mute} />
      </Tap>
    </FeedbackFx>
  );
}

// ---------- Startseite der Zeitreise ----------
export default function TimeTravel({ P, act, canPlay, onLesson, onSheet, req, onReqDone, onReal }: {
  P: any; act: any; canPlay: (lesson: string) => boolean; onLesson: (id: string) => void;
  onSheet?: (open: boolean) => void; req?: { n: number; id: string } | null; onReqDone?: () => void;
  onReal?: (key: string | null) => void; // zum echten Kurs, fehlt solange die Märkte gesperrt sind
}) {
  const [open, setOpen] = useState<Mission | null>(null);
  const best = (id: string) => (P.missions || {})[id] || 0;
  const stars = MISSIONS.reduce((t, m) => t + best(m.id), 0);
  const free = MISSIONS.filter((m) => canPlay(m.lesson)).length;
  const next = MISSIONS.find((m) => canPlay(m.lesson) && !best(m.id));

  // MainApp wissen lassen, ob die Mission im Vollbild offen ist: Dann öffnet sie kein zweites Fenster darüber
  useEffect(() => { onSheet?.(!!open); }, [open]);
  useEffect(() => () => onSheet?.(false), []);
  // Von außen öffnen (zum Beispiel nach einer Lektion: „Neue Mission freigeschaltet“)
  useEffect(() => { const m = req && MISSIONS.find((x) => x.id === req.id); if (m && canPlay(m.lesson)) setOpen(m); if (req) onReqDone?.(); }, [req?.n]); // danach vergessen, sonst springt sie bei jedem Besuch wieder auf

  const goLesson = (id: string) => { setOpen(null); setTimeout(() => onLesson(id), 420); };
  const goReal = onReal ? (key: string | null) => { setOpen(null); setTimeout(() => onReal(key), 420); } : undefined;

  return (
    <View>
      <View style={T.hero}>
        <Bg id="ttHero" a={C.hero[0]} b={C.hero[1]} />
        <View style={T.heroIn}>
          <Portal size={150} color={C.lime} icon="hourglass" />
          <Text style={T.heroH}>Zeitreise</Text>
          <Text style={T.heroP}>Erlebe in einer Minute, was an der Börse sonst Monate oder Jahre dauert.</Text>
          <View style={T.heroChips}>
            {[['thunderstorm', 'Crashs'], ['flame', 'Hypes'], ['snow', 'Zinseszins'], ['receipt', 'Kosten']].map(([ic, t]) => (
              <View key={t} style={T.heroChip}><Ionicons name={ic as any} size={13} color={C.lime} /><Text style={T.heroChipT}>{t}</Text></View>
            ))}
          </View>
        </View>
      </View>

      <View style={T.why}>
        {[
          ['trending-up', 'Unter Märkte siehst du echte Kurse. Dort läuft die Zeit ganz normal. Bis viel passiert, dauert es oft Monate.'],
          ['hourglass', 'In der Zeitreise spulst du vor: ein Crash, ein Hype, 30 Jahre Zinseszins, alles in einer Minute.'],
          ['git-branch', 'An einer spannenden Stelle entscheidest du. Am Ende siehst du, was die anderen Wege gebracht hätten.'],
        ].map(([ic, t]) => (
          <View key={ic} style={T.whyRow}><View style={T.whyIc}><Ionicons name={ic as any} size={17} color={C.onAccent} /></View><Text style={T.whyT}>{t}</Text></View>
        ))}
      </View>

      <View style={T.progress}>
        <Ionicons name="star" size={22} color="#FFC94A" />
        <View style={{ flex: 1 }}>
          <Text style={T.progT}>{stars} von {MAX_STARS} Sternen</Text>
          <View style={T.progTrack}><View style={[T.progFill, { width: ((stars / MAX_STARS) * 100 + '%') as any }]} /></View>
        </View>
        <Text style={T.progS}>{free} von {MISSIONS.length}{'\n'}frei</Text>
      </View>

      <Text style={T.secH}>Missionen</Text>
      <View>
        <View style={T.spine} />
        {MISSIONS.map((m, k) => {
          const ok = canPlay(m.lesson), b = best(m.id), isNext = next?.id === m.id;
          return (
            <FadeUp key={m.id} i={k + 2}>
              <Tap onPress={() => (ok ? setOpen(m) : goLesson(m.lesson))} style={[T.card, isNext && T.cardNext, !ok && { opacity: 0.6 }]} accessibilityLabel={m.n}>
                <View style={[T.node, { backgroundColor: ok ? m.c[0] : C.tile2 }]}>
                  <Ionicons name={(ok ? m.icon : 'lock-closed') as any} size={22} color={ok ? '#fff' : C.mute} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={T.cardK}>Mission {k + 1}</Text>
                    {isNext ? <View style={T.newTag}><Text style={T.newTagT}>Neu</Text></View> : null}
                    {ok ? <View style={{ marginLeft: 'auto' }}><Stars n={b} /></View> : null}
                  </View>
                  <Text style={T.cardT}>{m.n}</Text>
                  <Text style={T.cardS}>{ok ? m.pitch : 'Wird frei mit der Lektion „' + lessonTitle(m.lesson) + '“'}</Text>
                  {ok ? <Text style={T.cardL}>Lektion „{lessonTitle(m.lesson)}“</Text> : null}
                </View>
                <Ionicons name={ok ? 'play-circle' : 'book'} size={28} color={ok ? C.green : C.mute} />
              </Tap>
            </FadeUp>
          );
        })}
      </View>

      <Text style={T.foot}>Die Zeitreise zeigt Lern-Beispiele, keine echten Kurse. Es gibt kein echtes Geld und keine Anlageberatung.</Text>

      <Modal visible={!!open} animationType="slide" onRequestClose={() => setOpen(null)}>
        {open ? <MissionPlay key={open.id} m={open} nr={MISSIONS.indexOf(open) + 1} best={best(open.id)} act={act} onClose={() => setOpen(null)} onLesson={goLesson} onReal={goReal} /> : null}
      </Modal>
    </View>
  );
}

const mkT = () => StyleSheet.create({
  // Startseite
  hero: { borderRadius: 28, overflow: 'hidden' },
  heroIn: { alignItems: 'center', padding: 20, paddingTop: 16 },
  heroH: { color: '#fff', fontSize: 32, fontWeight: '900', letterSpacing: -1, marginTop: 6 },
  heroP: { color: 'rgba(235,240,255,0.85)', fontSize: 15.5, lineHeight: 22, textAlign: 'center', marginTop: 4, fontWeight: '600' },
  heroChips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 12 },
  heroChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 99, paddingVertical: 5, paddingHorizontal: 10 },
  heroChipT: { color: '#fff', fontSize: 12.5, fontWeight: '800' },
  why: { backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 14, gap: 10 },
  whyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  whyIc: { width: 30, height: 30, borderRadius: 10, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  whyT: { flex: 1, color: C.ink, fontSize: 14.5, lineHeight: 20, fontWeight: '600' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 12 },
  progT: { color: C.ink, fontSize: 16, fontWeight: '900' },
  progTrack: { height: 9, borderRadius: 5, backgroundColor: C.line, overflow: 'hidden', marginTop: 6 },
  progFill: { height: '100%', borderRadius: 5, backgroundColor: '#FFC94A' },
  progS: { color: C.mute, fontSize: 12, fontWeight: '800', textAlign: 'right' },
  secH: { color: C.ink, fontSize: 22, fontWeight: '900', letterSpacing: -0.5, marginTop: 22, marginBottom: 4 },
  spine: { position: 'absolute', left: 37, top: 20, bottom: 20, width: 3, borderRadius: 2, backgroundColor: C.line },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 22, borderWidth: 1.5, borderColor: C.line, padding: 12, marginTop: 10 },
  cardNext: { borderColor: C.accent, borderWidth: 2 },
  node: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: C.card },
  cardK: { color: C.mute, fontSize: 12.5, fontWeight: '800' },
  cardT: { color: C.ink, fontSize: 17, fontWeight: '900', letterSpacing: -0.3 },
  cardS: { color: C.mute, fontSize: 13.5, lineHeight: 18, fontWeight: '600', marginTop: 2 },
  cardL: { color: C.mute, fontSize: 12.5, lineHeight: 17, fontWeight: '800', marginTop: 5 },
  newTag: { backgroundColor: C.accent, borderRadius: 99, paddingVertical: 2, paddingHorizontal: 8 },
  newTagT: { color: C.onAccent, fontSize: 11, fontWeight: '900' },
  foot: { color: C.mute, fontSize: 12.5, textAlign: 'center', marginTop: 12, marginBottom: 6 },
  // Mission im Vollbild (immer dunkel, wie der Boss-Fight)
  pad: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 24 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  bestPill: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 99, paddingVertical: 6, paddingHorizontal: 10 },
  kicker: { color: C.lime, fontSize: 13.5, fontWeight: '800', marginTop: 6, textAlign: 'center' },
  h1: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: -0.8, textAlign: 'center', marginTop: 2 },
  storyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 8 },
  storyDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.lime, marginTop: 8 },
  storyT: { flex: 1, color: 'rgba(255,255,255,0.92)', fontSize: 16.5, lineHeight: 23, fontWeight: '600' },
  infoRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  info: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, padding: 11 },
  infoT: { flex: 1, color: '#fff', fontSize: 13, fontWeight: '800', lineHeight: 17 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.lime, borderRadius: 18, padding: 14, marginTop: 10 },
  goalL: { color: alpha(C.onLime, 0.78), fontSize: 12.5, fontWeight: '900' },
  goalT: { color: C.onLime, fontSize: 15.5, fontWeight: '800', lineHeight: 21, marginTop: 1 },
  lessonLink: { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontWeight: '700', textAlign: 'center', marginTop: 10 },
  go: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.lime, borderRadius: 18, paddingVertical: 16, marginTop: 16, alignSelf: 'stretch' },
  goPaused: { backgroundColor: '#FFC94A' },
  goAlt: { backgroundColor: 'rgba(255,255,255,0.12)', marginTop: 10 },
  goGhost: { backgroundColor: 'transparent', marginTop: 4 },
  goT: { color: C.onLime, fontSize: 16.5, fontWeight: '900' },
  timePill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 99, paddingVertical: 9 },
  timeT: { color: '#fff', fontSize: 16, fontWeight: '900' },
  timeOf: { color: 'rgba(255,255,255,0.5)', fontSize: 14, fontWeight: '800' },
  speed: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 99, paddingVertical: 9, paddingHorizontal: 12 },
  speedOn: { backgroundColor: C.lime },
  speedT: { color: '#fff', fontSize: 14, fontWeight: '900' },
  timeTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden', marginBottom: 10 },
  timeFill: { height: '100%', borderRadius: 3, backgroundColor: C.lime },
  valueCard: { borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  valL: { color: 'rgba(255,255,255,0.75)', fontSize: 13.5, fontWeight: '800' },
  valN: { color: '#fff', fontSize: 36, fontWeight: '900', letterSpacing: -1.2 },
  valS: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '700' },
  mood: { width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(0,0,0,0.22)', alignItems: 'center', justifyContent: 'center' },
  chg: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, paddingVertical: 4, paddingHorizontal: 9 },
  chgT: { fontSize: 13.5, fontWeight: '900' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  legDot: { width: 14, height: 4, borderRadius: 2 },
  legDash: { width: 14, height: 0, borderTopWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.6)', marginLeft: 8 },
  legT: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '700' },
  news: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, padding: 10, marginTop: 6 },
  newsIc: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  newsL: { color: 'rgba(255,255,255,0.55)', fontSize: 11.5, fontWeight: '800' },
  newsT: { color: '#fff', fontSize: 14.5, fontWeight: '800', lineHeight: 19 },
  waitT: { color: 'rgba(255,255,255,0.55)', fontSize: 14, fontWeight: '700', textAlign: 'center', marginTop: 16 },
  // Entscheidung
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(4,6,12,0.72)', justifyContent: 'center', padding: 18 },
  decCard: { backgroundColor: C.card, borderRadius: 28, padding: 18, paddingTop: 0, alignItems: 'stretch' },
  decIc: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginTop: -32, borderWidth: 4, borderColor: C.card },
  decKick: { color: C.mute, fontSize: 12.5, fontWeight: '800', textAlign: 'center', marginTop: 8 },
  decH: { color: C.ink, fontSize: 22, fontWeight: '900', letterSpacing: -0.5, textAlign: 'center', marginTop: 2 },
  decP: { color: C.mute, fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 4, marginBottom: 6, fontWeight: '600' },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.bg, borderRadius: 18, borderWidth: 2, borderColor: C.line, padding: 12 },
  choiceOk: { backgroundColor: '#1F9D6B', borderColor: '#157A52' },
  choiceBad: { backgroundColor: '#B3261E', borderColor: '#7A1913' },
  decRes: { fontSize: 16.5, fontWeight: '900', textAlign: 'center', marginTop: 12 },
  decWhy: { color: C.ink, fontSize: 14.5, lineHeight: 20, fontWeight: '700', textAlign: 'center', marginTop: 2 },
  decHearts: { position: 'absolute', top: 14, right: 16 },
  decHeartT: { color: C.ink, fontSize: 16, fontWeight: '900' },
  heartPill: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 99, paddingVertical: 5, paddingHorizontal: 10 },
  heartT: { color: '#fff', fontSize: 15, fontWeight: '900' },
  noLives: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(239,90,69,0.2)', borderRadius: 18, padding: 14, marginTop: 14 },
  noLivesT: { flex: 1, color: '#fff', fontSize: 14.5, fontWeight: '700', lineHeight: 20 },
  choiceIc: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.tile2 },
  choiceT: { color: C.ink, fontSize: 15.5, fontWeight: '900' },
  choiceS: { color: C.mute, fontSize: 13, fontWeight: '600', marginTop: 1 },
  decHint: { color: C.mute, fontSize: 12.5, fontWeight: '700', textAlign: 'center', marginTop: 12 },
  // Auswertung
  endHint: { color: 'rgba(255,255,255,0.55)', fontSize: 13, fontWeight: '700', textAlign: 'center', marginTop: 4 },
  endSub: { color: 'rgba(255,255,255,0.65)', fontSize: 14, fontWeight: '700', marginTop: 2 },
  resCard: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 22, padding: 16, marginTop: 16 },
  verdict: { color: '#fff', fontSize: 15.5, lineHeight: 22, fontWeight: '700', marginTop: 10 },
  whatIf: { gap: 8, marginTop: 8 },
  altRow: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 16, padding: 11, borderWidth: 1.5, borderColor: 'transparent' },
  altMine: { borderColor: C.lime },
  altIc: { width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  altT: { flexShrink: 1, color: '#fff', fontSize: 14, fontWeight: '800' },
  mineTag: { backgroundColor: C.lime, borderRadius: 99, paddingVertical: 2, paddingHorizontal: 7 },
  mineT: { color: C.onLime, fontSize: 10.5, fontWeight: '900' },
  barTrack: { flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 5 },
  altS: { color: 'rgba(255,255,255,0.65)', fontSize: 12.5, fontWeight: '700', marginTop: 5 },
  altN: { color: '#fff', fontSize: 14, fontWeight: '900', minWidth: 64, textAlign: 'right' },
  take: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.lime, borderRadius: 18, padding: 14, marginTop: 16 },
  oneCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,201,74,0.14)', borderWidth: 1, borderColor: 'rgba(255,201,74,0.38)', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12, marginTop: 10 },
  oneT: { flex: 1, color: '#fff', fontSize: 13.5, lineHeight: 18, fontWeight: '800' },
  newsBig: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 18, padding: 12, marginTop: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  newsWhy: { color: '#fff', fontSize: 14.5, lineHeight: 20, fontWeight: '700', marginTop: 10 },
  newsWhyL: { color: '#FFC94A', fontWeight: '900' },
  divRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 18, padding: 14, marginTop: 10 },
  divIc: { width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(255,201,74,0.18)', alignItems: 'center', justifyContent: 'center' },
  divL: { color: 'rgba(255,255,255,0.6)', fontSize: 12.5, fontWeight: '900' },
  divT: { color: '#fff', fontSize: 14.5, lineHeight: 20, fontWeight: '700', marginTop: 1 },
  cmpBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, paddingVertical: 13, paddingHorizontal: 14, marginTop: 14 },
  cmpT: { flex: 1, color: '#fff', fontSize: 14.5, fontWeight: '800' },
  note: { color: 'rgba(255,255,255,0.55)', fontSize: 12.5, lineHeight: 17, textAlign: 'center', marginTop: 10 },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', backgroundColor: '#FFC94A', borderRadius: 99, paddingVertical: 8, paddingHorizontal: 16, marginTop: 12 },
  rewardT: { color: '#3A2600', fontSize: 15, fontWeight: '900' },
  confetti: { position: 'absolute', top: 0, left: 0, right: 0, height: 640 },
});
let T: any;
onStyles(() => { T = mkT(); });
