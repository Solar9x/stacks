'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { Grad } from './ThemeArt';
import { C, prefs } from '../lib/feedback';

// Baukasten für alle Quizfragen im Lernpfad, egal welches Kapitel und welcher Fragetyp:
//   A/B/C (AnswerBar), Wahr/Falsch (TfTile), Lückentext und Zuordnen (KeyShell, StateFx in Questions.tsx).
// Alles läuft über transform und opacity direkt auf dem UI-Thread, deshalb ruckelt es auch dann nicht, wenn React gerade neu zeichnet.
// Boss-Fight und Story nutzen weiter den neutralen Knopf Choice aus Extras.
// Ist auf dem Gerät „Bewegung reduzieren“ an, springen alle Animationen direkt ans Ziel (macht Reanimated selbst).

export type Hit = 'ok' | 'bad';
// ok = richtig gewählt, bad = falsch gewählt (blitzt rot auf und wird dann blass), sol = Lösung nach einem Fehler, dim = blass
export type FxState = '' | 'ok' | 'bad' | 'sol' | 'dim';
export const FLASH = 700; // so lange bleibt eine falsche Antwort rot, danach leuchtet nur noch die Lösung

// Farbe und Unterkante je Platz (A, B, C, D). Sie hängen nur am Platz und verraten nichts über die Lösung.
const COLORS: [string, string][] = [['#2F80ED', '#1F5FBF'], ['#EF5A45', '#C23F2E'], ['#E8A100', '#B87F00'], ['#6F7A72', '#4F5A54']];
const OK: [string, string] = ['#17A567', '#0F7A4B'], BAD: [string, string] = ['#C62F26', '#8A1C16'];
const GLOW = '#3BE08F';
const EDGE = 5; // so tief lässt sich eine Taste eindrücken
export const STEP = 60; // Versatz in ms zwischen Frage, A, B und C
const out = Easing.out(Easing.cubic);
const t = (to: number, duration: number) => withTiming(to, { duration, easing: out });

// ---------- Auftritt ----------
// Gleitet von unten herein und federt weich aus. delay = Verzögerung in ms
export function RiseIn({ delay = 0, from = 38, children, style }: { delay?: number; from?: number; children: any; style?: any }) {
  const y = useSharedValue(from), o = useSharedValue(0), s = useSharedValue(0.95);
  useEffect(() => {
    const spring = { damping: 14, stiffness: 190, mass: 0.7 };
    y.value = withDelay(delay, withSpring(0, spring));
    s.value = withDelay(delay, withSpring(1, spring));
    o.value = withDelay(delay, t(1, 220));
  }, []);
  const a = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }, { scale: s.value }] }));
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

// ---------- Effekte einer Antwort ----------
type Fx = {
  press: SharedValue<number>; ok: SharedValue<number>; bad: SharedValue<number>; dim: SharedValue<number>;
  x: SharedValue<number>; pop: SharedValue<number>; halo: SharedValue<number>; shine: SharedValue<number>; mark: SharedValue<number>;
  hit: (h: Hit) => void;
};
// hit() startet Richtig oder Falsch sofort beim Antippen, ohne auf das Neuzeichnen zu warten.
// Ändert sich state von außen (z. B. die Lücken nach „Prüfen“), startet derselbe Effekt von selbst.
export function useAnswerFx(state: FxState): Fx {
  const press = useSharedValue(0), ok = useSharedValue(0), bad = useSharedValue(0), dim = useSharedValue(0);
  const x = useSharedValue(0), pop = useSharedValue(1), halo = useSharedValue(0), shine = useSharedValue(0), mark = useSharedValue(0);
  const last = useRef<FxState>('');
  const hit = (h: Hit) => {
    last.current = h;
    const jump = withSpring(1, { damping: 9, stiffness: 300, mass: 0.5 });
    if (h === 'ok') {
      mark.value = jump; dim.value = t(0, 120);
      ok.value = t(1, 120); bad.value = t(0, 120);
      pop.value = withSequence(t(1.05, 110), withSpring(1, { damping: 8, stiffness: 260, mass: 0.6 }));
      halo.value = withSequence(t(1, 140), t(0.4, 800));
      shine.value = 0;
      shine.value = withDelay(90, withTiming(1, { duration: 620, easing: Easing.inOut(Easing.quad) }));
    } else {
      ok.value = t(0, 110);
      bad.value = withSequence(t(1, 110), withDelay(FLASH, t(0, 260)));
      mark.value = jump; // das X bleibt stehen, damit man seine eigene Wahl wiederfindet
      dim.value = withDelay(FLASH + 110, t(1, 320));
      // Kurz nach links gestoßen, dann schwingt der Balken wie an einer Feder aus
      x.value = withSequence(t(-10, 45), withSpring(0, { damping: 7, stiffness: 900, mass: 0.5 }));
    }
  };
  useEffect(() => {
    if (state === last.current) return;
    if (state === 'ok' || state === 'bad') { hit(state); return; }
    if (state === 'sol') {
      // Die Lösung nach einem Fehler: wird ruhig grün und leuchtet zweimal auf, ohne den Jubel von „Richtig“
      ok.value = t(1, 240); bad.value = t(0, 120); dim.value = t(0, 120);
      mark.value = withDelay(80, withSpring(1, { damping: 12, stiffness: 240, mass: 0.5 }));
      halo.value = withSequence(t(1, 260), t(0.35, 420), t(0.9, 380), t(0.4, 600));
    } else {
      if (last.current) { ok.value = t(0, 200); bad.value = t(0, 200); halo.value = t(0, 200); mark.value = t(0, 160); }
      dim.value = t(state === 'dim' ? 1 : 0, 320);
    }
    last.current = state;
  }, [state]);
  return { press, ok, bad, dim, x, pop, halo, shine, mark, hit };
}

