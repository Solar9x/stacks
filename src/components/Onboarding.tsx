import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { Choice, QC, Text, XPBar } from './Extras';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, feedback, onStyles } from '../lib/feedback';
import { SpringPressable } from './Spring';


const Q = [
{ q: 'Was ist eine Aktie?', o: ['Ein Kredit von der Bank', 'Ein Anteil an einer Firma', 'Eine Steuer', 'Keine Ahnung'], a: 1, why: 'Mit einer Aktie gehört dir ein winziges Stück einer Firma.' },
{ q: 'Was bedeutet „Streuung“?', o: ['Alles auf eine Aktie setzen', 'Geld auf mehrere Firmen verteilen', 'Aktien nur verschenken', 'Keine Ahnung'], a: 1, why: 'Wer streut, verteilt das Risiko auf mehrere Firmen.' },
{ q: 'Was ist ein ETF?', o: ['Ein Korb mit vielen Aktien in einem Paket', 'Eine Handy-App', 'Ein Sparbuch', 'Keine Ahnung'], a: 0, why: 'Ein ETF bündelt viele Firmen in einem einzigen Paket.' },
];
const NAMES = ['Einsteiger', 'Fortgeschritten', 'Profi'];
const TEXT = [
'Kein Problem, jeder fängt mal an! Wir starten bei den Basics.',
'Du kennst schon einiges! Die erste Lektion ist für dich ein Warm-up.',
'Wow, du bist schon fit! Du startest gleich weiter vorn.',
];

const Btn = ({ t, go, alt }: any) => (
<SpringPressable onPress={go} style={[st.btn, alt && st.alt]}>
<Text style={[st.btnT, { color: alt ? C.green : C.onAccent }]}>{t}</Text>
</SpringPressable>
);

export default function Onboarding({ onDone }: { onDone: (level: 1 | 2 | 3) => void }) {
const [i, setI] = useState(-1); // -1 = Start, 0-2 = Fragen, 3 = Ergebnis
const [pick, setPick] = useState<number | null>(null);
const [score, setScore] = useState(0);
const level = (score >= 3 ? 3 : score === 2 ? 2 : 1) as 1 | 2 | 3;
const q = Q[i];

const choose = (k: number) => {
if (pick !== null) return;
setPick(k);
if (k === q.a) { setScore((x) => x + 1); feedback.ok(); } else feedback.bad();
};
const next = () => {
setPick(null);
setI(i + 1);
if (i === 2) feedback.levelUp();
};

return (
<SafeAreaView style={st.page}>
<Animated.View key={i} entering={FadeInDown.duration(420)} style={[st.body, (i === -1 || i === 3) && { justifyContent: 'center' }]}>
{i === -1 && (
<>
<Ionicons name="bulb" size={84} color={C.green} style={{ alignSelf: 'center', marginBottom: 14 }} />
<Text style={st.h1}>Wie fit bist du schon?</Text>
<Text style={st.p}>3 kurze Fragen, damit wir dir die passenden Lektionen zeigen. Kein Stress: Falsch raten ist okay!</Text>
<Btn t="Los geht's" go={() => setI(0)} />
<Btn t="Überspringen" alt go={() => onDone(1)} />
</>
)}
{i >= 0 && i < 3 && (
<>
<XPBar value={((i + (pick !== null ? 1 : 0)) / 3) * 100} />
<Text style={st.count}>FRAGE {i + 1} VON 3</Text>
<Text style={st.h2}>{q.q}</Text>
{q.o.map((o, k) => {
const right = pick !== null && k === q.a;
const wrong = pick === k && k !== q.a;
return (
<Choice key={o} letter={'ABCD'[k]} text={o} color={QC(k)[0]} edge={QC(k)[1]} disabled={pick !== null} state={right ? 'ok' : wrong ? 'bad' : pick !== null ? 'dim' : ''} onPress={() => choose(k)} />
);
})}
{pick !== null && (
<Animated.View entering={FadeInDown.duration(300)}>
<Text style={[st.why, { color: pick === q.a ? C.mint : C.coral }]}>{pick === q.a ? 'Richtig! ' : 'Fast! '}{q.why}</Text>
<Btn t={i < 2 ? 'Weiter' : 'Ergebnis ansehen'} go={next} />
</Animated.View>
)}
</>
)}
{i === 3 && (
<>
<Ionicons name={['leaf', 'rocket', 'trophy'][level - 1] as any} size={84} color={C.green} style={{ alignSelf: 'center', marginBottom: 14 }} />
<Text style={st.count}>{score} VON 3 RICHTIG</Text>
<Text style={st.h1}>Level {level}: {NAMES[level - 1]}</Text>
<Text style={st.p}>{TEXT[level - 1]}</Text>
<Btn t="Starten" go={() => onDone(level)} />
</>
)}
</Animated.View>
</SafeAreaView>
);
}

const mkSt = () => StyleSheet.create({
page: { flex: 1, backgroundColor: C.bg },
body: { flex: 1, padding: 24 },
emoji: { fontSize: 80, textAlign: 'center', marginBottom: 14 },
h1: { fontSize: 32, fontWeight: '900', letterSpacing: -1, color: C.ink, textAlign: 'center' },
h2: { fontSize: 26, fontWeight: '900', letterSpacing: -0.6, color: C.ink, lineHeight: 31, marginBottom: 12 },
p: { fontSize: 17, lineHeight: 25, color: C.ink, opacity: 0.75, textAlign: 'center', marginTop: 12, marginBottom: 8 },
count: { color: C.green, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, textAlign: 'center', marginVertical: 10 },
opt: { backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderRadius: 18, padding: 16, marginTop: 10 },
optT: { fontSize: 17, fontWeight: '600', color: C.ink },
why: { fontWeight: '800', fontSize: 16, marginTop: 16 },
btn: { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 16, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
alt: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, shadowOpacity: 0, elevation: 0 },
btnT: { color: C.onAccent, fontSize: 16, fontWeight: '700' },
});

let st: any;
onStyles(() => { st = mkSt(); });
