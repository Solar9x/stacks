'use no memo'; // Damit sich der Dark Mode sofort überall ändert
// Kleine Lernkarten im Tab „Märkte“. Alle Texte und Rechnungen stehen in lib/marketLearn.ts, hier ist nur die Anzeige.
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { GText } from './Glossary';
import { SpringPressable as Tap } from './Spring';
import { Btn } from './ui';
import { C, onStyles } from '../lib/feedback';
import { SIZE_LABEL, TASKS, type DayNote, type DaySize, type Mood, type TaskId } from '../lib/marketLearn';

// Kurze Anleitung beim ersten Besuch. Danach steckt sie hinter dem Fragezeichen.
const HOW: [string, string][] = [
  ['pulse', 'Die Kurse sind echt, dein Geld ist Spielgeld. So kannst du üben, ohne echtes Geld zu verlieren.'],
  ['swap-vertical', 'Die Prozente vergleichen mit dem Börsentag davor. Grün heißt höher, Rot heißt tiefer.'],
  ['time', 'Hier läuft die Zeit wie im echten Leben, an einem Tag passiert oft wenig. In der Zeitreise spulst du vor.'],
];
export function HowTo({ onClose }: { onClose: () => void }) {
  return (
    <View style={m.card}>
      <Text style={m.h}>So liest du diese Seite</Text>
      {HOW.map(([icon, t]) => (
        <View key={icon} style={m.row}>
          <View style={m.rowIc}><Ionicons name={icon as any} size={18} color={C.onAccent} /></View>
          <Text style={m.rowT}>{t}</Text>
        </View>
      ))}
      <Btn t="Alles klar" go={onClose} />
    </View>
  );
}

// Immer nur eine Aufgabe auf einmal: erst schauen, dann vergleichen, dann mit Spielgeld üben
export function TaskCard({ done, onHide }: { done: TaskId[]; onHide: () => void }) {
  const task = TASKS.find((t) => !done.includes(t.id));
  return (
    <View style={[m.card, m.task]}>
      <View style={m.taskIc}><Ionicons name={(task?.icon ?? 'checkmark-done') as any} size={22} color={C.onAccent} /></View>
      <View style={{ flex: 1 }}>
        <Text style={m.k}>{task ? 'DEINE AUFGABE' : 'ALLE AUFGABEN GESCHAFFT'}</Text>
        <Text style={m.t}>{task?.t ?? 'Dein Trick für jeden Tag'}</Text>
        <Text style={m.x}>{task?.x ?? 'Frag dich zuerst: Bewegt sich nur eine Firma oder der ganze Markt?'}</Text>
        {task ? (
          <View style={m.dots} accessibilityLabel={done.length + ' von ' + TASKS.length + ' Aufgaben geschafft'}>
            {TASKS.map((t) => <View key={t.id} style={[m.dot, { backgroundColor: done.includes(t.id) ? C.accent : t.id === task.id ? C.mute : C.line }]} />)}
          </View>
        ) : null}
      </View>
      {task ? null : <Tap onPress={onHide} style={m.close} accessibilityLabel="Ausblenden"><Ionicons name="close" size={20} color={C.mute} /></Tap>}
    </View>
  );
}

// Der ganze Markt auf einen Blick: Wie viele Firmen gingen rauf, wie viele runter?
export function MoodCard({ mood, hint }: { mood: Mood; hint: { open: boolean; text: string } | null }) {
  const flat = mood.total - mood.up - mood.down;
  return (
    <View style={m.card}>
      <Text style={m.k}>{mood.when.toUpperCase()} AN DER BÖRSE</Text>
      <Text style={m.t}>{mood.title}</Text>
      <View style={m.bar}>
        {mood.up ? <View style={{ flex: mood.up, backgroundColor: C.mint }} /> : null}
        {flat ? <View style={{ flex: flat, backgroundColor: C.line }} /> : null}
        {mood.down ? <View style={{ flex: mood.down, backgroundColor: C.coral }} /> : null}
      </View>
      <GText style={m.x}>{mood.text}</GText>
      {hint ? (
        <View style={m.foot}>
          <Ionicons name={hint.open ? 'radio-button-on' : 'moon'} size={15} color={hint.open ? C.mint : C.mute} style={{ marginTop: 2 }} />
          <Text style={m.footT}>{hint.text}</Text>
        </View>
      ) : null}
    </View>
  );
}

// Vier Striche: Wie viel hat sich der Kurs bewegt, verglichen mit sonst?
function Meter({ size }: { size: DaySize }) {
  return (
    <View style={m.meter} accessibilityLabel={'Bewegung: ' + SIZE_LABEL[size]}>
      {[0, 1, 2, 3].map((i) => <View key={i} style={[m.seg, { height: 7 + i * 4, backgroundColor: i <= size ? C.accent : C.line }]} />)}
      <Text style={m.meterT}>{SIZE_LABEL[size]}</Text>
    </View>
  );
}

// „Was bedeutet das?“ auf der Seite eines Werts
export function DayCard({ note }: { note: DayNote }) {
  return (
    <View style={m.card}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={m.k}>WAS BEDEUTET DAS?</Text>
          <Text style={m.t}>{note.title}</Text>
        </View>
        {note.size !== null ? <Meter size={note.size} /> : null}
      </View>
      <Text style={m.x}>{note.what}</Text>
      <GText style={[m.x, { marginTop: 6 }]}>{note.why}</GText>
    </View>
  );
}

const mk = () => StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 14, marginTop: 12 },
  h: { color: C.ink, fontSize: 18, fontWeight: '900', letterSpacing: -0.3, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 10 },
  rowIc: { width: 32, height: 32, borderRadius: 11, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  rowT: { flex: 1, color: C.ink, fontSize: 14.5, lineHeight: 20, fontWeight: '600' },
  k: { color: C.green, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  t: { color: C.ink, fontSize: 17, fontWeight: '900', letterSpacing: -0.3, marginTop: 2 },
  x: { color: C.ink, fontSize: 14.5, lineHeight: 20, fontWeight: '600', marginTop: 4, opacity: 0.85 },
  task: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, borderWidth: 2, borderColor: C.accent },
  taskIc: { width: 42, height: 42, borderRadius: 14, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 5, marginTop: 10 },
  dot: { flex: 1, height: 6, borderRadius: 3 },
  close: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  bar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2, marginTop: 10, marginBottom: 4 },
  foot: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderTopWidth: 1, borderTopColor: C.line, marginTop: 12, paddingTop: 10 },
  footT: { flex: 1, color: C.mute, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  meter: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, paddingTop: 2 },
  seg: { width: 6, borderRadius: 2 },
  meterT: { color: C.mute, fontSize: 12.5, fontWeight: '800', marginLeft: 4 },
});
let m: ReturnType<typeof mk>;
onStyles(() => { m = mk(); });
