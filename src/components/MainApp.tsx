'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { router, usePathname } from 'expo-router';
import { BackHandler, Animated, Dimensions, Easing, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { Avatar, Badge, Choice, Flame, QC, XPBar, Hub, THEMES, Text } from './Extras';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, cardPal, feedback, onStyles, sound } from '../lib/feedback';
import { useDevMode } from '../lib/devMode';
import { HEART_PRICE, HEART_REGEN_MS, HEARTS_MAX, HINT_PRICE } from '../lib/gameConfig';
import { btnLift, floatLift, lift } from '../lib/surface';
import { SpringPressable as Tap } from './Spring';
import { LESSONS, type MC } from './Lessons';
import { GText, GlossaryScreen, TermSheetHost } from './Glossary';
import { AchievementsScreen, AchPopup } from './Achievements';
import { QuestionBody, Q_LABEL, qType } from './Questions';
import { ReminderRow } from './Reminder';
import { syncReminders } from '../lib/reminders';
import { money, sign } from '../lib/format';
import { ACH } from '../lib/achievements';
import { GLOSSARY } from '../lib/glossary';
import BossFight from './Boss';
import { resumeText, savedValid } from '../lib/progress';
import { ChapterBanner, ChapterTabs, NextBanner, PathMap } from './PathMap';
import { GEO, buildChapters, buildNodes, chapterStats, currentChapter, unlocked } from '../lib/chapters';
import type { PNode } from '../lib/chapters';
import Depot from './Depot';
import { LevelSheet, LevelUp } from './Levels';
import { LEVELS, levelOf } from '../lib/levels';
import { useDepot } from '../lib/depotStore';
import { usePortfolio } from '../lib/portfolio';
import { today, type ProfileStore } from '../lib/store';
import type { LearnResult, ServerConfig } from '../lib/api';
import { Markets } from './Markets';
import { InstrumentScreen } from './Instrument';
import { PortfolioScreen } from './Portfolio';
import { Drawer, MobileBar, NAV_LABEL, Sidebar, type NavId } from './Nav';
import { NAV_PATH, navFromPath } from '../lib/routes';

const buzz = (k: 'l' | 'ok' | 'bad' = 'l') => (k === 'l' ? feedback.tap() : k === 'ok' ? feedback.ok() : feedback.bad());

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
<Stop offset="0" stopColor="#D7F26B" stopOpacity="0.45" />
<Stop offset="1" stopColor="#D7F26B" stopOpacity="0" />
</LinearGradient>
</Defs>
<Line x1="0" x2={w} y1={base} y2={base} stroke="rgba(255,255,255,0.25)" strokeDasharray="4 5" />
{P.length > 1 && <Path d={d + ` L${L.x} ${h} L${P[0].x} ${h} Z`} fill="url(#fill)" />}
<Path d={d} stroke="#D7F26B" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
<Circle cx={L.x} cy={L.y} r={7} fill="#fff" stroke="#D7F26B" strokeWidth={3} />
</Svg>
);
}

