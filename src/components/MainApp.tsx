'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { router, usePathname } from 'expo-router';
import { BackHandler, Animated, Dimensions, Easing, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { Avatar, AvatarRing, BadgeChip, Flame, XPBar, Hub, Text } from './Extras';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, feedback, onStyles, sound } from '../lib/feedback';
import { btnLift, floatLift, lift } from '../lib/surface';
import { chapterColor, legible, mix } from '../lib/themes';
import { FadeUp, SpringPressable as Tap } from './Spring';
import { ChestModal, RewardRow } from './Chest';
import { RankPill, Ranks } from './Ranks';
import { LESSONS, type MC } from './Lessons';
import { GText, GlossaryScreen, TermSheetHost } from './Glossary';
import { AchievementsScreen, AchPopup } from './Achievements';
import { QuestionBody, Q_LABEL, qType } from './Questions';
import { AnswerBar, QuizHeart, QuizProgress, RiseIn, type Hit } from './QuizFx';
import { ReminderRow } from './Reminder';
import { syncReminders } from '../lib/reminders';
import { ACH, achShown } from '../lib/achievements';
import { GLOSSARY } from '../lib/glossary';
import BossFight from './Boss';
import { learned } from '../lib/boss';
import { Stories } from './Stories';
import { DailyGoal } from './DailyGoal';
import TimeTravel from './TimeTravel';
import { MISSIONS } from '../lib/timetravel';
import { resumeShort, resumeText, savedValid } from '../lib/progress';
import { whyAfterMiss } from '../lib/boss';
import { Hearts, useHearts } from '../lib/hearts';
import { ITEMS } from '../lib/shop';
// Der Shop-Artikel „Leben auffüllen“ (Preis steht in lib/shop.ts)
const HEART_ITEM = 'herzen';
const HEART_PRICE = ITEMS.find((it) => it.id === HEART_ITEM)?.c ?? 25;
import { NoHearts } from './NoHearts';
import { DrillOffer, DrillSheet } from './Drill';
import { DRILL_XP, drillMeta } from '../lib/drills';
import { RealMarkets } from './RealMarkets';
import { BUDGET_STEP, UNLOCK_LESSON } from '../lib/realMarket';
import { marketFor } from '../lib/starters';
import { LOCAL_MODE } from '../lib/localMode';
import { ChapterBanner, ChapterTabs, NextBanner, PathMap } from './PathMap';
import { CHAPTERS, GEO, bossScope as scopeOfBoss, buildChapters, buildNodes, chapterStats, currentChapter, unlocked, pathOrder } from '../lib/chapters';
import type { Chapter, PNode } from '../lib/chapters';
import { LevelCard, LevelSheet, LevelUp } from './Levels';
import { TopGlow } from './ThemeArt';
import { LEVELS, levelOf } from '../lib/levels';
import { usePortfolio } from '../lib/portfolio';
import { today, type ProfileStore } from '../lib/store';
import type { LearnResult, ServerConfig } from '../lib/api';
import { Markets } from './Markets';
import { InstrumentScreen } from './Instrument';
import { PortfolioScreen } from './Portfolio';
import { BottomTabs, Drawer, MobileBar, NAV_LABEL, Sidebar, type NavId } from './Nav';
import { NAV_PATH, navFromPath } from '../lib/routes';

// l = Antippen, ok = richtig, bad = falsch, nope = geht gerade nicht (gesperrt, keine Leben)
const buzz = (k: 'l' | 'ok' | 'bad' | 'nope' = 'l') => (k === 'l' ? feedback.tap() : k === 'ok' ? feedback.ok() : k === 'nope' ? feedback.nope() : feedback.bad());

const { width: W0, height: H } = Dimensions.get('window');
const W = Math.min(W0, 480); // im Browser bleibt die App im Handy-Format
const eur = (x: number) => x.toFixed(2).replace('.', ',') + '\u00A0€';

const Btn = ({ t, go, alt, off }: any) => (
<Tap onPress={go} disabled={off} style={[s.btn, alt && s.btnAlt, off && { opacity: 0.4 }]}>
<Text style={[s.btnT, { color: alt ? C.green : C.onAccent }]}>{t}</Text>
</Tap>
);

