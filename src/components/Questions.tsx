'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { Fragment, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from './Extras';
import { FeedbackFx, SpringPressable as Tap, useFlash } from './Spring';
import { FLASH, KeyShell, RiseIn, StateFx, STEP, TfTile, XpFloat, useAnswerFx, type FxState, type Hit } from './QuizFx';
import { C, feedback, onStyles } from '../lib/feedback';
import type { Fill, Match, Question, TF } from './Lessons';

// Die neuen Fragetypen der Quiz-Seite. Mehrfachauswahl (A/B/C) bleibt in MainApp.
// Jeder Typ meldet nur zwei Dinge nach oben:
//   onWrong()  = falsch beantwortet (kostet ein Leben)
//   onSolved() = richtig beantwortet
// Jede Frage hat genau einen Versuch. Nach einem Fehler ist sie gesperrt und zeigt nur noch die Lösung.
// lost = von außen: Die Frage ist verloren (Fehler, Zeit um, oder beim Weitermachen schon falsch beantwortet).

export type QKind = 'mc' | 'tf' | 'fill' | 'match';
export const qType = (q: Question): QKind => (q as any).type || 'mc';
export const Q_LABEL: Record<QKind, string> = { mc: 'QUIZFRAGE', tf: 'WAHR ODER FALSCH', fill: 'LÜCKENTEXT', match: 'ZUORDNEN' };

// lesson = Frage in einer Lektion im Lernpfad: mit allen Effekten aus QuizFx.tsx. Der Text steht auf dem Schild bei „Richtig“ (z. B. +10 XP).
// Ohne lesson (Boss-Fight) bleibt alles schlicht und neutral.
type Props<T> = { q: T; onWrong: () => void; onSolved: () => void; lesson?: string; lost?: boolean };

export function QuestionBody({ q, ...p }: Props<Question>) {
  const t = qType(q);
  if (t === 'tf') return <TrueFalse q={q as TF} {...p} />;
  if (t === 'fill') return <FillBlanks q={q as Fill} {...p} />;
  if (t === 'match') return <MatchPairs q={q as Match} {...p} />;
  return null;
}

// Taste für Wörter (Lückentext) und Zellen (Zuordnen) in den Lektionen
function Key({ state, children, ...rest }: any) {
  return <KeyShell fx={useAnswerFx(state)} base={C.card} edge={C.tile3} border={C.line} {...rest}>{children}</KeyShell>;
}

