'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { Image, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Switch, Text as RNText, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, feedback, onStyles, prefs, setDark, setPref, sound, tryTheme } from '../lib/feedback';
import { alpha, legible, mix, themeOf } from '../lib/themes';
import { today } from '../lib/store';
import { FREE, ITEMS, slotValue, type ShopItem } from '../lib/shop';
import { Hearts, MAX_HEARTS, useHearts, view as heartsView } from '../lib/hearts';
import { LOCAL_MODE } from '../lib/localMode';
import { checkDevPassword, devUnlocked, lockDev, markDevOpen } from '../lib/devLock';
import { LEVELS, levelOf } from '../lib/levels';
import { resetEverything } from '../lib/resetAll';
import { DAILY_GOALS } from '../lib/profile';
import { api, ApiError, type User } from '../lib/api';
import { setToken } from '../lib/session';
import { confirm, inform } from '../lib/confirm';
import { FadeUp, FeedbackFx, SpringPressable, useFlash } from './Spring';
import { AV_INFO, AvatarArt } from './AvatarArt';
import { Grad, Halo, SceneFill } from './ThemeArt';
import { BadgeEmblem, badgeInfo } from './BadgeArt';
import { usePullNative, usePullWeb } from './Pull';

// Runde Schrift (Nunito) für die ganze App
// Zahl und Einheit bleiben zusammen: „3.000 €“ bricht nie vor dem € um
export const glue = (t: string) => t.replace(/(\d) (?=€|%|Mio\.|Mrd\.)/g, '$1\u00A0');
export function Text({ style, children, ...p }: any) {
const w = String(StyleSheet.flatten(style)?.fontWeight ?? '600');
const f = w === '900' ? 'Nunito_900Black' : Number(w) >= 700 ? 'Nunito_800ExtraBold' : 'Nunito_600SemiBold'; // fette Headlines wie am Anfang
return <RNText {...p} style={[{ fontFamily: f }, style, { fontWeight: 'normal' }]}>{typeof children === 'string' ? glue(children) : children}</RNText>;
}

// Zähler, der bei Änderungen weich hoch- oder runterzählt. Dazu springt das Symbol kurz und ein Ring leuchtet einmal auf.
// Für Münzen, Freezes, Leben und die Streak. Mit „Bewegung reduzieren“ springt nur die Zahl um.
export function useBump(value: number) {
const calm = useReducedMotion();
const [n, setN] = useState(value);
const cur = useRef(value), prev = useRef(value);
const pop = useSharedValue(1), ring = useSharedValue(1);
useEffect(() => {
const a = cur.current, b = value;
if (prev.current === b) return;
prev.current = b;
if (calm) { cur.current = b; setN(b); return; }
ring.value = 0; ring.value = withTiming(1, { duration: 750, easing: Easing.out(Easing.cubic) });
pop.value = withSequence(withTiming(b > a ? 1.25 : 0.82, { duration: 130, easing: Easing.out(Easing.cubic) }), withSpring(1, { damping: 9, stiffness: 220, mass: 0.6 }));
const t0 = Date.now(), dur = Math.min(900, 320 + Math.abs(b - a) * 10);
const id = setInterval(() => {
const p = Math.min(1, (Date.now() - t0) / dur);
const v = Math.round(a + (b - a) * (1 - Math.pow(1 - p, 3)));
cur.current = v; setN(v);
if (p >= 1) clearInterval(id);
}, 33);
return () => clearInterval(id);
}, [value]);
const icon = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
const glow = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - ring.value), transform: [{ scale: 1 + 0.8 * ring.value }] }));
return { n, icon, glow };
}

// Münzen als Chip (oben in der App und im Boss-Fight): zählt weich mit und leuchtet kurz auf, wenn Münzen dazukommen oder weggehen
export function CoinChip({ coins }: { coins: number }) {
const co = useBump(coins);
return (
<View style={x.statChip} accessibilityLabel={coins + ' Münzen'}>
<View><Animated.View style={[x.statGlow, { backgroundColor: '#FFC94A' }, co.glow]} /><Animated.View style={[x.statIc, { backgroundColor: '#FFC94A' }, co.icon]}><Ionicons name="cash" size={15} color="#3A2600" /></Animated.View></View>
<Text style={x.statT}>{co.n}</Text>
</View>
);
}

// Ein Herz in einer Leben-Leiste: Kommt ein Leben zurück, springt das Herz auf und leuchtet kurz (i = Platz, für leichtes Nacheinander)
export function LifeHeart({ on, i = 0, size = 20, color = '#FF6B5B' }: { on: boolean; i?: number; size?: number; color?: string }) {
const calm = useReducedMotion();
const was = useRef(on);
const s = useSharedValue(1), g = useSharedValue(0);
useEffect(() => {
if (on && !was.current && !calm) {
s.value = withDelay(i * 70, withSequence(withTiming(1.45, { duration: 150, easing: Easing.out(Easing.cubic) }), withSpring(1, { damping: 8, stiffness: 200, mass: 0.6 })));
g.value = withDelay(i * 70, withSequence(withTiming(1, { duration: 140 }), withTiming(0, { duration: 650, easing: Easing.out(Easing.quad) })));
}
was.current = on;
}, [on]);
const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
const glow = useAnimatedStyle(() => ({ opacity: g.value * 0.5, transform: [{ scale: 1 + g.value * 0.5 }] }));
return (
<View>
<Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -3, left: -3, right: -3, bottom: -3, borderRadius: size, backgroundColor: color }, glow]} />
<Animated.View style={a}><Ionicons name={on ? 'heart' : 'heart-outline'} size={size} color={on ? color : C.mute} /></Animated.View>
</View>
);
}

// Animierte Flamme für die Streak, daneben die Münzen. Beide zählen weich mit, wenn sich etwas ändert.
export function Flame({ n, coins }: { n: number; coins: number }) {
const s = useSharedValue(1);
useEffect(() => { s.value = withRepeat(withSequence(withTiming(1.06, { duration: 900, easing: Easing.inOut(Easing.sin) }), withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })), -1, false); }, []);
const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
const st = useBump(n);
return (
<View style={{ flexDirection: 'row', gap: 8 }}>
{/* Farbige Kreise und große Zahlen, damit Streak und Münzen sofort auffallen */}
<View style={x.statChip} accessibilityLabel={'Streak: ' + n + (n === 1 ? ' Tag' : ' Tage')}><View><Animated.View style={[x.statGlow, { backgroundColor: '#FF8A3D' }, st.glow]} /><Animated.View style={st.icon}><Animated.View style={[x.statIc, { backgroundColor: '#FF8A3D' }, a]}><Ionicons name="flame" size={16} color="#fff" /></Animated.View></Animated.View></View><Text style={x.statT}>{st.n}</Text></View>
<CoinChip coins={coins} />
</View>
);
}

// ---------- Eigene Avatare und Badges (selbst gezeichnet, keine Emojis) ----------
const LEGACY: Record<string, string> = { '\u{1F98A}': 'fox', '\u{1F43C}': 'panda', '\u{1F981}': 'lion', '\u{1F680}': 'rocket', '\u{1F60E}': 'robot', '\u2B50': 'star', '\u{1F451}': 'crown' }; // nur zum Umwandeln alter Speicherstände
export const norm = (v: string) => LEGACY[v] || v;
export const AVATARS = ['fox', 'panda', 'lion', 'bear', 'cat', 'frog', 'robot', 'rocket'];
// Avatare: gezeichnet in AvatarArt.tsx (moderner Gaming-Look). Die IDs bleiben die alten, damit gekaufte und gewählte Avatare erhalten bleiben.
// Farbe des Rings um einen Avatar (Shop, Profil)
export const AV_RING: Record<string, string> = Object.fromEntries(Object.entries(AV_INFO).map(([k, v]) => [k, v.ring]));
export function Avatar({ id, size = 40 }: { id: string; size?: number }) {
return (
<View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
<Svg width={size} height={size} viewBox="0 0 100 100"><AvatarArt id={norm(id)} /></Svg>
</View>
);
}
// Avatar mit farbigem Ring und schmalem Abstand (Übersicht, Shop): wirkt wie ein Profilbild statt wie ein flacher Kreis
export function AvatarRing({ id, size = 40, color }: { id: string; size?: number; color?: string }) {
return (
<View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color || AV_RING[norm(id)] || '#7C93A8', alignItems: 'center', justifyContent: 'center' }}>
<View style={{ borderRadius: size / 2, borderWidth: 2, borderColor: C.card }}><Avatar id={id} size={size - 9} /></View>
</View>
);
}
// Krone oder Stern als flaches Zeichen (Ränge). Profil-Badges zeichnet BadgeArt.tsx als Emblem.
export function Badge({ id, size = 28 }: { id: string; size?: number }) {
const b = norm(id);
return (
<Svg width={size} height={size} viewBox="0 0 100 100">
{b === 'crown' ? (
<>
<Path d="M12 76 L8 30 L32 50 L50 18 L68 50 L92 30 L88 76 Z" fill="#FFC94A" stroke="#E8A21A" strokeWidth="5" strokeLinejoin="round" />
<Rect x="12" y="78" width="76" height="11" rx="4" fill="#E8A21A" />
<Circle cx="50" cy="62" r="6.5" fill="#EF5A45" /><Circle cx="28" cy="64" r="4.5" fill="#1F9D6B" /><Circle cx="72" cy="64" r="4.5" fill="#3B9AE1" />
</>
) : (
<Polygon points="50,8 61,38 93,38 67,57 77,90 50,70 23,90 33,57 7,38 39,38" fill="#FFC94A" stroke="#E8A21A" strokeWidth="5" strokeLinejoin="round" />
)}
</Svg>
);
}

