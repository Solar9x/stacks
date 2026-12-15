'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { Fragment, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { FeedbackFx, SpringPressable as Tap } from './Spring';
import { C, feedback, onStyles } from '../lib/feedback';
import type { Fill, Match, Question, TF } from './Lessons';

// Die neuen Fragetypen der Quiz-Seite. Mehrfachauswahl (A/B/C) bleibt in MainApp.
// Jeder Typ meldet nur zwei Dinge nach oben:
//   onWrong()  = falscher Versuch (MainApp zieht ein Herz ab, lässt die Karte wackeln)
//   onSolved() = Frage geschafft (MainApp zeigt "Richtig!" und den Weiter-Knopf)

export type QKind = 'mc' | 'tf' | 'fill' | 'match';
export const qType = (q: Question): QKind => (q as any).type || 'mc';
export const Q_LABEL: Record<QKind, string> = { mc: 'QUIZFRAGE', tf: 'WAHR ODER FALSCH', fill: 'LÜCKENTEXT', match: 'ZUORDNEN' };

// colored = farbige Symbole bei Wahr/Falsch (Lektionen im Lernpfad). Im Boss-Fight bleiben sie neutral.
type Props<T> = { q: T; onWrong: () => void; onSolved: () => void; colored?: boolean };

export function QuestionBody({ q, onWrong, onSolved, colored }: Props<Question>) {
  const t = qType(q);
  if (t === 'tf') return <TrueFalse colored={colored} q={q as TF} onWrong={onWrong} onSolved={onSolved} />;
  if (t === 'fill') return <FillBlanks q={q as Fill} onWrong={onWrong} onSolved={onSolved} />;
  if (t === 'match') return <MatchPairs q={q as Match} onWrong={onWrong} onSolved={onSolved} />;
  return null;
}

// ---------- Wahr oder Falsch ----------
function TrueFalse({ q, onWrong, onSolved, colored }: Props<TF>) {
  const [pick, setPick] = useState<boolean | null>(null);
  const solved = pick === q.a;
  const choose = (v: boolean) => {
    if (solved) return;
    setPick(v);
    if (v === q.a) onSolved(); else onWrong();
  };
  const btn = (v: boolean) => {
    const on = pick === v;
    const st = solved && on ? 'ok' : on ? 'bad' : solved ? 'dim' : '';
    return (
      <FeedbackFx key={String(v)} state={st} radius={18} style={{ flex: 1 }}>
        <Tap onPress={() => choose(v)} disabled={solved} style={[Q.tf, st === 'ok' && Q.tfOk, st === 'bad' && Q.tfBad]}>
          {/* Die Farbe gehört zum Symbol (Wahr/Falsch) und verrät nicht die Lösung */}
          <Ionicons name={v ? 'checkmark-circle' : 'close-circle'} size={36} color={st === 'ok' || st === 'bad' ? '#fff' : !colored ? C.ink : v ? C.mint : C.coral} />
          <Text style={[Q.tfT, (st === 'ok' || st === 'bad') && { color: '#fff' }]}>{v ? 'Wahr' : 'Falsch'}</Text>
        </Tap>
      </FeedbackFx>
    );
  };
  return <View style={Q.tfRow}>{btn(true)}{btn(false)}</View>;
}

// ---------- Lückentext ----------
// text enthält ___ für jede Lücke, answer = die richtigen Wörter der Reihe nach, bank = alle Wörter zum Antippen
const words = (p: string) => p.split(' ').filter(Boolean);
const glued = (p: string) => !p.startsWith(' ') && /^[.,;:!?)]/.test(p); // Satzzeichen direkt nach einer Lücke

