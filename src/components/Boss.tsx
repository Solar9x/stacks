'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, Modal, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Choice, CoinChip, LifeHeart, Text } from './Extras';
import { QuestionBody, qType } from './Questions';
import { FadeUp, PopIn, SpringPressable as Tap } from './Spring';
import { C, feedback, onStyles } from '../lib/feedback';
import { BOSS_HEARTS, BOSS_HP, MIN_BOSS_QS, POOL, buildPool, damage, multiplier, rightAnswer, timeFor } from '../lib/boss';
import type { Learned } from '../lib/boss';
import { Hearts, MAX_HEARTS, useHearts, view } from '../lib/hearts';
import type { Fill, MC, Question } from './Lessons';
import { TermInline, TermText } from './Glossary';
import { linkify } from '../lib/glossary';

// Begriffe, die in einer Frage nicht antippbar sein dürfen: der abgefragte Begriff und alles, was in den Antworten steht
function blockTerms(q: Question): Set<string> {
  const t = (q as any).type || 'mc';
  const answers = t === 'mc' ? (q as MC).o.join(' · ') : t === 'fill' ? [...(q as Fill).bank, (q as Fill).text].join(' · ') : '';
  const ids = linkify(answers).filter((s) => s.id).map((s) => s.id as string);
  if ((q as any).term) ids.push((q as any).term);
  return new Set(ids);
}

// Der Boss-Fight: Start-Seite, Kampf, Sieg oder Niederlage.
// - Gefragt wird nur Gelerntes: getPool() liefert die Fragen und Begriffe aus abgeschlossenen Lektionen (learned() in lib/boss.ts).
// - Jede falsche Antwort kostet ein normales Leben (lib/hearts.ts). Sind die Leben leer, gewinnt der Boss.
// - Der Kampfstand liegt in einer Ref (F), damit Timer und Animationen immer den aktuellen Stand sehen.
// - Alle Effekte sind Animated-Werte. Über dem Kampf öffnet sich nie ein zweites Fenster (das kann auf dem iPhone einfrieren).

const ND = Platform.OS !== 'web'; // nativer Animations-Treiber, den gibt es im Browser nicht
const ip = (v: Animated.Value, i: number[], o: any[]) => v.interpolate({ inputRange: i, outputRange: o, extrapolate: 'clamp' });
const tm = (v: Animated.Value, toValue: number, duration: number, easing = Easing.out(Easing.cubic), native = ND) =>
  Animated.timing(v, { toValue, duration, easing, useNativeDriver: native });
const spring = (v: Animated.Value, toValue: number, friction = 5, tension = 140) => Animated.spring(v, { toValue, friction, tension, useNativeDriver: ND });
// Wackeln: der Wert springt nacheinander zu den Zahlen in xs
const wobble = (v: Animated.Value, xs: number[], ms: number) => Animated.sequence(xs.map((x) => tm(v, x, ms, Easing.inOut(Easing.sin)))).start();
const one = (a: string[]) => a[Math.floor(Math.random() * a.length)];

// Was der Boss sagt
const TAUNT = {
  start: ['Na, traust du dich?', 'Mal sehen, was du gelernt hast.', 'Ich mache alle nervös. Dich auch?'],
  hit: ['Autsch!', 'Das saß!', 'Hey, nicht so fest!', 'Woher weißt du das?'],
  combo: ['Hör auf mit der Combo!', 'Du bist ja richtig im Flow!', 'Das tut weh!'],
  low: ['Das kann nicht sein …', 'Ich wanke!', 'Nur noch ein bisschen …'],
  miss: ['Ha, daneben!', 'Knapp vorbei!', 'Das war wohl nix.'],
  time: ['Zu langsam!', 'Tick, tack, vorbei!'],
  down: ['Neeein …!', 'Das darf nicht wahr sein …'],
};

const RULES: [string, string][] = [
  ['flash', 'Jede richtige Antwort trifft den Boss.'],
  ['flame', 'Mehrere richtige hintereinander sind eine Combo: erst doppelter, dann dreifacher Schaden.'],
  ['heart', 'Pro Frage hast du einen Versuch. Ein Fehler kostet ein Leben und du siehst die Lösung. Sind deine Leben leer, gewinnt der Boss.'],
  ['time', 'Jede Frage hat ein Zeitlimit. Je länger die Frage, desto mehr Zeit hast du.'],
  ['book', 'Unterstrichene Begriffe kannst du antippen. Solange du liest, bleibt die Zeit stehen.'],
];
const KIND: Record<string, string> = { tf: 'Wahr oder falsch', fill: 'Lückentext', match: 'Zuordnen' };

// Stimmung des Bosses nach seinen Lebenspunkten: Farbe von Aura und Balken, Satz unter dem Balken
const mood = (hp: number) => (hp > 60 ? { c: '#FF5A4A', t: 'Der Boss ist noch stark.' } : hp > 30 ? { c: '#FF9A3D', t: 'Der Boss wackelt!' } : { c: '#FF3D7F', t: 'Gleich geschafft!' });

// Funken beim Treffer, Konfetti beim Sieg, Strahlen hinter dem Pokal, Striche im Lebensbalken
const SPARKS = Array.from({ length: 12 }, (_, i) => ({ a: i * 30 + (i % 2 ? 9 : -9), d: [92, 74, 60][i % 3], w: i % 2 ? 14 : 9 }));
const CONFETTI = Array.from({ length: 22 }, (_, i) => ({ x: (i * 37 + 7) % 96, s: (i % 7) * 0.05, w: i % 3 ? 8 : 12, h: i % 3 ? 14 : 8, r: i % 2 ? 1 : -1 }));
const RAYS = Array.from({ length: 12 }, (_, i) => i * 15);
const TICKS = [10, 20, 30, 40, 50, 60, 70, 80, 90];

type Fight = {
  phase: 'intro' | 'fight' | 'win' | 'lose';
  deck: Question[]; n: number; asked: number; // Fragenstapel, Nummer im Stapel, wie viele Fragen schon dran waren
  hp: number; combo: number; best: number; hits: number; broke: number; // broke = Combo, die gerade gerissen ist
  res: null | 'hit' | 'miss'; pick: number | null; note: string; say: string;
  dmg: number; mult: number; left: number; xp: number; coins: number; rec: boolean; done: boolean; paid: boolean | null;
};
const fresh = (): Fight => ({ phase: 'intro', deck: [], n: 0, asked: 0, hp: BOSS_HP, combo: 0, best: 0, hits: 0, broke: 0, res: null, pick: null, note: '', say: one(TAUNT.start), dmg: 0, mult: 1, left: 0, xp: 0, coins: 0, rec: false, done: false, paid: null });