// Firmen-Logos (aus dem Internet, mit Buchstaben als Notlösung)
// Echte Firmen-Logos aus dem Netz. Klappt das nicht, zeigt die Kachel ein passendes Symbol statt eines Buchstabens.
const LOGOS: Record<string, string> = { Nintendo: 'nintendo.com', Adidas: 'adidas.com', Spotify: 'spotify.com', Apple: 'apple.com' };
const LOGO_ICON: Record<string, string> = { Nintendo: 'game-controller', Adidas: 'shirt', Spotify: 'musical-notes', 'Coca-Cola': 'water', Apple: 'logo-apple', 'Welt-ETF': 'earth' };
export function Logo({ x: s }: any) {
const [bad, setBad] = useState(false);
// Coca-Cola: rote Kachel mit Schriftzug und weißer Welle, selbst gezeichnet (läuft ohne Internet)
if (s.n === 'Coca-Cola') return (
<View style={[x.logo, { backgroundColor: '#F40009', overflow: 'hidden' }]}>
<Svg width="100%" height="100%" viewBox="0 0 44 44">
<SvgText x="22" y="19" fontSize="8.6" fontStyle="italic" fontWeight="900" fill="#fff" textAnchor="middle">Coca-Cola</SvgText>
<Path d="M4 27 C12 20 19 33 26 28 C32 24 38 24 40 26 L40 34 C38 31 32 31 26 36 C19 41 12 28 4 35 Z" fill="#fff" />
</Svg>
</View>
);
const dom = LOGOS[s.n];
if (!dom || bad) return <View style={[x.logo, { backgroundColor: s.c }]}><Ionicons name={(LOGO_ICON[s.n] || 'business') as any} size={24} color="#fff" /></View>;
return (
<View style={[x.logo, { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line }]}>
<Image source={{ uri: 'https://www.google.com/s2/favicons?domain=' + dom + '&sz=128' }} onError={() => setBad(true)} style={{ width: 30, height: 30 }} resizeMode="contain" />
</View>
);
}

// ---------- Kacheln für Shop und Profil ----------
// Matt statt glänzend: Die Fläche trägt die Farbe nur zart, Symbol und feiner Rand tragen sie kräftig. on = ausgewählt.
const tint = (color: string, dark: number, light: number) => mix(C.card, color, prefs.dark ? dark : light);
function Tile({ size, color, icon, round, on, children }: { size: number; color: string; icon?: string; round?: boolean; on?: boolean; children?: any }) {
const r = round ? size / 2 : size * 0.3;
return (
<View style={{ width: size, height: size, borderRadius: r, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
<Grad colors={[tint(color, 0.4, 0.1), tint(color, 0.16, 0.26)]} dir="xy" />
{/* Eigene Ebene über dem Verlauf, sonst landen SVG-Symbole im Browser dahinter */}
<View>{children || <Ionicons name={icon as any} size={size * 0.5} color={legible(color, tint(color, 0.3, 0.2), 3.6)} />}</View>
<View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: r, borderWidth: on ? 2.5 : Math.max(1.5, size / 26), borderColor: on ? C.accent : tint(color, 0.72, 0.5) }]} />
</View>
);
}
// Profil-Badge als Sammler-Emblem (gezeichnet in BadgeArt.tsx). shine: Steigt der Zähler, läuft ein Lichtschimmer darüber.
export function BadgeMedal({ id, size = 40, shine }: { id: string; size?: number; shine?: number }) {
return <BadgeEmblem id={norm(id)} size={size} shine={shine} />;
}
// Das aktive Badge als kleine Pille neben dem Namen (Übersicht, Profil). Sie steht neben dem Avatar, nie darauf.
// label = Name des Badges daneben. Episch und Legendär leuchten zart in ihrer Farbe.
// label: true = Name immer zeigen, eine Zahl = so viele Pixel sind frei (dann nur, wenn der Name hineinpasst)
export function BadgeChip({ id, label: room, size = 24, shine }: { id: string; label?: boolean | number; size?: number; shine?: number }) {
const b = norm(id), info = badgeInfo(b);
if (!info) return null;
const label = typeof room === 'number' ? room >= info.n.length * 8 + 20 : !!room;
const c = prefs.dark ? info.glow : info.color;
return (
<View accessible accessibilityLabel={'Dein Profil-Badge: ' + info.n} style={[x.bChip, label && { paddingRight: 11 }, { borderColor: alpha(c, info.tier >= 2 ? 0.75 : 0.45), backgroundColor: alpha(c, prefs.dark ? 0.1 : 0.12) }, info.tier >= 2 && { boxShadow: '0 0 ' + (info.tier === 3 ? 12 : 8) + 'px ' + alpha(c, prefs.dark ? 0.45 : 0.35) }]}>
<BadgeEmblem id={b} size={size} shine={shine} />
{label ? <Text style={[x.bChipT, { color: legible(c, C.bg, 4.5) }]} numberOfLines={1}>{info.n}</Text> : null}
</View>
);
}
// Bild eines Shop-Artikels (Themes haben ihre eigene Karte, siehe ThemeCard)
function ShopArt({ it, size, on, shine }: { it: ShopItem; size: number; on: boolean; shine?: number }) {
if (it.k === 'freeze') return <Tile size={size} color="#3B93F5" icon="snow" on={on} />;
if (it.k === 'heart') return <Tile size={size} color="#EF5A45" icon="heart" on={on} />;
if (it.k === 'badge') return <BadgeMedal id={it.e} size={size} shine={shine} />;
return <AvatarRing id={it.e} size={size} color={on ? C.accent : undefined} />;
}

// Kategorie-Reiter im Shop: groß, waagerecht scrollbar, die Markierung gleitet mit einer Feder zum gewählten Reiter
const SHOP_TABS: [string, string][] = [['all', 'Alle'], ['freeze', 'Extras'], ['avatar', 'Avatare'], ['theme', 'Themes'], ['badge', 'Badges']];
const tabSpring = { damping: 20, stiffness: 230, mass: 0.6 };
function ShopTabs({ cat, onChange }: { cat: string; onChange: (k: string) => void }) {
const [lay, setLay] = useState<Record<string, { x: number; w: number }>>({});
const left = useSharedValue(0), width = useSharedValue(0);
const sv = useRef<any>(null);
const cur = lay[cat];
useEffect(() => {
if (!cur) return;
if (width.value === 0) { left.value = cur.x; width.value = cur.w; return; } // erstes Zeichnen: ohne Sprung
left.value = withSpring(cur.x, tabSpring); width.value = withSpring(cur.w, tabSpring);
sv.current?.scrollTo({ x: Math.max(0, cur.x - 60), animated: true }); // auf schmalen Handys ganz ins Bild holen
}, [cur?.x, cur?.w]);
const pill = useAnimatedStyle(() => ({ width: width.value, transform: [{ translateX: left.value }] }));
return (
<ScrollView ref={sv} horizontal showsHorizontalScrollIndicator={false} style={x.tabScroll} contentContainerStyle={{ flexGrow: 1 }}>
<View style={x.tabs}>
{cur ? <Animated.View pointerEvents="none" style={[x.tabPill, pill]} /> : null}
{SHOP_TABS.map(([k, t]) => (
<Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: cat === k }} accessibilityLabel={t}
onLayout={(e) => { const { x: lx, width: w } = e.nativeEvent.layout; setLay((m) => (m[k] && m[k].x === lx && m[k].w === w ? m : { ...m, [k]: { x: lx, w } })); }}
onPress={() => { if (k !== cat) { feedback.tap(); onChange(k); } }}
style={({ pressed }) => [x.tab, pressed && cat !== k && { opacity: 0.6 }]}>
<Text style={[x.tabT, cat === k && { color: C.onAccent }]}>{t}</Text>
</Pressable>
))}
</View>
</ScrollView>
);
}

