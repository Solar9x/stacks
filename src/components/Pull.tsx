'use no memo';
// Ziehen nach unten zum Schließen, für alle Fenster, die von unten kommen:
// die Kachel-Fenster (Shop, Ränge und Woche, Story, Profil, Mehr), das Kauf-Fenster und das Angebot für eine Mini-Übung.
// Man zieht am Griff oder an der Kopfzeile. Weit genug oder schnell genug nach unten: Das Fenster geht zu und ruft onClose
// genau einmal. Zu kurz gezogen: Es gleitet sanft zurück. Beides mit derselben Kurve, cubic-bezier(0.22, 1, 0.36, 1).
//
// Web (auch als App vom Home-Bildschirm): direkt am DOM, ohne React-State pro Bild.
//   Bewegt wird nur transform: translate3d(0, var(--sheet-y), 0) mit will-change: transform, der Hintergrund nur über opacity.
//   Neue Werte gibt es höchstens einmal pro Bild (requestAnimationFrame). Alles wird beim Schließen wieder abgeräumt.
// iOS und Android: Gesture Handler und Reanimated auf dem UI-Thread, mit denselben Regeln.
// (Die Kachel-Fenster auf dem iPhone zieht iOS selbst, siehe Hub in Extras.tsx.)
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import { cancelAnimation, Easing, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const WEB = Platform.OS === 'web';
const CURVE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const EASE = Easing.bezier(0.22, 1, 0.36, 1);
const OUT_MS = 260; // raus
const BACK_MS = 300; // zurück
const START = 6; // erst ab so vielen Pixeln nach unten wird gezogen. Ein Tipp aufs X bleibt ein Tipp.
const SIDE = 24; // so weit zur Seite, dann ist es kein Ziehen nach unten
const far = (h: number) => Math.min(160, h * 0.2); // so weit muss man ziehen ...
const FAST_WEB = 0.7; // ... oder so schnell loslassen (Pixel pro Millisekunde)
const FAST_NATIVE = 700; // (Pixel pro Sekunde)

// --sheet-y erbt nicht. Ändert sich der Wert, rechnet der Browser nur das Fenster neu, nicht jedes Element darin.
let registered = false;
function registerVar() {
  if (registered) return;
  registered = true;
  try { (globalThis as any).CSS?.registerProperty?.({ name: '--sheet-y', syntax: '<length>', inherits: false, initialValue: '0px' }); } catch { /* schon da oder alter Browser: geht auch so */ }
}

export type PullRefs = { sheet: RefObject<any>; zone: RefObject<any>; dim: RefObject<any> };
type Opts = {
  on?: boolean; // aus, solange das Fenster nicht gezogen werden soll (zu, oder während das Häkchen nach dem Kauf zu sehen ist). Wird es wieder an, steht das Fenster wieder oben.
  slide?: boolean; // true: Das Fenster gleitet selbst raus und ruft danach onClose. false: onClose sofort, das Fenster schließt mit seiner eigenen Animation vom gezogenen Punkt aus weiter.
  key?: unknown; // ändert sich, wenn ein neues Fenster aufgeht (Fenster, die zwischendurch nicht neu entstehen)
};

// Web. sheet = was sich bewegt, zone = wo man zieht (Griff und Kopfzeile), dim = der abgedunkelte Hintergrund (darf fehlen).
export function usePullWeb(onClose: () => void, { on = true, slide = false, key }: Opts = {}): PullRefs {
  const sheet = useRef<any>(null), zone = useRef<any>(null), dim = useRef<any>(null);
  const cb = useRef(onClose);
  cb.current = onClose;
  useEffect(() => {
    if (!WEB || !on) return;
    const s0 = sheet.current as HTMLElement | null, z0 = zone.current as HTMLElement | null, d = dim.current as HTMLElement | null;
    if (!s0 || !z0 || !s0.style || typeof s0.addEventListener !== 'function') return;
    const s: HTMLElement = s0, z: HTMLElement = z0;
    registerVar();
    const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Immer frisch von oben, auch wenn dasselbe Fenster wieder aufgeht, während es noch ausblendet
    s.style.transition = 'none';
    s.style.transform = 'translate3d(0, var(--sheet-y, 0px), 0)';
    s.style.willChange = 'auto'; // eigene Grafik-Ebene nur beim Ziehen und Gleiten, nicht die ganze Zeit (Speicher)
    s.style.setProperty('--sheet-y', '0px');
    if (d) { d.style.transition = 'none'; d.style.opacity = '1'; }
    z.style.touchAction = 'none'; // hier scrollt und federt der Browser nicht, das Ziehen gehört dem Fenster
    z.style.userSelect = 'none'; // und beim Ziehen wird kein Text markiert
    z.style.setProperty('-webkit-user-select', 'none');

    let id: number | null = null, x0 = 0, y0 = 0, y = 0, live = false, raf = 0, timer: any = 0, closed = false;
    let hist: { t: number; y: number }[] = [];
    const paint = () => {
      raf = 0;
      s.style.setProperty('--sheet-y', y + 'px');
      if (d) d.style.opacity = String(Math.max(0, 1 - y / Math.max(1, s.offsetHeight)));
    };
    const put = (v: number) => { y = v; if (!raf) raf = requestAnimationFrame(paint); };
    const glide = (ms: number) => { s.style.transition = 'transform ' + ms + 'ms ' + CURVE; if (d) d.style.transition = 'opacity ' + ms + 'ms ' + CURVE; };
    const hold = () => { s.style.transition = 'none'; if (d) d.style.transition = 'none'; };
    // Genau einmal schließen, egal ob Ende der Bewegung, Zeitgrenze oder beides
    const fire = () => { if (closed) return; closed = true; clearTimeout(timer); cb.current(); };
    const rest = () => { s.style.willChange = 'auto'; };
    const onEnd = (e: TransitionEvent) => { if (e.target !== s || e.propertyName !== 'transform') return; if (y > 0) fire(); else rest(); };
    const stopTracking = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    function move(e: PointerEvent) {
      if (e.pointerId !== id) return;
      const dy = e.clientY - y0, dx = e.clientX - x0;
      if (!live) {
        if (Math.abs(dx) > SIDE && Math.abs(dx) > dy) { id = null; stopTracking(); rest(); return; } // eher zur Seite
        if (dy < START) return;
        live = true;
        hold();
      }
      hist.push({ t: e.timeStamp, y: dy });
      while (hist.length > 2 && e.timeStamp - hist[0].t > 100) hist.shift();
      put(Math.max(0, dy - START));
    }
    function up(e: PointerEvent) {
      if (e.pointerId !== id) return;
      id = null;
      stopTracking();
      if (!live) { rest(); return; }
      live = false;
      const a = hist[0], b = hist[hist.length - 1];
      const v = a && b && b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0;
      cancelAnimationFrame(raf);
      paint(); // letzter Stand sofort ...
      void s.offsetHeight; // ... und vom Browser übernommen, damit die Kurve genau dort startet
      const out = e.type !== 'pointercancel' && (y > far(window.innerHeight) || v > FAST_WEB);
      if (out && (!slide || calm)) { fire(); return; }
      glide(out ? OUT_MS : BACK_MS);
      y = out ? s.offsetHeight + 24 : 0;
      paint();
      clearTimeout(timer);
      timer = setTimeout(out ? fire : rest, (out ? OUT_MS : BACK_MS) + 120); // falls transitionend ausbleibt (z. B. Tab im Hintergrund)
    }
    const down = (e: PointerEvent) => {
      if (closed || id !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; live = false; hist = [];
      clearTimeout(timer);
      s.style.willChange = 'transform'; // schon beim Aufsetzen, damit das erste Bild beim Ziehen nicht hakt
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    };
    z.addEventListener('pointerdown', down);
    s.addEventListener('transitionend', onEnd);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      stopTracking();
      z.removeEventListener('pointerdown', down);
      s.removeEventListener('transitionend', onEnd);
    };
  }, [on, slide, key]);
  return { sheet, zone, dim };
}

// iOS und Android. y = die Verschiebung des Fensters nach unten (sein eigener Shared Value).
// Liefert die Geste für den GestureDetector um Griff und Kopfzeile.
export function usePullNative(y: SharedValue<number>, onClose: () => void, { on = true, slide = false, key }: Opts = {}) {
  const h = useWindowDimensions().height;
  const calm = useReducedMotion();
  const lim = far(h);
  const from = useSharedValue(0), gone = useSharedValue(false);
  useEffect(() => { gone.value = false; }, [key]);
  useEffect(() => () => cancelAnimation(y), []); // keine laufende Bewegung nach dem Schließen
  return usePanGesture({
    enabled: on && !WEB,
    activeOffsetY: START,
    failOffsetX: [-SIDE, SIDE],
    onActivate: () => { 'worklet'; cancelAnimation(y); from.value = y.value; },
    onUpdate: (e) => { 'worklet'; if (!gone.value) y.value = Math.max(0, from.value + e.translationY); },
    onDeactivate: (e) => {
      'worklet';
      if (gone.value) return;
      if (!e.canceled && (y.value > lim || e.velocityY > FAST_NATIVE)) {
        gone.value = true; // genau einmal schließen
        if (!slide || calm) { scheduleOnRN(onClose); return; }
        y.value = withTiming(h, { duration: OUT_MS, easing: EASE }, (done) => { if (done) scheduleOnRN(onClose); });
      } else {
        y.value = withTiming(0, { duration: BACK_MS, easing: EASE }); // zu kurz gezogen: sanft zurück
      }
    },
  });
}

// Hülle für ein eigenes Fenster (Modal): Auf dem Handy braucht der Gesture Handler sie, im Web ist es ein einfacher View.
export const PullRoot: any = WEB ? View : GestureHandlerRootView;
// Griff und Kopfzeile, an denen man zieht. pan aus usePullNative, zone aus usePullWeb.
export function PullZone({ pan, zone, style, children }: { pan: any; zone: RefObject<any>; style?: any; children: ReactNode }) {
  const z = <View ref={zone} collapsable={false} style={style}>{children}</View>;
  return WEB ? z : <GestureDetector gesture={pan}>{z}</GestureDetector>;
}