function Appear({ i = 0, children, style }: any) {
const v = useRef(new Animated.Value(0)).current;
useEffect(() => { Animated.timing(v, { toValue: 1, duration: 420, delay: i * 45, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}>{children}</Animated.View>;
}

function ScreenFade({ k, children }: { k: string; children: any }) {
const v = useRef(new Animated.Value(0)).current;
const y = useRef(new Animated.Value(8)).current;
useEffect(() => {
v.setValue(0); y.setValue(8);
Animated.parallel([
Animated.timing(v, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
Animated.timing(y, { toValue: 0, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
]).start();
}, [k]);
return <Animated.View style={{ flex: 1, opacity: v, transform: [{ translateY: y }] }}>{children}</Animated.View>;
}

const Bar = ({ p, dark }: { p: number; dark?: boolean }) => <XPBar value={p} dark={dark} />;

function Money({ v, style }: any) {
const a = useRef(new Animated.Value(v)).current;
const [t, setT] = useState(v);
useEffect(() => {
const id = a.addListener(({ value }) => setT(value));
Animated.timing(a, { toValue: v, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
return () => a.removeListener(id);
}, [v]);
return <Text style={style}>{eur(t)}</Text>;
}

const Logo = () => (
<View style={{ width: 30, height: 30 }}>
{[0, 1, 2].map((i) => (
<View key={i} style={{ position: 'absolute', bottom: i * 8, left: (i % 2) * 3, width: 24, height: 11, borderRadius: 6, backgroundColor: i === 2 ? C.lime : C.green, borderWidth: 2, borderColor: C.ink }} />
))}
</View>
);

function Chart({ data, w, h }: any) {
const lo = Math.min(...data, 1000) - 15, hi = Math.max(...data, 1000) + 15;
const P = data.map((v: number, i: number) => ({ x: (i / 11) * (w - 12) + 6, y: h - 8 - ((v - lo) / (hi - lo)) * (h - 16) }));
const L = P[P.length - 1], base = h - 8 - ((1000 - lo) / (hi - lo)) * (h - 16);
// weiche Kurve statt Knicke
let d = 'M' + P[0].x + ' ' + P[0].y;
for (let i = 0; i < P.length - 1; i++) {
const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
d += ` C${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6} ${p2.x} ${p2.y}`;
}
return (
<Svg width={w} height={h}>
<Defs>
<LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
<Stop offset="0" stopColor={C.lime} stopOpacity="0.45" />
<Stop offset="1" stopColor={C.lime} stopOpacity="0" />
</LinearGradient>
</Defs>
<Line x1="0" x2={w} y1={base} y2={base} stroke="rgba(255,255,255,0.25)" strokeDasharray="4 5" />
{P.length > 1 && <Path d={d + ` L${L.x} ${h} L${P[0].x} ${h} Z`} fill="url(#fill)" />}
<Path d={d} stroke={C.lime} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
<Circle cx={L.x} cy={L.y} r={7} fill="#fff" stroke={C.lime} strokeWidth={3} />
</Svg>
);
}

function Confetti({ k }: { k: number }) {
const P = useRef(Array.from({ length: 40 }, (_, i) => ({ v: new Animated.Value(0), x: Math.random() * W, dx: (Math.random() - 0.5) * 140, d: 1400 + Math.random() * 1300, r: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 400), w: 7 + Math.random() * 8 }))).current;
useEffect(() => { if (k) P.forEach((p) => { p.v.setValue(0); Animated.timing(p.v, { toValue: 1, duration: p.d, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(); }); }, [k]);
if (!k) return null;
const cols = [C.lime, C.sun, C.coral, C.accent2, '#fff'];
return (
// overflow hidden: sonst machen Schnipsel am Rand die Seite im Browser breiter als den Bildschirm
<View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
{P.map((p, i) => (
<Animated.View key={i} style={{ position: 'absolute', top: 0, left: p.x, width: p.w, height: p.w * 1.6, borderRadius: 2, backgroundColor: cols[i % 5], opacity: p.v.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }), transform: [{ translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [-30, H] }) }, { translateX: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) }, { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', p.r + 'deg'] }) }] }} />
))}
</View>
);
}

function Toast({ text }: { text: string }) {
const v = useRef(new Animated.Value(0)).current;
const [t, setT] = useState('');
useEffect(() => {
if (text) { setT(text); Animated.timing(v, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }
else Animated.timing(v, { toValue: 0, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start();
}, [text]);
return (
<Animated.View pointerEvents="none" style={[s.toast, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-100, 0] }) }] }]}>
<Text style={s.toastT}>{t}</Text>
</Animated.View>
);
}

function Sheet({ show, children }: any) {
const v = useRef(new Animated.Value(0)).current;
useEffect(() => { Animated.timing(v, { toValue: show ? 1 : 0, duration: show ? 380 : 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [show]);
return (
<View pointerEvents={show ? 'auto' : 'none'} style={StyleSheet.absoluteFill}>
<Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(16,32,26,.42)', opacity: v }]} />
<Animated.View style={[s.sheet, { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [H, 0] }) }] }]}>{children}</Animated.View>
</View>
);
}

// Farben der Lernkarten: jede Karte einer Lektion hat ihre eigene. Mit einem Theme aus dem Shop kommen sie aus dessen Palette.
const PAL = [['#2F80ED', '#1F5FBF'], ['#EF5A45', '#C23F2E'], ['#E8A100', '#B87F00'], ['#1F9D6B', '#137552'], ['#8B5CF6', '#6D3FD6']];
const cardColor = (i: number) => { const k = i % PAL.length; return chapterColor(C.theme, k, PAL.length, { color: PAL[k][0], edge: PAL[k][1] }); };

// Bunte Kopf-Fläche der Lernkarten: Symbol springt rein und schwebt leicht
function Hero({ icon, color }: any) {
const pop = useRef(new Animated.Value(0.5)).current;
const fl = useRef(new Animated.Value(0)).current;
useEffect(() => {
Animated.spring(pop, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }).start();
const loop = Animated.loop(Animated.sequence([
Animated.timing(fl, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
Animated.timing(fl, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
]));
loop.start();
return () => loop.stop();
}, []);
const dot = { position: 'absolute' as const, backgroundColor: 'rgba(255,255,255,0.14)' };
// Kleine Deko-Symbole, die gegenläufig zum großen Symbol schweben
const drift = (a: number) => ({ transform: [{ translateY: fl.interpolate({ inputRange: [0, 1], outputRange: [-a, a] }) }] });
const gid = 'hero' + color.replace('#', '');
return (
<View style={{ height: 176, borderRadius: 22, backgroundColor: color, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginTop: 8 }}>
{/* Verlauf von hell oben links nach kräftig unten rechts */}
<Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
<Defs><LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#fff" stopOpacity={0.28} /><Stop offset="0.55" stopColor="#fff" stopOpacity={0} /><Stop offset="1" stopColor="#000" stopOpacity={0.16} /></LinearGradient></Defs>
<Path d="M0 0 H2000 V2000 H0 Z" fill={`url(#${gid})`} />
</Svg>
<View style={[dot, { width: 220, height: 220, borderRadius: 110, top: -90, right: -50 }]} />
<View style={[dot, { width: 120, height: 120, borderRadius: 60, bottom: -50, left: -30 }]} />
<View style={[dot, { width: 46, height: 46, borderRadius: 23, top: 22, left: 34, backgroundColor: 'transparent', borderWidth: 3, borderColor: 'rgba(255,255,255,0.3)' }]} />
<Animated.View style={[{ position: 'absolute', top: 26, right: 44 }, drift(4)]}><Ionicons name="sparkles" size={22} color="rgba(255,255,255,0.75)" /></Animated.View>
<Animated.View style={[{ position: 'absolute', bottom: 28, left: 52 }, drift(-5)]}><Ionicons name="star" size={16} color="rgba(255,255,255,0.6)" /></Animated.View>
<Animated.View style={[{ position: 'absolute', bottom: 34, right: 70 }, drift(3)]}><Ionicons name="ellipse" size={10} color="rgba(255,255,255,0.55)" /></Animated.View>
<Animated.View style={{ transform: [{ scale: pop }, { translateY: fl.interpolate({ inputRange: [0, 1], outputRange: [2, -3] }) }] }}>
<View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 6, borderBottomColor: 'rgba(0,0,0,0.14)', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 }}>
<Ionicons name={icon} size={64} color={color} />
</View>
</Animated.View>
</View>
);
}

// Zurück-Pfeil oben links: springt direkt zur Startseite. Der Stand der Lektion bleibt dabei gespeichert.
const BackBtn = ({ onPress }: any) => (
<Tap onPress={onPress} style={s.back}><Ionicons name="chevron-back" size={28} color={C.ink} /></Tap>
);

// Breite der Begrüßung (Nunito ExtraBold): im Web genau gemessen, auf dem Handy geschätzt
let measure: any = null;
function textWidth(t: string, size: number) {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    measure = measure || document.createElement('canvas').getContext('2d');
    if (measure) { measure.font = '800 ' + size + 'px "Nunito_800ExtraBold"'; return measure.measureText(t).width - 0.6 * t.length + 4; }
  }
  return t.length * size * 0.57;
}

export default function MainApp({ store, cfg, onLogout }: { store: ProfileStore; cfg: ServerConfig; onLogout: () => void }) {
const P: any = store.profile!;
const upd = store.update, act = store.act;
const level = P.level || 1;
const xp: number = P.xp || 0;
const { width: winW } = useWindowDimensions();
const wide = winW >= 960;
// Begrüßung oben: Badge und Avatar bleiben ganz, ein langer Name bricht in eine zweite Zeile um.
// Den Namen des Badges gibt es nur, wenn daneben noch Platz ist: hiRoom = was neben Name, Badge-Bild und Avatar frei bleibt.
const hiText = 'Hi ' + (P.name || store.user?.displayName || store.user?.username || '');
const hiSize = winW < 360 ? 24 : 28;
const hiRoom = (wide ? Math.min(760, winW - 300) : winW) - 40 - 40 - 20 - 34 - textWidth(hiText, hiSize);
const pathname = usePathname();
const pathRef = useRef(pathname);
pathRef.current = pathname;
const destRef = useRef<NavId>('home');
const opened = navFromPath(pathname) ?? 'home';
const [collapsed, setCollapsed] = useState(false);
const [drawer, setDrawer] = useState(false);
const [dest, setDest] = useState<NavId>(opened);
const [hubReq, setHubReq] = useState<{ n: number; screen: 'story' | 'set' | 'profile' | 'shop' | 'more' | 'liga' } | null>(opened === 'story' ? { n: 1, screen: 'story' } : opened === 'profile' ? { n: 1, screen: 'profile' } : opened === 'settings' ? { n: 1, screen: 'set' } : null);
// Rang-Pille oben: öffnet „Ränge und Woche“ im selben Fenster wie die Kachel „Ränge“
const openRanks = () => setHubReq({ n: Date.now(), screen: 'liga' });
const [tab, setTabRaw] = useState(opened === 'markets' || opened === 'watch' ? 'markets' : opened === 'depot' || opened === 'history' ? 'depot' : 'learn');
const [inst, setInst] = useState<string | null>(null); // geöffnetes Wertpapier (Märkte/Depot)
const [scr, setScr] = useState(opened === 'ach' ? 'ach' : 'home');
const [step, setStep] = useState(0);
const [pick, setPick] = useState<number | null>(null);
const [busy, setBusy] = useState(false);
const [gainCoins, setGainCoins] = useState(0);
const [noHearts, setNoHearts] = useState(false); // Fenster „Keine Leben mehr“
const [drillOffer, setDrillOffer] = useState<string | null>(null); // Angebot „Direkt in einer Mini-Simulation testen?“
const offerT = useRef<any>(null); // es kommt erst kurz nach der richtigen Antwort
const [drillOpen, setDrillOpen] = useState<string | null>(null); // gerade offene Mini-Übung
const HP = useHearts(noHearts); // Leben laden mit der Zeit nach (lib/hearts.ts)
const hearts = HP.hearts;
const [li, setLi] = useState(0); // welche Lektion läuft gerade
const [qi, setQi] = useState(0); // welche Quizfrage
const [gain, setGain] = useState(0); // XP, die es gerade gab
const [burst, setBurst] = useState(0);
const [lvOpen, setLvOpen] = useState(false); // Level-Fenster offen?
const [up, setUp] = useState<any>(null); // Level-Up-Glückwunsch
const pf = usePortfolio(!LOCAL_MODE); // echtes Übungsdepot
const [ok, setOk] = useState(false); // aktuelle Quizfrage richtig gelöst?
const [bad, setBad] = useState(false); // falsch beantwortet? Dann ist die Frage gesperrt und zeigt nur noch die Lösung
const judged = useRef(false); // Frage schon gewertet? Schützt vor zwei ganz schnellen Tipps auf verschiedene Antworten
const mistakes = useRef(0); // Fehler in der laufenden Lektion (für das Abzeichen "Fehlerlos")
const [achPop, setAchPop] = useState<any[] | null>(null); // frisch freigeschaltete Abzeichen
const [boss, setBoss] = useState(false); // Boss-Fight offen?
// Boss im Lernpfad: nur seine Kapitel. dev = aus dem Entwickler-Modus gestartet (dann zählen alle Lektionen dieser Kapitel)
const [bossScope, setBossScope] = useState<{ ids: string[]; label: string; dev?: boolean } | null>(null);
const [hubSheet, setHubSheet] = useState(false); // Fenster aus „Mehr“ offen (Shop, Ränge, Story, Einstellungen)?
// Nur ein Fenster auf einmal: Auf dem iPhone friert die App ein, wenn sich ein Fenster über ein anderes legt.
// Glückwünsche und „Keine Leben mehr“ warten, bis alle anderen Fenster zu sind, plus eine kurze Pause fürs Schließen.
const [ttSheet, setTtSheet] = useState(false); // Zeitreise-Mission im Vollbild oder Kauf-Fenster unter „Märkte“ offen?
const [termOpen, setTermOpen] = useState(false); // Fenster mit einer Worterklärung offen? Gilt erst als zu, wenn es ganz unten ist
const termT = useRef<any>(null);
const onTerm = (open: boolean) => { clearTimeout(termT.current); if (open) setTermOpen(true); else termT.current = setTimeout(() => setTermOpen(false), 450); };
const [ttReq, setTtReq] = useState<{ n: number; id: string } | null>(null); // Mission von außen öffnen (nach einer Lektion)
const [mkReq, setMkReq] = useState<{ n: number; key: string | null } | null>(null); // echten Kurs von außen öffnen (nach einer Lektion oder Mission)
const [hold, setHold] = useState(false); // gerade „Lektion geschafft“: erst XP und Münzen zeigen, dann Level-up und Abzeichen
const holdT = useRef<any>(null);
const [firstDone, setFirstDone] = useState(false); // Lektion eben zum ersten Mal geschafft
const [chestMile, setChestMile] = useState<any>(null); // Bonus-Truhe aus dem Lernpfad, die gerade offen ist
// Das Angebot für die Mini-Übung gibt es nur, solange ihre Frage richtig beantwortet auf dem Schirm ist. Wer schneller auf „Weiter“ tippt, sieht es nicht.
// Dann darf es auch nicht als offenes Fenster zählen, sonst kämen Level-up, Abzeichen und „Keine Leben mehr“ nie mehr.
const offer = scr === 'quiz' && ok && drillOffer && drillOffer === (LESSONS[li].quiz[qi] as any)?.drill ? drillOffer : null;
const sheetOpen = hubSheet || boss || !!drillOpen || !!offer || lvOpen || ttSheet || termOpen || !!chestMile || hold;
const [overlayFree, setOverlayFree] = useState(true);
useEffect(() => {
if (sheetOpen) { setOverlayFree(false); return; }
const t = setTimeout(() => setOverlayFree(true), 450);
return () => clearTimeout(t);
}, [sheetOpen]);
// Neues Badge (im Shop gewählt): Auf der Übersicht läuft ein Lichtschimmer darüber, sobald kein Fenster mehr davor liegt
const [badgeFx, setBadgeFx] = useState(0);
const seenBadge = useRef(P.badge || '');
useEffect(() => {
const b = P.badge || '';
if (!overlayFree || b === seenBadge.current) return;
seenBadge.current = b;
if (b) setBadgeFx((n) => n + 1);
}, [overlayFree, P.badge]);
const [chap, setChap] = useState<string | null>(null); // gewähltes Kapitel (null = Kapitel der aktuellen Lektion)
const [toastMsg, setToastMsg] = useState(''); // kurzer Hinweis unten
const toastT = useRef<any>(null);
const scrollRef = useRef<any>(null);
const chipsY = useRef(0); // Höhe, bei der die Kapitel-Tabs beginnen
const scrollY = useRef(0);

const xl = levelOf(xp); // Level nach XP: 100 XP ergeben Level 4
const lvl = Math.min(LEVELS.length, Math.max(level, xl));
// Belohnungen rechnet der Server aus. Hier werden nur seine Ereignisse angezeigt: Level-Up, neue Erfolge, Tagesziel.
useEffect(() => {
const ev = store.events?.ev;
if (!ev) return;
if (ev.levelUp) setUp(ev.levelUp);
const fresh = ACH.filter((a) => ev.achievements.includes(a.id));
if (fresh.length) setAchPop((q) => [...(q || []), ...fresh]);
if (ev.goalReached) showToast('Tagesziel geschafft! +5 Münzen');
if (ev.frozen) showToast((ev.frozen === 1 ? 'Ein Streak-Freeze hat' : ev.frozen + ' Streak-Freezes haben') + ' deine Serie gerettet.');
if (ev.levelUp || fresh.length) feedback.levelUp();
}, [store.events?.n]);
// Leben auf 0, egal wo (Lektion, Boss, Story): Fenster „Keine Leben mehr“ vormerken
useEffect(() => Hearts.onEmpty(() => setNoHearts(true)), []);
// Fehler vom Server (zum Beispiel keine Verbindung) kurz anzeigen
useEffect(() => { if (store.notice) { showToast(store.notice); store.clearNotice(); } }, [store.notice]);
// Streak-Erinnerung neu planen (beim Start und wenn sich die Serie ändert)
useEffect(() => { syncReminders(P.streak); }, [P.streak]);
const go = (id: NavId) => {
setDest(id); setDrawer(false); setInst(null);
if (id === 'home' || id === 'path') { setTabRaw('learn'); setScr('home'); setHubReq(null); }
else if (id === 'story') { setTabRaw('learn'); setScr('home'); setHubReq({ n: Date.now(), screen: 'story' }); }
else if (id === 'ach') { setTabRaw('learn'); setScr('ach'); setHubReq(null); }
else if (id === 'markets' || id === 'watch') { setTabRaw('markets'); setHubReq(null); }
else if (id === 'depot' || id === 'history') { setTabRaw('depot'); setHubReq(null); pf.reload(); }
else if (id === 'profile') { setTabRaw('learn'); setScr('home'); setHubReq({ n: Date.now(), screen: 'profile' }); }
else { setTabRaw('learn'); setScr('home'); setHubReq({ n: Date.now(), screen: 'set' }); }
const next = NAV_PATH[id];
if (pathRef.current !== next) router.push(next as never);
if (Platform.OS === 'web') document.title = id === 'home' ? 'Divito' : NAV_LABEL[id] + ' · Divito';
};
const setTab = (t: string) => go(t === 'depot' ? 'depot' : t === 'markets' ? 'markets' : 'home');
destRef.current = dest;
useEffect(() => {
const id = navFromPath(pathname);
if (!id) {
  if (pathname !== '/') router.replace('/' as never);
  return;
}
if (Platform.OS === 'web') document.title = id === 'home' ? 'Divito' : NAV_LABEL[id] + ' · Divito';
if (id !== destRef.current) go(id);
}, [pathname]);
const openInst = (k: string) => { setInst(k); scrollRef.current?.scrollTo({ y: 0, animated: false }); };
const onTraded = (r: LearnResult) => { act.apply(r); pf.reload(); };
// Fortschritt der laufenden Lektion merken (Karte oder Quizfrage), damit man später genau dort weitermachen kann
useEffect(() => {
if (scr !== 'lesson' && scr !== 'quiz') return;
if (scr === 'lesson' && step === 0) return; // noch nichts gemacht
const id = LESSONS[li].id, old = (P.prog || {})[id];
const v = { s: scr, step: scr === 'lesson' ? step : 0, qi: scr === 'quiz' ? qi : 0, m: mistakes.current };
if (old && old.s === v.s && old.step === v.step && old.qi === v.qi && old.m === v.m) return;
upd({ prog: { ...(P.prog || {}), [id]: v } });
}, [scr, step, qi]);
// Android: Die Zurück-Taste des Handys führt aus Lektion, Quiz, Glossar oder Erfolgen zur Startseite
useEffect(() => {
const h = BackHandler.addEventListener('hardwareBackPress', () => {
if (drawer) { setDrawer(false); return true; }
if (tab !== 'learn' && inst) { setInst(null); return true; }
if (tab === 'learn' && scr !== 'home') { setScr('home'); return true; }
return false;
});
return () => h.remove();
}, [tab, scr, inst, drawer]);
useEffect(() => { if (wide) setDrawer(false); }, [wide]);
useEffect(() => {
if (dest === 'history') return;
const y = dest === 'path' ? Math.max(0, chipsY.current - 8) : 0;
const t = setTimeout(() => scrollRef.current?.scrollTo({ y, animated: true }), 70);
return () => clearTimeout(t);
}, [dest]);
const doneIds: string[] = P.lessons || [];
const isDone = (id: string) => doneIds.includes(id) || (id === 'aktie' && !!P.lessonDone);
// Freischalten streng der Reihe nach (auch von Kapitel zu Kapitel): siehe unlocked() in lib/chapters.ts
const isOpen = (k: number) => unlocked(k, LESSONS, isDone, !!P.unlockAll);
const realOpen = isDone(UNLOCK_LESSON) || !!P.unlockAll; // echte Kurse ohne Konto erst nach der Chart-Lektion
const nextK = (() => { for (const id of pathOrder(LESSONS.map((x) => x.id))) { const k = LESSONS.findIndex((x) => x.id === id); if (k >= 0 && isOpen(k) && !isDone(id)) return k; } return -1; })(); // erste offene Lektion im Lernpfad
// Gibt es für diese Lektion einen gemerkten Stand?
const hasSaved = (k: number) => savedValid((P.prog || {})[LESSONS[k].id], LESSONS[k].cards.length, LESSONS[k].quiz.length);
// Boss-Fight: Den gibt es nur im Lernpfad, am Ende jedes dritten Kapitels. Er fragt nur Stoff aus seinen drei Kapiteln ab,
// und davon nur abgeschlossene Lektionen (im Entwickler-Modus „Alles freischalten“ auch alle offenen).
const bossPool = () => learned(LESSONS.filter((x, k) => (isDone(x.id) || (!!P.unlockAll && isOpen(k)) || !!bossScope?.dev) && (!bossScope || bossScope.ids.includes(x.id))));

// ---------- Lernpfad: Kapitel, Knoten, Meilensteine (der gespeicherte Stand bleibt unverändert) ----------
// Gemerkter Stand einer Lektion: Text und Fortschritt von 0 bis 1
const savedInfo = (k: number) => {
const L = LESSONS[k], sv = (P.prog || {})[L.id];
if (!savedValid(sv, L.cards.length, L.quiz.length)) return null;
return { text: resumeText(sv, L.cards.length, L.quiz.length), short: resumeShort(sv, L.cards.length, L.quiz.length), prog: (sv.s === 'lesson' ? sv.step : L.cards.length + sv.qi) / (L.cards.length + L.quiz.length) };
};
const chapters: Chapter[] = buildChapters(LESSONS.map((x) => x.id)).map((c, i, all) => ({ ...c, ...chapterColor(C.theme, i, all.length, c) })); // Farben passend zum Theme
const pathCtx = { lessons: LESSONS, isOpen, isDone, nextK, saved: savedInfo, claimed: (P.chests || []) as string[], bossLabel: (id: string) => scopeOfBoss(chapters, id)?.label ?? null };
const actCh = chapters.find((c) => c.id === chap) || currentChapter(chapters, LESSONS, nextK);
const actIdx = chapters.indexOf(actCh);
const chStats = chapters.map((c) => chapterStats(c, pathCtx));
const pathNodes = buildNodes(actCh, pathCtx);
// Beim Öffnen der Startseite (auch nach einer Lektion) so scrollen, dass die aktuelle Lektion im Bild ist
useEffect(() => {
if (scr !== 'home' || tab !== 'learn') return;
const row = pathNodes.findIndex((n) => n.state === 'current');
if (row < 1) return; // ganz oben im Pfad: nichts zu tun
const id = setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, chipsY.current + 40 + row * GEO.ROW), animated: true }), 450);
return () => clearTimeout(id);
}, [scr, tab, actCh.id]);
const showToast = (msg: string) => { setToastMsg(msg); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToastMsg(''), 2300); };
const pickChapter = (id: string) => {
const ci = chapters.findIndex((c) => c.id === id);
if (ci > 0 && !chStats[ci].open) { buzz('nope'); showToast('Schließe zuerst Kapitel ' + ci + ' ab.'); return; } // gesperrtes Kapitel
setChap(id);
if (scrollY.current > chipsY.current) scrollRef.current?.scrollTo({ y: chipsY.current, animated: true }); // Pfad ab dem Kapitel-Banner zeigen
};
// Lernpfad zurücksetzen (Entwickler-Knopf): Speicher wird geleert, die Anzeige springt sofort auf den Start
const resetPath = async () => {
if (!(await act.resetPath())) return false;
setLi(0); setStep(0); setQi(0); setPick(null); setOk(false); setBad(false); judged.current = false; HP.fill();
setScr('home'); setChap(null); setUp(null); setAchPop(null); mistakes.current = 0;
scrollRef.current?.scrollTo({ y: 0, animated: false });
return true;
};
// Bonus-Truhe im Pfad öffnen: einmalig Münzen (der Server prüft, ob sie schon offen ist). Wird beim Antippen der Truhe abgeholt.
const claimChest = async (mile: any) => {
if ((P.chests || []).includes(mile.id)) return null;
const r = await act.claimChest(mile.id);
if (!r) return null;
// Nur der Bonus der Truhe selbst. Münzen aus einem gleichzeitig freigeschalteten Abzeichen zeigt dessen eigenes Fenster.
return [{ icon: 'cash', color: '#FFC94A', ink: '#3A2600', value: mile.coins || r.events.coins, label: 'Münzen' }];
};
// Aus Märkten oder Depot direkt zur passenden Lektion
const learnLesson = (id: string) => {
const k = LESSONS.findIndex((x) => x.id === id);
setTab('learn');
if (k >= 0 && isOpen(k)) start(k);
else showToast('Diese Lektion schaltest du im Lernpfad frei.');
};
// Von einer Lektion oder Mission direkt zum passenden echten Kurs. Ohne Schlüssel öffnet sich die Übersicht.
const openMarket = (key: string | null) => { setMkReq({ n: Date.now(), key }); setScr('home'); setTab('markets'); };
// Antippen eines Knotens im Pfad
const onNode = (nd: PNode) => {
if (nd.kind === 'lesson') {
if (nd.state === 'locked' || nd.state === 'soon') { buzz('nope'); showToast(nd.state === 'soon' ? 'Diese Lektion kommt bald.' : nd.sub); return; }
start(nd.k as number); // der gewohnte Lektions-Screen, inklusive Zurück-Pfeil und gemerktem Stand
return;
}
if (nd.state === 'locked') { buzz('nope'); showToast('Schließe zuerst die Lektion davor ab.'); return; }
if (nd.kind === 'boss') { setBossScope(nd.mile ? scopeOfBoss(chapters, nd.mile.id) : null); setBoss(true); return; }
if (nd.state === 'claimed') { showToast('Diese Truhe hast du schon geöffnet.'); return; }
setChestMile(nd.mile); // Truhe im eigenen Fenster: erst beim Antippen geht sie auf
};
const cur = LESSONS[li];
const qq = cur.quiz[qi] || cur.quiz[0];
const steps = cur.cards.length + cur.quiz.length;