// ---------- Shop ----------
// Ein Theme im Shop: seine Landschaft, darauf ein Balken und ein Knopf in seinen Farben. So sieht man vor dem Kauf, was man bekommt.
// look = wird gerade anprobiert, onPic = Antippen des Bildes, children = der Knopf zum Kaufen oder Nutzen
function ThemeCard({ it, on, look, onPic, children }: { it: ShopItem; on: boolean; look: boolean; onPic: () => void; children: any }) {
const t = themeOf(it.id);
return (
<View style={[x.th, (on || look) && { borderColor: C.accent }]}>
<SpringPressable onPress={onPic} haptic={false} accessibilityLabel={it.n + ', Vorschau'} style={x.thPic}>
<SceneFill id={it.id} />
<View style={x.thTag}>{on || look ? <View style={x.thTagIn}><Ionicons name={on ? 'checkmark' : 'eye'} size={12} color="#fff" /><Text style={x.thTagT}>{on ? 'Aktiv' : 'Vorschau'}</Text></View> : null}</View>
<View style={x.thUi}>
<View style={x.thBar}><View style={x.thFill}><Grad colors={t.bar} /></View></View>
<View style={x.thGo}><Grad colors={t.cta} dir="xy" /><View><Ionicons name="arrow-forward" size={13} color={t.onLime} /></View></View>
</View>
</SpringPressable>
<View style={x.thTxt}>
<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
<Ionicons name={t.icon as any} size={15} color={prefs.dark ? t.lime : t.light.accent} />
<Text style={[x.rn, { flexShrink: 1 }]} numberOfLines={1}>{it.n}</Text>
</View>
<Text style={[x.rd, { marginTop: 1 }]} numberOfLines={1}>{it.d}</Text>
{children}
</View>
</View>
);
}

// Kaufen bucht der Server (Münzen werden dort geprüft und abgezogen). Schon gekaufte Items nur auswählen.
const cons = (k: string) => k === 'freeze' || k === 'heart'; // Verbrauchsgüter: werden gekauft, nicht ausgerüstet
// Ein Wert im Kontostand oben im Shop: Symbol mit Ring zum Aufleuchten, darunter die mitzählende Zahl
function WalletItem({ b, color, ink, icon, label }: { b: ReturnType<typeof useBump>; color: string; ink: string; icon: string; label: string }) {
return (
<View style={x.wItem}>
<View>
<Animated.View style={[x.wGlow, { backgroundColor: color }, b.glow]} />
<Animated.View style={[x.wIc, { backgroundColor: color }, b.icon]}><Ionicons name={icon as any} size={18} color={ink} /></Animated.View>
</View>
<View><Text style={x.wN}>{b.n}</Text><Text style={x.wL}>{label}</Text></View>
</View>
);
}

function Shop({ P, upd, act }: any) {
const [cat, setCat] = useState('all'); // Filter: all, avatar, theme, badge
const [busy, setBusy] = useState<string | null>(null);
const [look, setLook] = useState<string | null>(null); // Theme, das gerade nur anprobiert wird
const [hit, setHit] = useState<{ id: string; ok: boolean } | null>(null); // Rückmeldung am Knopf: gekauft (Leuchten) oder geht nicht (Wackeln)
const hitT = useRef<any>(null);
const flash = (id: string, ok: boolean) => { clearTimeout(hitT.current); setHit({ id, ok }); hitT.current = setTimeout(() => setHit(null), ok ? 1400 : 800); };
useEffect(() => () => clearTimeout(hitT.current), []);
const [fx, setFx] = useState<Record<string, number>>({}); // Lichtschimmer der Badges: ein Zähler je Badge
const shineOn = (id: string) => setFx((o) => ({ ...o, [id]: (o[id] || 0) + 1 }));
const peek = (it: ShopItem) => { feedback.tap(); shineOn(it.id); }; // Bild eines noch nicht gekauften Badges: nur ansehen, Münzen kostet erst der Knopf
const hv = useHearts(); // Leben im Kontostand oben
const coinB = useBump(P.coins), frzB = useBump(P.freezes || 0), lifeB = useBump(hv.inf ? MAX_HEARTS : hv.hearts);
const sw = useWindowDimensions().width, cols = sw >= 960 ? 6 : sw >= 640 ? 4 : sw >= 480 ? 3 : 2; // Spalten der Themes, bei 12 Themes gehen alle Reihen auf
// Platz einer Karte in Spalte c: 12 Punkte Abstand, so verteilt, dass alle Karten gleich breit sind und am Rand nichts übersteht
const cell = (c: number): any => ({ width: `${Math.floor(10000 / cols) / 100}%`, paddingLeft: (c * 12) / cols, paddingRight: 12 - ((c + 1) * 12) / cols });
const wear = (id: string | null) => { setLook(id); tryTheme(id); };
useEffect(() => () => tryTheme(null), []); // Shop zu: wieder das eigene Theme
const val = slotValue;
const owns = (it: ShopItem) => !cons(it.k) && (P.owned.includes(it.id) || FREE.has(it.id));
const tap = async (it: ShopItem) => {
if (owns(it)) {
upd({ [it.k]: val(it) }); if (look) wear(null);
if (it.k === 'badge') { feedback.tap(); shineOn(it.id); flash(it.id, true); } // Nutzen: Das Emblem sinkt kurz ein und leuchtet auf
return;
}
if (it.k === 'heart' && heartsView().hearts >= MAX_HEARTS) { feedback.nope(); flash(it.id, false); return; } // Leben sind schon voll
if (P.coins < it.c) { feedback.nope(); flash(it.id, false); return; }
setBusy(it.id);
const r = await act.shop(it.id);
setBusy(null);
if (r && it.k === 'theme') wear(null); // gekauft: ab jetzt ist es das eigene Theme
if (r && it.k === 'heart') Hearts.fill();
sound(r ? 'coin' : 'bad');
flash(it.id, !!r);
if (r && it.k === 'badge') shineOn(it.id);
};
// Knopf eines Artikels: Preis, „Nutzen“ oder „Aktiv“. Reichen die Münzen noch nicht, ist der Preis blass.
const button = (it: ShopItem, on: boolean, style?: any) => {
const has = owns(it), poor = !has && P.coins < it.c;
// Freeze und Leben: Nach dem Kauf leuchtet der Knopf kurz und zeigt „Gekauft“, sonst wackelt er
if (cons(it.k)) {
const got = hit?.id === it.id && hit.ok;
return (
<FeedbackFx state={hit?.id === it.id ? (hit.ok ? 'ok' : 'bad') : ''} radius={14}>
<SpringPressable onPress={() => tap(it)} disabled={!!busy} haptic={false} style={[x.buy, got && { backgroundColor: C.accent }, poor && !got && { backgroundColor: C.tile }, style, busy === it.id && { opacity: 0.5 }]}
accessibilityLabel={it.n + ', kaufen für ' + it.c + ' Münzen'}>
{got ? <Ionicons name="checkmark" size={16} color={C.onAccent} /> : <View style={[x.coin, poor && { opacity: 0.55 }]}><Ionicons name="cash" size={11} color="#3A2600" /></View>}
<Text style={[x.buyT, got && { color: C.onAccent }, poor && !got && { color: C.mute }]}>{got ? 'Gekauft' : it.c}</Text>
</SpringPressable>
</FeedbackFx>
);
}
const btn = (
<SpringPressable onPress={() => tap(it)} disabled={!!busy} haptic={false} style={[x.buy, has && { backgroundColor: on ? C.accent : C.tile2 }, poor && { backgroundColor: C.tile }, style, busy === it.id && { opacity: 0.5 }]}
accessibilityLabel={it.n + (on ? ', aktiv' : has ? ', nutzen' : ', kaufen für ' + it.c + ' Münzen')}>
{has ? (on ? <Ionicons name="checkmark" size={16} color={C.onAccent} /> : null) : <View style={[x.coin, poor && { opacity: 0.55 }]}><Ionicons name="cash" size={11} color="#3A2600" /></View>}
<Text style={[x.buyT, has && { color: on ? C.onAccent : C.ink }, poor && { color: C.mute }]}>{has ? (on ? 'Aktiv' : 'Nutzen') : it.c}</Text>
</SpringPressable>
);
// Badges: Kaufen und Nutzen lassen den Knopf kurz aufspringen, fehlen Münzen, wackelt er
return it.k === 'badge' ? <FeedbackFx state={hit?.id === it.id ? (hit.ok ? 'ok' : 'bad') : ''} radius={14}>{btn}</FeedbackFx> : btn;
};
return (
<View>
{/* Dein Kontostand: groß und kontrastreich, damit er nicht übersehen wird */}
{/* Münzen, Freezes und Leben zählen beim Kauf sichtbar mit */}
<View style={x.wallet}>
<WalletItem b={coinB} color="#FFC94A" ink="#3A2600" icon="cash" label="Münzen" />
<View style={x.wSep} />
<WalletItem b={frzB} color="#6CC4FF" ink="#062A4A" icon="snow" label={(P.freezes || 0) === 1 ? 'Freeze' : 'Freezes'} />
<View style={x.wSep} />
<WalletItem b={lifeB} color="#FF8A7A" ink="#4A0D08" icon="heart" label="Leben" />
</View>
<ShopTabs cat={cat} onChange={setCat} />
{/* key={cat}: beim Wechsel der Kategorie blenden die Artikel neu und gestaffelt ein */}
<View key={cat}>
{[['freeze', 'Extras'], ['avatar', 'Avatare'], ['theme', 'Themes'], ['badge', 'Profil-Badges']].filter(([k]) => cat === 'all' || k === cat).map(([k, t]) => {
const items = ITEMS.filter((it) => (k === 'freeze' ? cons(it.k) : it.k === k));
if (k === 'badge') items.sort((a, b) => a.c - b.c); // Badges nach Preis: von schlicht bis legendär
const active = (it: ShopItem) => !cons(it.k) && norm(P[it.k]) === val(it);
return (
<View key={k}>
{cat === 'all' && <Text style={x.shHead}>{t.toUpperCase()}</Text>}
{k === 'theme' ? (
<>
<Text style={x.thHint}>Ein Theme färbt die ganze App. Tippe auf ein Bild, um es anzuprobieren.</Text>
<View style={x.thGrid}>
{items.map((it, idx) => (
<FadeUp key={it.id} i={idx} style={[x.thWrap, cell(idx % cols)]}>
{/* Gekaufte Themes wählt das Bild direkt aus, die anderen zeigt es nur in der Vorschau. Münzen kostet erst der Knopf. */}
<ThemeCard it={it} on={active(it) && !look} look={look === it.id} onPic={() => { if (owns(it)) tap(it); else { feedback.tap(); wear(look === it.id ? null : it.id); } }}>
{button(it, active(it), x.thBuy)}
</ThemeCard>
</FadeUp>
))}
</View>
</>
) : items.map((it, idx) => (
<FadeUp key={it.id} i={idx}>
<View style={[x.row, active(it) && { borderColor: C.accent }]}>
{/* Antippen des Bildes wirkt wie der Knopf rechts und federt dabei. Bei Badges kostet erst der Knopf Münzen, das Bild zeigt den Lichtschimmer. */}
<SpringPressable onPress={() => (it.k === 'badge' && !owns(it) ? peek(it) : tap(it))} disabled={!!busy} haptic={false} accessibilityLabel={it.n}><ShopArt it={it} size={60} on={active(it)} shine={fx[it.id]} /></SpringPressable>
<View style={{ flex: 1 }}>
<Text style={x.rn} numberOfLines={1}>{it.n}</Text>
{/* Badges: nur der Name. Wie selten ein Badge ist, zeigen das Emblem und der Preis („Profil-Badge“ steht schon in der Überschrift). */}
{it.k === 'badge' ? null : <Text style={x.rd}>{it.d}</Text>}
</View>
{button(it, active(it))}
</View>
</FadeUp>
))}
</View>
);
})}
</View>
</View>
);
}

