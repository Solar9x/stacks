'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Animated as RN, AppState, Dimensions, Easing, PanResponder, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Choice, Text } from './Extras';
import { PopIn, SpringPressable } from './Spring';
import { feedback, onStyles, sound } from '../lib/feedback';
import { Hearts, useHearts } from '../lib/hearts';
import { today } from '../lib/store';
import { whyAfterMiss } from '../lib/boss';
import { storyFor, type StorySlide } from '../content/stories';

// Daily Story: jeden Tag eine neue Story aus src/content/stories.ts (3 Karten und eine Mini-Frage).
// Der neue Tag beginnt um Mitternacht. Ist die Ansicht dann offen oder kommt die App aus dem Hintergrund, lädt die neue Story sofort.
// Der Tagesbonus (act.story) zählt einmal pro Tag. Eine falsche Antwort kostet ein Leben (lib/hearts.ts).

const ND = Platform.OS !== 'web'; // nativer Animations-Treiber, den gibt es im Browser nicht
const SW = Dimensions.get('window').width;
// Höhe der Story-Karte aus der sichtbaren Fensterhöhe (im Browser ohne Safari-Leisten), damit unten nichts abgeschnitten wird.
// Im Browser liegt nur die Kopfzeile des Fensters darüber, auf dem Handy zusätzlich Statusleiste und Fensterrand.
const cardHeight = (h: number) => Math.max(420, Math.min(640, h - (Platform.OS === 'web' ? 140 : 230)));
const KIND: Record<string, [string, string]> = { fact: ['bulb', 'Wusstest du?'], myth: ['help-circle', 'Mythos oder Fakt?'], calc: ['calculator', 'Rechenbeispiel'], tip: ['checkmark-done', 'Profi-Tipp'], q: ['help-buoy', 'Mini-Frage'] };
const SLIDE_MS: Record<string, number> = { fact: 7000, myth: 9000, calc: 8500, tip: 9000 }; // so lange bleibt eine Karte stehen
const DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const dateLabel = (d = new Date()) => DAYS[d.getDay()] + ', ' + d.getDate() + '. ' + MONTHS[d.getMonth()];
// Zahl auf Deutsch: 1.200 und 2,69
const fmt = (v: number, dec = 0) => { const [a, b] = v.toFixed(dec).split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b ? ',' + b : ''); };
// Zeit bis Mitternacht, dann kommt die nächste Story
const untilMidnight = () => {
  const n = new Date(), m = new Date(n);
  m.setHours(24, 0, 0, 0);
  const min = Math.max(1, Math.round((m.getTime() - n.getTime()) / 60000)), h = Math.floor(min / 60);
  return h > 0 ? h + ' Std. ' + (min % 60) + ' Min.' : min + ' Min.';
};
const RAYS = Array.from({ length: 12 }, (_, i) => i * 15);

// Farbverlauf als Hintergrund (mit react-native-svg, ohne Zusatzpaket)
function Grad({ c }: { c: [string, string] }) {
  const id = 'st' + c[0].slice(1) + c[1].slice(1);
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={c[0]} /><Stop offset="1" stopColor={c[1]} /></LinearGradient></Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

// Sanft von unten einblenden, d = Verzögerung in Millisekunden
function Rise({ d = 0, children, style }: { d?: number; children: any; style?: any }) {
  const v = useRef(new RN.Value(0)).current;
  useEffect(() => {
    const a = RN.timing(v, { toValue: 1, duration: 440, delay: d, easing: Easing.out(Easing.cubic), useNativeDriver: ND });
    a.start();
    return () => a.stop();
  }, []);
  return <RN.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }]}>{children}</RN.View>;
}