// Farbverlauf als Hintergrund (mit react-native-svg, ohne Zusatzpaket)
function Bg({ id, a, b }: { id: string; a: string; b: string }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="0.35" y2="1"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></LinearGradient></Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

// Der Boss: schwebt, die Aura pulsiert, der Schatten am Boden atmet mit.
// body = Bewegungen bei Treffern (kommen von außen), children = Effekte über dem Boss (Funken, Schlag)
function BossBody({ size, aura, idle, body, flash, children }: { size: number; aura: string; idle: Animated.Value; body?: any; flash?: Animated.Value; children?: any }) {
  const box = Math.round(size * 1.55);
  return (
    <View style={{ width: box, height: box + 14, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ position: 'absolute', width: box, height: box, borderRadius: box / 2, backgroundColor: aura, opacity: ip(idle, [0, 1], [0.12, 0.3]), transform: [{ scale: ip(idle, [0, 1], [0.84, 1.04]) }] }} />
      <Animated.View style={{ position: 'absolute', width: box * 0.82, height: box * 0.82, borderRadius: box, borderWidth: 2, borderColor: aura, opacity: ip(idle, [0, 1], [0.55, 0.1]), transform: [{ scale: ip(idle, [0, 1], [0.92, 1.18]) }] }} />
      <Animated.View style={{ position: 'absolute', bottom: 0, width: size * 0.8, height: 12, borderRadius: 99, backgroundColor: 'rgba(0,0,0,0.45)', transform: [{ scaleX: ip(idle, [0, 1], [1, 0.7]) }] }} />
      <Animated.View style={{ transform: [{ translateY: ip(idle, [0, 1], [2, -8]) }] }}>
        <Animated.View style={body}>
          <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.22)' }}>
            <Bg id={'bossFace' + size} a="#FF7A5C" b="#8A1830" />
            {/* Eigene Ebene über dem Verlauf, sonst landet das Symbol im Browser dahinter */}
            <View style={{ alignItems: 'center', justifyContent: 'center' }}><Ionicons name="skull" size={Math.round(size * 0.54)} color="#fff" /></View>
          </View>
          {flash ? <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: size, height: size, borderRadius: size / 2, backgroundColor: '#fff', opacity: flash }} /> : null}
        </Animated.View>
      </Animated.View>
      {children}
    </View>
  );
}