// Fortschrittsbalken in den Farben des Themes (lib/themes.ts). dark = auf dunklen Karten.
// big = die Fassung der Level-Karte: mit Lichtpunkt an der Spitze und einem Schimmer, der ab und zu durchläuft.
// Der farbige Teil ist immer so breit wie der ganze Balken und wird nur verschoben. Das läuft flüssiger, als die Breite zu ändern.
export function XPBar({ value, max = 100, dark, big }: { value: number; max?: number; dark?: boolean; big?: boolean }) {
const h = big ? 14 : 12, full = StyleSheet.absoluteFill;
const still = useReducedMotion();
const [w, setW] = useState(0);
const to = w && value > 0 ? Math.max(h / w, Math.min(1, value / max)) : 0; // auch der kleinste Fortschritt bleibt sichtbar
const p = useSharedValue(0), run = useSharedValue(0);
useEffect(() => { p.value = withTiming(to, { duration: 900, easing: Easing.out(Easing.cubic) }); }, [to]);
useEffect(() => {
if (!big || still) return;
run.value = withRepeat(withDelay(3200, withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) })), -1);
return () => cancelAnimation(run);
}, [big, still]);
const move = useAnimatedStyle(() => ({ opacity: p.value > 0 ? 1 : 0, transform: [{ translateX: (p.value - 1) * w }] }));
const shine = useAnimatedStyle(() => ({ transform: [{ translateX: -90 + run.value * (w + 90) }] }));
const cols: string[] = dark ? C.barHi : C.bar;
return (
<View style={{ height: h, marginBottom: 6 }} onLayout={(e) => setW(e.nativeEvent.layout.width)} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.max(0, Math.min(1, value / max)) * 100)}>
{big ? <Animated.View pointerEvents="none" style={[full, move]}><View style={x.barHalo}><Halo size={52} color={cols[2]} a={0.75} /></View></Animated.View> : null}
<View style={[full, { borderRadius: h, overflow: 'hidden', backgroundColor: big ? 'rgba(4,6,10,0.5)' : dark ? 'rgba(255,255,255,0.16)' : C.line }]}>
<Animated.View style={[full, { borderRadius: h, overflow: 'hidden' }, move]}>
<Grad colors={cols} from={Math.min(0.97, 1 - to)} />
{big ? <Animated.View style={[x.barShine, shine]}><Grad colors={[['#FFFFFF', 0], ['#FFFFFF', 0.55], ['#FFFFFF', 0]]} /></Animated.View> : null}
{big ? <View style={x.barDot} /> : null}
</Animated.View>
{big ? <View style={[full, x.barEdge]} /> : null}
</View>
</View>
);
}

// Häkchen oder Kreuz, das mit einer kleinen Feder hereinspringt
function PopIcon({ name }: { name: string }) {
const s = useSharedValue(0.3);
useEffect(() => { s.value = withSpring(1, { damping: 9, stiffness: 260 }); }, []);
const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
return <Animated.View style={st}><Ionicons name={name as any} size={26} color="#fff" /></Animated.View>;
}

// 3D-Antwortknopf (Quiz, Boss-Fight, Daily Story). compact = etwas flacher, damit der Boss-Fight auf eine Seite passt.
// Vor der Antwort sehen alle Knöpfe gleich aus. Grün und Rot gibt es erst nach dem Antippen, sonst wirkt eine Farbe wie ein Hinweis.
// Eine falsche Antwort („bad“) ist kurz rot und wird dann blass, damit nur die Lösung hervorsticht.
export function Choice({ letter, text, state: st, onPress, disabled, compact }: any) {
const red = useFlash(st === 'bad');
const state = st === 'bad' && !red ? 'dim' : st;
const p = useSharedValue(0);
const a = useAnimatedStyle(() => ({ transform: [{ translateY: p.value * 2 }], borderBottomWidth: 3 - p.value * 2 }));
const done = state === 'ok' || state === 'bad';
const bg = state === 'ok' ? '#1F9D6B' : state === 'bad' ? '#B3261E' : C.tile;
const ed = state === 'ok' ? '#157A52' : state === 'bad' ? '#7A1913' : prefs.dark ? '#0E1311' : C.tile3;
const line = state === 'ok' ? '#157A52' : state === 'bad' ? '#7A1913' : C.line;
return (
// Richtig/falsch-Animation (Aufspringen, Wackeln, Leuchtring, Abdunkeln) kommt aus FeedbackFx
<FeedbackFx state={state} radius={16} style={{ marginTop: compact ? 7 : 10 }}>
<Pressable disabled={disabled} onPressIn={() => { p.value = withTiming(1, { duration: 90, easing: Easing.out(Easing.cubic) }); }} onPressOut={() => { p.value = withTiming(0, { duration: 180, easing: Easing.out(Easing.cubic) }); }} onPress={onPress}>
<Animated.View style={[x.choice, { marginTop: 0, backgroundColor: bg, borderColor: line, borderBottomColor: ed }, compact && { paddingVertical: 10, gap: 10 }, a]}>
<View style={[x.cl, !done && { backgroundColor: C.tile2 }, compact && { width: 30, height: 30, borderRadius: 10 }]}><Text style={[x.clT, !done && { color: C.ink }]}>{letter}</Text></View>
<Text style={[x.ct, !done && { color: C.ink }, compact && { fontSize: 16 }]}>{text}</Text>
{state === 'ok' && <PopIcon name="checkmark-circle" />}
{state === 'bad' && <PopIcon name="close-circle" />}
</Animated.View>
</Pressable>
</FeedbackFx>
);
}