// Leuchtkreise im Hintergrund, die langsam wandern
function Blobs() {
  const v = useRef(new RN.Value(0)).current;
  useEffect(() => {
    const t = (to: number) => RN.timing(v, { toValue: to, duration: 5200, easing: Easing.inOut(Easing.sin), useNativeDriver: ND });
    const loop = RN.loop(RN.sequence([t(1), t(0)]));
    loop.start();
    return () => loop.stop();
  }, []);
  const ip = (o: any[]) => v.interpolate({ inputRange: [0, 1], outputRange: o });
  // Eigene, abgeschnittene Ebene: Ragen die Kreise über den Kartenrand, würde der Browser die Karte sonst
  // beim Antippen einer Antwort ein Stück verschieben (scrollen), obwohl sie nicht scrollbar sein soll.
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <RN.View style={[S.blob1, { transform: [{ translateX: ip([0, -30]) }, { translateY: ip([0, 24]) }, { scale: ip([1, 1.12]) }] }]} />
      <RN.View style={[S.blob2, { transform: [{ translateX: ip([0, 26]) }, { translateY: ip([0, -18]) }] }]} />
      <RN.View style={[S.blob3, { opacity: ip([0.4, 1]) }]} />
    </View>
  );
}

// Großes Symbol, das schwebt, mit einem Ring, der pulsiert
function Bubble({ icon, size = 120 }: { icon: string; size?: number }) {
  const v = useRef(new RN.Value(0)).current;
  useEffect(() => {
    const t = (to: number) => RN.timing(v, { toValue: to, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: ND });
    const loop = RN.loop(RN.sequence([t(1), t(0)]));
    loop.start();
    return () => loop.stop();
  }, []);
  const box = size * 1.4;
  return (
    <View style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}>
      <RN.View style={{ position: 'absolute', width: box, height: box, borderRadius: box / 2, borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)', opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0.1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.78, 1.02] }) }] }} />
      <RN.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [4, -8] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] }) }] }}>
        <View style={[S.bubble, { width: size, height: size, borderRadius: size / 2 }]}><Ionicons name={icon as any} size={Math.round(size * 0.5)} color="#fff" /></View>
      </RN.View>
    </View>
  );
}

const Chip = ({ k }: { k: string }) => (
  <Rise><View style={S.chip}><Ionicons name={KIND[k][0] as any} size={15} color="#fff" /><Text style={S.chipT}>{KIND[k][1]}</Text></View></Rise>
);

// „Mythos“ oder „Fakt“ knallt wie ein Stempel auf die Karte
function Stamp({ myth }: { myth: boolean }) {
  const v = useRef(new RN.Value(0)).current;
  useEffect(() => { RN.spring(v, { toValue: 1, friction: 5, tension: 160, useNativeDriver: ND }).start(); }, []);
  return (
    <RN.View style={[S.stamp, { backgroundColor: myth ? '#EF5A45' : '#1F9D6B', opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [2.4, 1] }) }, { rotate: '-7deg' }] }]}>
      <Ionicons name={myth ? 'close-circle' : 'checkmark-circle'} size={28} color="#fff" />
      <Text style={S.stampT}>{myth ? 'Mythos' : 'Fakt'}</Text>
    </RN.View>
  );
}
function Myth({ s }: { s: Extract<StorySlide, { k: 'myth' }> }) {
  const [shown, setShown] = useState(false);
  useEffect(() => { const t = setTimeout(() => setShown(true), 1500); return () => clearTimeout(t); }, []);
  return (
    <View style={S.body}>
      <Chip k="myth" />
      <Rise d={120} style={S.claim}>
        <Ionicons name="chatbubble-ellipses" size={26} color="rgba(255,255,255,0.8)" />
        <Text style={S.claimT}>„{s.claim}“</Text>
      </Rise>
      {shown ? <Stamp myth={s.myth} /> : <Rise d={400}><Text style={S.think}>Was meinst du?</Text></Rise>}
      {shown ? <Rise d={250}><Text style={S.p}>{s.x}</Text></Rise> : null}
    </View>
  );
}

// Zahl, die hochzählt (Rechenbeispiel)
function Count({ to, dec = 0, pre = '', post = '' }: { to: number; dec?: number; pre?: string; post?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t0 = Date.now() + 500, dur = 1100;
    const id = setInterval(() => {
      const p = Math.min(1, Math.max(0, (Date.now() - t0) / dur));
      setN(to * (1 - Math.pow(1 - p, 3)));
      if (p >= 1) clearInterval(id);
    }, 33);
    return () => clearInterval(id);
  }, [to]);
  // Passt nicht alles in eine Zeile, steht die Einheit darunter: „über 1.000“, dann „Firmen“.
  // Die Größe hängt an der fertigen Zahl, denn Browser verkleinern zu breite Schrift nicht von allein.
  const below = (pre + fmt(to, dec) + post).length > 10;
  const len = (pre + fmt(to, dec) + (below ? '' : post)).length;
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={[S.big, { fontSize: Math.min(54, Math.floor(500 / len)) }]} numberOfLines={1} adjustsFontSizeToFit>{pre}{fmt(n, dec)}{below ? '' : post}</Text>
      {below ? <Text style={S.unit}>{post.trim()}</Text> : null}
    </View>
  );
}