function Confetti({ k }: { k: number }) {
const P = useRef(Array.from({ length: 40 }, (_, i) => ({ v: new Animated.Value(0), x: Math.random() * W, dx: (Math.random() - 0.5) * 140, d: 1400 + Math.random() * 1300, c: [C.lime, C.sun, C.coral, C.mint, '#fff'][i % 5], r: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 400), w: 7 + Math.random() * 8 }))).current;
useEffect(() => { if (k) P.forEach((p) => { p.v.setValue(0); Animated.timing(p.v, { toValue: 1, duration: p.d, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(); }); }, [k]);
if (!k) return null;
return (
<View pointerEvents="none" style={StyleSheet.absoluteFill}>
{P.map((p, i) => (
<Animated.View key={i} style={{ position: 'absolute', top: 0, left: p.x, width: p.w, height: p.w * 1.6, borderRadius: 2, backgroundColor: p.c, opacity: p.v.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }), transform: [{ translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [-30, H] }) }, { translateX: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) }, { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', p.r + 'deg'] }) }] }} />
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

const PAL = () => cardPal();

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
return (
<View style={{ height: 168, borderRadius: 18, backgroundColor: color, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginTop: 8 }}>
<View style={[dot, { width: 220, height: 220, borderRadius: 110, top: -90, right: -50 }]} />
<Animated.View style={{ transform: [{ scale: pop }, { translateY: fl.interpolate({ inputRange: [0, 1], outputRange: [2, -3] }) }] }}>
<View style={{ width: 118, height: 118, borderRadius: 59, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderBottomWidth: 5, borderBottomColor: 'rgba(0,0,0,0.12)' }}>
<Ionicons name={icon} size={62} color={color} />
</View>
</Animated.View>
</View>
);
}

// Zurück-Pfeil oben links: springt direkt zur Startseite. Der Stand der Lektion bleibt dabei gespeichert.
const BackBtn = ({ onPress }: any) => (
<Tap onPress={onPress} style={s.back}><Ionicons name="chevron-back" size={28} color={C.ink} /></Tap>
);

export default function MainApp({ store, cfg, onLogout }: { store: ProfileStore; cfg: ServerConfig; onLogout: () => void }) {
const devOn = useDevMode();
const P: any = store.profile!;
const upd = store.update, act = store.act;
const level = P.level || 1;
const xp: number = P.xp || 0;
const { width: winW } = useWindowDimensions();
const wide = winW >= 960;
const pathname = usePathname();
const pathRef = useRef(pathname);
pathRef.current = pathname;
const destRef = useRef<NavId>('home');
const opened = navFromPath(pathname) ?? 'home';
const [collapsed, setCollapsed] = useState(false);
const [drawer, setDrawer] = useState(false);
const [dest, setDest] = useState<NavId>(opened);
const [hubReq, setHubReq] = useState<{ n: number; screen: 'story' | 'set' | 'profile' } | null>(opened === 'story' ? { n: 1, screen: 'story' } : opened === 'profile' ? { n: 1, screen: 'profile' } : opened === 'settings' ? { n: 1, screen: 'set' } : null);
const [tab, setTabRaw] = useState(opened === 'markets' || opened === 'watch' ? 'markets' : opened === 'depot' || opened === 'history' ? 'depot' : 'learn');
const [inst, setInst] = useState<string | null>(null); // geöffnetes Wertpapier (Märkte/Depot)
const [scen, setScen] = useState(false); // Übungs-Szenarien geöffnet
const [scr, setScr] = useState(opened === 'ach' ? 'ach' : 'home');
const [step, setStep] = useState(0);
const [pick, setPick] = useState<number | null>(null);
const [busy, setBusy] = useState(false);
const [gainCoins, setGainCoins] = useState(0);
const [heartLock, setHeartLock] = useState(false);
const [hintOn, setHintOn] = useState(false);
const [li, setLi] = useState(0); // welche Lektion läuft gerade
const [qi, setQi] = useState(0); // welche Quizfrage
const [gain, setGain] = useState(0); // XP, die es gerade gab
const [burst, setBurst] = useState(0);
const [lvOpen, setLvOpen] = useState(false); // Level-Fenster offen?
const [up, setUp] = useState<any>(null); // Level-Up-Glückwunsch
const dep = useDepot(act.apply); // Übungs-Szenario (bleibt beim Tab-Wechsel erhalten)
const pf = usePortfolio(true); // echtes Übungsdepot
const shake = useRef(new Animated.Value(0)).current;
const [ok, setOk] = useState(false); // aktuelle Quizfrage richtig gelöst?
const [bad, setBad] = useState(false); // letzter Versuch war falsch?
const mistakes = useRef(0); // Fehler in der laufenden Lektion (für das Abzeichen "Fehlerlos")
const [achPop, setAchPop] = useState<any[] | null>(null); // frisch freigeschaltete Abzeichen
const [boss, setBoss] = useState<string | null>(null); // Id des offenen Boss-Kampfs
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
if (ev.levelUp || fresh.length) feedback.levelUp();
}, [store.events?.n]);
// Fehler vom Server (zum Beispiel keine Verbindung) kurz anzeigen
useEffect(() => { if (store.notice) { showToast(store.notice); store.clearNotice(); } }, [store.notice]);
// Streak-Erinnerung neu planen (beim Start und wenn sich die Serie ändert)
useEffect(() => { syncReminders(P.streak); }, [P.streak]);
const go = (id: NavId) => {
setDest(id); setDrawer(false); setInst(null); setScen(false);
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
if (tab !== 'learn' && (inst || scen)) { setInst(null); setScen(false); return true; }
if (tab === 'learn' && scr !== 'home') { setScr('home'); return true; }
return false;
});
return () => h.remove();
}, [tab, scr, inst, scen, drawer]);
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
const isOpen = (k: number) => unlocked(k, LESSONS, isDone, !!P.unlockAll, P.bosses || []);
const nextK = LESSONS.findIndex((x, k) => isOpen(k) && !isDone(x.id));
// Gibt es für diese Lektion einen gemerkten Stand?
const hasSaved = (k: number) => savedValid((P.prog || {})[LESSONS[k].id], LESSONS[k].cards.length, LESSONS[k].quiz.length);
// Alle Quizfragen der freigeschalteten Lektionen (für den Boss-Fight)
const bossQs = () => LESSONS.filter((x, k) => isOpen(k)).flatMap((x) => x.quiz);