// Falsche Antwort (egal welcher Fragetyp): ein Leben weniger, die Frage ist gesperrt und zeigt die Lösung. Weiter geht es mit dem Knopf darunter.
const wrong = () => {
if (judged.current) return;
judged.current = true;
buzz('bad'); setBad(true); mistakes.current++;
// Gleich speichern, auch dass diese Frage verloren ist (w). Sonst könnte man rausgehen und nochmal raten.
if (scr === 'quiz') upd({ prog: { ...(P.prog || {}), [cur.id]: { s: 'quiz', step: 0, qi, m: mistakes.current, w: true } } });
Hearts.miss(); // bei 0 öffnet sich „Keine Leben mehr“ (über Hearts.onEmpty), sobald man die Lösung gelesen hat
// Das Wackeln macht bei jedem Fragetyp die falsche Antwort selbst (QuizFx.tsx)
};
// Richtige Antwort: Konfetti, die Frage gilt als gelöst.
// Hängt an der Frage eine Mini-Übung, die noch nicht gelöst ist, kommt kurz danach das Angebot dazu.
const right = () => {
if (judged.current) return;
judged.current = true;
buzz('ok'); setBurst((b) => b + 1); setBad(false); setOk(true);
const d = qq.drill;
clearTimeout(offerT.current); setDrillOffer(null);
if (d && drillMeta(d) && !(P.drills || []).includes(d)) offerT.current = setTimeout(() => setDrillOffer(d), 1500);
};
// Gibt das Ergebnis direkt zurück, damit der Balken sofort reagiert und nicht erst nach dem Neuzeichnen
const answer = (i: number): Hit | null => {
if (judged.current) return null; // nur ein Versuch pro Frage
if (!Hearts.canPlay()) { buzz('nope'); setNoHearts(true); return null; } // ohne Leben keine Antwort
setPick(i);
if (i === (qq as MC).a) { right(); return 'ok'; }
wrong(); return 'bad';
};
// Lektion starten. Wer früher mittendrin aufgehört hat, macht genau dort weiter (Karte oder Quizfrage)
const start = (k: number) => {
if (!Hearts.canPlay()) { buzz('nope'); setNoHearts(true); return; } // ohne Leben keine neue Lektion
const L = LESSONS[k], sv = (P.prog || {})[L.id], back = savedValid(sv, L.cards.length, L.quiz.length);
const lostQ = back && sv.s === 'quiz' && !!sv.w; // dort aufgehört, wo die Frage schon falsch war
setLi(k); setPick(null); setOk(false); setBad(lostQ); judged.current = lostQ;
setStep(back && sv.s === 'lesson' ? sv.step : 0); setQi(back && sv.s === 'quiz' ? sv.qi : 0);
mistakes.current = back ? sv.m || 0 : 0;
setScr(back ? sv.s : 'lesson');
};
// Lektion abschließen: XP, Münzen, Streak und Tagesziel bucht der Server. Bei Fehler bleibt man im Quiz und kann es nochmal senden.
const finish = async () => {
if (busy) return;
setBusy(true);
const first = !isDone(cur.id);
const r = await act.completeLesson(cur.id, mistakes.current);
setBusy(false);
if (!r) return;
setGain(r.events.xp); setGainCoins(r.events.coins);
setChap(null); // danach wieder das Kapitel der nächsten Lektion zeigen
setFirstDone(first);
clearTimeout(holdT.current); setHold(true); holdT.current = setTimeout(() => setHold(false), 1300);
setScr('reward');
};
const nextQ = () => {
if (bad && !Hearts.canPlay()) { setScr('home'); return; } // letztes Leben weg: Hier ist Schluss, der Stand der Lektion bleibt gemerkt
if (qi < cur.quiz.length - 1) { setQi(qi + 1); setPick(null); setOk(false); setBad(false); judged.current = false; } else finish();
};
// Glossar: merkt sich, welche Begriffe schon nachgeschlagen wurden
const seenTerm = (id: string) => { const t: string[] = P.terms || []; if (!t.includes(id)) upd({ terms: [...t, id] }); };