function Slide({ s }: { s: StorySlide }) {
  if (s.k === 'myth') return <Myth s={s} />;
  if (s.k === 'fact') return (
    <View style={S.body}>
      <Chip k="fact" />
      <PopIn><Bubble icon={s.icon} /></PopIn>
      <Rise d={180}><Text style={S.h}>{s.t}</Text></Rise>
      <Rise d={340}><Text style={S.p}>{s.x}</Text></Rise>
    </View>
  );
  if (s.k === 'calc') return (
    <View style={S.body}>
      <Chip k="calc" />
      <Rise d={100}><Text style={S.h2}>{s.t}</Text></Rise>
      <Rise d={220} style={S.calcFrom}><Text style={S.calcFromT}>{s.a}</Text></Rise>
      <Rise d={340}><Ionicons name="arrow-down" size={30} color="rgba(255,255,255,0.85)" style={{ marginVertical: 6 }} /></Rise>
      <PopIn><Count to={s.b} dec={s.dec} pre={s.pre} post={s.post} /></PopIn>
      <Rise d={900}><Text style={S.p}>{s.x}</Text></Rise>
    </View>
  );
  return (
    <View style={S.body}>
      <Chip k="tip" />
      <Rise d={100}><Text style={S.h2}>{s.t}</Text></Rise>
      <View style={{ alignSelf: 'stretch', marginTop: 6 }}>
        {s.items.map((t, k) => (
          <Rise key={k} d={350 + k * 320} style={S.tipRow}>
            <View style={S.tipIc}><Ionicons name="checkmark" size={18} color="#10201A" /></View>
            <Text style={S.tipT}>{t}</Text>
          </Rise>
        ))}
      </View>
    </View>
  );
}