// ---------- Lernpfad: Kapitel, Knoten, Meilensteine (der gespeicherte Stand bleibt unverändert) ----------
// Gemerkter Stand einer Lektion: Text und Fortschritt von 0 bis 1
const savedInfo = (k: number) => {
const L = LESSONS[k], sv = (P.prog || {})[L.id];
if (!savedValid(sv, L.cards.length, L.quiz.length)) return null;
return { text: resumeText(sv, L.cards.length, L.quiz.length), prog: (sv.s === 'lesson' ? sv.step : L.cards.length + sv.qi) / (L.cards.length + L.quiz.length) };
};
const chapters = buildChapters(LESSONS.map((x) => x.id));
const pathCtx = { lessons: LESSONS, isOpen, isDone, nextK, saved: savedInfo, claimed: (P.chests || []) as string[] };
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
if (ci > 0 && !chStats[ci].open) {
  const prev = chapters[ci - 1];
  const gate = prev.miles.find((m) => m.kind === 'boss');
  const waiting = gate && prev.lessons.every((id) => isDone(id)) && !(P.bosses || []).includes(gate.id);
  buzz('bad'); showToast(waiting ? 'Zuerst den Boss am Ende von Kapitel ' + ci + ' schaffen.' : 'Schließe zuerst Kapitel ' + ci + ' ab.'); return;
}
setChap(id);
if (scrollY.current > chipsY.current) scrollRef.current?.scrollTo({ y: chipsY.current, animated: true }); // Pfad ab dem Kapitel-Banner zeigen
};
// Lernpfad zurücksetzen (Entwickler-Knopf): Speicher wird geleert, die Anzeige springt sofort auf den Start
const resetPath = async () => {
if (!(await act.resetPath())) return false;
setLi(0); setStep(0); setQi(0); setPick(null); setOk(false); setBad(false); setHeartLock(false);
setScr('home'); setChap(null); setUp(null); setAchPop(null); mistakes.current = 0;
scrollRef.current?.scrollTo({ y: 0, animated: false });
return true;
};
// Schatztruhe öffnen: einmalig Münzen (der Server prüft, ob sie schon offen ist)
const claimChest = async (mile: any) => {
if ((P.chests || []).includes(mile.id)) return;
const r = await act.claimChest(mile.id);
if (!r) return;
sound('coin'); setBurst((b) => b + 1);
showToast('Bonus: +' + r.events.coins + ' Münzen');
};
// Aus Märkten oder Depot direkt zur passenden Lektion
const learnLesson = (id: string) => {
const k = LESSONS.findIndex((x) => x.id === id);
setTab('learn');
if (k >= 0 && isOpen(k)) start(k);
else showToast('Diese Lektion schaltest du im Lernpfad frei.');
};
// Antippen eines Knotens im Pfad
const onNode = (nd: PNode) => {
if (nd.kind === 'lesson') {
if (nd.state === 'locked' || nd.state === 'soon') { buzz('bad'); showToast(nd.state === 'soon' ? 'Diese Lektion kommt bald.' : nd.sub); return; }
start(nd.k as number); // der gewohnte Lektions-Screen, inklusive Zurück-Pfeil und gemerktem Stand
return;
}
if (nd.state === 'locked') { buzz('bad'); showToast('Schließe zuerst die Lektion davor ab.'); return; }
if (nd.kind === 'boss' && nd.mile) { if ((P.hearts ?? HEARTS_MAX) <= 0) { setHeartLock(true); return; } setBoss(nd.mile.id); return; }
if (nd.state === 'claimed') { showToast('Diese Truhe hast du schon geöffnet.'); return; }
claimChest(nd.mile);
};
const cur = LESSONS[li];
const qq = cur.quiz[qi] || cur.quiz[0];
const steps = cur.cards.length + cur.quiz.length;

