'use no memo'; // Damit sich der Dark Mode sofort überall ändert
// Kauf- und Verkaufs-Fenster unter „Märkte“: fährt von unten herein, erklärt in zwei kurzen Sätzen, was passiert,
// und zeigt nach dem Kauf ein Häkchen. Danach schließt es sich von selbst. Es gibt nur Spielgeld, nie echtes Geld.
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { PullRoot, PullZone, usePullNative, usePullWeb } from './Pull';
import { C, feedback, onStyles } from '../lib/feedback';
import { money } from '../lib/format';
import { pieces } from '../lib/marketLearn';
import type { Starter } from '../lib/starters';

// side = kaufen oder verkaufen, eur = Betrag in Euro, sh = Stückzahl, px = Kurs in Euro, cost = beim Verkauf: was man bezahlt hatte
// have = Stück, die schon im Depot liegen (beim Nachkaufen zeigt das Häkchen dann die neue Gesamtmenge)
export type TradeAsk = { side: 'buy' | 'sell'; x: Starter; eur: number; sh: number; px: number; cost?: number; have?: number };

const SHEET_SPRING = { damping: 22, stiffness: 220, mass: 0.7 };
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const WEB = Platform.OS === 'web';
const ONE: Record<string, string> = { stock: 'Eine ganze Aktie', etf: 'Ein ganzer Anteil', crypto: 'Ein ganzer Bitcoin' };
const ONE1: Record<string, string> = { stock: 'Eine Aktie', etf: 'Ein Anteil', crypto: 'Ein Bitcoin' };
const PART: Record<string, string> = { stock: 'einer Aktie', etf: 'eines Anteils', crypto: 'eines Bitcoins' };

// Bruchstücke in einem Satz: Man muss keine ganze Aktie kaufen
export function pieceText(x: Starter, eur: number, sh: number, px: number): string {
  const n = Math.floor(sh + 1e-9), part = sh - n > 0.005;
  if (n === 0) return ONE[x.kind] + ' kostet gerade ' + money(px) + '. Für ' + money(eur) + ' bekommst du ein Stück davon, ein sogenanntes Bruchstück.';
  if (!part) return ONE1[x.kind] + ' kostet gerade ' + money(px) + '. Für ' + money(eur) + ' bekommst du also ' + pieces(x, sh) + '.';
  return ONE1[x.kind] + ' kostet gerade ' + money(px) + '. Die Zahl hinter dem Komma ist ein Bruchstück, also ein Teil ' + PART[x.kind] + '.';
}
// Verkauf: Plus oder Minus wird erst jetzt endgültig
export function sellText(cost: number, eur: number): string {
  const g = Math.round((eur - cost) * 100) / 100;
  if (Math.abs(g) < 0.01) return 'Bezahlt hattest du ' + money(cost) + '. Du bekommst ungefähr genauso viel zurück.';
  return 'Bezahlt hattest du ' + money(cost) + '. Das ' + (g > 0 ? 'Plus' : 'Minus') + ' von ' + money(Math.abs(g)) + ' wird mit dem Verkauf endgültig.';
}

