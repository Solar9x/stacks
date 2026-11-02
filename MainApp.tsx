'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Animated, Dimensions, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { Avatar, Badge, Choice, Flame, QC, XPBar, Hub, Logo as StockLogo, THEMES, Text } from './Extras';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, feedback, onStyles, sound } from '../lib/feedback';
import { SpringPressable as Tap } from './Spring';
import { LESSONS, type MC } from './Lessons';
import { GText, GlossaryScreen, TermSheetHost } from './Glossary';
import { AchievementsScreen, AchPopup } from './Achievements';
import { QuestionBody, Q_LABEL, qType } from './Questions';
import { ReminderRow } from './Reminder';
import { syncReminders } from '../lib/reminders';
import { ACH, isDone as achDone } from '../lib/achievements';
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

const buzz = (k: 'l' | 'ok' | 'bad' = 'l') => (k === 'l' ? feedback.tap() : k === 'ok' ? feedback.ok() : feedback.bad());

const { width: W0, height: H } = Dimensions.get('window');
const W = Math.min(W0, 480); // im Browser bleibt die App im Handy-Format
const eur = (x: number) => x.toFixed(2).replace('.', ',') + '\u00A0€';

const Btn = ({ t, go, alt, off }: any) => (
<Tap onPress={go} disabled={off} style={[s.btn, alt && s.btnAlt, off && { opacity: 0.4 }]}>
<Text style={[s.btnT, alt && { color: C.green }]}>{t}</Text>
</Tap>
);

function Appear({ i = 0, children, style }: any) {
const v = useRef(new Animated.Value(0)).current;
useEffect(() => { Animated.timing(v, { toValue: 1, duration: 480, delay: i * 70, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
return <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }] }]}>{children}</Animated.View>;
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
if (text) { setT(text); Animated.spring(v, { toValue: 1, bounciness: 9, useNativeDriver: true }).start(); }
else Animated.timing(v, { toValue: 0, duration: 250, useNativeDriver: true }).start();
}, [text]);
return (
<Animated.View pointerEvents="none" style={[s.toast, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-100, 0] }) }] }]}>
<Text style={s.toastT}>{t}</Text>
</Animated.View>
);
}

function Sheet({ show, children }: any) {
const v = useRef(new Animated.Value(0)).current;
useEffect(() => { Animated.spring(v, { toValue: show ? 1 : 0, bounciness: 6, useNativeDriver: true }).start(); }, [show]);
return (
<View pointerEvents={show ? 'auto' : 'none'} style={StyleSheet.absoluteFill}>
<Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(16,32,26,.62)', opacity: v }]} />
<Animated.View style={[s.sheet, { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [560, 0] }) }] }]}>{children}</Animated.View>
</View>
);
}

function Tabs({ tab, set }: any) {
const v = useRef(new Animated.Value(0)).current;
const tw = (W - 40 - 12) / 2;
useEffect(() => { Animated.spring(v, { toValue: tab === 'learn' ? 0 : 1, bounciness: 7, useNativeDriver: true }).start(); }, [tab]);
return (
<View style={s.tabs}>
<Animated.View style={[s.pill, { width: tw, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, tw] }) }] }]} />
{[['learn', 'map', 'Lernen'], ['depot', 'trending-up', 'Depot']].map(([k, e, l]) => (
<Pressable key={k} style={s.tab} onPress={() => { buzz(); set(k); }}>
<Ionicons name={e as any} size={20} color={tab === k ? C.dk : '#A9B5AD'} />
<Text style={[s.tabT, tab === k && { color: C.dk }]}>{l}</Text>
</Pressable>
))}
</View>
);
}

const PAL = [['#2F80ED', '#1F5FBF'], ['#EF5A45', '#C23F2E'], ['#E8A100', '#B87F00'], ['#1F9D6B', '#137552'], ['#8B5CF6', '#6D3FD6']];