// Falsche Antwort (egal welcher Fragetyp): Vibration, ein Herz weniger, Karte wackelt
const lives = Number.isInteger(P.hearts) ? P.hearts : HEARTS_MAX;
useEffect(() => {
if (lives >= HEARTS_MAX) return;
const left = Math.max(1000, HEART_REGEN_MS - (Date.now() - (P.heartAt || Date.now())));
const id = setTimeout(() => { act.reload(); }, left + 500);
return () => clearTimeout(id);
}, [lives, P.heartAt]);
const wrong = () => {
buzz('bad'); setBad(true); mistakes.current++;
if (scr === 'quiz') upd({ prog: { ...(P.prog || {}), [cur.id]: { s: 'quiz', step: 0, qi, m: mistakes.current } } }); // Fehlerzahl mitspeichern
act.loseHeart();
if (!isDone(cur.id) && lives <= 1) setHeartLock(true);
Animated.sequence([9, -9, 6, -6, 0].map((x) => Animated.timing(shake, { toValue: x, duration: 55, useNativeDriver: true }))).start();
};
// Richtige Antwort: Konfetti, die Frage gilt als gelöst
const right = () => { buzz('ok'); setBurst((b) => b + 1); setBad(false); setOk(true); };
const answer = (i: number) => { setPick(i); if (i === (qq as MC).a) right(); else wrong(); };
// Lektion starten. Wer früher mittendrin aufgehört hat, macht genau dort weiter (Karte oder Quizfrage)
const start = (k: number) => {
const L = LESSONS[k];
if (!isDone(L.id) && lives <= 0) { setHeartLock(true); return; }
const sv = (P.prog || {})[L.id], back = savedValid(sv, L.cards.length, L.quiz.length);
setLi(k); setPick(null); setOk(false); setBad(false);
setStep(back && sv.s === 'lesson' ? sv.step : 0); setQi(back && sv.s === 'quiz' ? sv.qi : 0);
mistakes.current = back ? sv.m || 0 : 0;
setScr(back ? sv.s : 'lesson');
};
// Lektion abschließen: XP, Münzen, Streak und Tagesziel bucht der Server. Bei Fehler bleibt man im Quiz und kann es nochmal senden.
const finish = async () => {
if (busy) return;
setBusy(true);
const r = await act.completeLesson(cur.id, mistakes.current);
setBusy(false);
if (!r) return;
setGain(r.events.xp); setGainCoins(r.events.coins);
setChap(null); // danach wieder das Kapitel der nächsten Lektion zeigen
setScr('reward'); setBurst((b) => b + 1);
};
const nextQ = () => { if (qi < cur.quiz.length - 1) { setQi(qi + 1); setPick(null); setOk(false); setBad(false); } else finish(); };
// Glossar: merkt sich, welche Begriffe schon nachgeschlagen wurden
const seenTerm = (id: string) => { const t: string[] = P.terms || []; if (!t.includes(id)) upd({ terms: [...t, id] }); };