// ---------- Einstellungen ----------
async function exportData() {
try {
const data = await api('GET', '/api/me/export');
const json = JSON.stringify(data, null, 2);
if (Platform.OS === 'web') {
const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
const a = document.createElement('a');
a.href = url; a.download = 'divito-daten.json'; a.click();
setTimeout(() => URL.revokeObjectURL(url), 1000);
} else {
await Share.share({ title: 'divito-daten.json', message: json });
}
} catch (e: any) {
inform('Export fehlgeschlagen', e?.message ?? String(e));
}
}

// Ohne Konto gibt es nichts anzumelden: nur ein Hinweis
function Account(p: { user: User | null; onLogout: () => void; heading?: boolean }) {
  if (!LOCAL_MODE) return <AccountServer {...p} />;
  return (
    <View style={x.row}>
      <Ionicons name="phone-portrait" size={24} color={C.green} />
      <View style={{ flex: 1 }}><Text style={x.rn}>Ohne Konto</Text><Text style={x.rd}>Dein Lernstand liegt nur auf diesem Handy.</Text></View>
    </View>
  );
}
function AccountServer({ user, onLogout, heading = true }: { user: User | null; onLogout: () => void; heading?: boolean }) {
const [del, setDel] = useState(false);
const [pw, setPw] = useState('');
const [err, setErr] = useState<string | null>(null);
const [busy, setBusy] = useState(false);
const doDelete = async () => {
if (!(await confirm('Konto endgültig löschen?', 'Dein Lernstand, dein Übungsdepot und alle Orders werden sofort gelöscht. Das lässt sich nicht rückgängig machen.', 'Endgültig löschen', true))) return;
setBusy(true); setErr(null);
try {
await api('DELETE', '/api/me', { password: pw });
await setToken(null);
onLogout();
} catch (e: any) {
setErr(e?.message ?? String(e));
} finally {
setBusy(false);
}
};
return (
<>
{heading && <Text style={x.setHead}>KONTO</Text>}
<View style={x.row}>
<Ionicons name="person-circle" size={26} color={C.green} />
<View style={{ flex: 1 }}><Text style={x.rn}>{user?.displayName}</Text><Text style={x.rd}>Benutzername: {user?.username}</Text></View>
</View>
<SpringPressable onPress={exportData} style={x.row}>
<Ionicons name="download" size={24} color={C.green} />
<View style={{ flex: 1 }}><Text style={x.rn}>Meine Daten herunterladen</Text><Text style={x.rd}>Alles, was über dich gespeichert ist, als Datei</Text></View>
</SpringPressable>
<SpringPressable onPress={onLogout} style={x.row}>
<Ionicons name="log-out" size={24} color={C.green} />
<Text style={[x.rn, { flex: 1 }]}>Abmelden</Text>
</SpringPressable>
<SpringPressable onPress={() => setDel(!del)} style={x.row}>
<Ionicons name="trash" size={24} color={C.coral} />
<Text style={[x.rn, { flex: 1, color: C.coral }]}>Konto löschen</Text>
<Ionicons name={del ? 'chevron-up' : 'chevron-down'} size={18} color={C.mute} />
</SpringPressable>
{del && (
<View style={[x.row, { flexDirection: 'column', alignItems: 'stretch' }]}>
<Text style={x.rd}>Zur Sicherheit: Gib dein Passwort ein.</Text>
<TextInput value={pw} onChangeText={(t) => { setPw(t); setErr(null); }} secureTextEntry placeholder="Passwort" placeholderTextColor={C.mute} style={x.pw} accessibilityLabel="Passwort zum Löschen" />
{err ? <Text style={[x.rd, { color: C.coral, marginTop: 6 }]}>{err}</Text> : null}
<SpringPressable onPress={doDelete} disabled={!pw || busy} style={[x.delBtn, (!pw || busy) && { opacity: 0.45 }]}><Text style={[x.btnT, { color: '#fff' }]}>{busy ? 'Wird gelöscht …' : 'Konto endgültig löschen'}</Text></SpringPressable>
</View>
)}
</>
);
}

// "Mehr": persönliche Lern-Einstellungen (Name, Tagesziel, Erinnerung). Die App-Einstellungen stehen unter "Einstellungen".
function More({ P, upd, extra, onSettings }: any) {
  const [nm, setNm] = useState(P.name || '');
  const saveName = () => {
    const v = nm.replace(/\s+/g, ' ').trim().slice(0, 20);
    if (v && v !== P.name) upd({ name: v });
    setNm(v || P.name || '');
  };
  return (
    <View>
      <View style={x.mCard}>
        <Text style={x.mHead}>Dein Name</Text>
        <Text style={x.mSub}>So begrüßen wir dich in der App.</Text>
        <TextInput value={nm} onChangeText={setNm} onBlur={saveName} onSubmitEditing={saveName} maxLength={20} returnKeyType="done" placeholder="Dein Spitzname" placeholderTextColor={C.mute} style={x.mInput} accessibilityLabel="Dein Name" />
      </View>
      <View style={x.mCard}>
        <Text style={x.mHead}>Tagesziel</Text>
        <Text style={x.mSub}>Wie viele XP willst du pro Tag sammeln? Eine Lektion bringt 20 bis 40 XP.</Text>
        <View style={x.goalRow}>
          {DAILY_GOALS.map((g) => {
            const on = P.dailyGoal === g;
            return (
              <SpringPressable key={g} onPress={() => upd({ dailyGoal: g })} style={[x.goalChip, on && x.goalOn]} accessibilityLabel={g + ' XP pro Tag'}>
                <Text style={[x.goalN, on && { color: C.onAccent }]}>{g}</Text>
                <Text style={[x.goalL, on && { color: C.onAccent }]}>XP/Tag</Text>
              </SpringPressable>
            );
          })}
        </View>
        <Text style={x.mNote}>Wer sein Tagesziel schafft, bekommt 5 Münzen extra.</Text>
      </View>
      {extra ? <View style={x.mCard}>{extra}</View> : null}
      <SpringPressable onPress={onSettings} style={x.row}>
        <Ionicons name="settings" size={24} color={C.green} />
        <View style={{ flex: 1 }}><Text style={x.rn}>Einstellungen</Text><Text style={x.rd}>Töne, Vibration, Dark Mode, Entwickler</Text></View>
        <Ionicons name="chevron-forward" size={18} color={C.mute} />
      </SpringPressable>
    </View>
  );
}