// Bunte Kopf-Fläche der Lernkarten: Symbol springt rein und schwebt leicht
function Hero({ icon, color, edge }: any) {
const pop = useRef(new Animated.Value(0.5)).current;
const fl = useRef(new Animated.Value(0)).current;
useEffect(() => {
Animated.spring(pop, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }).start();
const loop = Animated.loop(Animated.sequence([
Animated.timing(fl, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
Animated.timing(fl, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
]));
loop.start();
return () => loop.stop();
}, []);
const dot = { position: 'absolute' as const, backgroundColor: 'rgba(255,255,255,0.14)' };
return (
<View style={{ height: 200, borderRadius: 32, backgroundColor: color, borderBottomWidth: 6, borderBottomColor: edge, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginTop: 8 }}>
<View style={[dot, { width: 190, height: 190, borderRadius: 95, top: -60, left: -50 }]} />
<View style={[dot, { width: 130, height: 130, borderRadius: 65, bottom: -45, right: -30 }]} />
<View style={[dot, { width: 46, height: 46, borderRadius: 23, top: 30, right: 44 }]} />
<Ionicons name="star" size={18} color="rgba(255,255,255,0.75)" style={{ position: 'absolute', top: 28, left: 40 }} />
<Ionicons name="star" size={12} color="rgba(255,255,255,0.6)" style={{ position: 'absolute', bottom: 34, left: 64 }} />
<Ionicons name="star" size={14} color="rgba(255,255,255,0.6)" style={{ position: 'absolute', bottom: 40, right: 56 }} />
<Animated.View style={{ transform: [{ scale: pop }, { translateY: fl.interpolate({ inputRange: [0, 1], outputRange: [5, -7] }) }] }}>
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

export default function MainApp({ level = 1, P, upd, reward, reset }: any) {
const [tab, setTab] = useState('learn');
const [scr, setScr] = useState('home');
const [step, setStep] = useState(0);
const [pick, setPick] = useState<number | null>(null);
const [xp, setXp] = useState(P.xp);
const [hearts, setHearts] = useState(3);
const [li, setLi] = useState(0); // welche Lektion läuft gerade
const [qi, setQi] = useState(0); // welche Quizfrage
const [gain, setGain] = useState(0); // XP, die es gerade gab
const [burst, setBurst] = useState(0);
const [lvOpen, setLvOpen] = useState(false); // Level-Fenster offen?
const [up, setUp] = useState<any>(null); // Level-Up-Glückwunsch
const paidLv = useRef(P.lvlPaid || 1); // bis zu welchem Level die Belohnung schon da ist
const dep = useDepot(); // Depot-Stand (bleibt beim Tab-Wechsel erhalten)
const shake = useRef(new Animated.Value(0)).current;
const [ok, setOk] = useState(false); // aktuelle Quizfrage richtig gelöst?
const [bad, setBad] = useState(false); // letzter Versuch war falsch?
const mistakes = useRef(0); // Fehler in der laufenden Lektion (für das Abzeichen "Fehlerlos")
const [achPop, setAchPop] = useState<any[] | null>(null); // frisch freigeschaltete Abzeichen
const [boss, setBoss] = useState(false); // Boss-Fight offen?
const [chap, setChap] = useState<string | null>(null); // gewähltes Kapitel (null = Kapitel der aktuellen Lektion)
const [toastMsg, setToastMsg] = useState(''); // kurzer Hinweis unten
const toastT = useRef<any>(null);
const scrollRef = useRef<any>(null);
const chipsY = useRef(0); // Höhe, bei der die Kapitel-Tabs beginnen
const scrollY = useRef(0);

const xl = levelOf(xp); // Level nach XP: 100 XP ergeben Level 4
const lvl = Math.min(LEVELS.length, Math.max(level, xl));
useEffect(() => {
// automatischer Level-Up: Belohnungen für alle neu erreichten Level auszahlen
if (xl <= paidLv.current) return;
let coins = 0; const items: string[] = [], lines: string[] = [];
for (let k = paidLv.current; k < xl; k++) {
const l = LEVELS[k]; coins += l.coins;
lines.push('+' + l.coins + ' Münzen' + (l.itemName ? ' und ' + l.itemName : ''));
if (l.item) items.push(l.item);
}
paidLv.current = xl;
if (coins) reward(0, coins);
upd({ lvlPaid: xl, owned: Array.from(new Set([...(P.owned || []), ...items])) });
setUp({ lv: xl, lines });
feedback.levelUp();
}, [xl]);
// Erfolge: Alle Abzeichen prüfen, neu erreichte freischalten und die Münzen dafür auszahlen
const awarded = useRef(new Set<string>(P.ach || [])); // schon ausgezahlte Abzeichen (schützt vor doppelter Auszahlung)
useEffect(() => {
if (dep.d === undefined) return; // Depot lädt noch
const ctx = { P, d: dep.d, xp: Math.max(xp, P.xp || 0), lessonTotal: LESSONS.length };
const fresh = ACH.filter((a) => !awarded.current.has(a.id) && achDone(a, ctx));
if (!fresh.length) return;
fresh.forEach((a) => awarded.current.add(a.id));
const coins = fresh.reduce((t, a) => t + a.coins, 0);
upd({ ach: Array.from(awarded.current) });
if (coins) reward(0, coins);
setAchPop((q) => [...(q || []), ...fresh]);
feedback.levelUp();
}, [P.streak, P.lessons, P.perfect, P.coins, P.owned, P.terms, P.xp, xp, dep.d]);
// Streak-Erinnerung neu planen (beim Start und wenn sich die Serie ändert)
useEffect(() => { syncReminders(P.streak); }, [P.streak]);
// XP aus Boss-Fight, Story oder Zurücksetzen gleich im Level anzeigen
useEffect(() => { if ((P.xp || 0) !== xp) setXp(P.xp || 0); }, [P.xp]);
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
const h = BackHandler.addEventListener('hardwareBackPress', () => { if (tab !== 'depot' && scr !== 'home') { setScr('home'); return true; } return false; });
return () => h.remove();
}, [tab, scr]);
const doneIds: string[] = P.lessons || [];
const isDone = (id: string) => doneIds.includes(id) || (id === 'aktie' && !!P.lessonDone);
// Freischalten streng der Reihe nach (auch von Kapitel zu Kapitel): siehe unlocked() in lib/chapters.ts
const isOpen = (k: number) => unlocked(k, LESSONS, isDone, !!P.unlockAll);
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
if (scr !== 'home' || tab === 'depot') return;
const row = pathNodes.findIndex((n) => n.state === 'current');
if (row < 1) return; // ganz oben im Pfad: nichts zu tun
const id = setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, chipsY.current + 40 + row * GEO.ROW), animated: true }), 450);
return () => clearTimeout(id);
}, [scr, tab, actCh.id]);
const showToast = (msg: string) => { setToastMsg(msg); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToastMsg(''), 2300); };
const pickChapter = (id: string) => {
const ci = chapters.findIndex((c) => c.id === id);
if (ci > 0 && !chStats[ci].open) { buzz('bad'); showToast('Schließe zuerst Kapitel ' + ci + ' ab.'); return; } // gesperrtes Kapitel
setChap(id);
if (scrollY.current > chipsY.current) scrollRef.current?.scrollTo({ y: chipsY.current, animated: true }); // Pfad ab dem Kapitel-Banner zeigen
};
// Lernpfad zurücksetzen (Entwickler-Knopf): Speicher wird geleert, die Anzeige springt sofort auf den Start
const resetPath = () => {
reset();
setXp(0); setLi(0); setStep(0); setQi(0); setPick(null); setOk(false); setBad(false); setHearts(3);
setScr('home'); setChap(null); setUp(null); setAchPop(null); mistakes.current = 0;
scrollRef.current?.scrollTo({ y: 0, animated: false });
};
// Schatztruhe öffnen: einmalig Münzen
const claimChest = (mile: any) => {
const got: string[] = P.chests || [];
if (got.includes(mile.id)) return;
upd({ chests: [...got, mile.id] });
reward(0, mile.coins || 0);
sound('coin'); setBurst((b) => b + 1);
showToast('Bonus: +' + (mile.coins || 0) + ' Münzen');
};
// Antippen eines Knotens im Pfad
const onNode = (nd: PNode) => {
if (nd.kind === 'lesson') {
if (nd.state === 'locked' || nd.state === 'soon') { buzz('bad'); showToast(nd.state === 'soon' ? 'Diese Lektion kommt bald.' : nd.sub); return; }
start(nd.k as number); // der gewohnte Lektions-Screen, inklusive Zurück-Pfeil und gemerktem Stand
return;
}
if (nd.state === 'locked') { buzz('bad'); showToast('Schließe zuerst die Lektion davor ab.'); return; }
if (nd.kind === 'boss') { setBoss(true); return; }
if (nd.state === 'claimed') { showToast('Diese Truhe hast du schon geöffnet.'); return; }
claimChest(nd.mile);
};
const cur = LESSONS[li];
const qq = cur.quiz[qi] || cur.quiz[0];
const steps = cur.cards.length + cur.quiz.length;