// Ein Segment des Story-Balkens: füllt sich in ms Millisekunden (ms = 0: kein automatisches Weiter)
function Seg({ st, ms }: { st: number; ms: number }) {
  const v = useRef(new RN.Value(0)).current;
  useEffect(() => {
    const t = (to: number, d: number, easing: any = Easing.out(Easing.cubic)) => RN.timing(v, { toValue: to, duration: d, easing, useNativeDriver: false });
    if (st === 2) t(1, 320).start();
    else if (st === 1 && ms) RN.sequence([t(0, 220), t(1, ms - 220, Easing.linear)]).start();
    else if (st === 1) t(1, 450).start();
    else t(0, 260).start();
    return () => v.stopAnimation();
  }, [st, ms]);
  return <View style={S.seg}><RN.View style={[S.segF, { width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} /></View>;
}

// Ende: Pokal mit Strahlen, Bonus und wann die nächste Story kommt
function Done({ earned, next, onAgain }: { earned: { xp: number; coins: number } | null; next: string; onAgain: () => void }) {
  const rays = useRef(new RN.Value(0)).current;
  const [, tick] = useState(0);
  useEffect(() => {
    const loop = RN.loop(RN.timing(rays, { toValue: 1, duration: 9000, easing: Easing.linear, useNativeDriver: ND }));
    loop.start();
    const id = setInterval(() => tick((n) => n + 1), 30000); // Countdown bis Mitternacht aktuell halten
    return () => { loop.stop(); clearInterval(id); };
  }, []);
  const got = !!earned && (earned.xp > 0 || earned.coins > 0);
  return (
    <View style={S.body}>
      <View style={S.trophyBox}>
        <RN.View pointerEvents="none" style={[S.rays, { transform: [{ rotate: rays.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
          {RAYS.map((r) => <View key={r} style={[S.ray, { transform: [{ rotate: r + 'deg' }] }]} />)}
        </RN.View>
        <PopIn><View style={S.trophy}><Ionicons name="trophy" size={56} color="#fff" /></View></PopIn>
      </View>
      <Rise d={150}><Text style={S.h}>Story geschafft!</Text></Rise>
      {got && earned ? (
        <PopIn style={S.gain}><Ionicons name="sparkles" size={18} color="#3A1C00" /><Text style={S.gainT}>+{earned.xp} XP und +{earned.coins} Münzen</Text></PopIn>
      ) : (
        <Rise d={250}><Text style={S.p}>Den Tagesbonus hast du heute schon bekommen.</Text></Rise>
      )}
      <Rise d={380} style={S.nextBox}><Ionicons name="time" size={17} color="#fff" /><Text style={S.nextT}>Neue Story in {untilMidnight()}</Text></Rise>
      <Rise d={480}><Text style={S.teaser}>Morgen: {next}</Text></Rise>
      <Rise d={560} style={{ alignSelf: 'stretch' }}>
        <SpringPressable onPress={onAgain} style={S.wbtn}><Text style={S.wbtnT}>Nochmal ansehen</Text></SpringPressable>
      </Rise>
    </View>
  );
}

// Die heutige Antwort merken: Wer die Story kurz verlässt, soll die Frage danach nicht nochmal raten können
let kept: { day: number; pick: number } | null = null;
const keptPick = (day: number) => (kept && kept.day === day ? kept.pick : null);

export function Stories({ act, P }: { act: any; P?: any }) {
  const [day, setDay] = useState(today());
  const story = storyFor(day);
  const N = story.slides.length, Q = N, DONE = N + 1; // 0 bis N-1 Karten, Q = Mini-Frage, DONE = fertig
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<number | null>(() => keptPick(day));
  const [earned, setEarned] = useState<{ xp: number; coins: number } | null>(null);
  const [prev, setPrev] = useState<[string, string] | null>(null); // alte Farbe, über der die neue einblendet
  const hv = useHearts();
  const cardH = cardHeight(useWindowDimensions().height);
  const blocked = !(hv.inf || hv.hearts > 0); // ohne Leben ist die Frage gesperrt
  const drag = useRef(new RN.Value(0)).current; // Verschiebung der Karte (folgt dem Finger)
  const fade = useRef(new RN.Value(1)).current; // Durchsichtigkeit des Inhalts
  const bgIn = useRef(new RN.Value(1)).current; // neue Hintergrundfarbe blendet ein
  const busy = useRef(false);
  const live = useRef<any>({});

  // Neuer Tag (Mitternacht, oder die App kommt aus dem Hintergrund): die neue Story laden
  useEffect(() => {
    const check = () => setDay(today());
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    const id = setInterval(check, 30000);
    return () => { sub.remove(); clearInterval(id); };
  }, []);
  const firstDay = useRef(day);
  useEffect(() => {
    if (day === firstDay.current) return;
    firstDay.current = day;
    setI(0); setPick(keptPick(day)); setEarned(null); setPrev(null);
  }, [day]);

  const colsFor = (k: number): [string, string] => (k < N ? (k % 2 ? [story.c[1], story.c[0]] : story.c) : k === Q ? ['#10201A', story.c[1]] : ['#E8A100', '#EF5A45']);

  // Kartenwechsel: Inhalt gleitet raus, die Farbe blendet über, der neue Inhalt gleitet von der Gegenseite rein
  const go = (n: number, dir: number) => {
    busy.current = true;
    RN.parallel([
      RN.timing(drag, { toValue: -dir * SW * 0.5, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: ND }),
      RN.timing(fade, { toValue: 0, duration: 180, useNativeDriver: ND }),
    ]).start(() => {
      setPrev(colsFor(live.current.i));
      bgIn.setValue(0);
      setI(n);
      drag.setValue(dir * SW * 0.5);
      RN.timing(bgIn, { toValue: 1, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: ND }).start();
      RN.parallel([
        RN.timing(drag, { toValue: 0, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: ND }),
        RN.timing(fade, { toValue: 1, duration: 300, useNativeDriver: ND }),
      ]).start(() => { busy.current = false; });
    });
  };
  const nav = (n: number) => {
    if (busy.current || i > Q || n < 0 || n > Q || n === i) return false;
    go(n, n > i ? 1 : -1);
    return true;
  };
  const back = () => RN.parallel([RN.spring(drag, { toValue: 0, friction: 7, useNativeDriver: ND }), RN.timing(fade, { toValue: 1, duration: 150, useNativeDriver: ND })]).start();
  live.current = { i, nav, back };

  // Wischen mit dem Finger: Die Karte folgt dem Finger, beim Loslassen wechselt sie oder federt zurück
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => !busy.current && Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3,
    onPanResponderMove: (_, g) => { if (busy.current) return; drag.setValue(g.dx * 0.7); fade.setValue(1 - Math.min(Math.abs(g.dx) / 320, 0.5)); },
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: (_, g) => {
      const c = live.current;
      const dir = g.dx < -55 || g.vx < -0.45 ? 1 : g.dx > 55 || g.vx > 0.45 ? -1 : 0;
      if (dir && c.nav(c.i + dir)) return;
      c.back();
    },
    onPanResponderTerminate: () => live.current.back(),
  })).current;

  // Karten laufen von allein weiter, jede Kartenart bleibt so lange stehen, wie man zum Lesen braucht
  useEffect(() => {
    if (i >= N) return;
    const id = setTimeout(() => live.current.nav(i + 1), SLIDE_MS[story.slides[i].k]);
    return () => clearTimeout(id);
  }, [i, day]);

  // Mini-Frage: Wahr oder falsch wird wie zwei Antworten behandelt
  const q = story.q;
  const tf = q.type === 'tf';
  const opts = q.type === 'tf' ? ['Wahr', 'Falsch'] : q.o;
  const right = q.type === 'tf' ? (q.a ? 0 : 1) : q.a;
  const solved = pick === right, over = pick !== null; // genau ein Versuch: Nach einer Antwort ist die Frage zu
  // Nach der Antwort nach unten gleiten, damit „Story abschließen“ sofort zu sehen ist (auch auf kleinen Handys)
  const qScroll = useRef<any>(null);
  useEffect(() => { if (!over) return; const t = setTimeout(() => qScroll.current?.scrollToEnd?.({ animated: true }), solved ? 350 : 900); return () => clearTimeout(t); }, [over]);
  // Falsche Antwort kostet auch hier ein Leben (zentrale Regel in lib/hearts.ts). Ohne Leben ist die Frage gesperrt.
  const ans = (k: number) => {
    if (over || keptPick(day) !== null) return; // keptPick sperrt sofort, auch bei zwei ganz schnellen Tipps
    if (!Hearts.canPlay()) { feedback.nope(); return; }
    setPick(k); kept = { day, pick: k };
    sound(k === right ? 'ok' : 'bad');
    if (k !== right) Hearts.miss();
  };
  const finish = async () => {
    if (busy.current) return;
    const r = await act.story();
    setEarned(r ? { xp: r.events.xp, coins: r.events.coins } : { xp: 0, coins: 0 });
    sound('done');
    go(DONE, 1);
  };
  const again = () => { setPick(null); kept = null; go(0, -1); };

  const doneToday = P?.storyDay === day;
  return (
    <View style={[S.card, { height: cardH }]} {...pan.panHandlers}>
      {prev ? <Grad c={prev} /> : null}
      <RN.View style={[StyleSheet.absoluteFill, { opacity: bgIn }]}><Grad c={colsFor(i)} /></RN.View>
      <Blobs />
      <View style={S.segs}>
        {Array.from({ length: N + 1 }).map((_, k) => <Seg key={day + '-' + k} st={i > Q || k < i ? 2 : k === i ? 1 : 0} ms={k < N ? SLIDE_MS[story.slides[k].k] : 0} />)}
      </View>
      <View style={S.top}>
        {i === Q ? (
          <Pressable onPress={() => nav(N - 1)} hitSlop={12} style={S.topIc} accessibilityLabel="Zurück"><Ionicons name="chevron-back" size={20} color="#fff" /></Pressable>
        ) : (
          <View style={S.topIc}><Ionicons name={story.icon as any} size={18} color="#fff" /></View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={S.topT} numberOfLines={1}>{story.title}</Text>
          <Text style={S.topD} numberOfLines={1}>{dateLabel()}</Text>
        </View>
        {doneToday ? <View style={S.doneTag} accessibilityLabel="Tagesbonus geholt"><Ionicons name="checkmark" size={13} color="#fff" /><Text style={S.doneTagT}>Bonus</Text></View> : null}
      </View>

      {/* Die äußere Ebene bleibt stehen (an ihr hängen drag und fade, sonst würde React Native die Animation anhalten),
          die innere wird pro Karte neu aufgebaut, damit die Einblend-Effekte jedes Mal neu starten. */}
      <RN.View style={[S.slide, { opacity: fade, transform: [{ translateX: drag }] }]}>
        <View key={day + '-' + i} style={{ flex: 1 }}>
        {i < N ? <Slide s={story.slides[i]} /> : null}
        {i === Q ? (
          <ScrollView ref={qScroll} contentContainerStyle={S.qbody} showsVerticalScrollIndicator={false}>
            <Chip k="q" />
            <Rise d={100}><Text style={S.qh}>{q.q}</Text></Rise>
            {opts.map((o, k) => (
              <Rise key={o} d={220 + k * 90}>
                <Choice
                  letter={tf ? (k ? 'F' : 'W') : 'ABC'[k]} text={o} disabled={over || blocked}
                  state={!over ? '' : k === right ? 'ok' : pick === k ? 'bad' : 'dim'}
                  onPress={() => ans(k)}
                />
              </Rise>
            ))}
            {over ? (
              <PopIn style={S.okBox}>
                <View style={S.okRow}><Ionicons name={solved ? 'checkmark-circle' : 'heart-dislike'} size={22} color={solved ? '#fff' : '#FFD1CA'} /><Text style={S.okH}>{solved ? 'Richtig!' : 'Leider falsch.' + (hv.inf ? '' : ' -1 Leben')}</Text></View>
                <Text style={S.okP}>{solved ? q.why : whyAfterMiss(q.why)}</Text>
                <SpringPressable onPress={finish} style={S.wbtn}><Text style={S.wbtnT}>Story abschließen</Text></SpringPressable>
              </PopIn>
            ) : blocked ? (
              <PopIn style={S.noLives}>
                <Ionicons name="heart-dislike" size={22} color="#fff" />
                <Text style={S.noLivesT}>Keine Leben mehr. Die Frage ist gerade gesperrt. Alle 15 Minuten kommt ein Leben zurück, oder du füllst sie im Shop mit Münzen auf.</Text>
              </PopIn>
            ) : null}
          </ScrollView>
        ) : null}
        {i === DONE ? <Done earned={earned} next={storyFor(day + 1).title} onAgain={again} /> : null}
        </View>
      </RN.View>

      {i < N ? (
        <>
          <View style={S.zones}>
            <Pressable style={{ flex: 1 }} onPress={() => nav(i - 1)} accessibilityLabel="Zurück" />
            <Pressable style={{ flex: 2 }} onPress={() => nav(i + 1)} accessibilityLabel="Weiter" />
          </View>
          <Text style={S.hint}>Tippe rechts für weiter, links für zurück</Text>
        </>
      ) : null}
    </View>
  );
}

const mkS = () => StyleSheet.create({
  // Im Browser „clip“ statt „hidden“: Dann ist die Karte kein Scroll-Bereich und kann nicht verrutschen
  card: { borderRadius: 32, overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as any },
  blob1: { position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(255,255,255,0.10)', top: -90, right: -80 },
  blob2: { position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.08)', bottom: -60, left: -60 },
  blob3: { position: 'absolute', width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(255,255,255,0.07)', top: '42%', left: -30 },
  segs: { position: 'absolute', top: 14, left: 14, right: 14, flexDirection: 'row', gap: 5, zIndex: 5 },
  seg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  segF: { height: '100%', backgroundColor: '#fff', borderRadius: 3 },
  top: { position: 'absolute', top: 30, left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 10, zIndex: 6 },
  topIc: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  topT: { color: '#fff', fontSize: 15.5, fontWeight: '900' },
  topD: { color: 'rgba(255,255,255,0.78)', fontSize: 12.5, fontWeight: '700' },
  doneTag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 99, paddingVertical: 5, paddingHorizontal: 10 },
  doneTagT: { color: '#fff', fontSize: 12, fontWeight: '800' },
  slide: { flex: 1, paddingTop: 76 },
  body: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, paddingBottom: 34 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.22)', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99, alignSelf: 'center' },
  chipT: { color: '#fff', fontWeight: '800', fontSize: 13.5 },
  bubble: { backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  h: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: -0.8, textAlign: 'center', marginTop: 4 },
  h2: { color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: -0.5, lineHeight: 30, textAlign: 'center', marginTop: 14 },
  p: { color: 'rgba(255,255,255,0.95)', fontSize: 18, lineHeight: 26, textAlign: 'center', marginTop: 10, fontWeight: '600' },
  claim: { alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 24, padding: 18, marginTop: 18, alignItems: 'center', gap: 8 },
  claimT: { color: '#fff', fontSize: 22, fontWeight: '900', lineHeight: 29, textAlign: 'center' },
  think: { color: 'rgba(255,255,255,0.82)', fontSize: 15.5, fontWeight: '800', marginTop: 20 },
  stamp: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 18, marginTop: 18, borderWidth: 3, borderColor: 'rgba(255,255,255,0.85)' },
  stampT: { color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: 0.3 },
  calcFrom: { backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 16, marginTop: 14 },
  calcFromT: { color: '#fff', fontSize: 17.5, fontWeight: '800', textAlign: 'center' },
  unit: { color: '#fff', fontSize: 24, fontWeight: '900', marginTop: -4 },
  big: { color: '#fff', fontSize: 54, fontWeight: '900', letterSpacing: -2, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.25)', textShadowRadius: 12, textShadowOffset: { width: 0, height: 4 } },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 18, padding: 12, marginTop: 10 },
  tipIc: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  tipT: { flex: 1, color: '#fff', fontSize: 16.5, fontWeight: '800', lineHeight: 22 },
  zones: { position: 'absolute', top: 76, left: 0, right: 0, bottom: 0, flexDirection: 'row' },
  hint: { position: 'absolute', bottom: 12, left: 0, right: 0, textAlign: 'center', color: 'rgba(255,255,255,0.65)', fontSize: 12.5, fontWeight: '700' },
  qbody: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingTop: 6, paddingBottom: 22 },
  qh: { color: '#fff', fontSize: 21, fontWeight: '900', lineHeight: 27, letterSpacing: -0.4, textAlign: 'center', marginTop: 10, marginBottom: 2 },
  okBox: { backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 20, padding: 14, marginTop: 14 },
  okRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  okH: { color: '#fff', fontSize: 18, fontWeight: '900' },
  okP: { color: 'rgba(255,255,255,0.92)', fontSize: 15.5, lineHeight: 21, marginTop: 4, fontWeight: '600' },
  noLives: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(239,90,69,0.92)', borderRadius: 18, padding: 14, marginTop: 14 },
  noLivesT: { flex: 1, color: '#fff', fontSize: 14.5, fontWeight: '800', lineHeight: 20 },
  wbtn: { backgroundColor: '#fff', borderRadius: 18, paddingVertical: 14, alignItems: 'center', marginTop: 14 },
  wbtnT: { color: '#10201A', fontWeight: '900', fontSize: 17 },
  trophyBox: { width: 200, height: 150, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  ray: { position: 'absolute', width: 9, height: 220, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.16)' },
  trophy: { width: 108, height: 108, borderRadius: 54, backgroundColor: 'rgba(255,255,255,0.22)', borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
  gain: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFE38A', borderRadius: 99, paddingVertical: 9, paddingHorizontal: 16, marginTop: 12 },
  gainT: { color: '#3A1C00', fontWeight: '900', fontSize: 15.5 },
  nextBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14, marginTop: 14 },
  nextT: { color: '#fff', fontWeight: '800', fontSize: 14.5 },
  teaser: { color: 'rgba(255,255,255,0.85)', fontSize: 14.5, fontWeight: '700', marginTop: 8, textAlign: 'center' },
});
let S: any;
onStyles(() => { S = mkS(); });