let body;
if (tab !== 'learn' && inst) {
body = <InstrumentScreen key={inst} k={inst} cfg={cfg} portfolio={pf.p} onBack={() => setInst(null)} onTraded={onTraded} onLearn={learnLesson} onEvents={act.apply} onReload={() => { pf.reload(); }} />;
} else if (tab === 'markets') {
body = <Markets cfg={cfg} open={openInst} watchFirst={dest === 'watch'} />;
} else if (tab === 'depot' && scen) {
body = (
<>
<View style={s.topRow}><BackBtn onPress={() => setScen(false)} /><Text style={s.sub}>Übungs-Szenarien · simulierte Kurse</Text></View>
<View style={{ height: 14 }} />
<Depot dep={dep} onLearn={() => setTab('learn')} />
</>
);
} else if (tab === 'depot') {
body = <PortfolioScreen store={pf} onOpen={openInst} onLearn={learnLesson} onMarkets={() => setTab('markets')} onScenarios={() => setScen(true)} expandHistory={dest === 'history'} onHistoryLayout={(pageY: number) => {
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
{wide ? <View /> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Logo /><Text style={s.word}>Divito</Text></View>}
<Flame n={P.streak} coins={P.coins} />
</Appear>,
<Appear key="hi" i={1}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={[s.hi, { flexShrink: 1 }]} numberOfLines={1}>Hi {store.user?.displayName || store.user?.username}</Text><Avatar id={P.avatar} size={36} />{P.badge ? <Badge id={P.badge} size={26} /> : null}</View><Text style={s.sub}>Bereit für die nächste Lektion?</Text></Appear>,
<Appear key="lv" i={2}>
<Tap onPress={() => setLvOpen(true)} style={[s.hero, { backgroundColor: THEMES[P.theme] || THEMES.wald, marginTop: 0 }]}>
<View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
<View><Text style={s.heroL}>LEVEL {lvl}</Text><Text style={s.heroT}>{LEVELS[lvl - 1].n}</Text></View>
<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="heart" size={22} color={C.coral} /><Text style={s.heroH}>{lives}</Text></View>
</View>
<View style={{ height: 14 }} />
<Bar p={LEVELS[lvl] ? Math.max(0, Math.min(100, ((xp - LEVELS[lvl - 1].at) / (LEVELS[lvl].at - LEVELS[lvl - 1].at)) * 100)) : 100} dark />
<View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
<Text style={s.heroL}>{LEVELS[lvl] ? xp + ' / ' + LEVELS[lvl].at + ' XP' : xp + ' XP · Höchstes Level'}</Text>
<View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Text style={s.heroL}>MEILENSTEINE</Text><Ionicons name="chevron-forward" size={14} color={C.lime} /></View>
</View>
</Tap>
</Appear>,
<Appear key="goal" i={2}>
<View style={s.goal}>
<View style={[s.goalIc, dayXp >= goal && { backgroundColor: C.mint }]}><Ionicons name={dayXp >= goal ? 'checkmark' : 'flag'} size={18} color={dayXp >= goal ? '#101612' : C.lime} /></View>
<View style={{ flex: 1 }}>
<View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={s.quickT}>Tagesziel</Text><Text style={s.quickS}>{Math.min(dayXp, goal)} / {goal} XP</Text></View>
<View style={{ marginTop: 6 }}><Bar p={Math.min(100, (dayXp / goal) * 100)} /></View>
<Text style={s.quickS}>{dayXp >= goal ? 'Geschafft! Deine Serie läuft weiter.' : 'Jede Lektion bringt dich näher. Ändern unter Mehr.'}</Text>
</View>
</View>
</Appear>,
<Appear key="geld" i={3}>
<Tap onPress={() => setTab('depot')} style={s.card}>
<View style={{ flex: 1 }}>
<Text style={s.quickT}>Spielgeld</Text>
<Text style={s.sub}>Lernspiel, keine Anlageberatung.</Text>
{pf.p ? <Text style={s.cardT}>{money(pf.p.total)} · <Text style={{ color: sign(pf.p.totalPnl) >= 0 ? C.mint : C.coral }}>{money(pf.p.totalPnl, 'EUR', { sign: true })}</Text></Text> : <Text style={s.sub}>Wert wird geladen.</Text>}
</View>
<Text style={s.quickT}>Zum Depot</Text>
</Tap>
</Appear>,
<Appear key="next" i={4}>
<NextBanner icon={nextK >= 0 ? LESSONS[nextK].icon : 'pie-chart'} label={nextK >= 0 ? (hasSaved(nextK) ? 'WEITER LERNEN' : 'JETZT LERNEN') : 'ALLES GESCHAFFT'} title={nextK >= 0 ? LESSONS[nextK].title : 'An echten Märkten üben'} sub={nextK >= 0 ? (savedInfo(nextK)?.text || LESSONS[nextK].min + ' Min · +' + LESSONS[nextK].xp + ' XP') : 'Wende dein Wissen mit echten Kursen an'} onPress={() => (nextK >= 0 ? start(nextK) : setTab('markets'))} />
</Appear>,
<Appear key="qk" i={4}>
<View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
<View style={{ flex: 1 }}>
<Tap onPress={() => setScr('glossary')} style={s.quick}>
<View style={s.quickIc}><Ionicons name="book" size={18} color={C.lime} /></View>
<View style={{ flex: 1 }}><Text style={s.quickT}>Glossar</Text><Text style={s.quickS}>{GLOSSARY.length} Begriffe</Text></View>
</Tap>
</View>
<View style={{ flex: 1 }}>
<Tap onPress={() => setScr('ach')} style={s.quick}>
<View style={s.quickIc}><Ionicons name="ribbon" size={18} color={C.lime} /></View>
<View style={{ flex: 1 }}><Text style={s.quickT}>Erfolge</Text><Text style={s.quickS}>{(P.ach || []).length} von {ACH.length}</Text></View>
</Tap>
</View>
</View>
</Appear>,
<View key="anchor" onLayout={(e) => { chipsY.current = e.nativeEvent.layout.y; if (dest === 'path') scrollRef.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 8), animated: true }); }} />,
// Index 8 in dieser Liste = die Kapitel-Tabs. Sie bleiben beim Scrollen oben kleben (siehe stickyHeaderIndices am ScrollView).
<ChapterTabs key="tabs" chapters={chapters} stats={chStats} activeId={actCh.id} onSelect={pickChapter} />,
<Appear key={'path-' + actCh.id} i={4}>
<ChapterBanner ch={actCh} n={actIdx + 1} stat={chStats[actIdx]} />
<PathMap nodes={pathNodes} onPress={onNode} />
</Appear>,
<Hub key="hub" P={P} upd={upd} act={act} cfg={cfg} user={store.user} onLogout={onLogout} settingsExtra={<ReminderRow streak={P.streak} />} onDevBoss={() => setBoss('boss-after-k5')} onBoss={() => { if ((P.hearts ?? HEARTS_MAX) <= 0) { setHeartLock(true); return; } const due = chapters.find((c) => { const mile = c.miles.find((m) => m.kind === 'boss'); return !!mile && c.lessons.every((id) => isDone(id)) && !(P.bosses || []).includes(mile.id); }); const mile = due?.miles.find((m) => m.kind === 'boss'); if (mile) setBoss(mile.id); else showToast('Ein Boss wartet nach jedem 5. Kapitel, sobald das Kapitel geschafft ist.'); }} onReset={resetPath} request={hubReq} onCloseHub={() => setHubReq(null)} />,
<Text key="note" style={s.note}>Geld kann man lernen.</Text>,
];
} else if (scr === 'lesson') {
const palettes = PAL(), l = cur.cards[step], pal = palettes[step % palettes.length], last = step >= cur.cards.length - 1;
body = (
<View key={step}>
<View style={s.topRow}><BackBtn onPress={() => setScr('home')} /><View style={{ flex: 1 }}><Bar p={((step + 1) / steps) * 100} /></View></View>
<Hero icon={l.e} color={pal[0]} edge={pal[1]} />
<Appear i={1}>
<View style={[s.chip, { alignSelf: 'flex-start', marginTop: 18, backgroundColor: pal[0], borderColor: pal[1] }]}><Text style={{ color: C.onDark, fontWeight: '800', fontSize: 12, letterSpacing: 1.2 }}>KARTE {step + 1} VON {cur.cards.length}</Text></View>
<Text style={[s.h2, { marginTop: 10 }]}>{l.t}</Text>
</Appear>
<Appear i={2} style={{ backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 16, marginTop: 14 }}>
<GText style={[s.p, { marginTop: 0, opacity: 1 }]}>{l.x}</GText>
</Appear>
<Appear i={3} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: pal[0] + '24', borderRadius: 18, padding: 14, marginTop: 12 }}>
<Ionicons name="bulb" size={24} color={pal[0]} />
<GText style={{ flex: 1, color: C.ink, fontWeight: '800', fontSize: 15.5, lineHeight: 21 }}>Merke: {l.fact}</GText>
</Appear>
<Appear i={4}>
<Tap onPress={() => { if (!last) { setStep(step + 1); return; } if (!isDone(cur.id) && lives <= 0) { setHeartLock(true); return; } setPick(null); setOk(false); setBad(false); setHintOn(false); setQi(0); setScr('quiz'); }} style={[s.btn, { backgroundColor: pal[0], borderBottomColor: pal[1] }]}>
<Text style={s.btnT}>{last ? 'Zum Quiz' : 'Weiter'}</Text>
</Tap>
</Appear>
</View>
);
} else if (scr === 'quiz') {
const kind = qType(qq);
body = (
<Appear key={qi}>
<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
<BackBtn onPress={() => setScr('home')} />
<View style={{ flex: 1 }}><Bar p={((cur.cards.length + qi + (ok ? 1 : 0)) / steps) * 100} /></View>
<View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Ionicons name="heart" size={20} color={C.coral} /><Text style={s.chipT}>{lives}</Text></View>
</View>
<View style={{ backgroundColor: C.deep, borderRadius: 24, padding: 22, marginTop: 14, shadowColor: '#06281C', shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 4 }}>
<Text style={{ color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.4 }}>{Q_LABEL[kind]}</Text>
<Text style={{ color: C.onDark, fontSize: 24, fontWeight: '900', lineHeight: 30, letterSpacing: -0.4, marginTop: 6 }}>{qq.q}</Text>
</View>
<Animated.View style={{ transform: [{ translateX: shake }], marginTop: 8 }}>
{kind === 'mc' ? (qq as MC).o.map((o, i) => (
<Choice key={o} letter={'ABCD'[i]} text={o} color={QC(i)[0]} edge={QC(i)[1]}
state={i === (qq as MC).a && ok ? 'ok' : pick === i ? 'bad' : ok ? 'dim' : ''} disabled={ok || heartLock} onPress={() => answer(i)} />
)) : <QuestionBody q={qq} onWrong={heartLock ? () => {} : wrong} onSolved={right} />}
</Animated.View>
{ok && <Text style={[s.fb, { color: C.mint }]}>Richtig! {qq.why}</Text>}
{bad && !ok && <Text style={[s.fb, { color: C.coral }]}>Nicht ganz, noch {lives} Leben.</Text>}
{hintOn && <Text style={[s.fb, { color: C.ink }]}>Hinweis: {qq.hint}</Text>}
{!ok && !hintOn && <Tap onPress={async () => { const r = await act.useHint(); if (r) setHintOn(true); }} style={[s.card, { marginTop: 12 }]}><Text style={[s.p, { marginTop: 0 }]}>{P.hints > 0 ? 'Hinweis zeigen (' + P.hints + ' übrig)' : 'Hinweis für ' + HINT_PRICE + ' Münzen'}</Text></Tap>}
{ok && <Btn t={qi < cur.quiz.length - 1 ? 'Weiter' : busy ? 'Wird gespeichert …' : 'Lektion abschließen'} off={busy} go={nextQ} />}
</Appear>
);
} else if (scr === 'glossary') {
body = <GlossaryScreen onBack={() => setScr('home')} seen={P.terms || []} />;
} else if (scr === 'ach') {
body = <AchievementsScreen onBack={() => setScr('home')} ctx={{ P, d: dep.d ?? null, xp, lessonTotal: LESSONS.length, t: store.tradeStats ?? undefined }} unlocked={P.ach || []} />;
} else {
body = (
<Appear>
<View style={s.emoji}><Ionicons name="trophy" size={72} color={C.sun} /></View>
<Text style={[s.hi, { textAlign: 'center' }]}>Lektion geschafft!</Text>
<Text style={s.xp}>{gain > 0 ? '+' + gain + ' XP' : 'Schon geschafft!'}</Text>
{gainCoins > 0 && <Text style={[s.sub, { textAlign: 'center' }]}>+{gainCoins} Münzen</Text>}
{gain > 0 && isDone(cur.id) && gain < cur.xp && <Text style={[s.sub, { textAlign: 'center' }]}>Wiederholen bringt einmal am Tag Übungs-XP.</Text>}
<View style={[s.card, { marginTop: 18, justifyContent: 'center' }]}><Text style={[s.p, { textAlign: 'center', marginTop: 0 }]}>{cur.reward}</Text></View>
{(P.owned || []).includes('vertiefung') && <View style={{ backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 12 }}><Text style={s.quickT}>Vertiefung</Text>{cur.cards.map((c) => <Text key={c.fact} style={s.p}>{c.fact}</Text>)}</View>}
<Btn t="An echten Märkten ausprobieren" go={() => { setScr('home'); setTab('markets'); }} />
<Btn t="Zurück zur Übersicht" alt go={() => setScr('home')} />
</Appear>
);
}