// Falsche Antwort (egal welcher Fragetyp): Vibration, ein Herz weniger, Karte wackelt
const wrong = () => {
buzz('bad'); setBad(true); mistakes.current++;
if (scr === 'quiz') upd({ prog: { ...(P.prog || {}), [cur.id]: { s: 'quiz', step: 0, qi, m: mistakes.current } } }); // Fehlerzahl mitspeichern
setHearts((h) => Math.max(0, h - 1));
Animated.sequence([9, -9, 6, -6, 0].map((x) => Animated.timing(shake, { toValue: x, duration: 55, useNativeDriver: true }))).start();
};
// Richtige Antwort: Konfetti, die Frage gilt als gelöst
const right = () => { buzz('ok'); setBurst((b) => b + 1); setBad(false); setOk(true); };
const answer = (i: number) => { setPick(i); if (i === (qq as MC).a) right(); else wrong(); };
// Lektion starten. Wer früher mittendrin aufgehört hat, macht genau dort weiter (Karte oder Quizfrage)
const start = (k: number) => {
const L = LESSONS[k], sv = (P.prog || {})[L.id], back = savedValid(sv, L.cards.length, L.quiz.length);
setLi(k); setPick(null); setOk(false); setBad(false);
setStep(back && sv.s === 'lesson' ? sv.step : 0); setQi(back && sv.s === 'quiz' ? sv.qi : 0);
mistakes.current = back ? sv.m || 0 : 0;
setScr(back ? sv.s : 'lesson');
};
const finish = () => {
const first = !isDone(cur.id);
if (first) { setXp(xp + cur.xp); reward(cur.xp, cur.coins); upd({ lessons: [...doneIds, cur.id] }); }
if (first && mistakes.current === 0) upd({ perfect: (P.perfect || 0) + 1 }); // beim ersten Mal ohne Fehler geschafft
if ((P.prog || {})[cur.id]) { const np = { ...(P.prog || {}) }; delete np[cur.id]; upd({ prog: np }); } // Lektion fertig: gemerkten Stand löschen
setGain(first ? cur.xp : 0);
setChap(null); // danach wieder das Kapitel der nächsten Lektion zeigen
setScr('reward'); setBurst((b) => b + 1);
};
const nextQ = () => { if (qi < cur.quiz.length - 1) { setQi(qi + 1); setPick(null); setOk(false); setBad(false); } else finish(); };
// Glossar: merkt sich, welche Begriffe schon nachgeschlagen wurden
const seenTerm = (id: string) => { const t: string[] = P.terms || []; if (!t.includes(id)) upd({ terms: [...t, id] }); };