let body;
if (tab !== 'learn' && inst) {
body = <InstrumentScreen key={inst} k={inst} cfg={cfg} portfolio={pf.p} onBack={() => setInst(null)} onTraded={onTraded} onLearn={learnLesson} onEvents={act.apply} onReload={() => { pf.reload(); }} />;
} else if (tab === 'markets') {
body = LOCAL_MODE ? <RealMarkets unlocked={realOpen} onLesson={learnLesson} onPath={() => go('path')} onTravel={() => setTab('depot')} toast={showToast} onProgress={() => act.check()} req={mkReq} onReqDone={() => setMkReq(null)}
lessonState={(id) => { const k = LESSONS.findIndex((x) => x.id === id); return isDone(id) ? 'done' : k >= 0 && isOpen(k) ? 'open' : 'locked'; }}
scroll={{ y: () => scrollY.current, to: (y) => scrollRef.current?.scrollTo({ y, animated: false }) }} onSheet={setTtSheet} /> : <Markets cfg={cfg} open={openInst} watchFirst={dest === 'watch'} />;
} else if (tab === 'depot' && LOCAL_MODE) {
// Ohne Konto ist der dritte Reiter die Zeitreise mit geführten Missionen
body = <TimeTravel P={P} act={act} canPlay={(id) => isDone(id) || !!P.unlockAll} onLesson={learnLesson} onSheet={setTtSheet} req={ttReq} onReqDone={() => setTtReq(null)} onReal={realOpen ? openMarket : undefined} />;
} else if (tab === 'depot') {
body = <PortfolioScreen store={pf} onOpen={openInst} onLearn={learnLesson} onMarkets={() => setTab('markets')} expandHistory={dest === 'history'} onHistoryLayout={(pageY: number) => {
if (dest !== 'history') return;
const node = scrollRef.current?.getScrollableNode?.() ?? scrollRef.current;
const sy = node?.getBoundingClientRect?.()?.top ?? 0;
const top = typeof node?.scrollTop === 'number' ? node.scrollTop : scrollY.current;
const y = Math.max(0, top + pageY - sy - 12);
if (Math.abs(y - top) < 24) return;
scrollRef.current?.scrollTo({ y, animated: true });
}} />;
} else if (scr === 'home') {
const goal = P.dailyGoal || 30, dayXp = P.dayId === today() ? P.dayXp || 0 : 0;
body = [
<Appear key="top" i={0} style={s.top}>
<TopGlow color={C.glow} a={C.glowA} inset={20} />
{wide ? <View /> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Logo /><Text style={s.word}>Divito</Text></View>}
{/* Breite Ansicht: dein Rang neben Serie und Münzen. Auf dem Handy steht er oben rechts in der Leiste (zu wenig Platz neben „Divito“). */}
<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{wide ? <RankPill P={P} onPress={openRanks} big /> : null}<Flame n={P.streak} coins={P.coins} /></View>
</Appear>,
<Appear key="hi" i={1}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={[s.hi, { flexShrink: 1, fontSize: hiSize }]} numberOfLines={2}>{hiText}</Text><View style={s.hiSide}>{P.badge ? <BadgeChip id={P.badge} label={hiRoom} size={26} shine={badgeFx} /> : null}<AvatarRing id={P.avatar} size={40} /></View></View><Text style={s.sub}>{nextK >= 0 ? 'Bereit für die nächste Lektion?' : 'Du hast alle Lektionen geschafft. Stark!'}</Text></Appear>,
<Appear key="lv" i={2} style={{ marginTop: 20 }}>
<LevelCard lvl={lvl} xp={xp} hearts={hearts} onPress={() => setLvOpen(true)} />
{/* Tagesziel als eigene Karte (im selben Listen-Eintrag, damit die Kapitel-Tabs Index 7 behalten). Antippen öffnet „Mehr“, dort lässt sich das Ziel ändern. */}
<DailyGoal xp={dayXp} goal={goal} onPress={() => setHubReq({ n: Date.now(), screen: 'more' })} />
</Appear>,
<Appear key="next" i={3} style={{ marginTop: 4 }}>
<NextBanner icon={nextK >= 0 ? LESSONS[nextK].icon : 'pie-chart'} label={nextK >= 0 ? (hasSaved(nextK) ? 'WEITER LERNEN' : 'JETZT LERNEN') : 'ALLES GESCHAFFT'} title={nextK >= 0 ? LESSONS[nextK].title : 'An echten Märkten üben'} sub={nextK >= 0 ? (savedInfo(nextK)?.text || LESSONS[nextK].min + ' Min · +' + LESSONS[nextK].xp + ' XP') : 'Wende dein Wissen mit echten Kursen an'} onPress={() => (nextK >= 0 ? start(nextK) : setTab('markets'))} />
</Appear>,
<Appear key="qk" i={4}>
<View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
<View style={{ flex: 1 }}>
<Tap onPress={() => setScr('glossary')} style={s.quick}>
<View style={[s.quickIc, { backgroundColor: '#2F80ED' }]}><Ionicons name="book" size={18} color="#fff" /></View>
<View style={{ flex: 1 }}><Text style={s.quickT}>Glossar</Text><Text style={s.quickS}>{GLOSSARY.length} Begriffe</Text></View>
</Tap>
</View>
<View style={{ flex: 1 }}>
<Tap onPress={() => setScr('ach')} style={s.quick}>
<View style={[s.quickIc, { backgroundColor: '#F59E0B' }]}><Ionicons name="ribbon" size={18} color="#fff" /></View>
<View style={{ flex: 1 }}><Text style={s.quickT}>Erfolge</Text><Text style={s.quickS}>{achShown(P.ach || []).filter((a) => (P.ach || []).includes(a.id)).length} von {achShown(P.ach || []).length}</Text></View>
</Tap>
</View>
</View>
{/* Depot und Märkte liegen unten in der Leiste (Handy) und in der Seitenleiste (breiter Bildschirm) */}
</Appear>,
// Überschrift für den Pfad. Sie steht an der Stelle der früheren Tagesziel-Karte, damit die Kapitel-Tabs Index 7 behalten.
<Appear key="pathT" i={4} style={{ marginTop: 32, marginBottom: 2 }}><Text style={s.secT}>Dein Lernpfad</Text></Appear>,
<View key="anchor" onLayout={(e) => { chipsY.current = e.nativeEvent.layout.y; if (dest === 'path') scrollRef.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 8), animated: true }); }} />,
// Index 7 in dieser Liste = die Kapitel-Tabs. Sie bleiben beim Scrollen oben kleben (siehe stickyHeaderIndices am ScrollView).
<ChapterTabs key="tabs" chapters={chapters} stats={chStats} activeId={actCh.id} onSelect={pickChapter} />,
<Appear key={'path-' + actCh.id} i={4}>
<ChapterBanner ch={actCh} n={actIdx + 1} stat={chStats[actIdx]} />
<PathMap nodes={pathNodes} onPress={onNode} ch={actCh} />
</Appear>,
<Hub key="hub" P={P} upd={upd} act={act} cfg={cfg} user={store.user} onLogout={onLogout} settingsExtra={<ReminderRow streak={P.streak} />} onReset={resetPath}
bosses={chapters.flatMap((c) => c.miles.filter((m) => m.kind === 'boss').map((m) => ({ id: m.id, label: scopeOfBoss(chapters, m.id)?.label || m.id })))}
onBoss={(id: string) => { const s = scopeOfBoss(chapters, id); setBossScope(s ? { ...s, dev: true } : null); setBoss(true); }} request={hubReq} onCloseHub={() => setHubReq(null)} onSheet={setHubSheet} story={<Stories act={act} P={P} />} ranks={<Ranks P={P} />} />,
<Text key="note" style={s.note}>Geld kann man lernen.</Text>,
];
} else if (scr === 'lesson') {
const l = cur.cards[step], pal = cardColor(step), last = step >= cur.cards.length - 1;
const palT = legible(pal.color, mix(C.bg, pal.color, 0.12)); // dieselbe Farbe als Schrift auf dem Merke-Kasten
body = (
<View key={step}>
<View style={s.topRow}><BackBtn onPress={() => setScr('home')} /><View style={{ flex: 1 }}><Bar p={((step + 1) / steps) * 100} /></View></View>
<Hero icon={l.e} color={pal.color} />
<Appear i={1}>
<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 }}>
<View style={[s.chip, { backgroundColor: pal.color, borderColor: pal.edge }]}><Text style={{ color: pal.ink, fontWeight: '800', fontSize: 12, letterSpacing: 1.2 }}>KARTE {step + 1} VON {cur.cards.length}</Text></View>
{/* Farbige Punkte: geschaffte Karten in ihrer Farbe, die aktuelle breiter */}
<View style={{ flexDirection: 'row', gap: 5 }}>
{cur.cards.map((_, i) => <View key={i} style={{ width: i === step ? 20 : 8, height: 8, borderRadius: 4, backgroundColor: i <= step ? legible(cardColor(i).color, C.bg, 3) : C.line }} />)}
</View>
</View>
<Text style={[s.h2, { marginTop: 10 }]}>{l.t}</Text>
</Appear>
{/* Erklärtext mit farbigem Akzentstreifen links, statt einer grauen Textwand */}
<Appear i={2} style={{ flexDirection: 'row', backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, marginTop: 14, overflow: 'hidden' }}>
<View style={{ width: 6, backgroundColor: pal.color }} />
<View style={{ flex: 1, padding: 16 }}>
<GText style={[s.p, { marginTop: 0, opacity: 1, fontSize: 16.5, lineHeight: 25 }]}>{l.x}</GText>
</View>
</Appear>
{/* Merke-Kasten: kräftiger Rahmen in der Kartenfarbe und ein Symbol-Kreis */}
<Appear i={3} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pal.color + '1F', borderRadius: 20, borderWidth: 2, borderColor: pal.color, padding: 14, marginTop: 12 }}>
<View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: pal.color, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="bulb" size={21} color={pal.ink} /></View>
<View style={{ flex: 1 }}>
<Text style={{ color: palT, fontWeight: '900', fontSize: 11.5, letterSpacing: 1.2 }}>MERKE</Text>
<GText style={{ color: C.ink, fontWeight: '800', fontSize: 15.5, lineHeight: 21, marginTop: 1 }}>{l.fact}</GText>
</View>
</Appear>
<Appear i={4}>
<Tap onPress={() => (!last ? setStep(step + 1) : (setPick(null), setOk(false), setBad(false), (judged.current = false), setQi(0), setScr('quiz')))} style={[s.btn, { backgroundColor: pal.color }]}>
<Text style={[s.btnT, { color: pal.ink }]}>{last ? 'Zum Quiz' : 'Weiter'}</Text>
</Tap>
</Appear>
</View>
);
} else if (scr === 'quiz') {
const kind = qType(qq);
// Schild bei „Richtig“: der Anteil dieser Frage an den XP der Lektion (zusammen genau cur.xp, gutgeschrieben am Ende der Lektion).
// Beim Wiederholen gibt es nur noch wenige XP für die ganze Lektion, dann steht dort keine Zahl.
const share = (k: number) => Math.round((cur.xp * k) / cur.quiz.length);
const xpTag = isDone(cur.id) ? 'Richtig!' : '+' + (share(qi + 1) - share(qi)) + ' XP';
body = (
<View key={'quiz-' + cur.id}>
<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
<BackBtn onPress={() => setScr('home')} />
<View style={{ flex: 1 }}><QuizProgress value={((cur.cards.length + qi + (ok || bad ? 1 : 0)) / steps) * 100} /></View>
<QuizHeart hearts={hearts} hits={mistakes.current} inf={HP.inf} style={s.chipT} />
</View>
{/* Nur der Teil unter dem Fortschritt wechselt mit der Frage, der Balken oben läuft durch */}
<View key={qi}>
<RiseIn style={{ backgroundColor: C.deep, borderRadius: 24, padding: 22, marginTop: 14, shadowColor: C.dark, shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 4 }}>
<Text style={{ color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.4 }}>{Q_LABEL[kind]}</Text>
<Text style={{ color: '#fff', fontSize: 24, fontWeight: '900', lineHeight: 30, letterSpacing: -0.4, marginTop: 6 }}>{qq.q}</Text>
</RiseIn>
<View style={{ marginTop: 8 }}>
{kind === 'mc' ? (qq as MC).o.map((o, i) => (
<AnswerBar key={o} i={i} text={o} disabled={ok || bad} xp={xpTag}
state={!ok && !bad ? '' : i === (qq as MC).a ? (ok ? 'ok' : 'sol') : pick === i ? 'bad' : 'dim'} onPress={() => answer(i)} />
)) : <QuestionBody lesson={xpTag} q={qq} onWrong={wrong} onSolved={right} lost={bad} />}
</View>
{ok && <RiseIn delay={160} from={12}><Text style={[s.fb, { color: C.mint }]}>Richtig! {qq.why}</Text></RiseIn>}
{bad && (
<RiseIn delay={160} from={12}>
<Text style={[s.fb, { color: C.coral }]}>{'Leider falsch. ' + (HP.inf ? '' : hearts > 0 ? 'Du hast noch ' + hearts + ' Leben.' : 'Das war dein letztes Leben.')}</Text>
<Text style={[s.fb, { color: C.ink, marginTop: 4 }]}>{whyAfterMiss(qq.why)}</Text>
</RiseIn>
)}
{(ok || bad) && qq.drill && drillMeta(qq.drill) ? (() => {
const dm = drillMeta(qq.drill)!, solvedD = (P.drills || []).includes(dm.id);
return (
<Appear i={1}>
<Tap onPress={() => { clearTimeout(offerT.current); setDrillOffer(null); setDrillOpen(dm.id); }} style={s.drillCard} accessibilityLabel="In einer kleinen Übung ausprobieren">
<View style={s.drillIc}><Ionicons name={dm.icon as any} size={20} color={C.onAccent} /></View>
<View style={{ flex: 1 }}>
<Text style={s.drillK}>{solvedD ? 'ÜBUNG GELÖST' : 'JETZT SELBST AUSPROBIEREN'}</Text>
<Text style={s.drillT}>{dm.title}</Text>
</View>
{solvedD ? <Ionicons name="checkmark-circle" size={22} color={C.mint} /> : <View style={s.drillXp}><Text style={s.drillXpT}>+{DRILL_XP} XP</Text></View>}
<Ionicons name="chevron-forward" size={18} color={C.mute} />
</Tap>
</Appear>
);
})() : null}
{(ok || bad) && <RiseIn delay={240} from={14}><Btn t={bad && hearts <= 0 ? 'Quiz beenden' : qi < cur.quiz.length - 1 ? 'Weiter' : busy ? 'Wird gespeichert …' : 'Lektion abschließen'} off={busy} go={nextQ} /></RiseIn>}
</View>
</View>
);
} else if (scr === 'glossary') {
body = <GlossaryScreen onBack={() => setScr('home')} seen={P.terms || []} />;
} else if (scr === 'ach') {
body = <AchievementsScreen onBack={() => setScr('home')} ctx={{ P, xp, lessonTotal: LESSONS.length, t: store.tradeStats ?? undefined }} unlocked={P.ach || []} />;
} else {
// Lektion geschafft: XP und Münzen erscheinen direkt. Schatztruhen gibt es nur an ihrem Platz im Lernpfad,
// hier steht höchstens ein Hinweis, wenn direkt nach dieser Lektion eine wartet.
const loot = gain > 0 || gainCoins > 0;
const mileHere = CHAPTERS.flatMap((ch) => ch.miles).find((m) => m.kind === 'chest' && m.after === cur.id && !(P.chests || []).includes(m.id));
// Kapitel eben fertig geworden: Dafür gibt es Spielgeld unter „Märkte“ (lib/realMarket.ts, playBudget)
const chHere = CHAPTERS.find((ch) => ch.lessons.includes(cur.id));
const chapterGift = LOCAL_MODE && realOpen && firstDone && !!chHere && chHere.lessons.every(isDone);
body = (
<Appear>
<Text style={[s.hi, { textAlign: 'center', marginTop: 6 }]}>Lektion geschafft!</Text>
<Text style={[s.sub, { textAlign: 'center' }]}>{!loot ? 'Diese Lektion hast du heute schon wiederholt.' : 'Stark! Das hast du dir verdient.'}</Text>
{loot ? (
<RewardRow
rewards={[
...(gain > 0 ? [{ icon: 'flash', color: C.lime, ink: C.onLime, value: gain, label: 'XP' }] : []),
...(gainCoins > 0 ? [{ icon: 'cash', color: '#FFC94A', ink: '#3A2600', value: gainCoins, label: 'Münzen' }] : []),
]}
/>
) : <View style={s.emoji}><Ionicons name="checkmark-done-circle" size={72} color={C.mint} /></View>}
<FadeUp i={1}>
{gain > 0 && isDone(cur.id) && gain < cur.xp && <Text style={[s.sub, { textAlign: 'center', marginTop: 10 }]}>Wiederholen bringt einmal am Tag Übungs-XP.</Text>}
<View style={[s.card, { marginTop: 18, justifyContent: 'center' }]}><Text style={[s.p, { textAlign: 'center', marginTop: 0 }]}>{cur.reward}</Text></View>
{mileHere ? (
<Tap onPress={() => go('path')} style={s.ttOffer} accessibilityLabel="Zur Schatztruhe im Lernpfad">
<View style={[s.ttOfferIc, { backgroundColor: '#FFC94A' }]}><Ionicons name="gift" size={24} color="#3A2600" /></View>
<View style={{ flex: 1 }}>
<Text style={s.ttOfferK}>Bonus im Lernpfad</Text>
<Text style={s.ttOfferT}>Eine Schatztruhe wartet</Text>
<Text style={s.ttOfferS}>Sie steht im Lernpfad direkt nach dieser Lektion.</Text>
</View>
<Ionicons name="chevron-forward" size={26} color={C.green} />
</Tap>
) : null}
{chapterGift ? (
<Tap onPress={() => openMarket(null)} style={s.ttOffer} accessibilityLabel="Spielgeld unter Märkte ansehen">
<View style={[s.ttOfferIc, { backgroundColor: C.deep }]}><Ionicons name="wallet" size={24} color={C.lime} /></View>
<View style={{ flex: 1 }}>
<Text style={s.ttOfferK}>Kapitel geschafft</Text>
<Text style={s.ttOfferT}>+{BUDGET_STEP} € Spielgeld</Text>
<Text style={s.ttOfferS}>Liegt jetzt unter „Märkte“ für dich bereit.</Text>
</View>
<Ionicons name="chevron-forward" size={26} color={C.green} />
</Tap>
) : null}
{/* Lektion und Übung hängen zusammen: Passt eine Zeitreise-Mission zu dieser Lektion, wird sie hier angeboten */}
{LOCAL_MODE && MISSIONS.filter((mi) => mi.lesson === cur.id).map((mi) => (
<Tap key={mi.id} onPress={() => { setScr('home'); setTab('depot'); setTimeout(() => setTtReq({ n: Date.now(), id: mi.id }), 450); }} style={s.ttOffer} accessibilityLabel={'Zeitreise: ' + mi.n}>
<View style={[s.ttOfferIc, { backgroundColor: mi.c[0] }]}><Ionicons name={mi.icon as any} size={24} color="#fff" /></View>
<View style={{ flex: 1 }}>
<Text style={s.ttOfferK}>{(P.missions || {})[mi.id] ? 'Zeitreise-Mission' : 'Neue Zeitreise-Mission frei!'}</Text>
<Text style={s.ttOfferT}>{mi.n}</Text>
<Text style={s.ttOfferS}>{mi.pitch}</Text>
</View>
<Ionicons name="play-circle" size={30} color={C.green} />
</Tap>
))}
{/* Echte Kurse nur dort anbieten, wo sie zur Lektion passen (lib/starters.ts), und dann gleich beim richtigen Wert */}
{(() => {
if (!LOCAL_MODE) return <Btn t="An echten Märkten ausprobieren" go={() => { setScr('home'); setTab('markets'); }} />;
const real = realOpen ? marketFor(cur.id) : null;
return real ? <Btn t={real.label} go={() => openMarket(real.key)} /> : null;
})()}
<Btn t="Zurück zur Übersicht" alt go={() => setScr('home')} />
</FadeUp>
</Appear>
);
}