function FillBlanks({ q, onWrong, onSolved }: Props<Fill>) {
  const parts = q.text.split('___');
  const n = parts.length - 1;
  const [slots, setSlots] = useState<(number | null)[]>(Array(n).fill(null)); // pro Lücke: Nummer des Worts aus der Bank
  const [res, setRes] = useState<'idle' | 'bad' | 'ok'>('idle');
  const [wrong, setWrong] = useState<boolean[]>([]);
  const word = (k: number | null) => (k === null ? '' : q.bank[k]);
  const used = (k: number) => slots.includes(k);
  const full = slots.every((s) => s !== null);

  const [sel, setSel] = useState<number | null>(null); // gewählte Lücke: das nächste Wort kommt dort hinein
  const put = (k: number) => {
    if (res !== 'idle') return;
    if (used(k)) { setSlots(slots.map((s) => (s === k ? null : s))); return; } // Wort nochmal antippen: zurück in die Bank
    let i = sel !== null ? sel : slots.indexOf(null);
    if (i < 0) i = n - 1; // alle Lücken voll: die letzte Lücke tauschen
    setSlots(slots.map((s, j) => (j === i ? k : s)));
    setSel(null);
  };
  const clear = (i: number) => {
    if (res !== 'idle') return;
    feedback.tap();
    if (slots[i] === null) { setSel(sel === i ? null : i); return; } // leere Lücke antippen = auswählen
    setSlots(slots.map((s, j) => (j === i ? null : s)));
    setSel(i); // Wort tauschen: Lücke ist frei und gewählt, jetzt ein anderes Wort antippen
  };
  const check = () => {
    if (!full || res !== 'idle') return;
    const bad = slots.map((s, i) => word(s) !== q.answer[i]);
    if (!bad.some(Boolean)) { setRes('ok'); onSolved(); return; }
    setRes('bad'); setWrong(bad); onWrong();
    // Falsche Wörter springen kurz darauf zurück in die Bank, richtige bleiben stehen
    setTimeout(() => { setSlots((cur) => cur.map((s, i) => (bad[i] ? null : s))); setSel(null); setRes('idle'); setWrong([]); }, 900);
  };

  const slot = (i: number) => {
    const filled = slots[i] !== null;
    const st = res === 'ok' ? 'ok' : res === 'bad' && wrong[i] ? 'bad' : '';
    return (
      <Tap key={'s' + i} onPress={() => clear(i)} haptic={false} style={[Q.slot, filled && Q.slotOn, sel === i && Q.slotSel, st === 'ok' && Q.slotOk, st === 'bad' && Q.slotBad]}>
        <Text style={[Q.slotT, st === 'ok' && { color: C.mint }, st === 'bad' && { color: C.coral }]}>{word(slots[i]) || ' '}</Text>
      </Tap>
    );
  };

  return (
    <View>
      <View style={Q.sent}>
        {parts.map((p, i) => (
          <Fragment key={i}>
            {words(p).map((w, j) => <Text key={j} style={[Q.w, j === 0 && glued(p) && { marginLeft: -6 }]}>{w}</Text>)}
            {i < n && slot(i)}
          </Fragment>
        ))}
      </View>
      <View style={Q.bank}>
        {q.bank.map((b, k) => (
          <Tap key={b} onPress={() => put(k)} disabled={res !== 'idle'} style={[Q.chip, used(k) && { opacity: 0.3 }]}>
            <Text style={Q.chipT}>{b}</Text>
          </Tap>
        ))}
      </View>
      {res !== 'ok' && (
        <Tap onPress={check} disabled={!full || res !== 'idle'} style={[Q.btn, (!full || res !== 'idle') && { opacity: 0.4 }]}>
          <Text style={Q.btnT}>Prüfen</Text>
        </Tap>
      )}
    </View>
  );
}

// ---------- Zuordnen (Paare verbinden) ----------
// pairs = [['links', 'rechts'], ...]. Links einen Begriff antippen, dann rechts die passende Bedeutung.
const PC = ['#2F80ED', '#E8A100', '#8B5CF6', '#1F9D6B', '#F28C28']; // Farben der gefundenen Paare