// Entwickler-Modus: alle Test-Funktionen als Liste, immer hinter dem Entwickler-Passwort.
// Ohne Konto prüft das Gerät das Passwort (lib/devLock.ts), mit Konto der Server.
// bosses = Boss-Fights des Lernpfads, onBoss startet einen davon direkt (auch wenn er noch gesperrt ist)
function DevTools({ P, upd, act, onReset, bosses = [], onBoss }: any) {
  const [devOn, setDevOn] = useState(devUnlocked());
  const [infH, setInfH] = useState(Hearts.isInf());
  const [pw, setPw] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const unlock = async () => {
    setBusy(true); setErr(null);
    try {
      if (LOCAL_MODE) {
        if (!checkDevPassword(pw.trim())) throw new Error('falsch');
      } else { await api('POST', '/api/dev/unlock', { password: pw }); markDevOpen(); }
      setDevOn(true); setPw('');
    }
    catch (e) { setErr(e instanceof ApiError ? e.message : 'Das Entwickler-Passwort stimmt nicht.'); }
    finally { setBusy(false); }
  };
  const relock = () => { lockDev(); setDevOn(false); };
  const resetPath = async () => {
    if (!(await confirm('Lernpfad zurücksetzen?', 'Alle Lektionen, XP, Level und der Kapitel-Stand werden gelöscht. Du startest wieder bei Lektion 1. Münzen, Shop, Erfolge und Streak bleiben.', 'Zurücksetzen', true))) return;
    if (await onReset()) inform('Erledigt', 'Der Lernpfad ist zurückgesetzt.');
  };
  const resetAllNow = async () => {
    if (!(await confirm('Wirklich alles auf Null?', 'Name, XP, Level, Münzen, Streak, Leben, Depot, Lernfortschritt und alle gespeicherten Einstellungen werden gelöscht. Danach startet die App wie beim allerersten Mal.', 'Alles löschen', true))) return;
    const r = await resetEverything(() => act.devResetAll());
    if (r === 'failed') inform('Nicht möglich', 'Das Zurücksetzen hat nicht geklappt. Prüfe die Verbindung und versuche es nochmal.');
    else if (r === 'manual') inform('Erledigt', 'Alles ist gelöscht. Schließe die App jetzt ganz und öffne sie neu, dann startet sie wie beim ersten Mal.');
  };
  if (!devOn) {
    return (
      <View style={[x.row, { flexDirection: 'column', alignItems: 'stretch' }]}>
        <Text style={x.rd}>Gib das Entwickler-Passwort ein, um die Test-Funktionen zu sehen.</Text>
        <TextInput value={pw} onChangeText={(t) => { setPw(t); setErr(null); }} onSubmitEditing={() => { if (pw && !busy) unlock(); }} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder="Entwickler-Passwort" placeholderTextColor={C.mute} style={x.pw} accessibilityLabel="Entwickler-Passwort" />
        {err ? <Text style={[x.rd, { color: C.coral, marginTop: 6 }]}>{err}</Text> : null}
        <SpringPressable onPress={unlock} disabled={!pw || busy} style={[x.delBtn, (!pw || busy) && { opacity: 0.45 }]}><Text style={[x.btnT, { color: '#fff' }]}>{busy ? 'Prüfe …' : 'Entwickler-Modus öffnen'}</Text></SpringPressable>
      </View>
    );
  }
  const item = (icon: any, color: string, t: string, d: string, go?: () => void, right?: any) => {
    const body = (
      <>
        <Ionicons name={icon} size={24} color={color} />
        <View style={{ flex: 1 }}><Text style={x.rn}>{t}</Text><Text style={x.rd}>{d}</Text></View>
        {right}
      </>
    );
    return go ? <SpringPressable key={t} onPress={go} style={x.row}>{body}</SpringPressable> : <View key={t} style={x.row}>{body}</View>;
  };
  return (
    <View>
      <Text style={x.p}>Test-Funktionen nur zum Entwickeln. Nichts davon gehört in die fertige App.</Text>
      <Text style={[x.setHead, { marginTop: 4 }]}>FREISCHALTEN</Text>
      {item('lock-open', C.green, 'Alle Lektionen freischalten', 'Alle Schlösser im Lernpfad sind offen.', undefined,
        <Toggle on={!!P.unlockAll} onChange={(v) => upd({ unlockAll: v })} />)}
      <Text style={x.setHead}>LEBEN</Text>
      {item('heart', '#EF5A45', 'Unendlich Leben', 'Fehler kosten keine Leben.', undefined,
        <Toggle on={infH} onChange={(v) => { Hearts.setInf(v); setInfH(v); }} />)}
      {item('heart-circle', C.green, 'Leben auffüllen', 'Setzt die Leben sofort wieder auf 5.', () => Hearts.fill())}
      {bosses.length && onBoss ? <Text style={x.setHead}>BOSS-FIGHTS</Text> : null}
      {onBoss ? bosses.map((b: { id: string; label: string }) => item('skull', '#EF5A45', 'Boss ' + b.label, 'Direkt starten, auch wenn er noch gesperrt ist. Fragen aus allen Lektionen dieser Kapitel.', () => onBoss(b.id))) : null}
      <Text style={x.setHead}>BELOHNUNGEN</Text>
      {item('cash', '#E8A100', '100 Münzen erhalten', 'Zum Testen des Shops.', () => act.devGrant(0, 100))}
      {item('flash', '#2F80ED', '100 XP erhalten', 'Zum Testen von Level und Tagesziel.', () => act.devGrant(100, 0))}
      <Text style={x.setHead}>ZURÜCKSETZEN</Text>
      {item('refresh', C.coral, 'Lernpfad zurücksetzen', 'Lektionen, XP und Level auf Anfang. Münzen, Shop, Erfolge und Streak bleiben.', resetPath)}
      {item('trash', C.coral, 'Alles auf Null setzen', 'Löscht wirklich alles: Name, XP, Level, Münzen, Streak, Leben, Depot, Fortschritt und Einstellungen. Danach startet die App wie beim ersten Mal.', resetAllNow)}
      <Text style={x.setHead}>SPERRE</Text>
      {item('lock-closed', C.mute, 'Entwickler-Modus sperren', 'Danach braucht man wieder das Passwort. Nach einem Neustart der App ist er sowieso gesperrt.', relock)}
    </View>
  );
}