const fadeKey = tab + (inst || '') + scr;
const prevAt = LEVELS[lvl - 1].at, nextAt = LEVELS[lvl]?.at;
const progress = nextAt ? ((xp - prevAt) / (nextAt - prevAt)) * 100 : 100;
const navProps = {
active: (hubReq?.screen === 'story' ? 'story' : hubReq?.screen === 'profile' ? 'profile' : hubReq?.screen === 'set' ? 'settings' : tab === 'markets' ? (dest === 'watch' ? 'watch' : 'markets') : tab === 'depot' ? (dest === 'history' ? 'history' : 'depot') : scr === 'ach' ? 'ach' : scr === 'lesson' || scr === 'quiz' || scr === 'reward' || dest === 'path' ? 'path' : 'home') as NavId,
onSelect: go,
name: P.name || store.user?.displayName || store.user?.username || 'Konto',
avatar: P.avatar || 'fox',
badge: P.badge || '',
levelName: LEVELS[lvl - 1].n,
level: lvl,
progress,
xpLabel: nextAt ? xp + ' / ' + nextAt + ' XP' : xp + ' XP',
};
return (
<SafeAreaView style={[s.page, { flexDirection: 'row' }]} edges={wide ? ['top', 'bottom'] : ['top', 'bottom']}>
{wide && <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} {...navProps} />}
<View style={{ flex: 1 }}>
{!wide && <MobileBar title={navProps.active ? NAV_LABEL[navProps.active] : 'Divito'} onOpen={() => setDrawer(true)} right={tab === 'learn' && scr === 'home' ? <RankPill P={P} onPress={openRanks} /> : null} />}
<ScreenFade k={fadeKey}>
<ScrollView key={fadeKey} ref={scrollRef} scrollEnabled={!drawer} stickyHeaderIndices={tab === 'learn' && scr === 'home' ? [7] : undefined} onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={64} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: !wide && scr === 'home' ? 112 : 56, width: '100%', maxWidth: 760, alignSelf: 'center' }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>{Array.isArray(body) ? body : <><TopGlow color={C.glow} a={C.glowA} />{body}</>}</ScrollView>
</ScreenFade>
{!wide && scr === 'home' && <BottomTabs active={tab === 'depot' ? 'depot' : tab === 'markets' ? 'markets' : 'learn'} onSelect={go} />}
{!wide && <Drawer open={drawer} onClose={() => setDrawer(false)} {...navProps} />}
<LevelSheet show={lvOpen} onClose={() => setLvOpen(false)} xp={xp} lvl={lvl} />
{/* Diese Fenster erscheinen nacheinander und nie über einem anderen offenen Fenster (overlayFree) */}
<LevelUp info={overlayFree ? up : null} onClose={() => setUp(null)} />
<TermSheetHost onSeen={seenTerm} onOpen={onTerm} />
<AchPopup list={overlayFree && !up ? achPop : null} onClose={() => setAchPop(null)} />
<NoHearts show={noHearts && hearts <= 0 && overlayFree && !(tab === 'learn' && scr === 'quiz' && bad) && !up && !(achPop && achPop.length)} ms={HP.ms} coins={P.coins} price={HEART_PRICE}
onClose={() => setNoHearts(false)}
onBuy={async () => { const r = await act.shop(HEART_ITEM); if (r) { Hearts.fill(); setNoHearts(false); showToast('Leben aufgefüllt!'); } }}
onShop={() => { setNoHearts(false); setTab('learn'); setTimeout(() => setHubReq({ n: Date.now(), screen: 'shop' }), 500); }}
onMarkets={LOCAL_MODE && realOpen ? () => { setNoHearts(false); setInst(null); setTab('markets'); } : undefined} />
{/* Mini-Übungen: Das Angebot wartet, solange eine Worterklärung offen ist, und kommt nie über die schon offene Übung */}
<DrillOffer id={termOpen || drillOpen ? null : offer} solved={(P.drills || []).includes(offer || '')}
onStart={() => { const d = drillOffer; setDrillOffer(null); setTimeout(() => setDrillOpen(d), 380); }} onLater={() => setDrillOffer(null)} />
<DrillSheet id={drillOpen} solvedBefore={(P.drills || []).includes(drillOpen || '')} onClose={() => setDrillOpen(null)}
onSolved={async (id) => { const r = await act.drill(id); return r ? r.events.xp : null; }} />
<BossFight show={boss} onClose={() => setBoss(false)} getPool={bossPool} P={P} onResult={act.boss} onSeen={seenTerm} scope={bossScope?.label}
price={HEART_PRICE} onRefill={async () => { const r = await act.shop(HEART_ITEM); if (!r) return false; Hearts.fill(); return true; }} />
<ChestModal show={!!chestMile} load={() => claimChest(chestMile)} onClose={() => setChestMile(null)} />
<Confetti k={burst} />
{toastMsg ? <View pointerEvents="none" style={[s.pathToast, !wide && scr === 'home' && { bottom: 104 }]}><Text style={s.pathToastT}>{toastMsg}</Text></View> : null}
</View>
</SafeAreaView>
);
}