const fadeKey = tab + (inst || '') + (scen ? ':s' : '') + scr;
const prevAt = LEVELS[lvl - 1].at, nextAt = LEVELS[lvl]?.at;
const progress = nextAt ? ((xp - prevAt) / (nextAt - prevAt)) * 100 : 100;
const navProps = {
active: (hubReq?.screen === 'story' ? 'story' : hubReq?.screen === 'profile' ? 'profile' : hubReq?.screen === 'set' ? 'settings' : tab === 'markets' ? (dest === 'watch' ? 'watch' : 'markets') : tab === 'depot' ? (dest === 'history' ? 'history' : 'depot') : scr === 'ach' ? 'ach' : scr === 'lesson' || scr === 'quiz' || scr === 'reward' || dest === 'path' ? 'path' : 'home') as NavId,
onSelect: go,
name: store.user?.displayName || store.user?.username || 'Konto',
avatar: P.avatar || 'fox',
levelName: LEVELS[lvl - 1].n,
level: lvl,
progress,
xpLabel: nextAt ? xp + ' / ' + nextAt + ' XP' : xp + ' XP',
};
return (
<SafeAreaView style={[s.page, { flexDirection: 'row' }]} edges={wide ? ['top', 'bottom'] : ['top', 'bottom']}>
{wide && <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} {...navProps} />}
<View style={{ flex: 1 }}>
{!wide && <MobileBar title={navProps.active ? NAV_LABEL[navProps.active] : 'Divito'} onOpen={() => setDrawer(true)} />}
{devOn && <View style={{ backgroundColor: C.badBg, paddingVertical: 8, paddingHorizontal: 16 }}><Text style={{ color: C.ink, fontWeight: '800' }}>Entwicklermodus ist an. Das ist kein normaler Lernstand.</Text></View>}
<ScreenFade k={fadeKey}>
<ScrollView key={fadeKey} ref={scrollRef} scrollEnabled={!drawer} stickyHeaderIndices={tab === 'learn' && scr === 'home' ? [8] : undefined} onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={64} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40, width: '100%', maxWidth: 760, alignSelf: 'center' }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{body}</ScrollView>
</ScreenFade>
{!wide && <Drawer open={drawer} onClose={() => setDrawer(false)} {...navProps} />}
<LevelSheet show={lvOpen} onClose={() => setLvOpen(false)} xp={xp} lvl={lvl} />
<LevelUp info={boss ? null : up} onClose={() => setUp(null)} />
<TermSheetHost onSeen={seenTerm} />
<AchPopup list={up || boss ? null : achPop} onClose={() => setAchPop(null)} />
<BossFight show={!!boss} bossId={boss} lives={lives} onClose={() => setBoss(null)} getQs={bossQs} P={P} onResult={act.boss} onLife={act.loseHeart} />
{heartLock ? <View style={s.heartBox}>
<Text style={s.h2}>Keine Herzen mehr</Text>
<Text style={s.p}>Neue Lektionen, neue Quiz und Bosse warten. Glossar, Depot und schon geschaffte Lektionen bleiben offen.</Text>
<Text style={s.p}>{lives >= HEARTS_MAX ? 'Die Herzen sind voll.' : 'Nächstes Herz in ' + Math.floor(Math.max(0, HEART_REGEN_MS - (Date.now() - (P.heartAt || Date.now()))) / 60000) + ' Min.'}</Text>
<Text style={s.p}>Du kannst warten, eine geschaffte Lektion zu Ende wiederholen oder ein Herz für {HEART_PRICE} Münzen kaufen.</Text>
<Tap onPress={async () => { const r = await act.shop('heart'); if (r && r.profile.hearts > 0) setHeartLock(false); }} style={s.btn}><Text style={s.btnT}>Herz für {HEART_PRICE} Münzen</Text></Tap>
<Tap onPress={() => { const k = LESSONS.findIndex((l) => isDone(l.id)); setHeartLock(false); if (k >= 0) start(k); else showToast('Wiederholen geht, sobald du eine Lektion geschafft hast.'); }} style={[s.btn, s.btnAlt]}><Text style={[s.btnT, { color: C.ink }]}>Lektion wiederholen</Text></Tap>
<Tap onPress={() => setHeartLock(false)}><Text style={[s.p, { textAlign: 'center' }]}>Schließen</Text></Tap>
</View> : null}
<Confetti k={burst} />
{toastMsg ? <View pointerEvents="none" style={s.pathToast}><Text style={s.pathToastT}>{toastMsg}</Text></View> : null}
</View>
</SafeAreaView>
);
}