// Bewegung der ganzen Antwort plus grüner Schein dahinter
function FxBox({ fx, radius, children, style }: { fx: Fx; radius: number; children: any; style?: any }) {
  const { press, dim, x, pop, halo } = fx;
  const body = useAnimatedStyle(() => ({ opacity: 1 - dim.value * 0.65, transform: [{ translateX: x.value }, { scale: pop.value * (1 - press.value * 0.04) * (1 - dim.value * 0.035) }] }));
  const glow = useAnimatedStyle(() => ({ opacity: halo.value }));
  return (
    <Animated.View style={[style, body]}>
      <Animated.View pointerEvents="none" style={[st.glow, { borderRadius: radius }, glow]} />
      {children}
    </Animated.View>
  );
}
// Nur die Effekte, ohne Taste (für die Lücken im Lückentext)
export function StateFx({ state, radius, children, style }: { state: FxState; radius: number; children: any; style?: any }) {
  return <FxBox fx={useAnswerFx(state)} radius={radius} style={style}>{children}</FxBox>;
}

// ---------- Taste ----------
// Eine Taste mit Tiefe: Die Fläche sinkt in ihre Unterkante und federt zurück. Auch ein ganz kurzer Tipp drückt sie voll ein.
// onPress darf 'ok' oder 'bad' zurückgeben, dann startet der passende Effekt sofort.
export function KeyShell({ fx, base, edge, okColor = OK, radius = 18, border, disabled, label, onPress, face, children }: {
  fx: Fx; base: string; edge: string; okColor?: [string, string]; radius?: number; border?: string; disabled?: boolean; label?: string;
  onPress: () => Hit | null | void; face?: any; children: any;
}) {
  const { press, ok, bad, shine } = fx;
  const hover = useSharedValue(0), w = useSharedValue(0);
  // Wird die Taste gesperrt, während sie gedrückt ist, kommt sie trotzdem wieder hoch
  const release = () => { press.value = withSequence(withTiming(1, { duration: 60 }), withSpring(0, { damping: 9, stiffness: 420, mass: 0.5 })); };
  const down = useRef(false);
  useEffect(() => { if (disabled && down.current) { down.current = false; release(); } }, [disabled]);

  const sink = useAnimatedStyle(() => ({ transform: [{ translateY: press.value * (EDGE - 1) }] }));
  const okA = useAnimatedStyle(() => ({ opacity: ok.value }));
  const badA = useAnimatedStyle(() => ({ opacity: bad.value }));
  const line = useAnimatedStyle(() => ({ opacity: 1 - Math.max(ok.value, bad.value) })); // Rand verschwindet unter Grün oder Rot
  const shade = useAnimatedStyle(() => ({ opacity: Math.max(0, press.value) * 0.16 }));
  const light = useAnimatedStyle(() => ({ opacity: hover.value * 0.1 }));
  const drop = useAnimatedStyle(() => ({ opacity: 1 - Math.max(0, press.value) * 0.75 }));
  const sweep = useAnimatedStyle(() => ({ opacity: shine.value > 0 && shine.value < 1 ? 1 : 0, transform: [{ translateX: -130 + shine.value * (w.value + 170) }, { skewX: '-18deg' }] }));

  return (
    <FxBox fx={fx} radius={radius}>
      <Animated.View pointerEvents="none" style={[st.drop, { borderRadius: radius, backgroundColor: edge }, drop]} />
      <Pressable
        {...(Platform.OS === 'web' ? ({ delayPressIn: 0 } as any) : null)} // im Browser wartet Pressable sonst 50 ms, bis die Taste einsinkt
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!disabled }}
        style={Platform.OS === 'web' ? ({ cursor: disabled ? 'default' : 'pointer' } as any) : null}
        onHoverIn={() => { hover.value = withTiming(1, { duration: 140 }); }}
        onHoverOut={() => { hover.value = withTiming(0, { duration: 200 }); }}
        onPressIn={() => { down.current = true; press.value = withSpring(1, { damping: 30, stiffness: 900, mass: 0.5 }); }}
        onPressOut={() => { if (down.current) { down.current = false; release(); } }}
        onPress={() => { const h = onPress(); if (h) fx.hit(h); }}
      >
        <View style={[st.edge, { backgroundColor: edge, borderRadius: radius }]}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: okColor[1] }, okA]} />
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: BAD[1] }, badA]} />
        </View>
        <Animated.View onLayout={(e) => { w.value = e.nativeEvent.layout.width; }} style={[st.face, { backgroundColor: base, borderRadius: radius }, face, sink]}>
          {border ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 1.5, borderColor: border, borderRadius: radius }, line]} /> : null}
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: okColor[0] }, okA]} />
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: BAD[0] }, badA]} />
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#fff' }, light]} />
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, shade]} />
          {/* Lichtstreifen, der bei „Richtig“ einmal über den Balken zieht */}
          <Animated.View pointerEvents="none" style={[st.sweep, sweep]}><View style={st.sweepMid}><View style={st.sweepIn} /></View></Animated.View>
          {children}
        </Animated.View>
      </Pressable>
    </FxBox>
  );
}