// Profil: Name, Level, XP und ein paar Zahlen auf einen Blick
function ProfileCard({ P, user }: any) {
  const xl = levelOf(P.xp);
  const cur = LEVELS[Math.max(1, Math.min(LEVELS.length, xl)) - 1], nxt = LEVELS[xl];
  const pct = nxt ? Math.max(0, Math.min(1, (P.xp - cur.at) / Math.max(1, nxt.at - cur.at))) : 1;
  const name = P.name || user?.displayName || user?.username || 'Du';
  const stats: [string, string, string][] = [['school', String((P.lessons || []).length), 'Lektionen'], ['flame', String(P.streak || 0), 'Tage Serie'], ['cash', String(P.coins || 0), 'Münzen'], ['ribbon', String((P.ach || []).length), 'Erfolge']];
  return (
    <View style={x.mCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar id={P.avatar} size={64} />
        <View style={{ flex: 1 }}>
          {/* Profil-Badge als Pille neben dem Namen, damit es den Avatar nicht verdeckt */}
          <View style={x.rnRow}>
            <Text style={[x.mHead, { flexShrink: 1 }]} numberOfLines={1}>{name}</Text>
            {P.badge ? <BadgeChip id={P.badge} label size={22} /> : null}
          </View>
          <Text style={[x.rd, { marginTop: 2 }]}>Level {xl} · {cur.n}</Text>
        </View>
      </View>
      <View style={{ height: 16 }} />
      <XPBar value={pct * 100} />
      <Text style={x.rd}>{nxt ? P.xp + ' / ' + nxt.at + ' XP bis Level ' + (xl + 1) : P.xp + ' XP, höchstes Level'}</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
        {stats.map(([ic, n, l]) => (
          <View key={l} style={{ flex: 1, alignItems: 'center', backgroundColor: C.bg, borderRadius: 16, paddingVertical: 12 }}>
            <Ionicons name={ic as any} size={20} color={C.green} />
            <Text style={{ color: C.ink, fontSize: 20, fontWeight: '900', marginTop: 4 }}>{n}</Text>
            <Text style={{ color: C.mute, fontSize: 11, fontWeight: '700' }}>{l}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// Schalter in der Theme-Farbe, ausgeschaltet grau. activeThumbColor gibt es nur im Web: Sonst ist der Knopf dort immer türkis.
export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
const off = prefs.dark ? '#4B5550' : '#B4B8BD';
return <Switch value={on} trackColor={{ false: off, true: C.green }} ios_backgroundColor={off} onValueChange={onChange} {...({ activeThumbColor: '#FFFFFF' } as object)} />;
}

function Settings({ P, cfg, user, onLogout, onDev }: any) {
const [s, setS] = useState({ sound: prefs.sound, haptics: prefs.haptics, dark: !!prefs.dark });
const row = (k: 'sound' | 'haptics' | 'dark', icon: any, t: string, d: string) => (
<View style={x.row}>
<Ionicons name={icon} size={24} color={C.green} />
<View style={{ flex: 1 }}><Text style={x.rn}>{t}</Text><Text style={x.rd}>{d}</Text></View>
<Toggle on={s[k]} onChange={(v) => { if (k === 'dark') setDark(v); else setPref(k, v); setS({ ...s, [k]: v }); if (v && k === 'sound') sound('ok'); }} />
</View>
);
return (
<View>
<Text style={[x.setHead, { marginTop: 0 }]}>APP</Text>
{row('sound', 'volume-high', 'Töne', 'Sanfte Töne bei richtig, falsch und Belohnungen')}
{row('haptics', 'phone-portrait', 'Vibration', 'Leichtes Feedback beim Tippen und bei Antworten')}
{row('dark', 'moon', 'Dark Mode', 'Dunkles Design für den Abend')}
<Text style={x.p}>Dein Handy muss nicht auf lautlos sein: Bei lautlos bleiben die Töne aus.</Text>
<Account user={user} onLogout={onLogout} />
<Text style={x.setHead}>ÜBER DIVITO</Text>
<View style={x.row}>
<Ionicons name="shield-checkmark" size={24} color={C.green} />
<Text style={[x.rd, { flex: 1, lineHeight: 19 }]}>{LOCAL_MODE ? 'In der Zeitreise erlebst du Lern-Beispiele im Zeitraffer. Unter „Märkte“ siehst du 15 echte Kurse, kaufst aber auch dort nur mit Spielgeld. Echtes Geld kannst du hier nicht verlieren. divito ist ein Lernspiel und keine Anlageberatung.' : <>Das Depot nutzt echte Börsenkurse ({cfg?.marketData?.providers?.quotes === 'massive' ? 'Massive' : cfg?.marketData?.providers?.quotes === 'twelvedata' ? 'Twelve Data' : 'kein Anbieter eingerichtet'}{cfg?.marketData?.providers?.fundamentals ? ', Firmeninfos von Finnhub' : ''}), aber nur virtuelles Geld. Es gibt keine echten Orders, Einzahlungen oder Auszahlungen. Keine Anlageberatung.</>}</Text>
</View>
<Text style={x.setHead}>ENTWICKLER</Text>
<SpringPressable onPress={onDev} style={x.row}>
<Ionicons name="construct" size={24} color={C.green} />
<View style={{ flex: 1 }}><Text style={x.rn}>Entwickler-Modus</Text><Text style={x.rd}>Alle Test-Funktionen als Liste: Freischalten, Leben, Belohnungen, Zurücksetzen</Text></View>
<Ionicons name="chevron-forward" size={18} color={C.mute} />
</SpringPressable>
</View>
);
}

const Btn = ({ t, go }: any) => <SpringPressable onPress={go} style={x.btn}><Text style={x.btnT}>{t}</Text></SpringPressable>;

// ---------- Kacheln auf der Startseite ----------
// story = die Daily-Story-Ansicht (kommt aus MainApp, damit Stories.tsx und Extras.tsx sich nicht gegenseitig laden)
// ranks = die Ränge-Ansicht (aus Ranks.tsx, ebenfalls über MainApp)
// bosses/onBoss = Boss-Fights für den Entwickler-Modus (direkt starten)
// Fenster der Kacheln (Shop, Ränge, Story ...): Schließen mit dem X oder durch Ziehen nach unten, beides ruft dasselbe onClose (es darf auch zweimal kommen, es setzt nur zurück).
// iOS zieht selbst (allowSwipeDismissal am Modal): Das System folgt dem Finger und federt zurück, wenn man zu kurz zieht.
// Web und Android (pull): Griff und Kopfzeile lassen sich ziehen, Regeln und Kurve in Pull.tsx.
const IOS = Platform.OS === 'ios', WEB = Platform.OS === 'web';
function SheetFrame({ pull, open, onClose, top, children }: { pull: boolean; open: boolean; onClose: () => void; top: ReactNode; children: ReactNode }) {
if (!pull) return <View style={x.sheet}>{top}{children}</View>;
return WEB ? <PullSheetWeb open={open} onClose={onClose} top={top}>{children}</PullSheetWeb> : <PullSheet onClose={onClose} top={top}>{children}</PullSheet>;
}
// Web, auch als App vom Home-Bildschirm: oben und unten Platz für Statusleiste und Home-Balken (env(safe-area-inset-*))
// open: Geht dasselbe Fenster wieder auf, während es noch ausblendet (schnell wieder auf die Kachel getippt), steht es wieder oben statt unsichtbar unten.
function PullSheetWeb({ open, onClose, top, children }: { open: boolean; onClose: () => void; top: ReactNode; children: ReactNode }) {
const ins = useSafeAreaInsets();
const p = usePullWeb(onClose, { slide: true, on: open });
return (
<View style={{ flex: 1 }}>
<View ref={p.dim} pointerEvents="none" style={[StyleSheet.absoluteFill, x.pullDim]} />
<View ref={p.sheet} style={[x.sheet, x.pullSheet, { paddingTop: 12 + ins.top, paddingBottom: 20 + ins.bottom }]}>
<View ref={p.zone} style={x.pullZone}>{top}</View>
{children}
</View>
</View>
);
}
// Android
function PullSheet({ onClose, top, children }: { onClose: () => void; top: ReactNode; children: ReactNode }) {
const y = useSharedValue(0);
const h = useWindowDimensions().height;
const pan = usePullNative(y, onClose, { slide: true });
const move = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
const dim = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, y.value / h) }));
return (
<GestureHandlerRootView style={{ flex: 1 }}>
<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, x.pullDim, dim]} />
<Animated.View style={[x.sheet, x.pullSheet, move]}>
<GestureDetector gesture={pan}><View collapsable={false} style={x.pullZone}>{top}</View></GestureDetector>
{children}
</Animated.View>
</GestureHandlerRootView>
);
}

export function Hub({ P, upd, act, cfg, user, onLogout, settingsExtra, onReset, request, onCloseHub, onSheet, story, ranks, bosses, onBoss }: any) {
const [sc, setSc] = useState<string | null>(null);
// MainApp wissen lassen, ob dieses Fenster offen ist: Dann öffnet sie kein zweites Fenster darüber (Einfrieren auf dem iPhone)
useEffect(() => { onSheet?.(!!sc); }, [sc]);
useEffect(() => () => onSheet?.(false), []); // beim Verschwinden (anderer Bildschirm) wieder freigeben
useEffect(() => { if (request?.screen) setSc(request.screen); }, [request?.n]);
useEffect(() => {
if (request) return;
setSc((c) => (c === 'story' || c === 'profile' || c === 'set' || c === 'more' || c === 'dev' ? null : c));
}, [request]);
const close = () => { setSc(null); onCloseHub?.(); };
const wide = useWindowDimensions().width >= 960;
const pull = !IOS && !wide; // Ziehen zum Schließen selbst gebaut (Web, Android). Breite Ansicht: kein Griff, nur das X
// Kein Boss-Knopf: Boss-Fights gibt es nur im Lernpfad, am Ende jedes dritten Kapitels
const T: [string, string, string][] = [['shop', 'storefront', 'Shop'], ['liga', 'trophy', 'Ränge'], ['story', 'phone-portrait', 'Story'], ['more', 'apps', 'Mehr']];
const names: any = { shop: 'Shop', liga: 'Ränge und Woche', story: 'Daily Story', more: 'Mehr', set: 'Einstellungen', dev: 'Entwickler', profile: 'Profil' };
return (
<>
<View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
{T.map(([k, e, l]) => (
<View key={k} style={{ flex: 1 }}>
<SpringPressable onPress={() => setSc(k)} style={x.tile}>
<Ionicons name={e as any} size={28} color={C.green} /><Text style={x.tl}>{l}</Text>
{k === 'story' && P.storyDay !== today() ? <View style={x.newDot} accessibilityLabel="Neue Story" /> : null}
</SpringPressable>
</View>
))}
</View>
<Modal visible={!!sc} animationType="slide" presentationStyle={IOS ? 'pageSheet' : undefined} transparent={pull} allowSwipeDismissal={IOS} onRequestClose={close}>
<SheetFrame pull={pull} open={!!sc} onClose={close} top={<>{wide ? null : <View style={x.grab} />}<View style={x.head}><Text style={x.h}>{sc ? names[sc] : ''}</Text><SpringPressable onPress={close} style={x.close} accessibilityLabel="Schließen"><Ionicons name="close" size={22} color={C.ink} /></SpringPressable></View></>}>
<ScrollView showsVerticalScrollIndicator={false}>
{sc === 'shop' && <Shop P={P} upd={upd} act={act} />}
{sc === 'liga' && ranks}
{sc === 'story' && story}
{sc === 'profile' && (<><ProfileCard P={P} user={user} /><Account user={user} heading={false} onLogout={() => { close(); onLogout(); }} /></>)}
{sc === 'more' && <More P={P} upd={upd} extra={settingsExtra} onSettings={() => setSc('set')} />}
{sc === 'set' && <Settings P={P} cfg={cfg} user={user} onDev={() => setSc('dev')} onLogout={() => { close(); onLogout(); }} />}
{/* Boss aus dem Entwickler-Modus: erst dieses Fenster schließen, dann öffnet sich der Boss (nie zwei Fenster übereinander) */}
{sc === 'dev' && <DevTools P={P} upd={upd} act={act} onReset={onReset} bosses={bosses} onBoss={onBoss ? (id: string) => { close(); setTimeout(() => onBoss(id), 500); } : undefined} />}
</ScrollView>
</SheetFrame>
</Modal>
</>
);
}