const mkS = () => StyleSheet.create({
page: { flex: 1, backgroundColor: C.bg },
quick: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, ...lift },
quickIc: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
goal: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, marginTop: 10, marginBottom: 4, ...lift },
goalIc: { width: 36, height: 36, borderRadius: 10, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
quickT: { fontSize: 16, fontWeight: '800', color: C.ink, letterSpacing: -0.2 },
quickS: { fontSize: 12.5, color: C.mute, fontWeight: '600', marginTop: 1 },
topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
pathToast: { position: 'absolute', bottom: 24, left: 24, right: 24, alignItems: 'center' },
heartBox: { position: 'absolute', left: 16, right: 16, bottom: 16, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 16 },
pathToastT: { backgroundColor: C.pill, color: C.onDark, fontSize: 14.5, fontWeight: '800', borderRadius: 99, paddingVertical: 10, paddingHorizontal: 18, overflow: 'hidden', textAlign: 'center' },
back: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center', ...lift },
top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
word: { fontSize: 24, fontWeight: '800', letterSpacing: -0.6, color: C.ink },
chip: { backgroundColor: C.card, paddingVertical: 7, paddingHorizontal: 13, borderRadius: 99, borderWidth: 1, borderColor: C.line },
chipT: { fontWeight: '800', color: C.ink, fontSize: 14 },
hi: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6, color: C.ink },
sub: { fontSize: 14.5, color: C.mute, fontWeight: '600', marginTop: 2, lineHeight: 20 },
hero: { backgroundColor: C.deep, borderRadius: 16, padding: 18, marginTop: 18, marginBottom: 6, borderWidth: 1, borderColor: C.line },
heroL: { color: C.lime, fontSize: 11, fontWeight: '700', letterSpacing: 1.1 },
heroT: { color: C.onDark, fontSize: 22, fontWeight: '700', letterSpacing: -0.4, marginTop: 2 },
heroH: { color: C.onDark, fontSize: 20, fontWeight: '800' },
card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 12, ...lift },
cardT: { fontSize: 17, fontWeight: '800', color: C.ink, letterSpacing: -0.3 },
ic: { width: 50, height: 50, borderRadius: 16, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
logo: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
logoT: { color: C.onDark, fontWeight: '900', fontSize: 19 },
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
xp: { textAlign: 'center', fontSize: 30, fontWeight: '900', color: C.green, marginTop: 6 },
total: { backgroundColor: C.deep, borderRadius: 24, padding: 18, marginTop: 16, ...lift },
totalL: { color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
totalN: { color: C.onDark, fontSize: 42, fontWeight: '900', letterSpacing: -1.5, marginVertical: 2 },
toast: { position: 'absolute', top: 56, left: 16, right: 16, backgroundColor: C.pill, borderRadius: 16, padding: 16, ...floatLift },
toastT: { color: C.onDark, fontWeight: '700', fontSize: 15.5, lineHeight: 21 },
sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, alignItems: 'center' },
});

let s: any;
onStyles(() => { s = mkS(); });