// show = Fenster offen, getPool() = gelernte Fragen und Begriffe, onResult = Ergebnis speichern (Belohnung)
// onRefill = Leben für price Münzen auffüllen (wie im Shop). Münzen und Leben zählen oben sichtbar mit.
// scope = worum es geht, zum Beispiel „Kapitel 1 bis 5“ beim Boss im Lernpfad (leer: alles, was du gelernt hast)
export default function BossFight({ show, onClose, getPool, P, onResult, onSeen, scope, onRefill, price = 25 }: {
  show: boolean; onClose: () => void; getPool: () => Learned; P: any; onResult: (r: any) => any; onSeen?: (id: string) => void; scope?: string;
  onRefill?: () => Promise<boolean>; price?: number;
}) {
  const F = useRef<Fight>(fresh());
  const props = useRef({ P, onResult, getPool });
  props.current = { P, onResult, getPool };
  const pool = useRef<Learned>({ qs: [], terms: [], lessons: 0 });
  const live = useRef(false); // Fenster offen? Späte Timer und Animationen tun danach nichts mehr
  const [, bump] = useState(0);
  const render = () => bump((v) => v + 1);
  const timers = useRef<any[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  const hv = useHearts();
  const [buying, setBuying] = useState(false); // Leben werden gerade aufgefüllt
  const winH = useWindowDimensions().height;
  const insets = useSafeAreaInsets(); // Statusleiste und Home-Balken abziehen

  const A = useRef({
    idle: new Animated.Value(0), // Schweben und Aura
    shake: new Animated.Value(0), // ganzer Bildschirm wackelt
    flash: new Animated.Value(0), // roter Rand bei Fehlern
    glow: new Animated.Value(0), // weißer Blitz, wenn der Boss fällt
    bossX: new Animated.Value(0), // Boss zuckt zur Seite und kippt dabei
    bossS: new Animated.Value(1), // Boss staucht sich (Treffer) oder springt nach vorn (Angriff)
    bossO: new Animated.Value(1), // Boss verschwindet am Ende
    bossFlash: new Animated.Value(0), // Boss blitzt weiß
    burst: new Animated.Value(1), // Funken (1 = unsichtbar)
    slash: new Animated.Value(1), // Schlag-Streifen
    pop: new Animated.Value(1), // Schadenszahl fliegt hoch
    pulse: new Animated.Value(1), // Combo pocht
    heartX: new Animated.Value(0), // Leben-Anzeige wackelt
    heartPop: new Animated.Value(1), // „-1 Leben“ fällt herunter
    bubble: new Animated.Value(1), // Sprechblase ploppt auf
    qIn: new Animated.Value(1), // Frage gleitet herein (0 → 1) und hinaus (1 → 2)
    splash: new Animated.Value(2), // „Los geht's!“
    hp: new Animated.Value(BOSS_HP), // Lebensbalken (Breite, darum ohne nativen Treiber)
    ghost: new Animated.Value(BOSS_HP), // heller Balken, der langsam nachzieht
    timer: new Animated.Value(1), // Zeitbalken
    conf: new Animated.Value(1), // Konfetti beim Sieg
    rays: new Animated.Value(0), // Strahlen hinter dem Pokal
  }).current;

  // Beim Öffnen frisch beginnen, beim Schließen alles anhalten
  useEffect(() => {
    if (!show) return;
    live.current = true;
    F.current = fresh();
    pool.current = props.current.getPool();
    A.hp.setValue(BOSS_HP); A.ghost.setValue(BOSS_HP); A.bossS.setValue(1); A.bossO.setValue(1); A.bubble.setValue(1);
    render();
    return () => {
      live.current = false;
      A.timer.stopAnimation();
      timers.current.forEach(clearTimeout);
      timers.current = [];
      pending.current = [];
    };
  }, [show]);

  // Wichtig: Wechselt der Bildschirm (Start, Kampf, Ergebnis), hängen die Animationen an neuen Elementen.
  // React Native hält eine laufende Animation an, sobald ihr altes Element verschwindet.
  // Darum starten Dauer-Animationen hier nach jedem Wechsel neu, und einmalige Effekte über afterRender.
  const phase = F.current.phase;
  useEffect(() => {
    if (!show) return;
    const loops = [Animated.loop(Animated.sequence([tm(A.idle, 1, 1500, Easing.inOut(Easing.sin)), tm(A.idle, 0, 1500, Easing.inOut(Easing.sin))]))];
    if (phase === 'win') {
      // Sieg: Konfetti regnet einmal, die Strahlen drehen sich
      A.conf.setValue(0);
      tm(A.conf, 1, 2800, Easing.linear).start();
      A.rays.setValue(0);
      loops.push(Animated.loop(tm(A.rays, 1, 9000, Easing.linear)));
    }
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [show, phase]);
  const pending = useRef<(() => void)[]>([]);
  const afterRender = (fn: () => void) => { pending.current.push(fn); };
  useEffect(() => {
    if (!pending.current.length) return;
    const list = pending.current;
    pending.current = [];
    list.forEach((fn) => fn());
  });

  // App im Hintergrund: Zeit anhalten, beim Zurückkommen läuft die Frage mit voller Zeit weiter
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      const f = F.current;
      if (!live.current || f.phase !== 'fight' || f.res) return;
      if (s === 'active') startTimer(); else A.timer.stopAnimation();
    });
    return () => sub.remove();
  }, []);

  // ---------- Effekte ----------
  const speak = (t: string) => { F.current.say = t; A.bubble.setValue(0); spring(A.bubble, 1, 5, 160).start(); };

  const hitFx = (big: boolean) => {
    const hp = F.current.hp;
    wobble(A.bossX, [16, -13, 9, -6, 3, 0], 42);
    Animated.sequence([tm(A.bossS, 0.84, 80), spring(A.bossS, 1, 3.5, 170)]).start();
    A.bossFlash.setValue(1); tm(A.bossFlash, 0, 450).start();
    A.burst.setValue(0); tm(A.burst, 1, big ? 800 : 600).start();
    A.slash.setValue(0); tm(A.slash, 1, 460).start();
    A.pop.setValue(0); tm(A.pop, 1, 1100).start();
    // Der rote Balken fällt sofort, der helle zieht kurz danach hinterher
    tm(A.hp, hp, 240, Easing.out(Easing.cubic), false).start();
    Animated.sequence([Animated.delay(420), tm(A.ghost, hp, 650, Easing.inOut(Easing.cubic), false)]).start();
    Animated.sequence([tm(A.pulse, 1.35, 110), spring(A.pulse, 1, 4, 160)]).start();
    if (big) wobble(A.shake, [7, -7, 5, -5, 0], 38);
  };
  // Der Boss schlägt zurück: springt nach vorn, der Bildschirm wackelt, ein Leben fällt herunter
  const missFx = () => {
    Animated.sequence([tm(A.bossS, 1.3, 170, Easing.out(Easing.back(2))), tm(A.bossS, 1, 300)]).start();
    wobble(A.shake, [16, -16, 12, -12, 6, -6, 0], 46);
    A.flash.setValue(1); tm(A.flash, 0, 750).start();
    A.heartPop.setValue(0); tm(A.heartPop, 1, 1300).start();
    wobble(A.heartX, [9, -9, 6, -6, 3, 0], 50);
  };
  // Letzter Treffer: der Boss zittert, blitzt auf und zerplatzt
  const defeatFx = () => {
    wobble(A.bossX, [10, -10, 10, -10, 8, -8, 0], 34);
    later(() => {
      A.burst.setValue(0); tm(A.burst, 1, 1000).start();
      A.glow.setValue(1); tm(A.glow, 0, 800).start();
      Animated.parallel([tm(A.bossS, 1.8, 650), tm(A.bossO, 0, 650)]).start();
      wobble(A.shake, [10, -10, 7, -7, 3, 0], 45);
    }, 260);
  };

  // ---------- Ablauf ----------
  // from = Anteil der Zeit, der noch übrig ist (1 = volle Zeit). Nach dem Lesen einer Erklärung geht es dort weiter.
  const startTimer = (from = 1) => {
    const f = F.current, at = f.asked;
    A.timer.setValue(from);
    tm(A.timer, 0, timeFor(f.deck[f.n]) * from, Easing.linear, false).start(({ finished }) => {
      if (finished && F.current === f && f.asked === at) resolve(false, true);
    });
  };
  // Begriff angetippt: Zeit anhalten, solange die Erklärung offen ist (Lesen soll kein Leben kosten)
  const paused = useRef<number | null>(null);
  const onTerm = (open: boolean) => {
    const f = F.current;
    if (!live.current || f.phase !== 'fight' || f.res) return;
    if (open) A.timer.stopAnimation((v: number) => { paused.current = v; });
    else if (paused.current !== null) { const v = paused.current; paused.current = null; startTimer(Math.max(0.15, v)); }
  };

  // Antwort auswerten: richtig = Schaden für den Boss, falsch = ein Leben weniger
  const resolve = (ok: boolean, late = false) => {
    const f = F.current;
    if (f.phase !== 'fight' || f.res || !live.current) return;
    A.timer.stopAnimation();
    if (ok) {
      f.combo += 1; f.best = Math.max(f.best, f.combo); f.hits += 1; f.broke = 0;
      f.mult = multiplier(f.combo); f.dmg = damage(f.combo);
      f.hp = Math.max(0, f.hp - f.dmg);
      f.res = 'hit';
      if (f.hp <= 0) {
        feedback.hit(true); hitFx(true); speak(one(TAUNT.down)); render();
        later(defeatFx, 380);
        later(() => end(true), 1700);
        return;
      }
      feedback.hit(f.mult >= 2); // großer Treffer ab Combo x2, passend zum Effekt
      hitFx(f.mult >= 2);
      speak(one(f.hp <= 30 ? TAUNT.low : f.mult >= 2 ? TAUNT.combo : TAUNT.hit));
      render();
      later(advance, 1150);
    } else {
      f.broke = f.combo; f.combo = 0; f.mult = 1; f.res = 'miss';
      f.note = (late ? 'Die Zeit ist um. ' : '') + 'Richtig war: ' + rightAnswer(f.deck[f.n]);
      // Die eine Regel der App: falsche Antwort = ein Leben weniger (bei 0 öffnet MainApp nach dem Kampf „Keine Leben mehr“)
      const left = Hearts.miss();
      f.left = left;
      feedback.bad();
      missFx();
      speak(one(late ? TAUNT.time : TAUNT.miss));
      render();
      if (left <= 0) {
        later(() => { speak('Diesmal gewinne ich!'); spring(A.bossS, 1.18, 4, 120).start(); }, 900);
        later(() => end(false), 2300);
      } else later(advance, 2300);
    }
  };

  // Alte Frage gleitet hinaus, dann kommt die nächste
  const advance = () => { if (live.current) tm(A.qIn, 2, 180, Easing.in(Easing.cubic)).start(() => next()); };

  const next = () => {
    const f = F.current;
    if (f.phase !== 'fight' || !live.current) return;
    f.n += 1; f.asked += 1; f.res = null; f.pick = null; f.note = ''; f.broke = 0;
    if (f.n >= f.deck.length) { f.deck = buildPool(pool.current.qs, POOL, pool.current.terms); f.n = 0; } // Stapel leer: neu mischen
    A.qIn.setValue(0); tm(A.qIn, 1, 320).start();
    render();
    startTimer();
  };

  const end = (win: boolean) => {
    const f = F.current;
    if (f.done) return;
    f.done = true; f.phase = win ? 'win' : 'lose';
    A.timer.stopAnimation();
    const cur = props.current;
    f.rec = f.best > (cur.P.bossBest || 0);
    f.left = Hearts.isInf() ? MAX_HEARTS : view().hearts;
    if (win) feedback.levelUp();
    A.bossS.setValue(1); A.bossO.setValue(1);
    render();
    // Belohnung buchen (mit Pause zwischen zwei Kämpfen). Für den Sieg zählt jedes übrige Leben.
    const hearts = win ? Math.max(1, Math.min(BOSS_HEARTS, f.left)) : 0;
    Promise.resolve(cur.onResult({ won: win, hearts, hits: f.hits, best: f.best })).then((res: any) => {
      if (F.current !== f) return;
      f.xp = res ? res.events.xp : 0; f.coins = res ? res.events.coins : 0;
      f.paid = !!res;
      render();
    });
  };

  const ready = () => pool.current.qs.length >= MIN_BOSS_QS;
  const start = () => {
    pool.current = props.current.getPool();
    if (!ready() || !Hearts.canPlay()) { feedback.nope(); render(); return; }
    timers.current.forEach(clearTimeout); timers.current = [];
    const f = fresh();
    f.phase = 'fight'; f.asked = 1;
    f.deck = buildPool(pool.current.qs, POOL, pool.current.terms);
    F.current = f;
    A.hp.setValue(BOSS_HP); A.ghost.setValue(BOSS_HP); A.bossS.setValue(1); A.bossO.setValue(1); A.bossX.setValue(0);
    A.qIn.setValue(0); A.splash.setValue(0); A.bubble.setValue(0);
    f.say = one(TAUNT.start);
    afterRender(() => {
      tm(A.qIn, 1, 360).start();
      Animated.sequence([spring(A.splash, 1, 6, 150), Animated.delay(380), tm(A.splash, 2, 240)]).start();
      spring(A.bubble, 1, 5, 160).start();
    });
    render();
    // Die Zeit läuft erst nach „Los geht's!“
    later(() => { if (F.current === f && !f.res) startTimer(); }, 900);
  };

  // ---------- Anzeige ----------
  const f = F.current;
  const L = pool.current;
  const q = f.deck[f.n];
  const kind = q ? qType(q) : 'mc';
  const record = P.bossBest || 0;
  // Leben bei jedem Zeichnen frisch lesen (useHearts sorgt nur fürs Neuzeichnen, wenn sich etwas ändert)
  const now = view();
  const lives = now.inf ? MAX_HEARTS : now.hearts;
  const canPlay = now.inf || now.hearts > 0;
  const isReady = L.qs.length >= MIN_BOSS_QS;

  const back = <Tap onPress={onClose} style={B.back} accessibilityLabel="Zurück"><Ionicons name="chevron-back" size={28} color={C.ink} /></Tap>;
  const heartsRow = now.inf
    ? <Ionicons name="infinite" size={22} color="#FF6B5B" />
    : Array.from({ length: MAX_HEARTS }).map((_, i) => <LifeHeart key={i} i={i} on={i < lives} />);
  const bubble = (
    <Animated.View pointerEvents="none" style={[B.bubble, { opacity: A.bubble, transform: [{ scale: A.bubble.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }]}>
      <Text style={B.bubbleT}>{f.say}</Text>
      <View style={B.bubbleTail} />
    </Animated.View>
  );
  // Leben auffüllen direkt hier: Die Münzen zählen oben herunter, die Herzen springen nacheinander auf
  const refill = async () => {
    if (buying || !onRefill) return;
    setBuying(true);
    const ok = await onRefill();
    setBuying(false);
    if (!ok) feedback.nope();
  };
  const poor = (P.coins || 0) < price;
  const noLives = (
    <View style={{ alignSelf: 'stretch' }}>
      <View style={B.warn}>
        <Ionicons name="heart-dislike" size={22} color={C.coral} />
        <Text style={B.warnT}>Deine Leben sind leer. Alle 15 Minuten kommt eins zurück{onRefill ? '.' : ', oder du füllst sie im Shop mit Münzen auf.'}</Text>
      </View>
      {onRefill ? (
        <Tap onPress={refill} disabled={buying || poor} style={[B.refill, (buying || poor) && { opacity: 0.5 }]} accessibilityLabel={'Leben für ' + price + ' Münzen auffüllen'}>
          <Ionicons name="heart" size={18} color={C.onAccent} />
          <Text style={B.refillT}>{buying ? 'Wird aufgefüllt …' : 'Auffüllen für ' + price + ' Münzen'}</Text>
        </Tap>
      ) : null}
      {onRefill && poor ? <Text style={B.refillS}>Du hast {P.coins || 0} Münzen, dir fehlen noch {price - (P.coins || 0)}.</Text> : null}
    </View>
  );
  // Kontostand im Boss: Münzen und Leben, beide zählen bei Änderungen sichtbar mit
  const wallet = <View style={B.wallet}><CoinChip coins={P.coins || 0} /><View style={B.livesPill}>{heartsRow}</View></View>;
  const reward = f.paid === null ? (
    <Text style={B.p}>Belohnung wird gespeichert …</Text>
  ) : f.paid && (f.xp || f.coins) ? (
    <PopIn style={B.gain}>
      <Ionicons name="sparkles" size={18} color={C.green} />
      <Text style={B.gainT}>{f.xp ? '+' + f.xp + ' XP und ' : ''}+{f.coins} Münzen</Text>
    </PopIn>
  ) : f.paid ? (
    <Text style={B.p}>{f.hits === 0 ? 'Für jeden Treffer gibt es XP und Münzen. Diesmal war noch keiner dabei.' : 'Belohnungen gibt es nach einer kurzen Pause wieder (höchstens 10 pro Tag). Üben lohnt sich trotzdem.'}</Text>
  ) : null;
  const stats = (list: [string, string, string][]) => (
    <View style={B.stats}>
      {list.map(([n, l, ic], i) => (
        <FadeUp key={l} i={3 + i} style={B.stat}>
          <Ionicons name={ic as any} size={18} color={C.green} />
          <Text style={B.statN}>{n}</Text>
          <Text style={B.statL}>{l}</Text>
        </FadeUp>
      ))}
    </View>
  );

  let body: any;
  if (f.phase === 'intro') {
    const off = !isReady || !canPlay;
    body = (
      <ScrollView key={f.phase} contentContainerStyle={B.pad} showsVerticalScrollIndicator={false}>
        <View style={B.topRow}>{back}<View style={{ flex: 1 }} /><CoinChip coins={P.coins || 0} /><View style={B.livesPill}>{heartsRow}</View></View>
        <View style={B.hero}>
          <Bg id="bossHero" a="#3A1020" b="#0E0710" />
          <View style={B.heroIn}>
            <View style={B.stageIntro}>
              <BossBody size={112} aura="#FF5A4A" idle={A.idle} />
              {bubble}
            </View>
            <Text style={B.heroL}>{scope ? 'Boss-Fight · ' + scope : 'Boss-Fight'}</Text>
            <Text style={B.heroH}>Der Börsen-Crash</Text>
            <Text style={B.heroP}>Er macht alle nervös. Zeig ihm, was du gelernt hast!</Text>
          </View>
        </View>
        <FadeUp i={1}>
          <View style={B.chips}>
            <View style={B.chip}><Ionicons name="book" size={16} color={C.green} /><Text style={B.chipT}>{L.lessons} {L.lessons === 1 ? 'Lektion' : 'Lektionen'}</Text></View>
            <View style={B.chip}><Ionicons name="help-circle" size={16} color={C.green} /><Text style={B.chipT}>{L.qs.length} Fragen</Text></View>
            <View style={B.chip}><Ionicons name="library" size={16} color={C.green} /><Text style={B.chipT}>{L.terms.length} Begriffe</Text></View>
          </View>
          <Text style={B.note}>{scope
            ? 'Dieser Boss prüft ' + scope + ': Fragen aus diesen Lektionen und ihre wichtigsten Begriffe.'
            : 'Der Boss fragt nur, was du schon gelernt hast: Fragen aus deinen fertigen Lektionen und ihre wichtigsten Begriffe.'}</Text>
        </FadeUp>
        {!isReady ? (
          <FadeUp i={2}>
            <View style={B.lock}>
              <View style={B.lockIc}><Ionicons name="lock-closed" size={22} color="#fff" /></View>
              <View style={{ flex: 1 }}>
                <Text style={B.lockH}>Noch zu wenig gelernt</Text>
                <Text style={B.lockP}>Der Boss braucht mindestens {MIN_BOSS_QS} Fragen aus fertigen Lektionen. Du hast {L.qs.length}. Mach im Lernpfad weiter, dann kannst du kämpfen.</Text>
                <View style={B.lockTrack}><View style={[B.lockFill, { width: (Math.min(100, (L.qs.length / MIN_BOSS_QS) * 100) + '%') as any }]} /></View>
              </View>
            </View>
          </FadeUp>
        ) : null}
        {RULES.map(([ic, t], i) => (
          <FadeUp key={ic} i={3 + i}>
            <View style={B.rule}>
              <View style={B.ruleIc}><Ionicons name={ic as any} size={22} color={C.onAccent} /></View>
              <Text style={B.ruleT}>{t}</Text>
            </View>
          </FadeUp>
        ))}
        {record > 0 ? <Text style={B.rec}>Deine beste Combo: {record} in Folge</Text> : null}
        {isReady && !canPlay ? noLives : null}
        <Tap onPress={start} disabled={off} style={[B.btn, off && { opacity: 0.45 }]}>
          <Ionicons name={(!isReady ? 'lock-closed' : !canPlay ? 'heart-dislike' : 'flash') as any} size={20} color={C.onAccent} />
          <Text style={B.btnT}>{!isReady ? 'Noch gesperrt' : !canPlay ? 'Keine Leben mehr' : 'Kampf starten'}</Text>
        </Tap>
      </ScrollView>
    );
  } else if (f.phase === 'fight' && q) {
    const md = mood(f.hp);
    const cm = multiplier(f.combo);
    const big = f.mult >= 3;
    const lost = f.res === 'miss' && f.broke >= 2;
    // Alles auf einer Seite: Die Bühne mit dem Boss passt sich der Fensterhöhe an, der Rest ist kompakt.
    // Bei Lückentexten auf sehr kleinen Handys darf es notfalls trotzdem scrollen.
    const stageH = Math.max(108, Math.min(184, winH - insets.top - insets.bottom - 540));
    const bossSize = Math.round(Math.min(96, stageH / 1.85));
    body = (
      <ScrollView key={f.phase} contentContainerStyle={B.padF} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={B.topRowF}>
          <Tap onPress={onClose} style={B.backF} accessibilityLabel="Zurück"><Ionicons name="chevron-back" size={24} color={C.ink} /></Tap>
          <View style={{ flex: 1 }} />
          <Animated.View style={[B.livesPill, { transform: [{ translateX: A.heartX }] }]}>
            {heartsRow}
            <Animated.View pointerEvents="none" style={[B.lifeLost, { opacity: ip(A.heartPop, [0, 0.08, 0.75, 1], [0, 1, 1, 0]), transform: [{ translateY: ip(A.heartPop, [0, 1], [0, 30]) }] }]}>
              <Ionicons name="heart-dislike" size={14} color="#fff" />
              <Text style={B.lifeLostT}>-1 Leben</Text>
            </Animated.View>
          </Animated.View>
        </View>

        <View style={B.arena}>
          <Bg id="bossArena" a="#34101C" b="#0C0610" />
          <View style={B.arenaInF}>
            <View style={B.bossHead}>
              <View style={{ flex: 1 }}>
                <Text style={B.bossN} numberOfLines={1}>Der Börsen-Crash</Text>
                <Text style={B.hpSay} numberOfLines={1}>{md.t}</Text>
              </View>
              <View style={B.hpBadge}><Text style={B.hpN}>{f.hp}</Text><Text style={B.hpMax}> / {BOSS_HP}</Text></View>
            </View>
            <View style={[B.hpTrack, B.hpTrackF]}>
              <Animated.View style={[B.hpBar, { backgroundColor: '#FFE3B0', width: ip(A.ghost, [0, BOSS_HP], ['0%', '100%']) }]} />
              <Animated.View style={[B.hpBar, { backgroundColor: md.c, width: ip(A.hp, [0, BOSS_HP], ['0%', '100%']) }]} />
              <View style={B.hpShine} />
              {TICKS.map((t) => <View key={t} style={[B.tick, { left: (t + '%') as any }]} />)}
            </View>

            <View style={[B.stage, { height: stageH }]}>
              <BossBody
                size={bossSize} aura={md.c} idle={A.idle} flash={A.bossFlash}
                body={{ opacity: A.bossO, transform: [{ translateX: A.bossX }, { rotate: ip(A.bossX, [-16, 16], ['-9deg', '9deg']) }, { scale: A.bossS }] }}>
                <View pointerEvents="none" style={B.fx}>
                  {(f.mult >= 2 ? [-32, 32] : [-32]).map((r) => (
                    <Animated.View key={r} style={[B.slash, { backgroundColor: big ? C.lime : '#FFFFFF', opacity: ip(A.slash, [0, 0.05, 0.5, 1], [0, 1, 0.9, 0]), transform: [{ rotate: r + 'deg' }, { scaleX: ip(A.slash, [0, 0.35, 1], [0.05, 1, 1.05]) }] }]} />
                  ))}
                  {SPARKS.map((s, i) => (
                    <Animated.View key={i} style={{ position: 'absolute', width: s.w, height: 4, borderRadius: 2, backgroundColor: [C.lime, '#FFC94A', '#FFFFFF'][i % 3], opacity: ip(A.burst, [0, 0.08, 0.7, 1], [0, 1, 1, 0]), transform: [{ rotate: s.a + 'deg' }, { translateX: ip(A.burst, [0, 1], [12, s.d]) }, { scaleX: ip(A.burst, [0, 1], [1.4, 0.4]) }] }} />
                  ))}
                </View>
              </BossBody>
              {bubble}
              <Animated.View pointerEvents="none" style={[B.dmg, { opacity: ip(A.pop, [0, 0.06, 0.72, 1], [0, 1, 1, 0]), transform: [{ translateY: ip(A.pop, [0, 1], [16, -40]) }, { scale: A.pop.interpolate({ inputRange: [0, 0.16, 0.32, 1], outputRange: [0.3, 1.5, 1, 0.94] }) }, { rotate: '-8deg' }] }]}>
                <Text style={[B.dmgT, big && { color: C.lime, fontSize: 50 }]}>-{f.dmg}</Text>
                {f.mult >= 2 ? <View style={[B.dmgTag, big && { backgroundColor: C.lime }]}><Text style={B.dmgTagT}>{big ? 'Volltreffer x3' : 'Combo x2'}</Text></View> : null}
              </Animated.View>
              <Animated.View pointerEvents="none" style={[B.splash, { opacity: ip(A.splash, [0, 0.4, 1.5, 2], [0, 1, 1, 0]), transform: [{ scale: A.splash.interpolate({ inputRange: [0, 1, 2], outputRange: [0.3, 1, 1.5] }) }] }]}>
                <Text style={B.splashT}>Los geht's!</Text>
              </Animated.View>
              {/* Rückmeldung direkt in der Arena statt unter den Antworten: so muss niemand scrollen */}
              {f.res ? (
                <View pointerEvents="none" style={B.fbWrap}>
                  <PopIn key={'fb' + f.asked} style={[B.fb, f.res === 'hit' ? B.fbOk : B.fbBad]}>
                    <Ionicons name={(f.res === 'hit' ? 'flash' : 'heart-dislike') as any} size={16} color="#fff" />
                    <Text style={B.fbT} numberOfLines={2}>
                      {f.res === 'hit' ? (f.hp <= 0 ? 'Der Boss fällt!' : 'Treffer! ' + f.dmg + ' Schaden') : '-1 Leben · ' + f.note}
                    </Text>
                  </PopIn>
                </View>
              ) : null}
            </View>

            {/* Combo-Leiste: 1 bis 2 richtige = x1, 3 bis 4 = x2, ab 5 = x3 */}
            <View style={B.comboRow}>
              <Animated.View style={[B.comboIc, f.combo >= 2 && { backgroundColor: '#FFC94A' }, { transform: [{ scale: A.pulse }] }]}>
                <Ionicons name="flame" size={17} color={f.combo >= 2 ? '#3A1C00' : 'rgba(255,255,255,0.45)'} />
              </Animated.View>
              <Text style={[B.comboL, lost && { color: '#FF8A7A' }]} numberOfLines={1}>{lost ? 'Combo weg' : f.combo >= 2 ? f.combo + ' in Folge' : 'Combo'}</Text>
              <View style={[B.segs, { flex: 1, marginTop: 0 }]}>
                {[1, 2, 3, 4, 5].map((i) => <View key={i} style={[B.seg, i <= Math.min(f.combo, 5) && { backgroundColor: i >= 5 ? C.lime : i >= 3 ? '#FFC94A' : '#FF9A3D' }]} />)}
              </View>
              <Animated.View style={[B.mult, cm >= 2 && { backgroundColor: cm >= 3 ? C.lime : '#FFC94A' }, { transform: [{ scale: A.pulse }] }]}>
                <Text style={[B.multT, cm >= 2 && { color: '#1A1205' }]}>x{cm}</Text>
              </Animated.View>
            </View>
          </View>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#fff', opacity: A.glow }]} />
        </View>

        <View style={B.timerRow}>
          <Ionicons name="time" size={18} color={C.mute} />
          <View style={B.timerTrack}>
            <Animated.View style={{ height: '100%', borderRadius: 9, width: ip(A.timer, [0, 1], ['0%', '100%']), backgroundColor: A.timer.interpolate({ inputRange: [0, 0.3, 1], outputRange: ['#EF5A45', '#E8A100', '#1F9D6B'] }) }} />
          </View>
        </View>

        <Animated.View style={{ opacity: ip(A.qIn, [0, 1, 2], [0, 1, 0]), transform: [{ translateX: ip(A.qIn, [0, 1, 2], [44, 0, -44]) }] }}>
          <View style={B.qCardF}>
            <Text style={B.qL}>Frage {f.asked}{KIND[kind] ? ' · ' + KIND[kind] : ''}</Text>
            {/* Fachbegriffe wie in den Lektionen antippbar, außer denen, nach denen gefragt wird (sonst stünde die Lösung in der Erklärung) */}
            <TermText text={q.q} block={blockTerms(q)} style={B.qTF} linkStyle={{ color: C.lime }} />
          </View>
          {kind === 'mc' ? (
            <View>
              {(q as MC).o.map((o, i) => (
                <Choice
                  compact key={f.asked + o} letter={'ABCD'[i]} text={o} disabled={!!f.res}
                  state={f.res ? (i === (q as MC).a ? 'ok' : f.pick === i ? 'bad' : 'dim') : ''}
                  onPress={() => { if (f.res) return; f.pick = i; resolve(i === (q as MC).a); }}
                />
              ))}
            </View>
          ) : (
            <View pointerEvents={f.res ? 'none' : 'auto'}>
              {/* lost auch, wenn die Zeit um ist: Dann zeigt die Frage ebenfalls die Lösung */}
              <QuestionBody key={f.asked} q={q} onWrong={() => resolve(false)} onSolved={() => resolve(true)} lost={f.res === 'miss'} />
            </View>
          )}
        </Animated.View>
      </ScrollView>
    );
  } else if (f.phase === 'win') {
    body = (
      <View style={{ flex: 1 }}>
        <ScrollView key={f.phase} contentContainerStyle={B.pad} showsVerticalScrollIndicator={false}>
          <View style={B.center}>
            <View style={B.trophyBox}>
              <Animated.View pointerEvents="none" style={[B.rays, { transform: [{ rotate: ip(A.rays, [0, 1], ['0deg', '360deg']) }] }]}>
                {RAYS.map((r) => <View key={r} style={[B.ray, { transform: [{ rotate: r + 'deg' }] }]} />)}
              </Animated.View>
              <PopIn style={B.trophy}>
                <Bg id="bossTrophy" a="#E9FF8A" b="#7FB31A" />
                <View style={{ alignItems: 'center', justifyContent: 'center' }}><Ionicons name="trophy" size={58} color="#1A2A08" /></View>
              </PopIn>
            </View>
            <FadeUp i={1}><Text style={B.h1}>Boss besiegt!</Text></FadeUp>
            <FadeUp i={2}><Text style={B.p}>Stark gekämpft! Du hast den Börsen-Crash gestoppt.</Text></FadeUp>
            {stats([[String(f.hits), 'Treffer', 'flash'], [String(f.best), 'Beste Combo', 'flame'], [String(f.left), 'Leben übrig', 'heart']])}
            {f.rec ? <Text style={B.rec}>Neuer Rekord: {f.best} in Folge</Text> : null}
            {wallet}
            {reward}
            {!canPlay ? noLives : null}
          </View>
          <Tap onPress={start} disabled={!canPlay} style={[B.btn, !canPlay && { opacity: 0.45 }]}>
            <Ionicons name="refresh" size={20} color={C.onAccent} />
            <Text style={B.btnT}>Nochmal kämpfen</Text>
          </Tap>
          <Tap onPress={onClose} style={[B.btn, B.btnAlt]}><Text style={[B.btnT, { color: C.ink }]}>Fertig</Text></Tap>
        </ScrollView>
        <View pointerEvents="none" style={B.confetti}>
          {CONFETTI.map((c, i) => (
            <Animated.View
              key={i}
              style={{
                position: 'absolute', top: 0, left: (c.x + '%') as any, width: c.w, height: c.h, borderRadius: 2, backgroundColor: [C.lime, '#FFC94A', C.accent2, '#2F80ED', '#FF8A7A', '#FFFFFF'][i % 6],
                opacity: ip(A.conf, [0, c.s + 0.001, c.s + 0.03, 0.9, 1], [0, 0, 1, 1, 0]),
                transform: [{ translateY: ip(A.conf, [c.s, c.s + 0.65], [-30, 560]) }, { translateX: ip(A.conf, [0, 0.5, 1], [0, c.r * 16, 0]) }, { rotate: ip(A.conf, [0, 1], ['0deg', c.r * 540 + 'deg']) }],
              }}
            />
          ))}
        </View>
      </View>
    );
  } else {
    body = (
      <ScrollView key={f.phase} contentContainerStyle={B.pad} showsVerticalScrollIndicator={false}>
        <View style={B.center}>
          <View style={B.loseStage}>
            <Bg id="bossLose" a="#3A1020" b="#0E0710" />
            <BossBody size={100} aura="#FF5A4A" idle={A.idle} />
            {bubble}
          </View>
          <FadeUp i={1}><Text style={B.h1}>Der Boss hat gewonnen</Text></FadeUp>
          <FadeUp i={2}><Text style={B.p}>Nicht schlimm! {f.hp >= BOSS_HP ? '' : 'Er hat ' + (f.hp <= BOSS_HP / 2 ? 'nur noch ' : 'noch ') + f.hp + ' von ' + BOSS_HP + ' Lebenspunkten. '}Lies nach einem Fehler in Ruhe die richtige Antwort, dann klappt es beim nächsten Mal.</Text></FadeUp>
          {stats([[String(f.hits), 'Treffer', 'flash'], [String(f.best), 'Beste Combo', 'flame'], [String(BOSS_HP - f.hp), 'Schaden', 'skull']])}
          {wallet}
          {reward}
          {!canPlay ? noLives : null}
        </View>
        <Tap onPress={start} disabled={!canPlay} style={[B.btn, !canPlay && { opacity: 0.45 }]}>
          <Ionicons name="refresh" size={20} color={C.onAccent} />
          <Text style={B.btnT}>Nochmal kämpfen</Text>
        </Tap>
        <Tap onPress={onClose} style={[B.btn, B.btnAlt]}><Text style={[B.btnT, { color: C.ink }]}>Fertig</Text></Tap>
      </ScrollView>
    );
  }

  return (
    <Modal visible={show} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={B.page}>
        <Animated.View style={{ flex: 1, transform: [{ translateX: A.shake }] }}>{body}</Animated.View>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, B.hurt, { opacity: A.flash }]} />
        {/* Erklärung eines Begriffs als Ebene im selben Fenster; die Zeit steht still, solange sie offen ist */}
        {show ? <TermInline onOpen={onTerm} onSeen={onSeen} /> : null}
      </SafeAreaView>
    </Modal>
  );
}

