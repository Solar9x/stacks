'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { Animated as RN, Dimensions, Easing as RNEase, Image, Modal, PanResponder, Platform, Pressable, ScrollView, Share, StyleSheet, Switch, Text as RNText, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInDown, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { C, feedback, onStyles, prefs, setDark, setPref, sound } from '../lib/feedback';
import { today } from '../lib/store';
import { FREE, ITEMS, slotValue, type ShopItem } from '../lib/shop';
import { Hearts, MAX_HEARTS, view as heartsView } from '../lib/hearts';
import { LOCAL_MODE } from '../lib/localMode';
import { LEVELS, levelOf } from '../lib/levels';
import { resetEverything } from '../lib/resetAll';
import { DAILY_GOALS } from '../lib/profile';
import { api, ApiError, type User } from '../lib/api';
import { setToken } from '../lib/session';
import { confirm, inform } from '../lib/confirm';
import { FadeUp, FeedbackFx, SpringPressable } from './Spring';

export const THEMES: Record<string, string> = { wald: '#0F5B43', nacht: '#1B2A4A', sunset: '#B5461B', neon: '#0A7D65', cyber: '#3A1C71', ocean: '#0B4F8A', berry: '#7C3AED', candy: '#D6336C', mint: '#0CA678', sky: '#1C7ED6', lava: '#E8590C', gold: '#B7791F' };
const THEME_ICON: Record<string, string> = { nacht: 'moon', sunset: 'sunny', neon: 'sparkles', cyber: 'hardware-chip', ocean: 'water', berry: 'ice-cream', candy: 'heart', mint: 'leaf', sky: 'cloud', lava: 'flame', gold: 'trophy' };
const ICON_BADGES: Record<string, [string, string]> = { bolt: ['flash', '#F2B01E'], flame: ['flame', '#F26B3A'], trophy: ['trophy', '#D4A017'], diamond: ['diamond', '#3B9AE1'], shield: ['shield-checkmark', '#1F9D6B'], leaf: ['leaf', '#16A34A'], sparkle: ['sparkles', '#EC4899'], bulb: ['bulb', '#EAB308'], medal: ['medal', '#F59E0B'], planet: ['planet', '#6366F1'] };

// Runde Schrift (Nunito) für die ganze App
export function Text({ style, ...p }: any) {
const w = String(StyleSheet.flatten(style)?.fontWeight ?? '600');
const f = w === '900' ? 'Nunito_900Black' : Number(w) >= 700 ? 'Nunito_800ExtraBold' : 'Nunito_600SemiBold'; // fette Headlines wie am Anfang
return <RNText {...p} style={[{ fontFamily: f }, style, { fontWeight: 'normal' }]} />;
}

// Animierte Flamme für die Streak
export function Flame({ n, coins }: { n: number; coins: number }) {
const s = useSharedValue(1);
useEffect(() => { s.value = withRepeat(withSequence(withTiming(1.06, { duration: 900, easing: Easing.inOut(Easing.sin) }), withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })), -1, false); }, []);
const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
return (
<View style={{ flexDirection: 'row', gap: 8 }}>
<View style={x.chip}><Animated.View style={a}><Ionicons name="flame" size={20} color="#FF7A1A" /></Animated.View><Text style={x.chipT}>{n}</Text></View>
<View style={x.chip}><Ionicons name="cash" size={18} color="#1F9D6B" /><Text style={x.chipT}>{coins}</Text></View>
</View>
);
}