export function TradeSheet({ ask, onConfirm, onClose, onOpen }: {
  ask: TradeAsk | null;
  onConfirm: (a: TradeAsk) => string | null; // null = hat geklappt, sonst der Fehlertext
  onClose: () => void;
  onOpen?: (open: boolean) => void; // meldet MainApp, dass ein Fenster offen ist (dann warten Abzeichen-Fenster)
}) {
  const [shown, setShown] = useState<TradeAsk | null>(ask);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const y = useSharedValue(520), fade = useSharedValue(0), ok = useSharedValue(0), ring = useSharedValue(0);
  const timer = useRef<any>(null);
  const cb = useRef({ onOpen, onClose });
  cb.current = { onOpen, onClose };

  useEffect(() => {
    if (ask) {
      clearTimeout(timer.current);
      setShown(ask); setDone(false); setErr(null);
      ok.value = 0; ring.value = 0;
      cb.current.onOpen?.(true);
      fade.value = withTiming(1, { duration: 200, easing: EASE_OUT });
      y.value = reduced ? 0 : 520;
      if (!reduced) y.value = withSpring(0, SHEET_SPRING);
      return;
    }
    if (!shown) return;
    fade.value = withTiming(0, { duration: 200, easing: EASE_OUT });
    if (!reduced) y.value = withTiming(520, { duration: 240, easing: EASE_OUT });
    const t = setTimeout(() => { setShown(null); cb.current.onOpen?.(false); }, 250);
    return () => clearTimeout(t);
  }, [ask]);
  // Verschwindet die Seite mit offenem Fenster, gilt das Fenster als zu
  useEffect(() => () => { clearTimeout(timer.current); if (shown) cb.current.onOpen?.(false); }, []);

  // Ziehen nach unten am Griff oder an der Kopfzeile heißt Abbrechen (Regeln in Pull.tsx). Während nach dem Kauf das Häkchen kommt, nicht.
  const live = useRef({ done });
  live.current.done = done;
  const pullClose = () => { if (!live.current.done) cb.current.onClose(); };
  const pullW = usePullWeb(pullClose, { on: !!shown && !done, key: shown });
  const pan = usePullNative(y, pullClose, { on: !!shown && !done, key: shown });
  const ins = useSafeAreaInsets();
  const back = useAnimatedStyle(() => ({ opacity: fade.value * (1 - Math.min(1, Math.max(0, y.value) / 600)) })); // wird beim Ziehen heller
  const card = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: reduced ? fade.value : 1 }));
  const okLayer = useAnimatedStyle(() => ({ opacity: ok.value > 0 ? Math.min(1, ok.value * 1.6) : 0 }));
  const okIc = useAnimatedStyle(() => ({ transform: [{ scale: reduced ? 1 : 0.6 + 0.4 * ok.value }] }));
  const okRing = useAnimatedStyle(() => ({ opacity: 0.45 * (1 - ring.value), transform: [{ scale: 1 + 0.7 * ring.value }] }));

  if (!shown) return null;
  const a = shown, buy = a.side === 'buy';
  const close = () => { if (!done) onClose(); };
  const go = () => {
    if (done) return;
    const e = onConfirm(a);
    if (e) { setErr(e); feedback.bad(); return; }
    setDone(true); feedback.ok();
    // Häkchen: springt kurz auf, ein Ring leuchtet einmal nach außen
    ok.value = withSpring(1, { damping: 11, stiffness: 190, mass: 0.7 });
    ring.value = reduced ? 1 : withDelay(80, withTiming(1, { duration: 650, easing: EASE_OUT }));
    timer.current = setTimeout(() => cb.current.onClose(), 1350);
  };
  const of = (sh: number) => (a.x.kind === 'crypto' ? pieces(a.x, sh) : pieces(a.x, sh) + ' von ' + a.x.name);
  const what = of(a.sh);
  const okText = !buy ? money(a.eur) + ' Spielgeld sind wieder frei.' : a.have ? 'Jetzt hast du ' + of(a.have + a.sh) + '.' : 'Jetzt in deinem Depot: ' + what + '.';

  return (
    <Modal visible transparent animationType="none" onRequestClose={close} statusBarTranslucent>
      <PullRoot style={{ flex: 1 }}>
      <View ref={pullW.dim} style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <Animated.View style={[S.back, back]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Abbrechen" />
        </Animated.View>
      </View>
      <View style={S.wrap} pointerEvents="box-none">
        <View ref={pullW.sheet}>
        <Animated.View style={[S.card, card, WEB && { paddingBottom: 22 + ins.bottom }]}>
          <PullZone pan={pan} zone={pullW.zone} style={S.zone}>
          <View style={S.grip} />
          <View style={S.head}>
            <View style={[S.ic, !buy && { backgroundColor: C.tile2 }]}><Ionicons name={(buy ? 'cart' : 'cash') as any} size={24} color={buy ? C.onAccent : C.ink} /></View>
            <View style={{ flex: 1 }}>
              <Text style={S.k}>{buy ? 'KAUFEN MIT SPIELGELD' : 'VERKAUFEN'}</Text>
              <Text style={S.h} numberOfLines={2}>{buy ? a.x.name : 'Alles von ' + a.x.name + ' verkaufen?'}</Text>
            </View>
          </View>
          </PullZone>

          <View style={S.sum}>
            <View style={{ flex: 1 }}>
              <Text style={S.sumL}>{buy ? 'DU ZAHLST' : 'DU GIBST AB'}</Text>
              <Text style={S.sumN} numberOfLines={1} adjustsFontSizeToFit>{buy ? money(a.eur) : pieces(a.x, a.sh)}</Text>
            </View>
            <View style={S.arrow}><Ionicons name="arrow-forward" size={18} color={C.mute} /></View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              <Text style={S.sumL}>DU BEKOMMST ETWA</Text>
              <Text style={[S.sumN, { textAlign: 'right' }]} numberOfLines={1} adjustsFontSizeToFit>{buy ? pieces(a.x, a.sh) : money(a.eur)}</Text>
            </View>
          </View>

          <View style={S.line}>
            <Ionicons name={buy ? 'pie-chart' : 'flag'} size={18} color={C.green} style={{ marginTop: 1 }} />
            <Text style={S.lineT}>{buy ? pieceText(a.x, a.eur, a.sh, a.px) : sellText(a.cost ?? a.eur, a.eur)}</Text>
          </View>
          <View style={S.line}>
            <Ionicons name="shield-checkmark" size={18} color={C.green} style={{ marginTop: 1 }} />
            <Text style={S.lineT}>Nur Spielgeld: Die Kurse sind echt, dein Geld nicht.</Text>
          </View>
          {err ? <Text style={S.err}>{err}</Text> : null}

          <Tap onPress={go} style={S.go} accessibilityLabel={buy ? 'Für ' + money(a.eur) + ' kaufen' : 'Verkaufen'}>
            <Ionicons name={buy ? 'checkmark-circle' : 'swap-horizontal'} size={20} color={C.onAccent} />
            <Text style={S.goT}>{buy ? 'Für ' + money(a.eur) + ' kaufen' : 'Verkaufen'}</Text>
          </Tap>
          <Tap onPress={close} style={S.later} haptic={false} accessibilityLabel="Abbrechen">
            <Text style={S.laterT}>Abbrechen</Text>
          </Tap>

          {/* Nach dem Kauf: Häkchen über dem Fenster, dann schließt es sich von selbst */}
          <Animated.View style={[S.okLayer, okLayer]} pointerEvents={done ? 'auto' : 'none'}>
            <View style={S.okWrap}>
              <Animated.View style={[S.okRing, okRing]} />
              <Animated.View style={[S.okIc, okIc]}><Ionicons name="checkmark" size={42} color={C.onAccent} /></Animated.View>
            </View>
            <Text style={S.okH}>{buy ? 'Gekauft!' : 'Verkauft!'}</Text>
            <Text style={S.okP}>{okText}</Text>
          </Animated.View>
        </Animated.View>
        </View>
      </View>
      </PullRoot>
    </Modal>
  );
}