let body;
if (tab === 'depot') {
body = <Depot dep={dep} onLearn={() => { setTab('learn'); setScr('home'); }} />;
} else if (scr === 'home') {
body = [
<Appear key="top" i={0} style={s.top}>
<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Logo /><Text style={s.word}>stacks</Text></View>
<Flame n={P.streak} coins={P.coins} />
</Appear>,
<Appear key="hi" i={1}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Text style={s.hi}>Hi Alex</Text><Avatar id={P.avatar} size={36} />{P.badge ? <Badge id={P.badge} size={26} /> : null}</View><Text style={s.sub}>Bereit für die nächste Lektion?</Text></Appear>,
<Appear key="lv" i={2}>
<Tap onPress={() => setLvOpen(true)} style={[s.hero, { backgroundColor: THEMES[P.theme] || THEMES.wald, marginTop: 0 }]}>
<View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
<View><Text style={s.heroL}>LEVEL {lvl}</Text><Text style={s.heroT}>{LEVELS[lvl - 1].n}</Text></View>
<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name="heart" size={22} color="#FF8A7A" /><Text style={s.heroH}>{hearts}</Text></View>
</View>
<View style={{ height: 14 }} />
<Bar p={LEVELS[lvl] ? Math.max(0, Math.min(100, ((xp - LEVELS[lvl - 1].at) / (LEVELS[lvl].at - LEVELS[lvl - 1].at)) * 100)) : 100} dark />
<View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
<Text style={s.heroL}>{LEVELS[lvl] ? xp + ' / ' + LEVELS[lvl].at + ' XP' : xp + ' XP · Höchstes Level'}</Text>
<View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Text style={s.heroL}>MEILENSTEINE</Text><Ionicons name="chevron-forward" size={14} color={C.lime} /></View>
</View>
</Tap>
</Appear>,
<Appear key="next" i={3}>
<NextBanner icon={nextK >= 0 ? LESSONS[nextK].icon : 'pie-chart'} label={nextK >= 0 ? (hasSaved(nextK) ? 'WEITER LERNEN' : 'JETZT LERNEN') : 'ALLES GESCHAFFT'} title={nextK >= 0 ? LESSONS[nextK].title : 'Im Depot ausprobieren'} sub={nextK >= 0 ? (savedInfo(nextK)?.text || LESSONS[nextK].min + ' Min · +' + LESSONS[nextK].xp + ' XP') : 'Wende dein Wissen im Depot an'} onPress={() => (nextK >= 0 ? start(nextK) : setTab('depot'))} />
</Appear>,
<Appear key="qk" i={4}>
<View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
<View style={{ flex: 1 }}>
<Tap onPress={() => setScr('glossary')} style={s.quick}>
<View style={[s.quickIc, { backgroundColor: C.lime }]}><Ionicons name="book" size={20} color={C.green} /></View>
<View style={{ flex: 1 }}><Text style={s.quickT}>Glossar</Text><Text style={s.quickS}>{GLOSSARY.length} Begriffe</Text></View>
</Tap>
</View>
<View style={{ flex: 1 }}>
<Tap onPress={() => setScr('ach')} style={s.quick}>
<View style={[s.quickIc, { backgroundColor: C.lime }]}><Ionicons name="ribbon" size={20} color={C.green} /></View>
<View style={{ flex: 1 }}><Text style={s.quickT}>Erfolge</Text><Text style={s.quickS}>{(P.ach || []).length} von {ACH.length}</Text></View>
</Tap>
</View>
</View>
</Appear>,
<View key="anchor" onLayout={(e) => { chipsY.current = e.nativeEvent.layout.y; }} />,
// Index 6 in dieser Liste = die Kapitel-Tabs. Sie bleiben beim Scrollen oben kleben (siehe stickyHeaderIndices am ScrollView).
<ChapterTabs key="tabs" chapters={chapters} stats={chStats} activeId={actCh.id} onSelect={pickChapter} />,
<Appear key={'path-' + actCh.id} i={4}>
<ChapterBanner ch={actCh} n={actIdx + 1} stat={chStats[actIdx]} />
<PathMap nodes={pathNodes} onPress={onNode} />
</Appear>,
<Hub key="hub" P={P} upd={upd} reward={reward} settingsExtra={<ReminderRow streak={P.streak} />} onBoss={() => setBoss(true)} onReset={resetPath} />,
<Text key="note" style={s.note}>Geld kann man lernen.</Text>,
];
} else if (scr === 'lesson') {
const l = cur.cards[step], pal = PAL[step % PAL.length], last = step >= cur.cards.length - 1;
body = (
<View key={step}>
<View style={s.topRow}><BackBtn onPress={() => setScr('home')} /><View style={{ flex: 1 }}><Bar p={((step + 1) / steps) * 100} /></View></View>
<Hero icon={l.e} color={pal[0]} edge={pal[1]} />
<Appear i={1}>
<View style={[s.chip, { alignSelf: 'flex-start', marginTop: 18, backgroundColor: pal[0], borderColor: pal[1] }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12, letterSpacing: 1.2 }}>KARTE {step + 1} VON {cur.cards.length}</Text></View>
<Text style={[s.h2, { marginTop: 10 }]}>{l.t}</Text>
</Appear>
<Appear i={2} style={{ backgroundColor: C.card, borderRadius: 22, borderWidth: 1.5, borderColor: C.line, padding: 16, marginTop: 14 }}>
<GText style={[s.p, { marginTop: 0, opacity: 1 }]}>{l.x}</GText>
</Appear>
<Appear i={3} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: pal[0] + '24', borderRadius: 18, padding: 14, marginTop: 12 }}>
<Ionicons name="bulb" size={24} color={pal[0]} />
<GText style={{ flex: 1, color: C.ink, fontWeight: '800', fontSize: 15.5, lineHeight: 21 }}>Merke: {l.fact}</GText>
</Appear>
<Appear i={4}>
<Tap onPress={() => (!last ? setStep(step + 1) : (setPick(null), setOk(false), setBad(false), setQi(0), setScr('quiz')))} style={[s.btn, { backgroundColor: pal[0], borderBottomColor: pal[1] }]}>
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
<View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Ionicons name="heart" size={20} color="#FF8A7A" /><Text style={s.chipT}>{hearts}</Text></View>
</View>
<View style={{ backgroundColor: C.deep, borderRadius: 28, padding: 22, marginTop: 14, borderBottomWidth: 6, borderBottomColor: C.dark }}>
<Text style={{ color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.4 }}>{Q_LABEL[kind]}</Text>
<Text style={{ color: '#fff', fontSize: 24, fontWeight: '900', lineHeight: 30, letterSpacing: -0.4, marginTop: 6 }}>{qq.q}</Text>
</View>
<Animated.View style={{ transform: [{ translateX: shake }], marginTop: 8 }}>
{kind === 'mc' ? (qq as MC).o.map((o, i) => (
<Choice key={o} letter={'ABCD'[i]} text={o} color={QC[i][0]} edge={QC[i][1]} disabled={ok}
state={i === (qq as MC).a && ok ? 'ok' : pick === i ? 'bad' : ok ? 'dim' : ''} onPress={() => answer(i)} />
)) : <QuestionBody q={qq} onWrong={wrong} onSolved={right} />}
</Animated.View>
{ok && <Text style={[s.fb, { color: C.mint }]}>Richtig! {qq.why}</Text>}
{bad && !ok && <Text style={[s.fb, { color: C.coral }]}>Nicht ganz, noch {hearts} Leben. {qq.hint}</Text>}
{ok && <Btn t={qi < cur.quiz.length - 1 ? 'Weiter' : 'Lektion abschließen'} go={nextQ} />}
</Appear>
);
} else if (scr === 'glossary') {
body = <GlossaryScreen onBack={() => setScr('home')} seen={P.terms || []} />;
} else if (scr === 'ach') {
body = <AchievementsScreen onBack={() => setScr('home')} ctx={{ P, d: dep.d, xp: Math.max(xp, P.xp || 0), lessonTotal: LESSONS.length }} unlocked={P.ach || []} />;
} else {
body = (
<Appear>
<View style={s.emoji}><Ionicons name="trophy" size={72} color={C.sun} /></View>
<Text style={[s.hi, { textAlign: 'center' }]}>Lektion geschafft!</Text>
<Text style={s.xp}>{gain > 0 ? '+' + gain + ' XP' : 'Schon geschafft!'}</Text>
<View style={[s.card, { marginTop: 18, justifyContent: 'center' }]}><Text style={[s.p, { textAlign: 'center', marginTop: 0 }]}>{cur.reward}</Text></View>
<Btn t="Zum Depot" go={() => { setScr('home'); setTab('depot'); }} />
<Btn t="Zurück zur Übersicht" alt go={() => setScr('home')} />
</Appear>
);
}