const mkB = () => StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  pad: { padding: 18, paddingBottom: 44 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  back: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', shadowColor: '#10201A', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  livesPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 12, zIndex: 5 },
  lifeLost: { position: 'absolute', right: 4, top: 40, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#EF5A45', borderRadius: 99, paddingVertical: 4, paddingHorizontal: 9 },
  lifeLostT: { color: '#fff', fontSize: 13, fontWeight: '900' },
  hurt: { backgroundColor: 'rgba(239,90,69,0.16)', borderWidth: 14, borderColor: 'rgba(239,90,69,0.55)' },
  // Arena
  arena: { borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,90,74,0.3)' },
  arenaIn: { padding: 16 },
  bossHead: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  bossL: { color: '#FF8A7A', fontSize: 13, fontWeight: '800' },
  bossN: { color: '#fff', fontSize: 19, fontWeight: '900', letterSpacing: -0.4 },
  hpBadge: { flexDirection: 'row', alignItems: 'baseline', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12, paddingVertical: 5, paddingHorizontal: 10 },
  hpN: { color: '#fff', fontSize: 18, fontWeight: '900' },
  hpMax: { color: 'rgba(255,255,255,0.55)', fontSize: 13, fontWeight: '800' },
  hpTrack: { height: 18, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginTop: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  hpBar: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 10 },
  hpShine: { position: 'absolute', left: 6, right: 6, top: 3, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.25)' },
  tick: { position: 'absolute', top: 0, bottom: 0, width: 2, marginLeft: -1, backgroundColor: 'rgba(12,6,16,0.5)' },
  hpSay: { color: 'rgba(255,225,220,0.75)', fontSize: 13, fontWeight: '800', marginTop: 1 },
  stage: { height: 188, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  fx: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  slash: { position: 'absolute', width: 170, height: 7, borderRadius: 4 },
  bubble: { position: 'absolute', left: 0, top: 6, maxWidth: '46%', backgroundColor: '#fff', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12 },
  bubbleT: { color: '#1A0C10', fontSize: 14, fontWeight: '800', lineHeight: 18 },
  bubbleTail: { position: 'absolute', right: 14, bottom: -5, width: 12, height: 12, backgroundColor: '#fff', transform: [{ rotate: '45deg' }] },
  dmg: { position: 'absolute', right: 4, top: 26, alignItems: 'center' },
  dmgT: { color: '#FFC94A', fontSize: 42, fontWeight: '900', letterSpacing: -1.5, textShadowColor: 'rgba(0,0,0,0.55)', textShadowRadius: 10, textShadowOffset: { width: 0, height: 3 } },
  dmgTag: { backgroundColor: '#FFC94A', borderRadius: 99, paddingVertical: 3, paddingHorizontal: 9, marginTop: -2 },
  dmgTagT: { color: '#1A1205', fontSize: 12, fontWeight: '900' },
  splash: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  splashT: { color: C.lime, fontSize: 44, fontWeight: '900', letterSpacing: -1.5, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 14, textShadowOffset: { width: 0, height: 4 } },
  comboRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 8, marginTop: 4 },
  comboIc: { width: 32, height: 32, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  comboL: { color: '#fff', fontSize: 14, fontWeight: '800' },
  segs: { flexDirection: 'row', gap: 5, marginTop: 6 },
  seg: { flex: 1, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)' },
  mult: { minWidth: 44, height: 32, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  multT: { color: 'rgba(255,255,255,0.7)', fontSize: 18, fontWeight: '900' },
  // Frage
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  timerTrack: { flex: 1, height: 10, borderRadius: 9, backgroundColor: C.line, overflow: 'hidden' },
  qCard: { backgroundColor: C.deep, borderRadius: 22, padding: 18, marginTop: 12 },
  qL: { color: C.lime, fontSize: 13, fontWeight: '800' },
  qT: { color: '#fff', fontSize: 21, fontWeight: '900', lineHeight: 27, letterSpacing: -0.3, marginTop: 6 },
  // Rückmeldung unten in der Arena (über dem Boden-Schatten)
  fbWrap: { position: 'absolute', left: 0, right: 0, bottom: 2, alignItems: 'center' },
  fb: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 14, paddingVertical: 7, paddingHorizontal: 12, maxWidth: '100%' },
  fbOk: { backgroundColor: '#1F9D6B' },
  fbBad: { backgroundColor: '#C23F2E' },
  fbT: { flexShrink: 1, color: '#fff', fontSize: 14, fontWeight: '800', lineHeight: 19 },
  // Kampf-Seite, kompakt
  padF: { paddingHorizontal: 14, paddingTop: 8, paddingBottom: 16 },
  topRowF: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  backF: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  arenaInF: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 10 },
  hpTrackF: { height: 13, marginTop: 8 },
  qCardF: { backgroundColor: C.deep, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14, marginTop: 8 },
  qTF: { color: '#fff', fontSize: 18, fontWeight: '900', lineHeight: 23, letterSpacing: -0.2, marginTop: 3 },
  // Start-Seite
  hero: { borderRadius: 28, overflow: 'hidden' },
  heroIn: { padding: 18, paddingTop: 8, alignItems: 'center' },
  stageIntro: { alignSelf: 'stretch', height: 200, alignItems: 'center', justifyContent: 'center' },
  heroL: { color: '#FF8A7A', fontSize: 14, fontWeight: '800' },
  heroH: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: -0.8, marginTop: 2, textAlign: 'center' },
  heroP: { color: 'rgba(255,235,232,0.78)', fontSize: 15.5, lineHeight: 22, textAlign: 'center', marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 12 },
  chipT: { color: C.ink, fontSize: 14, fontWeight: '800' },
  note: { color: C.mute, fontSize: 14.5, lineHeight: 21, marginTop: 10 },
  lock: { flexDirection: 'row', gap: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 20, padding: 14, marginTop: 14 },
  lockIc: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#EF5A45', alignItems: 'center', justifyContent: 'center' },
  lockH: { color: C.ink, fontSize: 16, fontWeight: '900' },
  lockP: { color: C.mute, fontSize: 14, lineHeight: 20, marginTop: 3 },
  lockTrack: { height: 8, borderRadius: 5, backgroundColor: C.line, overflow: 'hidden', marginTop: 10 },
  lockFill: { height: '100%', borderRadius: 5, backgroundColor: C.green },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
  ruleIc: { width: 40, height: 40, borderRadius: 13, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  ruleT: { flex: 1, color: C.ink, fontSize: 15, fontWeight: '700', lineHeight: 21 },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.badBg, borderRadius: 18, padding: 14, marginTop: 14, alignSelf: 'stretch' },
  warnT: { flex: 1, color: C.ink, fontSize: 14.5, fontWeight: '700', lineHeight: 20 },
  refill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.accent, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 14, marginTop: 10 },
  refillT: { color: C.onAccent, fontSize: 16, fontWeight: '900', flexShrink: 1, textAlign: 'center' },
  refillS: { color: C.mute, fontSize: 13, textAlign: 'center', marginTop: 6 },
  wallet: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 16 },
  rec: { color: C.green, fontSize: 15, fontWeight: '800', marginTop: 14, textAlign: 'center' },
  btn: { alignSelf: 'stretch', flexDirection: 'row', gap: 8, backgroundColor: C.accent, borderRadius: 16, paddingVertical: 15, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  btnAlt: { backgroundColor: C.tile2, marginTop: 10 },
  btnT: { color: C.onAccent, fontSize: 16.5, fontWeight: '900' },
  // Ergebnis
  center: { alignItems: 'center' },
  trophyBox: { width: 240, height: 220, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  rays: { position: 'absolute', width: 240, height: 240, alignItems: 'center', justifyContent: 'center' },
  ray: { position: 'absolute', width: 10, height: 240, borderRadius: 5, backgroundColor: C.accent, opacity: 0.14 },
  trophy: { width: 124, height: 124, borderRadius: 62, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: 'rgba(255,255,255,0.5)' },
  loseStage: { alignSelf: 'stretch', height: 220, borderRadius: 28, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  h1: { fontSize: 32, fontWeight: '900', letterSpacing: -1, color: C.ink, textAlign: 'center', marginTop: 14 },
  p: { fontSize: 16, lineHeight: 23, color: C.mute, textAlign: 'center', marginTop: 8, marginBottom: 4 },
  stats: { flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 16 },
  stat: { flex: 1, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingVertical: 12, alignItems: 'center' },
  statN: { color: C.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.8, marginTop: 2 },
  statL: { color: C.mute, fontSize: 12.5, fontWeight: '800' },
  gain: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.tint, borderRadius: 99, paddingVertical: 9, paddingHorizontal: 16, marginTop: 14 },
  gainT: { color: C.ink, fontWeight: '800', fontSize: 15 },
  confetti: { position: 'absolute', top: 0, left: 0, right: 0, height: 600 },
});
let B: any;
onStyles(() => { B = mkB(); });