const mk = () => StyleSheet.create({
  zone: { marginTop: -10, paddingTop: 10, marginHorizontal: -20, paddingHorizontal: 20 }, // bis an den Rand der Karte greifbar
  back: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)' },
  wrap: { flex: 1, justifyContent: 'flex-end' },
  card: { backgroundColor: C.card, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 34 : 22, width: '100%', maxWidth: 560, alignSelf: 'center', borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  grip: { width: 40, height: 5, borderRadius: 3, backgroundColor: C.line, alignSelf: 'center', marginBottom: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ic: { width: 52, height: 52, borderRadius: 18, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  k: { color: C.mute, fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 },
  h: { color: C.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.4, marginTop: 2 },
  sum: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.tile, borderRadius: 20, borderWidth: 1, borderColor: C.line, paddingVertical: 14, paddingHorizontal: 16, marginTop: 16 },
  sumL: { color: C.mute, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  sumN: { color: C.ink, fontSize: 20, fontWeight: '900', letterSpacing: -0.4, marginTop: 2 },
  arrow: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 12, paddingHorizontal: 2 },
  lineT: { flex: 1, color: C.ink, fontSize: 14.5, lineHeight: 20, fontWeight: '600' },
  err: { color: C.coral, fontSize: 14, fontWeight: '800', marginTop: 12 },
  go: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.accent, borderRadius: 18, paddingVertical: 16, marginTop: 20 },
  goT: { color: C.onAccent, fontSize: 17, fontWeight: '900' },
  later: { alignItems: 'center', paddingVertical: 13, marginTop: 2 },
  laterT: { color: C.mute, fontSize: 16, fontWeight: '800' },
  okLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', padding: 24 },
  okWrap: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center' },
  okRing: { position: 'absolute', width: 96, height: 96, borderRadius: 48, backgroundColor: C.accent },
  okIc: { width: 84, height: 84, borderRadius: 42, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  okH: { color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.6, marginTop: 14 },
  okP: { color: C.mute, fontSize: 15.5, lineHeight: 22, textAlign: 'center', marginTop: 6, maxWidth: 380 },
});
let S: any;
onStyles(() => { S = mk(); });