return (
<SafeAreaView style={s.page}>
<ScrollView key={tab} ref={scrollRef} stickyHeaderIndices={tab === 'learn' && scr === 'home' ? [6] : undefined} onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={64} contentContainerStyle={{ padding: 20, paddingBottom: 110 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{body}</ScrollView>
<View style={s.tabWrap}><Tabs tab={tab} set={setTab} /></View>
<LevelSheet show={lvOpen} onClose={() => setLvOpen(false)} xp={xp} lvl={lvl} />
<LevelUp info={boss ? null : up} onClose={() => setUp(null)} />
<TermSheetHost onSeen={seenTerm} />
<AchPopup list={up || boss ? null : achPop} onClose={() => setAchPop(null)} />
<BossFight show={boss} onClose={() => setBoss(false)} getQs={bossQs} P={P} upd={upd} reward={reward} />
<Confetti k={burst} />
{toastMsg ? <View pointerEvents="none" style={s.pathToast}><Text style={s.pathToastT}>{toastMsg}</Text></View> : null}
</SafeAreaView>
);
}

const mkS = () => StyleSheet.create({
page: { flex: 1, backgroundColor: C.bg },
quick: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 20, borderWidth: 1.5, borderColor: C.line, padding: 12 },
quickIc: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
quickT: { fontSize: 16, fontWeight: '800', color: C.ink, letterSpacing: -0.2 },
quickS: { fontSize: 12.5, color: C.mute, fontWeight: '600', marginTop: 1 },
topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
pathToast: { position: 'absolute', bottom: 104, left: 24, right: 24, alignItems: 'center' },
pathToastT: { backgroundColor: C.pill, color: '#fff', fontSize: 14.5, fontWeight: '800', borderRadius: 99, paddingVertical: 10, paddingHorizontal: 18, overflow: 'hidden', textAlign: 'center' },
back: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center', shadowColor: '#10201A', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
word: { fontSize: 26, fontWeight: '900', letterSpacing: -1, color: C.ink },
chip: { backgroundColor: C.card, paddingVertical: 7, paddingHorizontal: 13, borderRadius: 99, borderWidth: 1.5, borderColor: C.line },
chipT: { fontWeight: '800', color: C.ink, fontSize: 14 },
hi: { fontSize: 32, fontWeight: '900', letterSpacing: -1, color: C.ink },
sub: { fontSize: 14, color: C.mute, fontWeight: '500', marginTop: 2 },
hero: { backgroundColor: C.deep, borderRadius: 26, padding: 18, marginTop: 18, marginBottom: 6 },
heroL: { color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
heroT: { color: '#fff', fontSize: 26, fontWeight: '900', letterSpacing: -0.5, marginTop: 2 },
heroH: { color: '#fff', fontSize: 20, fontWeight: '800' },
card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 22, borderWidth: 1.5, borderColor: C.line, padding: 14, marginTop: 12, shadowColor: '#10201A', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
cardT: { fontSize: 17, fontWeight: '800', color: C.ink, letterSpacing: -0.3 },
ic: { width: 50, height: 50, borderRadius: 16, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
logo: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
logoT: { color: '#fff', fontWeight: '900', fontSize: 19 },
buy: { backgroundColor: C.pill, paddingVertical: 10, paddingHorizontal: 13, borderRadius: 13, borderBottomWidth: 3, borderBottomColor: '#000' },
buyT: { color: C.lime, fontWeight: '900' },
btn: { backgroundColor: C.deep, borderRadius: 18, paddingVertical: 16, alignItems: 'center', marginTop: 16, borderBottomWidth: 4, borderBottomColor: C.dark },
btnAlt: { backgroundColor: C.tile2, borderBottomColor: C.tile3 },
btnT: { color: '#fff', fontSize: 17, fontWeight: '800' },
note: { textAlign: 'center', color: C.mute, fontSize: 12.5, marginTop: 16 },
bar: { height: 12, backgroundColor: C.line, borderRadius: 9, overflow: 'hidden', marginBottom: 6 },
fill: { height: '100%', backgroundColor: C.deep, borderRadius: 9 },
emoji: { alignSelf: 'center', width: 150, height: 150, borderRadius: 44, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center', marginVertical: 22 },
h2: { fontSize: 25, fontWeight: '900', color: C.ink, letterSpacing: -0.6, lineHeight: 30 },
p: { fontSize: 17, lineHeight: 25, color: C.ink, marginTop: 12, opacity: 0.8 },
opt: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderRadius: 18, padding: 14, marginTop: 10 },
letter: { width: 30, height: 30, borderRadius: 10, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
letterT: { fontWeight: '900', color: C.ink },
optT: { flex: 1, fontSize: 16.5, color: C.ink, fontWeight: '600' },
fb: { fontWeight: '800', marginTop: 16, fontSize: 16 },
xp: { textAlign: 'center', fontSize: 30, fontWeight: '900', color: C.green, marginTop: 6 },
total: { backgroundColor: C.deep, borderRadius: 26, padding: 18, marginTop: 16 },
totalL: { color: C.lime, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
totalN: { color: '#fff', fontSize: 42, fontWeight: '900', letterSpacing: -1.5, marginVertical: 2 },
tabWrap: { position: 'absolute', left: 20, right: 20, bottom: 24 },
tabs: { flexDirection: 'row', backgroundColor: C.pill, borderRadius: 32, padding: 6, height: 64 },
pill: { position: 'absolute', top: 6, left: 6, bottom: 6, backgroundColor: C.lime, borderRadius: 26 },
tab: { flex: 1, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
tabT: { color: '#A9B5AD', fontWeight: '800', fontSize: 15 },
toast: { position: 'absolute', top: 56, left: 16, right: 16, backgroundColor: C.pill, borderRadius: 20, padding: 16, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
toastT: { color: '#fff', fontWeight: '700', fontSize: 16 },
sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.bg, borderTopLeftRadius: 34, borderTopRightRadius: 34, padding: 24, paddingBottom: 40, alignItems: 'center' },
});

let s: any;
onStyles(() => { s = mkS(); });