const mkX = () => StyleSheet.create({
choice: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, paddingVertical: 15, paddingHorizontal: 14, borderWidth: 1.5, borderBottomWidth: 3, marginTop: 10 },
cl: { width: 34, height: 34, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
clT: { color: '#fff', fontWeight: '900', fontSize: 16 },
ct: { flex: 1, color: '#fff', fontSize: 17, fontWeight: '800' },
sec: { fontSize: 20, fontWeight: '900', color: C.ink, marginTop: 22, marginBottom: 8 },
zone: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, marginBottom: 2 },
zoneT: { fontWeight: '800', fontSize: 13 },
chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.card, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99, borderWidth: 1, borderColor: C.line },
logo: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
logoT: { color: '#fff', fontWeight: '900', fontSize: 19 },
chipT: { fontWeight: '800', color: C.ink, fontSize: 14 },
tile: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, alignItems: 'center', paddingVertical: 14, gap: 4 },
tl: { fontWeight: '800', color: C.ink, fontSize: 13 },
newDot: { position: 'absolute', top: 9, right: 12, width: 11, height: 11, borderRadius: 6, backgroundColor: '#EF5A45', borderWidth: 2, borderColor: C.card },
sheet: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 20 },
grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.line, marginBottom: 22 },
pullDim: { backgroundColor: 'rgba(0,0,0,0.5)' }, pullSheet: { borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' },
pullZone: { marginTop: -12, paddingTop: 12, marginHorizontal: -22, paddingHorizontal: 22 }, // Griff und Kopfzeile, über die ganze Breite bis an den oberen Rand greifbar
head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
h: { fontSize: 28, fontWeight: '900', color: C.ink, letterSpacing: -0.8, textAlign: 'center' },
close: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.tile2, alignItems: 'center', justifyContent: 'center' },
mid: { alignItems: 'center', paddingTop: 40 }, mid2: { alignItems: 'center', marginBottom: 12 },
big: { fontSize: 84, marginBottom: 8, textAlign: 'center' },
p: { fontSize: 16, lineHeight: 23, color: C.mute, textAlign: 'center', marginVertical: 10 },
btn: { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 15, paddingHorizontal: 28, marginTop: 14, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
btnT: { color: C.onAccent, fontSize: 16, fontWeight: '700' },
track: { height: 12, backgroundColor: C.line, borderRadius: 9, overflow: 'hidden' }, fill: { height: '100%', borderRadius: 9 },
cnt: { textAlign: 'center', color: C.mute, fontWeight: '800', marginVertical: 12 },
q: { fontSize: 24, fontWeight: '900', color: C.ink, letterSpacing: -0.5, marginBottom: 8 },
opt: { backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderRadius: 18, padding: 16, marginTop: 10 }, optT: { fontSize: 17, fontWeight: '600', color: C.ink },
row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10 },
rn: { fontSize: 16, fontWeight: '800', color: C.ink }, rd: { fontSize: 13, color: C.mute }, rank: { width: 26, fontWeight: '900', color: C.mute, fontSize: 16 },
rnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
bChip: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 3, borderRadius: 999, borderWidth: 1, flexShrink: 0 }, bChipT: { fontSize: 13, fontWeight: '800', color: C.ink },
buy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: C.tint, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 14 }, buyT: { color: C.green, fontWeight: '900', fontSize: 15 },
coin: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFC94A', alignItems: 'center', justifyContent: 'center' },
// Kontostand oben im Shop
wallet: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 22, borderWidth: 1.5, borderColor: C.line, paddingVertical: 12, paddingHorizontal: 14, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
wItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
wIc: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
wGlow: { position: 'absolute', top: 0, left: 0, width: 34, height: 34, borderRadius: 17 },
wN: { color: C.ink, fontSize: 22, fontWeight: '900', letterSpacing: -0.5, lineHeight: 25 },
wL: { color: C.mute, fontSize: 12.5, fontWeight: '800' },
wSep: { width: 1, alignSelf: 'stretch', backgroundColor: C.line, marginVertical: 2 },
// Streak und Münzen oben auf der Übersicht
statChip: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: C.card, paddingVertical: 5, paddingLeft: 5, paddingRight: 12, borderRadius: 99, borderWidth: 1.5, borderColor: C.line },
statIc: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
statGlow: { position: 'absolute', top: 0, left: 0, width: 26, height: 26, borderRadius: 13 },
statT: { fontWeight: '900', color: C.ink, fontSize: 16.5 },
// Themes im Shop: Karten nebeneinander, oben die Landschaft
thHint: { color: C.mute, fontSize: 13.5, lineHeight: 19, marginTop: 8 },
thGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
thWrap: { paddingVertical: 6 },
th: { backgroundColor: C.card, borderRadius: 22, borderWidth: 2, borderColor: C.line, overflow: 'hidden' },
thPic: { height: 108, overflow: 'hidden', backgroundColor: C.tile },
thTag: { position: 'absolute', top: 9, left: 9 },
thTagIn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 99, paddingVertical: 3, paddingLeft: 7, paddingRight: 9 },
thTagT: { color: '#fff', fontSize: 11.5, fontWeight: '800' },
thUi: { position: 'absolute', left: 11, right: 11, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
thBar: { flex: 1, height: 9, borderRadius: 9, backgroundColor: 'rgba(4,6,10,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' },
thFill: { width: '66%', height: '100%', borderRadius: 9, overflow: 'hidden' },
thGo: { width: 26, height: 26, borderRadius: 13, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
thTxt: { padding: 12 },
thBuy: { paddingVertical: 9, marginTop: 10 },
// Fortschrittsbalken der Level-Karte
barHalo: { position: 'absolute', right: -19, top: -19 },
barDot: { position: 'absolute', right: 3, top: 3, width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' },
barShine: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 90 },
barEdge: { borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
seg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' }, segF: { height: '100%', backgroundColor: C.deep },
tabScroll: { marginTop: 14, marginBottom: 4, flexGrow: 0, borderRadius: 19, backgroundColor: C.tile }, // Farbe und Rundung hier, damit die Leiste auch beim Scrollen rund bleibt
tabs: { flexGrow: 1, flexDirection: 'row', gap: 4, padding: 5 },
tab: { flexGrow: 1, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center', minWidth: 64 },
tabPill: { position: 'absolute', top: 5, bottom: 5, left: 0, borderRadius: 14, backgroundColor: C.accent },
tabT: { color: C.ink, fontWeight: '800', fontSize: 15.5 },
shHead: { color: C.mute, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, marginTop: 18, marginBottom: 2 },
setHead: { color: C.mute, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, marginTop: 24, marginBottom: 0 },
goalRow: { flexDirection: 'row', gap: 10 },
goalChip: { flex: 1, minHeight: 76, backgroundColor: C.bg, borderRadius: 18, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 },
mCard: { backgroundColor: C.card, borderRadius: 24, borderWidth: 1, borderColor: C.line, padding: 16, marginBottom: 12 },
mHead: { color: C.ink, fontSize: 20, fontWeight: '900', letterSpacing: -0.4 },
mSub: { color: C.mute, fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 12 },
mInput: { backgroundColor: C.bg, borderRadius: 16, borderWidth: 2, borderColor: C.line, paddingHorizontal: 16, paddingVertical: 13, color: C.ink, fontSize: 18, fontFamily: 'Nunito_800ExtraBold' },
mNote: { color: C.mute, fontSize: 13, marginTop: 12 },
goalOn: { backgroundColor: C.accent, borderColor: C.accent },
goalN: { color: C.ink, fontWeight: '900', fontSize: 26, letterSpacing: -0.5 },
goalL: { color: C.mute, fontWeight: '700', fontSize: 12, marginTop: 1 },
pw: { backgroundColor: C.bg, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 10, marginTop: 8, color: C.ink, fontSize: 16, fontFamily: 'Nunito_600SemiBold' },
delBtn: { backgroundColor: C.coral, borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginTop: 10 },
});

let x: any;
onStyles(() => { x = mkX(); });