// ---------- Eigene Avatare und Badges (selbst gezeichnet, keine Emojis) ----------
const LEGACY: Record<string, string> = { '\u{1F98A}': 'fox', '\u{1F43C}': 'panda', '\u{1F981}': 'lion', '\u{1F680}': 'rocket', '\u{1F60E}': 'robot', '\u2B50': 'star', '\u{1F451}': 'crown' }; // nur zum Umwandeln alter Speicherstände
export const norm = (v: string) => LEGACY[v] || v;
export const AVATARS = ['fox', 'panda', 'lion', 'bear', 'cat', 'frog', 'robot', 'rocket'];
const INK = '#2B2320';
const FACES: Record<string, any> = {
fox: { bg: '#FFE2C2', head: '#F28C28', ear: '#F28C28', inner: '#3A2A22', muzzle: '#FFF4E6', pointy: true },
panda: { bg: '#DDF0E6', head: '#FFFFFF', ear: '#262626', inner: '#262626', muzzle: '#FFFFFF', patch: '#262626', eye: '#FFFFFF' },
lion: { bg: '#FFE9A8', head: '#F4B942', ear: '#F4B942', inner: '#C9762E', muzzle: '#FFE3B0', mane: '#C9762E' },
bear: { bg: '#E8DCCB', head: '#9A6B4B', ear: '#9A6B4B', inner: '#E9D3B8', muzzle: '#E9D3B8' },
cat: { bg: '#D9ECFF', head: '#9AA5B1', ear: '#9AA5B1', inner: '#F5B5C0', muzzle: '#FFFFFF', pointy: true },
};
function Face({ bg, head, ear, inner, muzzle, pointy, patch, mane, eye }: any) {
return (
<>
<Circle cx="50" cy="50" r="50" fill={bg} />
{mane && <Circle cx="50" cy="56" r="41" fill={mane} />}
{pointy ? (
<>
<Polygon points="18,50 24,14 47,32" fill={ear} /><Polygon points="82,50 76,14 53,32" fill={ear} />
<Polygon points="26,40 28,24 38,32" fill={inner} /><Polygon points="74,40 72,24 62,32" fill={inner} />
</>
) : (
<>
<Circle cx="27" cy="31" r="13" fill={ear} /><Circle cx="73" cy="31" r="13" fill={ear} />
<Circle cx="27" cy="31" r="6" fill={inner} /><Circle cx="73" cy="31" r="6" fill={inner} />
</>
)}
<Circle cx="50" cy="58" r="31" fill={head} />
{patch && <><Ellipse cx="37" cy="53" rx="8" ry="10" fill={patch} /><Ellipse cx="63" cy="53" rx="8" ry="10" fill={patch} /></>}
<Ellipse cx="50" cy="69" rx="16" ry="12" fill={muzzle} />
<Circle cx="37" cy="54" r="4.4" fill={eye || INK} /><Circle cx="63" cy="54" r="4.4" fill={eye || INK} />
<Ellipse cx="50" cy="65" rx="5.5" ry="3.8" fill={INK} />
<Path d="M44 72 Q50 77 56 72" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />
</>
);
}
export function Avatar({ id, size = 40 }: { id: string; size?: number }) {
const a = norm(id);
return (
<View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
<Svg width={size} height={size} viewBox="0 0 100 100">
{FACES[a] ? <Face {...FACES[a]} /> : a === 'frog' ? (
<>
<Circle cx="50" cy="50" r="50" fill="#E1F5C8" />
<Ellipse cx="50" cy="62" rx="35" ry="28" fill="#5FBF4C" />
<Circle cx="33" cy="38" r="13" fill="#5FBF4C" /><Circle cx="67" cy="38" r="13" fill="#5FBF4C" />
<Circle cx="33" cy="38" r="8.5" fill="#fff" /><Circle cx="67" cy="38" r="8.5" fill="#fff" />
<Circle cx="34" cy="39" r="4.2" fill={INK} /><Circle cx="66" cy="39" r="4.2" fill={INK} />
<Ellipse cx="24" cy="64" rx="6" ry="4" fill="#F5A3A3" /><Ellipse cx="76" cy="64" rx="6" ry="4" fill="#F5A3A3" />
<Path d="M30 66 Q50 84 70 66" stroke={INK} strokeWidth="2.6" strokeLinecap="round" fill="none" />
</>
) : a === 'rocket' ? (
<>
<Circle cx="50" cy="50" r="50" fill="#1B2A4A" />
<Circle cx="18" cy="24" r="2" fill="#fff" /><Circle cx="82" cy="40" r="1.6" fill="#fff" /><Circle cx="26" cy="78" r="1.6" fill="#fff" />
<Polygon points="37,56 22,78 38,70" fill="#EF5A45" /><Polygon points="63,56 78,78 62,70" fill="#EF5A45" />
<Path d="M44 72 Q50 96 56 72 Z" fill="#FFC94A" />
<Path d="M50 12 C67 27 69 52 62 72 L38 72 C31 52 33 27 50 12 Z" fill="#fff" />
<Path d="M50 12 C58 18 62 24 64 30 L36 30 C38 24 42 18 50 12 Z" fill="#EF5A45" />
<Circle cx="50" cy="46" r="8" fill="#3B9AE1" stroke="#10201A" strokeWidth="2.5" />
</>
) : (
<>
<Circle cx="50" cy="50" r="50" fill="#DDE7F0" />
<Rect x="46" y="14" width="8" height="16" fill="#8FA3B5" /><Circle cx="50" cy="13" r="6" fill="#EF5A45" />
<Rect x="14" y="46" width="9" height="18" rx="4.5" fill="#6F8294" /><Rect x="77" y="46" width="9" height="18" rx="4.5" fill="#6F8294" />
<Rect x="22" y="30" width="56" height="50" rx="15" fill="#8FA3B5" />
<Rect x="30" y="44" width="15" height="15" rx="5" fill="#D7F26B" /><Rect x="55" y="44" width="15" height="15" rx="5" fill="#D7F26B" />
<Rect x="36" y="67" width="28" height="6" rx="3" fill="#10201A" />
</>
)}
</Svg>
</View>
);
}
export function Badge({ id, size = 28 }: { id: string; size?: number }) {
const b = norm(id);
if (ICON_BADGES[b]) return <Ionicons name={ICON_BADGES[b][0] as any} size={size} color={ICON_BADGES[b][1]} />;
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

// ---------- Glänzende Kacheln für Shop und Profil ----------
// Farbe aufhellen (amt > 0) oder abdunkeln (amt < 0), für Verläufe aus einer Grundfarbe
function shade(hex: string, amt: number) {
const n = parseInt(hex.replace('#', ''), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
const f = (c: number) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt));
return '#' + [f(r), f(g), f(b)].map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')).join('');
}
// Kachel mit Verlauf, weißem Glanzlicht oben und weichem Schatten. ring = farbiger Rand (zum Beispiel „aktiv“).
function Glossy({ size, colors, radius, children, ring }: { size: number; colors: [string, string]; radius?: number; children?: any; ring?: string | null }) {
const r = radius ?? size / 2;
const gid = useRef('gl' + Math.random().toString(36).slice(2, 9)).current;
return (
<View style={[x.glossShadow, { width: size, height: size, borderRadius: r, shadowColor: colors[1] }]}>
<View style={{ width: size, height: size, borderRadius: r, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: ring ? 3 : 0, borderColor: ring || 'transparent' }}>
<Svg width={size} height={size} style={{ position: 'absolute', top: ring ? -3 : 0, left: ring ? -3 : 0 }}>
<Defs><LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={colors[0]} /><Stop offset="1" stopColor={colors[1]} /></LinearGradient></Defs>
<Rect x="0" y="0" width={size} height={size} fill={`url(#${gid})`} />
<Ellipse cx={size / 2} cy={size * 0.2} rx={size * 0.38} ry={size * 0.17} fill="#fff" opacity={0.3} />
</Svg>
{/* Eigene Ebene über dem Verlauf, sonst landen SVG-Symbole im Browser dahinter */}
<View style={{ alignItems: 'center', justifyContent: 'center' }}>{children}</View>
</View>
</View>
);
}
// Profil-Badge als glänzende Medaille: Grundfarbe aus dem Badge, Symbol in Weiß. Stern und Krone auf dunklem Violett.
export function BadgeMedal({ id, size = 40, ring }: { id: string; size?: number; ring?: string | null }) {
const b = norm(id), base = ICON_BADGES[b]?.[1];
if (!base) return <Glossy size={size} colors={['#4B3A99', '#241A55']} ring={ring}><Badge id={b} size={size * 0.62} /></Glossy>;
return <Glossy size={size} colors={[shade(base, 0.28), shade(base, -0.25)]} ring={ring}><Ionicons name={ICON_BADGES[b][0] as any} size={size * 0.52} color="#fff" /></Glossy>;
}
// Bild eines Shop-Artikels, groß und mit Tiefe
function ShopArt({ it, size, on }: { it: ShopItem; size: number; on: boolean }) {
const ring = on ? C.mint : null;
if (it.k === 'freeze') return <Glossy size={size} radius={size * 0.3} colors={['#8FD0FF', '#2F80ED']} ring={ring}><Ionicons name="snow" size={size * 0.52} color="#fff" /></Glossy>;
if (it.k === 'heart') return <Glossy size={size} radius={size * 0.3} colors={['#FF9A8F', '#E0453A']} ring={ring}><Ionicons name="heart" size={size * 0.5} color="#fff" /></Glossy>;
if (it.k === 'theme') return <Glossy size={size} radius={size * 0.3} colors={[shade(THEMES[it.id] || '#0F5B43', 0.25), THEMES[it.id] || '#0F5B43']} ring={ring}><Ionicons name={(THEME_ICON[it.id] || 'color-palette') as any} size={size * 0.48} color="#fff" /></Glossy>;
if (it.k === 'badge') return <BadgeMedal id={it.e} size={size} ring={ring} />;
return <View style={[x.glossShadow, { borderRadius: size / 2, shadowColor: '#000' }]}><View style={{ borderRadius: size / 2, borderWidth: 3, borderColor: on ? C.mint : C.card }}><Avatar id={it.e} size={size - 6} /></View></View>;
}