const mkS = () => StyleSheet.create({
page: { flex: 1, backgroundColor: C.bg },
quick: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, ...lift },
depotQ: { marginTop: 10, borderWidth: 2, borderColor: '#8B5CF6' },
quickIc: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
goal: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10, marginBottom: 4, ...lift },
goalIc: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
quickT: { fontSize: 16, fontWeight: '800', color: C.ink, letterSpacing: -0.2 },
quickS: { fontSize: 12.5, color: C.mute, fontWeight: '600', marginTop: 1 },
topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
pathToast: { position: 'absolute', bottom: 24, left: 24, right: 24, alignItems: 'center' },
pathToastT: { backgroundColor: C.pill, color: '#fff', fontSize: 14.5, fontWeight: '800', borderRadius: 99, paddingVertical: 10, paddingHorizontal: 18, overflow: 'hidden', textAlign: 'center' },
back: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', ...lift },
top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
word: { fontSize: 24, fontWeight: '800', letterSpacing: -0.6, color: C.ink },
chip: { backgroundColor: C.card, paddingVertical: 7, paddingHorizontal: 13, borderRadius: 99, borderWidth: 1, borderColor: C.line },
chipT: { fontWeight: '800', color: C.ink, fontSize: 14 },
hi: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6, color: C.ink }, hiSide: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 0 },
sub: { fontSize: 14.5, color: C.mute, fontWeight: '600', marginTop: 2, lineHeight: 20 },
secT: { fontSize: 20, fontWeight: '900', color: C.ink, letterSpacing: -0.4 },
card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 12, ...lift },
cardT: { fontSize: 17, fontWeight: '800', color: C.ink, letterSpacing: -0.3 },
ic: { width: 50, height: 50, borderRadius: 16, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
logo: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
logoT: { color: '#fff', fontWeight: '900', fontSize: 19 },
buy: { backgroundColor: C.pill, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12 },
buyT: { color: C.lime, fontWeight: '800' },
btn: { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 16, ...btnLift },
btnAlt: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, shadowOpacity: 0, elevation: 0 },
btnT: { color: C.onAccent, fontSize: 16, fontWeight: '700' },
note: { textAlign: 'center', color: C.mute, fontSize: 12.5, marginTop: 16 },
bar: { height: 12, backgroundColor: C.line, borderRadius: 9, overflow: 'hidden', marginBottom: 6 },
fill: { height: '100%', backgroundColor: C.deep, borderRadius: 9 },
emoji: { alignSelf: 'center', width: 132, height: 132, borderRadius: 40, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', marginVertical: 22, ...lift },
h2: { fontSize: 24, fontWeight: '800', color: C.ink, letterSpacing: -0.5, lineHeight: 30 },
p: { fontSize: 17, lineHeight: 25, color: C.ink, marginTop: 12, opacity: 0.8 },
opt: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderRadius: 18, padding: 14, marginTop: 10 },
letter: { width: 30, height: 30, borderRadius: 10, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
letterT: { fontWeight: '900', color: C.ink },
optT: { flex: 1, fontSize: 16.5, color: C.ink, fontWeight: '600' },
fb: { fontWeight: '800', marginTop: 16, fontSize: 16 },
drillCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1.5, borderColor: C.accent, padding: 12, marginTop: 14 },
drillIc: { width: 40, height: 40, borderRadius: 13, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
drillK: { color: C.mute, fontSize: 11, fontWeight: '800', letterSpacing: 1.1 },
drillT: { color: C.ink, fontSize: 16, fontWeight: '900', marginTop: 1 },
drillXp: { backgroundColor: C.accent, borderRadius: 99, paddingVertical: 4, paddingHorizontal: 9 },
drillXpT: { color: C.onAccent, fontSize: 12.5, fontWeight: '900' },
xp: { textAlign: 'center', fontSize: 30, fontWeight: '900', color: C.green, marginTop: 6 },
total: { backgroundColor: C.deep, borderRadius: 24, padding: 18, marginTop: 16, ...lift },
totalL: { color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
totalN: { color: '#fff', fontSize: 42, fontWeight: '900', letterSpacing: -1.5, marginVertical: 2 },
toast: { position: 'absolute', top: 56, left: 16, right: 16, backgroundColor: C.pill, borderRadius: 16, padding: 16, ...floatLift },
// Angebot der passenden Zeitreise-Mission nach einer Lektion
ttOffer: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 22, borderWidth: 2, borderColor: C.accent, padding: 14, marginTop: 14 },
ttOfferIc: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
ttOfferK: { color: C.green, fontSize: 12.5, fontWeight: '900' },
ttOfferT: { color: C.ink, fontSize: 17, fontWeight: '900', marginTop: 1 },
ttOfferS: { color: C.mute, fontSize: 13.5, lineHeight: 18, marginTop: 2 },
toastT: { color: '#fff', fontWeight: '700', fontSize: 15.5, lineHeight: 21 },
sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, alignItems: 'center' },
});

let s: any;
onStyles(() => { s = mkS(); });