// Abzeichen, das sich verwandelt: Buchstabe (oder Symbol) dreht sich weg, Häkchen oder X springt herein
function Morph({ fx, size, children, tile }: { fx: Fx; size: number; children: any; tile?: string }) {
  const { mark, ok } = fx;
  const before = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - mark.value * 1.6), transform: [{ rotate: mark.value * 70 + 'deg' }, { scale: Math.max(0, 1 - mark.value * 0.7) }] }));
  const after = useAnimatedStyle(() => ({ opacity: Math.min(1, mark.value * 2), transform: [{ rotate: (1 - mark.value) * -70 + 'deg' }, { scale: mark.value }] }));
  const okI = useAnimatedStyle(() => ({ opacity: ok.value > 0 ? 1 : 0 }));
  const badI = useAnimatedStyle(() => ({ opacity: ok.value > 0 ? 0 : 1 }));
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[st.mid, { borderRadius: size / 3, backgroundColor: tile }, before]}>{children}</Animated.View>
      <Animated.View style={[st.mid, { borderRadius: size / 2, backgroundColor: '#fff' }, after]}>
        <Animated.View style={[st.mid, okI]}><Ionicons name="checkmark-sharp" size={size * 0.68} color={OK[0]} /></Animated.View>
        <Animated.View style={[st.mid, badI]}><Ionicons name="close-sharp" size={size * 0.68} color={BAD[0]} /></Animated.View>
      </Animated.View>
    </View>
  );
}

// Kleines Schild, das kurz nach oben wegschwebt. Es liegt über der Antwort und fängt keine Berührungen ab.
export function XpFloat({ text }: { text: string }) {
  const y = useSharedValue(16), o = useSharedValue(0), s = useSharedValue(0.5);
  useEffect(() => {
    s.value = withDelay(120, withSpring(1, { damping: 9, stiffness: 280, mass: 0.5 }));
    o.value = withDelay(120, withSequence(t(1, 130), withDelay(560, t(0, 320))));
    y.value = withDelay(120, withTiming(-40, { duration: 1050, easing: out }));
  }, []);
  const a = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }, { scale: s.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[st.xp, { backgroundColor: C.lime }, a]}>
      <Ionicons name="flash" size={14} color={C.onLime} /><Text style={[st.xpT, { color: C.onLime }]}>{text}</Text>
    </Animated.View>
  );
}