// Feste Mischung (gleiche Frage = gleiche Reihenfolge), nie in der Originalreihenfolge
function shuffled(n: number, seed: string) {
  let h = 7;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { h = (h * 1664525 + 1013904223) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  if (n > 1 && a.every((v, i) => v === i)) a.push(a.shift() as number);
  return a;
}

function MatchPairs({ q, onWrong, onSolved }: Props<Match>) {
  const pairs = q.pairs;
  const order = useMemo(() => shuffled(pairs.length, q.q + pairs[0][0]), []);
  const [sel, setSel] = useState<number | null>(null); // links angetippter Begriff
  const [done, setDone] = useState<boolean[]>(pairs.map(() => false));
  const [flash, setFlash] = useState<{ l: number; r: number } | null>(null); // falsches Paar, kurz rot

  const pickL = (i: number) => { if (!done[i] && !flash) setSel(sel === i ? null : i); };
  const pickR = (p: number) => {
    if (done[p] || flash || sel === null) return;
    if (sel === p) {
      const nd = done.map((d, i) => d || i === p);
      setDone(nd); setSel(null);
      if (nd.every(Boolean)) onSolved();
    } else {
      setFlash({ l: sel, r: p }); onWrong();
      setTimeout(() => { setFlash(null); setSel(null); }, 650);
    }
  };

  const cell = (p: number, label: string, side: 'l' | 'r') => {
    const ok = done[p], col = PC[p % PC.length];
    const isSel = side === 'l' && sel === p && !ok;
    const bad = !!flash && (side === 'l' ? flash.l === p : flash.r === p);
    return (
      <View key={side + p} style={Q.cellWrap}>
        <Tap onPress={() => (side === 'l' ? pickL(p) : pickR(p))} disabled={ok} haptic={!ok}
          style={[Q.cell, isSel && Q.cellSel, bad && Q.cellBad, ok && { backgroundColor: col + '26', borderColor: col, borderBottomColor: col }]}>
          <Text style={[Q.cellT, side === 'l' && { fontWeight: '800' }]}>{label}</Text>
          {ok && <Ionicons name="checkmark-circle" size={18} color={col} />}
        </Tap>
      </View>
    );
  };

  return (
    <View>
      <Text style={Q.help}>Tippe links einen Begriff an, dann rechts die passende Bedeutung.</Text>
      <View style={Q.cols}>
        <View style={Q.col}>{pairs.map((p, i) => cell(i, p[0], 'l'))}</View>
        <View style={Q.col}>{order.map((p) => cell(p, pairs[p][1], 'r'))}</View>
      </View>
    </View>
  );
}

const mkQ = () => StyleSheet.create({
  // Wahr oder Falsch
  tfRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  tf: { alignItems: 'center', gap: 6, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 18, paddingVertical: 22 },
  tfOk: { backgroundColor: '#1F9D6B', borderColor: '#157A52', borderBottomColor: '#157A52' },
  tfBad: { backgroundColor: '#B3261E', borderColor: '#7A1913', borderBottomColor: '#7A1913' },
  tfT: { color: C.ink, fontSize: 20, fontWeight: '900' },
  // Lückentext
  sent: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 10, backgroundColor: C.card, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 16, marginTop: 12 },
  w: { color: C.ink, fontSize: 20, fontWeight: '800', lineHeight: 28 },
  slot: { minWidth: 100, height: 42, paddingHorizontal: 12, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: C.mute, alignItems: 'center', justifyContent: 'center' },
  slotOn: { borderStyle: 'solid', borderColor: C.line, backgroundColor: C.tile },
  slotSel: { borderStyle: 'solid', borderColor: C.green, backgroundColor: C.okBg },
  slotOk: { borderStyle: 'solid', borderColor: C.mint, backgroundColor: C.okBg },
  slotBad: { borderStyle: 'solid', borderColor: C.coral, backgroundColor: C.badBg },
  slotT: { color: C.ink, fontSize: 18, fontWeight: '800' },
  bank: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  chip: { backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderBottomWidth: 2, borderBottomColor: C.tile3, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 16 },
  chipT: { color: C.ink, fontSize: 17, fontWeight: '800' },
  btn: { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 18, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  btnT: { color: C.onAccent, fontSize: 16, fontWeight: '700' },
  // Zuordnen
  help: { color: C.mute, fontSize: 13.5, fontWeight: '600', marginTop: 4 },
  cols: { flexDirection: 'row', gap: 10, marginTop: 10 },
  col: { flex: 1 },
  cellWrap: { marginBottom: 10 },
  cell: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 64, backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderBottomWidth: 2, borderBottomColor: C.tile3, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 10 },
  cellSel: { borderColor: C.green, borderBottomColor: C.green, backgroundColor: C.okBg },
  cellBad: { borderColor: C.coral, borderBottomColor: C.coral, backgroundColor: C.badBg },
  cellT: { flexShrink: 1, color: C.ink, fontSize: 15, fontWeight: '600', lineHeight: 20, textAlign: 'center' },
});
let Q: any;
onStyles(() => { Q = mkQ(); });