// ---------- Wahr oder Falsch ----------
function TrueFalse({ q, onWrong, onSolved, lesson, lost }: Props<TF>) {
  const [pick, setPick] = useState<boolean | null>(null);
  const solved = pick === q.a, miss = !solved && (!!lost || pick !== null), over = solved || miss;
  const red = useFlash(miss);
  const judged = useRef(false); // sperrt sofort, auch bei zwei ganz schnellen Tipps
  const choose = (v: boolean): Hit | null => {
    if (over || judged.current) return null;
    judged.current = true;
    setPick(v);
    if (v === q.a) { onSolved(); return 'ok'; }
    onWrong(); return 'bad';
  };
  const btn = (v: boolean) => {
    const st: FxState = !over ? '' : v === q.a ? (solved ? 'ok' : 'sol') : pick === v || (lesson && miss) ? 'bad' : 'dim';
    if (lesson) return <TfTile key={String(v)} v={v} xp={lesson} disabled={over} onPress={() => choose(v)} state={st} />;
    const good = st === 'ok' || st === 'sol', bad = st === 'bad' && red;
    return (
      <FeedbackFx key={String(v)} state={good ? 'ok' : bad ? 'bad' : over ? 'dim' : ''} radius={18} style={{ flex: 1 }}>
        <Tap onPress={() => choose(v)} disabled={over} style={[Q.tf, good && Q.tfOk, bad && Q.tfBad]}>
          {/* Vor der Antwort neutral, Grün und Rot erst als Ergebnis */}
          <Ionicons name={(over ? good : v) ? 'checkmark-circle' : 'close-circle'} size={36} color={good || bad ? '#fff' : C.ink} />
          <Text style={[Q.tfT, (good || bad) && { color: '#fff' }]}>{v ? 'Wahr' : 'Falsch'}</Text>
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

function FillBlanks({ q, onWrong, onSolved, lesson, lost }: Props<Fill>) {
  const parts = q.text.split('___');
  const n = parts.length - 1;
  const [slots, setSlots] = useState<(number | null)[]>(Array(n).fill(null)); // pro Lücke: Nummer des Worts aus der Bank
  const [res, setRes] = useState<'idle' | 'bad' | 'ok' | 'sol'>('idle'); // bad = falsche Wörter sind kurz rot, sol = die Lösung steht in den Lücken
  const [wrong, setWrong] = useState<boolean[]>([]);
  const over = res !== 'idle' || !!lost, sol = res === 'sol' || (!!lost && res === 'idle');
  const word = (k: number | null) => (k === null ? '' : q.bank[k]);
  const used = (k: number) => slots.includes(k);
  const full = slots.every((s) => s !== null);

  const [sel, setSel] = useState<number | null>(null); // gewählte Lücke: das nächste Wort kommt dort hinein
  const put = (k: number) => {
    if (over) return;
    if (used(k)) { setSlots(slots.map((s) => (s === k ? null : s))); return; } // Wort nochmal antippen: zurück in die Bank
    let i = sel !== null ? sel : slots.indexOf(null);
    if (i < 0) i = n - 1; // alle Lücken voll: die letzte Lücke tauschen
    setSlots(slots.map((s, j) => (j === i ? k : s)));
    setSel(null);
  };
  const clear = (i: number) => {
    if (over) return;
    feedback.tap();
    if (slots[i] === null) { setSel(sel === i ? null : i); return; } // leere Lücke antippen = auswählen
    setSlots(slots.map((s, j) => (j === i ? null : s)));
    setSel(i); // Wort tauschen: Lücke ist frei und gewählt, jetzt ein anderes Wort antippen
  };
  const check = () => {
    if (!full || over) return;
    const bad = slots.map((s, i) => word(s) !== q.answer[i]);
    if (!bad.some(Boolean)) { setRes('ok'); onSolved(); return; }
    setRes('bad'); setWrong(bad); setSel(null); onWrong();
    setTimeout(() => setRes('sol'), FLASH); // gleich danach stehen die richtigen Wörter in den Lücken
  };

  const slot = (i: number) => {
    const filled = slots[i] !== null;
    const st: FxState = res === 'ok' ? 'ok' : sol ? 'sol' : res === 'bad' && wrong[i] ? 'bad' : '', good = st === 'ok' || st === 'sol';
    const box = (
      <Tap key={'s' + i} onPress={() => clear(i)} haptic={false} style={[Q.slot, filled && Q.slotOn, sel === i && !over && Q.slotSel, good && Q.slotOk, st === 'bad' && Q.slotBad]}>
        <Text style={[Q.slotT, good && { color: C.mint }, st === 'bad' && { color: C.coral }]}>{(sol ? q.answer[i] : word(slots[i])) || ' '}</Text>
      </Tap>
    );
    return lesson ? <StateFx key={'s' + i} state={st} radius={12}>{box}</StateFx> : box;
  };

  const Card = lesson ? RiseIn : View;
  return (
    <View>
      {lesson && res === 'ok' ? <XpFloat text={lesson} /> : null}
      <Card {...(lesson ? { delay: STEP } : {})} style={Q.sent}>
        {parts.map((p, i) => (
          <Fragment key={i}>
            {words(p).map((w, j) => <Text key={j} style={[Q.w, j === 0 && glued(p) && { marginLeft: -6 }]}>{w}</Text>)}
            {i < n && slot(i)}
          </Fragment>
        ))}
      </Card>
      <View style={Q.bank}>
        {q.bank.map((b, k) => lesson ? (
          <RiseIn key={b} delay={STEP * 2 + k * 45}>
            <Key state={over || used(k) ? 'dim' : ''} radius={14} disabled={over} label={b} face={Q.chipKey} onPress={() => { feedback.tap(); put(k); }}>
              <Text style={Q.chipT}>{b}</Text>
            </Key>
          </RiseIn>
        ) : (
          <Tap key={b} onPress={() => put(k)} disabled={over} style={[Q.chip, (over || used(k)) && { opacity: 0.3 }]}>
            <Text style={Q.chipT}>{b}</Text>
          </Tap>
        ))}
      </View>
      {!over && (
        <Card {...(lesson ? { delay: STEP * 2 + q.bank.length * 45 } : {})}>
          <Tap onPress={check} disabled={!full} style={[Q.btn, !full && { opacity: 0.4 }]}>
            <Text style={Q.btnT}>Prüfen</Text>
          </Tap>
        </Card>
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

function MatchPairs({ q, onWrong, onSolved, lesson, lost }: Props<Match>) {
  const pairs = q.pairs;
  const order = useMemo(() => shuffled(pairs.length, q.q + pairs[0][0]), []);
  const [sel, setSel] = useState<number | null>(null); // links angetippter Begriff
  const [done, setDone] = useState<boolean[]>(pairs.map(() => false));
  const [flash, setFlash] = useState<{ l: number; r: number } | null>(null); // falsches Paar, kurz rot
  const [miss, setMiss] = useState(false); // ein falsches Paar: Danach zeigen alle Farben die Lösung
  const over = miss || !!lost;
  const judged = useRef(false); // sperrt sofort, auch bei zwei ganz schnellen Tipps

  const pickL = (i: number) => { if (!done[i] && !over) setSel(sel === i ? null : i); };
  const pickR = (p: number): Hit | void => {
    if (done[p] || over || judged.current || sel === null) return;
    if (sel === p) {
      const nd = done.map((d, i) => d || i === p);
      setDone(nd); setSel(null);
      if (nd.every(Boolean)) onSolved(); else if (lesson) feedback.tap();
      return 'ok';
    } else {
      setFlash({ l: sel, r: p }); setSel(null); setMiss(true); judged.current = true; onWrong();
      setTimeout(() => setFlash(null), FLASH);
      return 'bad';
    }
  };

  const cell = (p: number, label: string, side: 'l' | 'r', row: number) => {
    const bad = !!flash && (side === 'l' ? flash.l === p : flash.r === p);
    const sol = over && !done[p] && !bad, ok = done[p] || sol, col = PC[p % PC.length];
    const isSel = side === 'l' && sel === p && !ok;
    if (lesson) {
      const st: FxState = sol ? 'sol' : ok ? 'ok' : bad ? 'bad' : '';
      return (
        <RiseIn key={side + p} delay={STEP * (row + 1) + (side === 'r' ? 30 : 0)} style={Q.cellWrap}>
          <Key state={st} radius={16} okColor={[col, col]} disabled={ok || over} label={label} onPress={() => { if (side === 'r' && sel !== null) return pickR(p); feedback.tap(); if (side === 'l') pickL(p); }}
            base={isSel ? C.tint : C.card} border={isSel ? C.green : C.line} edge={isSel ? C.green : C.tile3} face={Q.cellKey}>
            <Text style={[Q.cellT, side === 'l' && { fontWeight: '800' }, (ok || bad) && { color: '#fff' }]}>{label}</Text>
            {ok && <Ionicons name="checkmark-circle" size={18} color="#fff" />}
          </Key>
        </RiseIn>
      );
    }
    return (
      <View key={side + p} style={Q.cellWrap}>
        <Tap onPress={() => (side === 'l' ? pickL(p) : pickR(p))} disabled={ok || over} haptic={!ok}
          style={[Q.cell, isSel && Q.cellSel, bad && Q.cellBad, ok && { backgroundColor: col + '26', borderColor: col, borderBottomColor: col }]}>
          <Text style={[Q.cellT, side === 'l' && { fontWeight: '800' }]}>{label}</Text>
          {ok && <Ionicons name="checkmark-circle" size={18} color={col} />}
        </Tap>
      </View>
    );
  };

  const Card = lesson ? RiseIn : View;
  return (
    <View>
      {lesson && done.every(Boolean) ? <XpFloat text={lesson} /> : null}
      <Card {...(lesson ? { delay: STEP } : {})}><Text style={Q.help}>{over ? 'So gehören die Paare zusammen: gleiche Farbe, gleiches Paar.' : 'Tippe links einen Begriff an, dann rechts die passende Bedeutung.'}</Text></Card>
      <View style={Q.cols}>
        <View style={Q.col}>{pairs.map((p, i) => cell(i, p[0], 'l', i))}</View>
        <View style={Q.col}>{order.map((p, i) => cell(p, pairs[p][1], 'r', i))}</View>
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
  slotSel: { borderStyle: 'solid', borderColor: C.green, backgroundColor: C.tint },
  slotOk: { borderStyle: 'solid', borderColor: C.mint, backgroundColor: C.okBg },
  slotBad: { borderStyle: 'solid', borderColor: C.coral, backgroundColor: C.badBg },
  slotT: { color: C.ink, fontSize: 18, fontWeight: '800' },
  bank: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  chip: { backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderBottomWidth: 2, borderBottomColor: C.tile3, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 16 },
  chipKey: { paddingVertical: 10, paddingHorizontal: 16 },
  chipT: { color: C.ink, fontSize: 17, fontWeight: '800' },
  btn: { backgroundColor: C.accent, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 18, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  btnT: { color: C.onAccent, fontSize: 16, fontWeight: '700' },
  // Zuordnen
  help: { color: C.mute, fontSize: 13.5, fontWeight: '600', marginTop: 4 },
  cols: { flexDirection: 'row', gap: 10, marginTop: 10 },
  col: { flex: 1 },
  cellWrap: { marginBottom: 10 },
  cell: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 64, backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderBottomWidth: 2, borderBottomColor: C.tile3, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 10 },
  cellKey: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 64, paddingHorizontal: 10, paddingVertical: 10 },
  cellSel: { borderColor: C.green, borderBottomColor: C.green, backgroundColor: C.tint },
  cellBad: { borderColor: C.coral, borderBottomColor: C.coral, backgroundColor: C.badBg },
  cellT: { flexShrink: 1, color: C.ink, fontSize: 15, fontWeight: '600', lineHeight: 20, textAlign: 'center' },
});
let Q: any;
onStyles(() => { Q = mkQ(); });