// ---------- A / B / C ----------
export function AnswerBar({ i, text, state, xp, disabled, onPress }: { i: number; text: string; state: FxState; xp: string; disabled?: boolean; onPress: () => Hit | null }) {
  const fx = useAnswerFx(state);
  const [base, edge] = COLORS[i % COLORS.length];
  return (
    <RiseIn delay={STEP * (i + 1)} style={{ marginTop: 12, zIndex: state === 'ok' ? 5 : 0 }}>
      <KeyShell fx={fx} base={base} edge={edge} disabled={disabled} onPress={onPress} face={st.bar}
        label={'ABCD'[i] + ': ' + text + (state === 'ok' ? ', richtig' : state === 'bad' ? ', falsch' : state === 'sol' ? ', das ist die Lösung' : '')}>
        <Morph fx={fx} size={36} tile="rgba(255,255,255,0.24)"><Text style={st.letterT}>{'ABCD'[i]}</Text></Morph>
        <Text style={st.text}>{text}</Text>
      </KeyShell>
      {state === 'ok' ? <XpFloat text={xp} /> : null}
    </RiseIn>
  );
}

// ---------- Wahr / Falsch ----------
export function TfTile({ v, state, xp, disabled, onPress }: { v: boolean; state: FxState; xp: string; disabled?: boolean; onPress: () => Hit | null }) {
  const fx = useAnswerFx(state), on = state === 'ok' || state === 'sol';
  return (
    <RiseIn delay={STEP * (v ? 1 : 2)} style={{ flex: 1, zIndex: state === 'ok' ? 5 : 0 }}>
      <KeyShell fx={fx} base={C.tile} edge={prefs.dark ? '#0E1311' : C.tile3} border={C.line} radius={20} disabled={disabled} onPress={onPress} face={st.tf}
        label={(v ? 'Wahr' : 'Falsch') + (state === 'ok' ? ', richtig gewählt' : state === 'bad' ? ', falsch gewählt' : state === 'sol' ? ', das ist die Lösung' : '')}>
        {/* Die Farbe gehört zum Symbol (Wahr/Falsch) und verrät nicht die Lösung */}
        <Morph fx={fx} size={44}><Ionicons name={v ? 'checkmark-circle' : 'close-circle'} size={42} color={v ? C.mint : C.coral} /></Morph>
        <Text style={[st.tfT, { color: on ? '#fff' : C.ink }]}>{v ? 'Wahr' : 'Falsch'}</Text>
      </KeyShell>
      {state === 'ok' ? <XpFloat text={xp} /> : null}
    </RiseIn>
  );
}

// ---------- Leben oben rechts ----------
// hits = Fehler in dieser Lektion. Steigt die Zahl, bekommt das Herz einen Treffer; „-1“ erscheint nur, wenn wirklich ein Leben weg ist.
// inf = „Unendlich Leben“ aus dem Entwickler-Modus: dann steht dort ein Unendlich-Zeichen statt einer Zahl, die nie sinkt.
export function QuizHeart({ hearts, hits, inf, style }: { hearts: number; hits: number; inf?: boolean; style: any }) {
  const s = useSharedValue(1), r = useSharedValue(0), wave = useSharedValue(1), red = useSharedValue(0);
  const prev = useRef({ hearts, hits });
  const [lost, setLost] = useState(0);
  useEffect(() => {
    const p = prev.current;
    prev.current = { hearts, hits };
    if (hearts < p.hearts) setLost((n) => n + 1);
    if (hits <= p.hits) return;
    s.value = withSequence(t(1.55, 90), t(0.8, 110), withSpring(1, { damping: 6, stiffness: 260, mass: 0.5 }));
    r.value = withSequence(t(-18, 70), withSpring(0, { damping: 5, stiffness: 500, mass: 0.5 }));
    wave.value = 0; wave.value = t(1, 620);
    red.value = withSequence(t(1, 80), t(0, 500));
  }, [hits, hearts]);
  const heart = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { rotate: r.value + 'deg' }] }));
  const ring = useAnimatedStyle(() => ({ opacity: (1 - wave.value) * 0.7, transform: [{ scale: 0.5 + wave.value * 1.7 }] }));
  const hot = useAnimatedStyle(() => ({ opacity: red.value }));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessibilityLabel={inf ? 'Unendlich Leben' : hearts + ' Leben'}>
      <View>
        <Animated.View pointerEvents="none" style={[st.wave, ring]} />
        <Animated.View style={heart}>
          <Ionicons name="heart" size={20} color="#FF8A7A" />
          <Animated.View style={[StyleSheet.absoluteFill, hot]}><Ionicons name="heart" size={20} color="#FF2D2D" /></Animated.View>
        </Animated.View>
        {lost ? <MinusOne key={lost} /> : null}
      </View>
      {inf ? <Ionicons name="infinite" size={20} color="#FF8A7A" /> : <Text style={style}>{hearts}</Text>}
    </View>
  );
}
function MinusOne() {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withTiming(1, { duration: 900, easing: out }); }, []);
  const a = useAnimatedStyle(() => ({ opacity: p.value < 0.15 ? p.value / 0.15 : 1 - (p.value - 0.15) / 0.85, transform: [{ translateY: 10 + p.value * 20 }] }));
  return <Animated.View pointerEvents="none" style={[st.minus, a]}><Text style={st.minusT}>-1</Text></Animated.View>;
}