// Kategorie-Reiter im Shop: groß, waagerecht scrollbar, die Markierung gleitet mit einer Feder zum gewählten Reiter
const SHOP_TABS: [string, string][] = [['all', 'Alle'], ['freeze', 'Extras'], ['avatar', 'Avatare'], ['theme', 'Themes'], ['badge', 'Badges']];
const tabSpring = { damping: 20, stiffness: 230, mass: 0.6 };
function ShopTabs({ cat, onChange }: { cat: string; onChange: (k: string) => void }) {
const [lay, setLay] = useState<Record<string, { x: number; w: number }>>({});
const left = useSharedValue(0), width = useSharedValue(0);
const cur = lay[cat];
useEffect(() => {
if (!cur) return;
if (width.value === 0) { left.value = cur.x; width.value = cur.w; return; } // erstes Zeichnen: ohne Sprung
left.value = withSpring(cur.x, tabSpring); width.value = withSpring(cur.w, tabSpring);
}, [cur?.x, cur?.w]);
const pill = useAnimatedStyle(() => ({ width: width.value, transform: [{ translateX: left.value }] }));
return (
<ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14, marginBottom: 4, flexGrow: 0 }} contentContainerStyle={{ flexGrow: 1 }}>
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
// Kaufen bucht der Server (Münzen werden dort geprüft und abgezogen). Schon gekaufte Items nur auswählen.
const cons = (k: string) => k === 'freeze' || k === 'heart'; // Verbrauchsgüter: werden gekauft, nicht ausgerüstet
function Shop({ P, upd, act }: any) {
const [cat, setCat] = useState('all'); // Filter: all, avatar, theme, badge
const [busy, setBusy] = useState<string | null>(null);
const val = slotValue;
const tap = async (it: ShopItem) => {
const has = P.owned.includes(it.id) || FREE.has(it.id);
if (!cons(it.k) && has) { upd({ [it.k]: val(it) }); return; }
if (it.k === 'heart' && heartsView().hearts >= MAX_HEARTS) { sound('bad'); return; } // Leben sind schon voll
if (P.coins < it.c) { sound('bad'); return; }
setBusy(it.id);
const r = await act.shop(it.id);
setBusy(null);
if (r && it.k === 'heart') Hearts.fill();
sound(r ? 'coin' : 'bad');
};
return (
<View>
<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Text style={x.p}>{P.coins} Münzen · {P.freezes} Freeze · Du:</Text><Avatar id={P.avatar} size={30} />{P.badge ? <BadgeMedal id={P.badge} size={30} /> : null}</View>
<ShopTabs cat={cat} onChange={setCat} />
{/* key={cat}: beim Wechsel der Kategorie blenden die Artikel neu und gestaffelt ein */}
<View key={cat}>
{[['freeze', 'Extras'], ['avatar', 'Avatare'], ['theme', 'Themes'], ['badge', 'Profil-Badges']].filter(([k]) => cat === 'all' || k === cat).map(([k, t]) => (
<View key={k}>
{cat === 'all' && <Text style={x.shHead}>{t.toUpperCase()}</Text>}
{ITEMS.filter((it) => (k === 'freeze' ? cons(it.k) : it.k === k)).map((it, idx) => {
const has = P.owned.includes(it.id) || FREE.has(it.id), on = !cons(it.k) && norm(P[it.k]) === val(it);
return (
<FadeUp key={it.id} i={idx}>
<View style={[x.row, on && { borderColor: C.mint }]}>
{/* Antippen des Bildes wirkt wie der Knopf rechts und federt dabei */}
<SpringPressable onPress={() => tap(it)} disabled={!!busy} haptic={false} accessibilityLabel={it.n}><ShopArt it={it} size={58} on={on} /></SpringPressable>
<View style={{ flex: 1 }}><Text style={x.rn}>{it.n}</Text><Text style={x.rd}>{it.d}</Text></View>
<SpringPressable onPress={() => tap(it)} disabled={!!busy} haptic={false} style={[x.buy, !cons(it.k) && has && { backgroundColor: on ? C.mint : C.tile2 }, busy === it.id && { opacity: 0.5 }]}>
<Text style={[x.buyT, !cons(it.k) && has && !on && { color: C.ink }, on && { color: '#0B1A12' }]}>{!cons(it.k) && has ? (on ? 'Aktiv' : 'Nutzen') : (it.c ? it.c + ' Münzen' : 'Gratis')}</Text>
</SpringPressable>
</View>
</FadeUp>
);
})}
</View>
))}
</View>
</View>
);
}

export const QC: [string, string][] = [['#2F80ED', '#1F5FBF'], ['#EF5A45', '#C23F2E'], ['#E8A100', '#B87F00'], ['#6F7A72', '#4F5A54']];

export function XPBar({ value, max = 100, dark }: { value: number; max?: number; dark?: boolean }) {
const p = useSharedValue(0);
useEffect(() => { p.value = withTiming(Math.max(0, Math.min(1, value / max)), { duration: 900, easing: Easing.out(Easing.cubic) }); }, [value, max]);
const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
return (
<View style={{ height: 12, borderRadius: 9, overflow: 'hidden', marginBottom: 6, backgroundColor: dark ? 'rgba(255,255,255,0.18)' : C.line }}>
<Animated.View style={[{ height: '100%', borderRadius: 9, backgroundColor: dark ? C.lime : C.green }, fill]} />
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

// Bunter 3D-Antwortknopf (Quiz, Boss-Fight, Einstiegstest)
export function Choice({ letter, text, color, edge, state, onPress, disabled }: any) {
const p = useSharedValue(0);
const a = useAnimatedStyle(() => ({ transform: [{ translateY: p.value * 2 }], borderBottomWidth: 3 - p.value * 2 }));
const bg = state === 'ok' ? '#1F9D6B' : state === 'bad' ? '#B3261E' : color;
const ed = state === 'ok' ? '#157A52' : state === 'bad' ? '#7A1913' : edge;
return (
// Richtig/falsch-Animation (Aufspringen, Wackeln, Leuchtring, Abdunkeln) kommt aus FeedbackFx
<FeedbackFx state={state} radius={16} style={{ marginTop: 10 }}>
<Pressable disabled={disabled} onPressIn={() => { p.value = withTiming(1, { duration: 90, easing: Easing.out(Easing.cubic) }); }} onPressOut={() => { p.value = withTiming(0, { duration: 180, easing: Easing.out(Easing.cubic) }); }} onPress={onPress}>
<Animated.View style={[x.choice, { marginTop: 0, backgroundColor: bg, borderBottomColor: ed }, a]}>
<View style={x.cl}><Text style={x.clT}>{letter}</Text></View>
<Text style={x.ct}>{text}</Text>
{state === 'ok' && <PopIcon name="checkmark-circle" />}
{state === 'bad' && <PopIcon name="close-circle" />}
</Animated.View>
</Pressable>
</FeedbackFx>
);
}

// ---------- Ränge und Wochen-Liga ----------
const RANKS = [
{ n: 'Holz', c: '#9A6B3F', ic: 'trophy', at: 0 }, { n: 'Bronze', c: '#CD7F32', ic: 'medal', at: 100 }, { n: 'Silber', c: '#9AA5B1', ic: 'medal', at: 250 },
{ n: 'Gold', c: '#F2B01E', ic: 'trophy', at: 500 }, { n: 'Platin', c: '#4CC3D1', ic: 'ribbon', at: 900 }, { n: 'Diamant', c: '#4FA3F7', ic: 'diamond', at: 1500 }, { n: 'Meister', c: '#EF5A45', ic: 'crown', at: 2500 },
];
const rankOf = (P: any) => {
const pts = P.xp + (P.quizzes || 0) * 10 + P.owned.length * 10 + P.streak * 5;
let i = 0; RANKS.forEach((r, k) => { if (pts >= r.at) i = k; });
return { pts, i };
};
function RankIcon({ i, size, dim }: any) {
const r = RANKS[i];
return <View style={{ opacity: dim ? 0.3 : 1 }}>{r.ic === 'crown' ? <Badge id="crown" size={size} /> : <Ionicons name={r.ic as any} size={size} color={r.c} />}</View>;
}
// Ränge und Wochenbilanz. Bewusst ohne Rangliste mit anderen Kindern: keine Daten werden geteilt, keine erfundenen Mitspieler.
function League({ P }: any) {
const { pts, i } = rankOf(P), r = RANKS[i], nx = RANKS[i + 1];
const weekGoal = (P.dailyGoal || 30) * 5;
return (
<View>
<View style={[x.rankCard, { borderColor: r.c }]}>
<View style={[x.rankCircle, { backgroundColor: r.c + '26' }]}><RankIcon i={i} size={64} /></View>
<Text style={x.rankN}>{r.n}</Text>
<Text style={x.p}>{pts} Punkte</Text>
<View style={{ alignSelf: 'stretch' }}><XPBar value={nx ? pts - r.at : 1} max={nx ? nx.at - r.at : 1} /></View>
<Text style={x.rd}>{nx ? 'Noch ' + (nx.at - pts) + ' Punkte bis ' + nx.n : 'Höchster Rang erreicht!'}</Text>
</View>
<Text style={x.sec}>Dein Weg</Text>
<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
{RANKS.map((q, k) => (
<View key={q.n} style={[x.step, k === i && { borderColor: q.c, borderWidth: 2.5 }]}>
<RankIcon i={k} size={32} dim={k > i} />
<Text style={x.stepT}>{q.n}</Text>
{k > i ? <Ionicons name="lock-closed" size={12} color={C.mute} /> : <Ionicons name="checkmark-circle" size={14} color={C.mint} />}
</View>
))}
</ScrollView>
<Text style={[x.rd, { marginTop: 8 }]}>Punkte = XP + 10 pro Quiz ({P.quizzes || 0}) + 10 pro Item ({P.owned.length}) + 5 pro Streak-Tag ({P.streak})</Text>
<Text style={x.sec}>Deine Woche</Text>
<View style={[x.row, { flexDirection: 'column', alignItems: 'stretch' }]}>
<View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={x.rn}>Wochen-XP</Text><Text style={x.rn}>{P.weekXp} / {weekGoal} XP</Text></View>
<View style={{ marginTop: 8 }}><XPBar value={Math.min(P.weekXp, weekGoal)} max={weekGoal} /></View>
<Text style={x.rd}>{P.weekXp >= weekGoal ? 'Wochenziel geschafft! Stark.' : 'Wochenziel: an 5 Tagen dein Tagesziel schaffen. Montags geht es von vorne los.'}</Text>
</View>
<View style={x.row}>
<Ionicons name="flame" size={26} color="#FF7A1A" />
<View style={{ flex: 1 }}><Text style={x.rn}>{P.streak} {P.streak === 1 ? 'Tag' : 'Tage'} in Folge</Text><Text style={x.rd}>{P.freezes} Streak-Freeze{P.freezes === 1 ? '' : 's'} schützen deine Serie, wenn du mal einen Tag aussetzt.</Text></View>
</View>
<Text style={[x.rd, { marginTop: 12, textAlign: 'center' }]}>Hier vergleichst du dich nur mit dir selbst. Es gibt keine öffentliche Rangliste.</Text>
</View>
);
}

// ---------- Daily Stories ----------
const SL = [
['cash', 'Inflation', 'Alles wird mit der Zeit teurer. Deine 10 € kaufen nächstes Jahr weniger. Darum lässt man Geld nicht nur rumliegen.'],
['leaf', 'Zinseszins', 'Dein Geld verdient Geld. Und das Geld vom Geld verdient auch Geld. Je früher du startest, desto krasser.'],
['basket', 'Streuung', 'Pack nie alles auf eine Karte. Verteile dein Geld auf mehrere Firmen, dann haut ein Flop nicht alles raus.'],
['game-controller', 'Aktien', 'Mit einer Aktie gehört dir ein Mini-Stück einer Firma. Läuft sie gut, wird dein Stück mehr wert.'],
['hourglass', 'Geduld', 'Börse ist kein Zocken. Wer langfristig denkt, schlägt die meisten Hypes.'],
['search', 'Erst checken', 'Verstehe ich die Firma? Wenn nicht, lass die Finger weg. Kein Tipp von Fremden ist ein Plan.'],
];
const SH = Math.min(600, Dimensions.get('window').height - 260); // Höhe der Story-Karte
const SW = Dimensions.get('window').width;
const GR: [string, string][] = [['#6D3FD6', '#2F80ED'], ['#F2994A', '#EF5A45'], ['#1F9D6B', '#0F5B43']];
const SQ = [
{ q: 'Was passiert mit Geld, das nur rumliegt?', o: ['Es verliert langsam an Kaufkraft', 'Es wird von allein mehr', 'Es bleibt immer gleich viel wert'], a: 0, why: 'Alles wird teurer, darum kaufst du später weniger davon.' },
{ q: 'Was ist ein kluger erster Schritt bei einer neuen Aktie?', o: ['Dem Tipp eines Fremden folgen', 'Erst checken, ob ich die Firma verstehe', 'Sofort alles Geld investieren'], a: 1, why: 'Wer die Firma versteht, entscheidet besser.' },
];

// Farbverlauf als Hintergrund (ohne Zusatzpaket, mit react-native-svg)
function Grad({ a, b }: { a: string; b: string }) {
const id = 'g' + a.slice(1) + b.slice(1);
return (
<Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
<Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={a} /><Stop offset="1" stopColor={b} /></LinearGradient></Defs>
<Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
</Svg>
);
}
// Schwebendes, leicht wackelndes Symbol
function Float({ children }: any) {
const v = useRef(new RN.Value(0)).current;
useEffect(() => {
const loop = RN.loop(RN.sequence([
RN.timing(v, { toValue: 1, duration: 1300, easing: RNEase.inOut(RNEase.sin), useNativeDriver: true }),
RN.timing(v, { toValue: 0, duration: 1300, easing: RNEase.inOut(RNEase.sin), useNativeDriver: true }),
]));
loop.start();
return () => loop.stop();
}, []);
return <RN.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -12] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '3deg'] }) }] }}>{children}</RN.View>;
}
// Ein Segment des Story-Balkens: füllt und leert sich sanft
function Seg({ st, auto }: { st: number; auto: boolean }) {
const v = useRef(new RN.Value(0)).current;
useEffect(() => {
const t = (to: number, ms: number, easing: any = RNEase.out(RNEase.cubic)) => RN.timing(v, { toValue: to, duration: ms, easing, useNativeDriver: false });
if (st === 2) t(1, 320).start();
else if (st === 1 && auto) RN.sequence([t(0, 220), t(1, 5780, RNEase.linear)]).start();
else if (st === 1) t(1, 450).start();
else t(0, 260).start();
return () => v.stopAnimation();
}, [st]);
return <View style={x.seg2}><RN.View style={[x.segF2, { width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} /></View>;
}
function Stories({ act }: any) {
const day = today() % 2, set = SL.slice(day * 3, day * 3 + 3), q = SQ[day];
const [i, setI] = useState(0); // 0-2 Story-Karten, 3 Mini-Frage, 4 fertig
const [pick, setPick] = useState<number | null>(null);
const [earned, setEarned] = useState<{ xp: number; coins: number } | null>(null);
const [noLives, setNoLives] = useState(false); // Leben aufgebraucht: Frage gesperrt
const drag = useRef(new RN.Value(0)).current; // Verschiebung der Karte (folgt dem Finger)
const fade = useRef(new RN.Value(1)).current; // Durchsichtigkeit der Karte
const busy = useRef(false);
const live = useRef<any>({});

// Kartenwechsel: alte Karte gleitet raus und verblasst, neue gleitet von der Gegenseite rein
const nav = (n: number) => {
if (busy.current || i > 3 || n < 0 || n > 3 || n === i) return false;
busy.current = true;
const dir = n > i ? 1 : -1; // 1 = weiter (Karte geht nach links raus), -1 = zurück (nach rechts raus)
RN.parallel([
RN.timing(drag, { toValue: -dir * SW * 0.5, duration: 180, easing: RNEase.in(RNEase.cubic), useNativeDriver: true }),
RN.timing(fade, { toValue: 0, duration: 180, useNativeDriver: true }),
]).start(() => {
setI(n);
drag.setValue(dir * SW * 0.5);
RN.parallel([
RN.timing(drag, { toValue: 0, duration: 300, easing: RNEase.out(RNEase.cubic), useNativeDriver: true }),
RN.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }),
]).start(() => { busy.current = false; });
});
return true;
};
const back = () => RN.parallel([RN.spring(drag, { toValue: 0, friction: 7, useNativeDriver: true }), RN.timing(fade, { toValue: 1, duration: 150, useNativeDriver: true })]).start();
live.current = { i, nav, back };

// Wischen mit dem Finger: Die Karte folgt dem Finger, beim Loslassen wechselt sie oder federt zurück
const pan = useRef(PanResponder.create({
onMoveShouldSetPanResponderCapture: (_, g) => !busy.current && Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3,
onPanResponderMove: (_, g) => { if (busy.current) return; drag.setValue(g.dx * 0.7); fade.setValue(1 - Math.min(Math.abs(g.dx) / 320, 0.5)); },
onPanResponderTerminationRequest: () => false,
onPanResponderRelease: (_, g) => {
const c = live.current;
const go = g.dx < -55 || g.vx < -0.45 ? 1 : g.dx > 55 || g.vx > 0.45 ? -1 : 0;
if (go && c.nav(c.i + go)) return;
c.back();
},
onPanResponderTerminate: () => live.current.back(),
})).current;

const finish = async () => { const r = await act.story(); setEarned(r ? { xp: r.events.xp, coins: r.events.coins } : null); sound('done'); setI(4); };
useEffect(() => { if (i > 2) return; const id = setTimeout(() => live.current.nav(i + 1), 6000); return () => clearTimeout(id); }, [i]);
// Falsche Antwort kostet auch hier ein Leben (zentrale Regel in lib/hearts.ts). Ohne Leben ist die Frage gesperrt.
const ans = (k: number) => {
if (pick === q.a) return;
if (!Hearts.canPlay()) { sound('bad'); setNoLives(true); return; }
setPick(k); sound(k === q.a ? 'ok' : 'bad');
if (k !== q.a && Hearts.miss() <= 0) setNoLives(true);
};
const cols = i < 3 ? GR[i] : i === 3 ? ['#10201A', '#0F5B43'] : ['#E8A100', '#EF5A45'];
return (
<View style={x.sc} {...pan.panHandlers}>
<Grad a={cols[0]} b={cols[1]} />
<View style={{ position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(255,255,255,0.10)', top: -90, right: -80 }} />
<View style={{ position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.08)', bottom: -60, left: -60 }} />
<View style={x.segs}>{[0, 1, 2, 3].map((k) => <Seg key={k} st={i > 3 || k < i ? 2 : k === i ? 1 : 0} auto={k < 3} />)}</View>
<RN.View style={{ minHeight: SH, opacity: fade, transform: [{ translateX: drag }] }}>
{i < 3 && (
<View style={x.sbody}>
<Text style={x.chipS}>TAGES-STORY {i + 1} VON 3</Text>
<Float><View style={x.bubble}><Ionicons name={set[i][0] as any} size={72} color="#fff" /></View></Float>
<Text style={x.sh}>{set[i][1]}</Text>
<Text style={x.sp}>{set[i][2]}</Text>
<Text style={x.hint}>Tippen oder wischen: rechts weiter, links zurück</Text>
</View>
)}
{i === 3 && (
<View style={x.qbody}>
<Text style={x.chipS}>MINI-FRAGE</Text>
<Text style={[x.sh, { fontSize: 26, marginBottom: 6, marginTop: 16 }]}>{q.q}</Text>
{q.o.map((o, k) => (
<Choice key={o} letter={'ABC'[k]} text={o} color={QC[k][0]} edge={QC[k][1]} disabled={pick === q.a} state={k === q.a && pick === q.a ? 'ok' : pick === k ? 'bad' : pick === q.a ? 'dim' : ''} onPress={() => ans(k)} />
))}
{pick === q.a && (
<FadeUp>
<Text style={x.fbOk}>Richtig! {q.why}</Text>
<SpringPressable onPress={finish} style={x.wbtn}><Text style={x.wbtnT}>Story abschließen</Text></SpringPressable>
</FadeUp>
)}
{pick !== null && pick !== q.a && <Text style={x.fbBad}>Nicht ganz. Versuch es nochmal!</Text>}
</View>
)}
{i === 4 && (
<View style={x.sbody}>
<Float><View style={x.bubble}><Ionicons name="trophy" size={72} color="#fff" /></View></Float>
<Text style={x.sh}>Story geschafft!</Text>
<Text style={x.sp}>{earned && (earned.xp || earned.coins) ? 'Tagesbonus: +' + earned.xp + ' XP und +' + earned.coins + ' Münzen. Morgen gibt es neue Stories.' : 'Den Tagesbonus hast du heute schon. Morgen gibt es neue Stories.'}</Text>
<SpringPressable onPress={() => { setI(0); setPick(null); }} style={[x.wbtn, { alignSelf: 'stretch' }]}><Text style={x.wbtnT}>Nochmal ansehen</Text></SpringPressable>
</View>
)}
</RN.View>
{i < 3 && (
<View style={x.zones}>
<Pressable style={{ flex: 1 }} onPress={() => nav(i - 1)} />
<Pressable style={{ flex: 2 }} onPress={() => nav(i + 1)} />
</View>
)}
{i === 3 && <Pressable onPress={() => nav(2)} hitSlop={14} style={{ position: 'absolute', top: 28, left: 14, zIndex: 6 }}><Ionicons name="chevron-back" size={24} color="#fff" /></Pressable>}
</View>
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

// Entwickler-Modus: alle Test-Funktionen als Liste. Ohne Konto ist der Bereich gleich offen, mit Konto braucht man das Entwickler-Passwort.
function DevTools({ P, upd, act, onReset }: any) {
  const off = prefs.dark ? '#4B5550' : '#B4B8BD';
  const [devOn, setDevOn] = useState(LOCAL_MODE);
  const [infH, setInfH] = useState(Hearts.isInf());
  const [pw, setPw] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const unlock = async () => {
    setBusy(true); setErr(null);
    try { await api('POST', '/api/dev/unlock', { password: pw }); setDevOn(true); setPw(''); }
    catch (e) { setErr(e instanceof ApiError ? e.message : 'Das Entwickler-Passwort stimmt nicht.'); }
    finally { setBusy(false); }
  };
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
        <TextInput value={pw} onChangeText={(t) => { setPw(t); setErr(null); }} secureTextEntry placeholder="Entwickler-Passwort" placeholderTextColor={C.mute} style={x.pw} accessibilityLabel="Entwickler-Passwort" />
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
      <Text style={x.p}>7 Test-Funktionen. Nur zum Entwickeln, nichts davon gehört in die fertige App.</Text>
      <Text style={[x.setHead, { marginTop: 4 }]}>FREISCHALTEN</Text>
      {item('lock-open', C.green, 'Alle Lektionen freischalten', 'Alle Schlösser im Lernpfad sind offen.', undefined,
        <Switch value={!!P.unlockAll} trackColor={{ false: off, true: C.green }} ios_backgroundColor={off} onValueChange={(v) => upd({ unlockAll: v })} />)}
      <Text style={x.setHead}>LEBEN</Text>
      {item('heart', '#EF5A45', 'Unendlich Leben', 'Fehler kosten keine Leben.', undefined,
        <Switch value={infH} trackColor={{ false: off, true: C.green }} ios_backgroundColor={off} onValueChange={(v) => { Hearts.setInf(v); setInfH(v); }} />)}
      {item('heart-circle', C.green, 'Leben auffüllen', 'Setzt die Leben sofort wieder auf 5.', () => Hearts.fill())}
      <Text style={x.setHead}>BELOHNUNGEN</Text>
      {item('cash', '#E8A100', '100 Münzen erhalten', 'Zum Testen des Shops.', () => act.devGrant(0, 100))}
      {item('flash', '#2F80ED', '100 XP erhalten', 'Zum Testen von Level und Tagesziel.', () => act.devGrant(100, 0))}
      <Text style={x.setHead}>ZURÜCKSETZEN</Text>
      {item('refresh', C.coral, 'Lernpfad zurücksetzen', 'Lektionen, XP und Level auf Anfang. Münzen, Shop, Erfolge und Streak bleiben.', resetPath)}
      {item('trash', C.coral, 'Alles auf Null setzen', 'Löscht wirklich alles: Name, XP, Level, Münzen, Streak, Leben, Depot, Fortschritt und Einstellungen. Danach startet die App wie beim ersten Mal.', resetAllNow)}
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
        <View>
          <Avatar id={P.avatar} size={64} />
          {/* Profil-Badge als glänzende Medaille unten rechts am Avatar */}
          {P.badge ? <View style={{ position: 'absolute', right: -8, bottom: -6 }}><BadgeMedal id={P.badge} size={32} ring={C.card} /></View> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={x.mHead} numberOfLines={1}>{name}</Text>
          <Text style={[x.rd, { marginTop: 2 }]}>Level {xl} · {cur.n}</Text>
        </View>
      </View>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: C.line, marginTop: 16, overflow: 'hidden' }}>
        <View style={{ height: 10, width: (Math.round(pct * 100) + '%') as any, backgroundColor: C.green, borderRadius: 5 }} />
      </View>
      <Text style={[x.rd, { marginTop: 6 }]}>{nxt ? P.xp + ' / ' + nxt.at + ' XP bis Level ' + (xl + 1) : P.xp + ' XP, höchstes Level'}</Text>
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

function Settings({ P, cfg, user, onLogout, onDev }: any) {
const off = prefs.dark ? '#4B5550' : '#B4B8BD'; // Farbe der Schalter im Aus-Zustand (grau)
const [s, setS] = useState({ sound: prefs.sound, haptics: prefs.haptics, dark: !!prefs.dark });
const row = (k: 'sound' | 'haptics' | 'dark', icon: any, t: string, d: string) => (
<View style={x.row}>
<Ionicons name={icon} size={24} color={C.green} />
<View style={{ flex: 1 }}><Text style={x.rn}>{t}</Text><Text style={x.rd}>{d}</Text></View>
<Switch value={s[k]} trackColor={{ false: off, true: C.green }} ios_backgroundColor={off} onValueChange={(v) => { if (k === 'dark') setDark(v); else setPref(k, v); setS({ ...s, [k]: v }); if (v && k === 'sound') sound('ok'); }} />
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
<Text style={[x.rd, { flex: 1, lineHeight: 19 }]}>{LOCAL_MODE ? 'Im Depot übst du mit Spielgeld und simulierten Kursen. Unter „Märkte“ siehst du echte Kurse von 15 bekannten Werten, handelst aber auch dort nur mit Spielgeld. Du kannst nichts verlieren. divito ist ein Lernspiel und keine Anlageberatung.' : <>Das Depot nutzt echte Börsenkurse ({cfg?.marketData?.providers?.quotes === 'massive' ? 'Massive' : cfg?.marketData?.providers?.quotes === 'twelvedata' ? 'Twelve Data' : 'kein Anbieter eingerichtet'}{cfg?.marketData?.providers?.fundamentals ? ', Firmeninfos von Finnhub' : ''}), aber nur virtuelles Geld. Es gibt keine echten Orders, Einzahlungen oder Auszahlungen. Keine Anlageberatung.</>}</Text>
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
export function Hub({ P, upd, act, cfg, user, onLogout, settingsExtra, onBoss, onReset, request, onCloseHub, onSheet }: any) {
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
const T: [string, string, string][] = [['boss', 'flash', 'Boss'], ['shop', 'storefront', 'Shop'], ['liga', 'trophy', 'Ränge'], ['story', 'phone-portrait', 'Story'], ['more', 'apps', 'Mehr']];
const names: any = { boss: 'Boss-Fight', shop: 'Shop', liga: 'Ränge und Woche', story: 'Daily Story', more: 'Mehr', set: 'Einstellungen', dev: 'Entwickler', profile: 'Profil' };
return (
<>
<View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
{T.map(([k, e, l]) => (
<View key={k} style={{ flex: 1 }}>
<SpringPressable onPress={() => (k === 'boss' && onBoss ? onBoss() : setSc(k))} style={x.tile}><Ionicons name={e as any} size={28} color={C.green} /><Text style={x.tl}>{l}</Text></SpringPressable>
</View>
))}
</View>
<Modal visible={!!sc} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
<View style={x.sheet}>
{wide ? null : <View style={x.grab} />}
<View style={x.head}><Text style={x.h}>{sc ? names[sc] : ''}</Text><SpringPressable onPress={close} style={x.close}><Ionicons name="close" size={22} color={C.ink} /></SpringPressable></View>
<ScrollView showsVerticalScrollIndicator={false} scrollEnabled={sc !== 'story'}>
{sc === 'shop' && <Shop P={P} upd={upd} act={act} />}
{sc === 'liga' && <League P={P} />}
{sc === 'story' && <Stories act={act} />}
{sc === 'profile' && (<><ProfileCard P={P} user={user} /><Account user={user} heading={false} onLogout={() => { close(); onLogout(); }} /></>)}
{sc === 'more' && <More P={P} upd={upd} extra={settingsExtra} onSettings={() => setSc('set')} />}
{sc === 'set' && <Settings P={P} cfg={cfg} user={user} onDev={() => setSc('dev')} onLogout={() => { close(); onLogout(); }} />}
{sc === 'dev' && <DevTools P={P} upd={upd} act={act} onReset={onReset} />}
</ScrollView>
</View>
</Modal>
</>
);
}

const mkX = () => StyleSheet.create({
choice: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, paddingVertical: 15, paddingHorizontal: 14, borderBottomWidth: 3, marginTop: 10 },
cl: { width: 34, height: 34, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
clT: { color: '#fff', fontWeight: '900', fontSize: 16 },
ct: { flex: 1, color: '#fff', fontSize: 17, fontWeight: '800' },
rankCard: { backgroundColor: C.card, borderRadius: 28, borderWidth: 2.5, padding: 20, alignItems: 'center' },
rankCircle: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
rankN: { fontSize: 32, fontWeight: '900', color: C.ink, letterSpacing: -1 },
sec: { fontSize: 20, fontWeight: '900', color: C.ink, marginTop: 22, marginBottom: 8 },
step: { backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, gap: 4, minWidth: 78 },
stepT: { fontWeight: '800', color: C.ink, fontSize: 13 },
zone: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, marginBottom: 2 },
zoneT: { fontWeight: '800', fontSize: 13 },
chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.card, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99, borderWidth: 1, borderColor: C.line },
logo: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
logoT: { color: '#fff', fontWeight: '900', fontSize: 19 },
chipT: { fontWeight: '800', color: C.ink, fontSize: 14 },
tile: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, alignItems: 'center', paddingVertical: 14, gap: 4 },
tl: { fontWeight: '800', color: C.ink, fontSize: 13 },
sheet: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 20 },
grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.line, marginBottom: 22 },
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
buy: { backgroundColor: C.pill, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 14 }, buyT: { color: C.lime, fontWeight: '900', fontSize: 14.5 },
glossShadow: { shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
seg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: C.line, overflow: 'hidden' }, segF: { height: '100%', backgroundColor: C.deep },
story: { borderRadius: 30, padding: 26, minHeight: 400, justifyContent: 'center', alignItems: 'center' },
sc: { borderRadius: 32, minHeight: SH, overflow: 'hidden' },
segs: { position: 'absolute', top: 16, left: 16, right: 16, flexDirection: 'row', gap: 6, zIndex: 5 },
seg2: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
segF2: { height: '100%', backgroundColor: '#fff', borderRadius: 3 },
sbody: { flex: 1, minHeight: SH, justifyContent: 'center', alignItems: 'center', padding: 26, paddingTop: 50 },
qbody: { padding: 22, paddingTop: 54, paddingBottom: 26 },
bubble: { width: 130, height: 130, borderRadius: 65, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginVertical: 14 },
chipS: { color: '#fff', fontWeight: '800', fontSize: 12, letterSpacing: 1.4, backgroundColor: 'rgba(0,0,0,0.22)', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 99, overflow: 'hidden', alignSelf: 'center' },
sh: { color: '#fff', fontSize: 34, fontWeight: '900', letterSpacing: -1, textAlign: 'center', marginTop: 8 },
sp: { color: 'rgba(255,255,255,0.95)', fontSize: 19.5, lineHeight: 28, textAlign: 'center', marginTop: 12, fontWeight: '600' },
hint: { color: 'rgba(255,255,255,0.75)', marginTop: 22, fontWeight: '700', fontSize: 13 },
zones: { position: 'absolute', top: 40, left: 0, right: 0, bottom: 0, flexDirection: 'row' },
fbOk: { color: '#fff', fontWeight: '800', fontSize: 16, marginTop: 16, lineHeight: 22 },
fbBad: { color: '#FFD1CA', fontWeight: '800', fontSize: 15, marginTop: 14 },
wbtn: { backgroundColor: '#fff', borderRadius: 18, paddingVertical: 15, alignItems: 'center', marginTop: 16, shadowColor: '#10201A', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
wbtnT: { color: '#10201A', fontWeight: '900', fontSize: 17 },
tabs: { flexGrow: 1, flexDirection: 'row', gap: 4, padding: 5, borderRadius: 19, backgroundColor: C.tile },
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