// ---------- Fortschritt oben ----------
// Läuft vom letzten Stand weiter und leuchtet kurz auf, wenn es vorangeht. value = 0 bis 100
export function QuizProgress({ value }: { value: number }) {
  const prev = useRef(value);
  const p = useSharedValue(value / 100), glow = useSharedValue(0), w = useSharedValue(0);
  useEffect(() => {
    if (value === prev.current) return;
    prev.current = value;
    p.value = withSpring(Math.min(1, value / 100), { damping: 20, stiffness: 120, mass: 0.8 });
    glow.value = withSequence(t(0.6, 160), t(0, 650));
  }, [value]);
  // Der volle Balken wird verschoben statt in der Breite geändert, das läuft flüssiger
  const fill = useAnimatedStyle(() => ({ opacity: w.value ? 1 : 0, transform: [{ translateX: (Math.min(1, p.value) - 1) * w.value }] }));
  const light = useAnimatedStyle(() => ({ opacity: glow.value }));
  return (
    <View onLayout={(e) => { w.value = e.nativeEvent.layout.width; }} style={[st.track, { backgroundColor: C.line }]}>
      <Animated.View style={[st.fill, fill]}>
        <Grad colors={C.bar} from={Math.min(0.9, 1 - value / 100)} />
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#fff' }, light]} />
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  glow: { position: 'absolute', top: 2, left: 2, right: 2, bottom: 2, backgroundColor: GLOW, shadowColor: GLOW, shadowOpacity: 1, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } },
  drop: { position: 'absolute', top: EDGE * 2, left: 2, right: 2, bottom: 0, shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 8, shadowOffset: { width: 0, height: 5 } },
  edge: { position: 'absolute', top: EDGE * 2, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  face: { marginBottom: EDGE, overflow: 'hidden' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingVertical: 14, paddingHorizontal: 14 },
  tf: { alignItems: 'center', gap: 8, paddingVertical: 22 },
  tfT: { fontSize: 20, fontWeight: '900' },
  mid: { ...({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const), alignItems: 'center', justifyContent: 'center' },
  letterT: { color: '#fff', fontWeight: '900', fontSize: 16 },
  text: { flex: 1, color: '#fff', fontSize: 17, fontWeight: '800', lineHeight: 23 },
  sweep: { position: 'absolute', top: -20, bottom: -20, left: 0, width: 110, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center' },
  sweepMid: { flex: 1, width: 62, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center' },
  sweepIn: { flex: 1, width: 22, backgroundColor: 'rgba(255,255,255,0.35)' },
  xp: { position: 'absolute', right: 10, top: -12, zIndex: 10, flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 99, paddingVertical: 5, paddingHorizontal: 11, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
  xpT: { fontSize: 14.5, fontWeight: '900' },
  wave: { position: 'absolute', top: -2, left: -2, width: 24, height: 24, borderRadius: 12, borderWidth: 2.5, borderColor: '#FF4B3E' },
  minus: { position: 'absolute', top: 8, left: -3, width: 26, alignItems: 'center' },
  minusT: { color: '#FF5A4D', fontSize: 14, fontWeight: '900' },
  track: { height: 12, borderRadius: 9, overflow: 'hidden', marginBottom: 6 },
  fill: { width: '100%', height: '100%', borderRadius: 9, overflow: 'hidden' },
});
