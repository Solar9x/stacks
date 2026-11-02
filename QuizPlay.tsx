import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Choice, QC, Text } from './Extras';
import { SpringPressable as Tap } from './Spring';
import { C } from '../lib/feedback';
import type { Question } from './Lessons';

function Btn({ t, go }: { t: string; go: () => void }) {
  return (
    <Tap onPress={go} style={{ backgroundColor: C.deep, borderRadius: 18, paddingVertical: 16, alignItems: 'center', marginTop: 16, borderBottomWidth: 4, borderBottomColor: C.dark }}>
      <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800' }}>{t}</Text>
    </Tap>
  );
}

function kindOf(q: Question) {
  return q.kind || 'mc';
}

export default function QuizPlay({
  q, hearts, isLast, onWrong, onRight, onNext,
}: {
  q: Question;
  hearts: number;
  isLast: boolean;
  onWrong: () => void;
  onRight: () => void;
  onNext: () => void;
}) {
  const k = kindOf(q);
  const [pick, setPick] = useState<number | null>(null);
  const [blank, setBlank] = useState<string | null>(null);
  const [selL, setSelL] = useState<number | null>(null);
  const [done, setDone] = useState<Record<number, number>>({});
  const [bad, setBad] = useState<number | null>(null);
  const rightOrder = useMemo(() => {
    if (k !== 'match' || !q.right) return [];
    return q.right.map((_, i) => i).sort((a, b) => ((a * 7 + (q.left?.[0].length || 1)) % 5) - ((b * 3) % 5) || a - b);
  }, [k, q]);

  const ok = k === 'mc' || k === 'tf'
    ? pick === q.a
    : k === 'blank'
      ? blank === q.blank
      : Object.keys(done).length === (q.left?.length || 0);

  const failMc = pick !== null && pick !== q.a;
  const failBlank = blank !== null && blank !== q.blank;

  const chooseMc = (i: number) => {
    if (ok) return;
    setPick(i);
    if (i === q.a) onRight();
    else onWrong();
  };
  const chooseBlank = (w: string) => {
    if (ok) return;
    setBlank(w);
    if (w === q.blank) onRight();
    else onWrong();
  };
  const tapLeft = (i: number) => {
    if (done[i] !== undefined) return;
    setSelL(i);
    setBad(null);
  };
  const tapRight = (ri: number) => {
    if (selL === null) return;
    if (Object.values(done).includes(ri)) return;
    const want = q.pairs ? q.pairs[selL] : selL;
    if (ri === want) {
      const next = { ...done, [selL]: ri };
      setDone(next);
      setSelL(null);
      if (Object.keys(next).length === (q.left?.length || 0)) onRight();
    } else {
      setBad(ri);
      onWrong();
      setTimeout(() => setBad(null), 450);
    }
  };

  const fb = (
    <>
      {ok && <Text style={{ fontWeight: '800', marginTop: 16, fontSize: 16, color: C.mint }}>Richtig! {q.why}</Text>}
      {(failMc || failBlank) && <Text style={{ fontWeight: '800', marginTop: 16, fontSize: 16, color: C.coral }}>Nicht ganz, noch {hearts} Leben. {q.hint}</Text>}
      {ok && <Btn t={isLast ? 'Lektion abschließen' : 'Weiter'} go={onNext} />}
    </>
  );

  if (k === 'tf') {
    const opts = q.o?.length ? q.o : ['Wahr', 'Falsch'];
    return (
      <View>
        {opts.map((o, i) => (
          <Choice key={o} letter={i === 0 ? 'W' : 'F'} text={o} color={QC[i][0]} edge={QC[i][1]} disabled={ok}
            state={i === q.a && ok ? 'ok' : pick === i ? 'bad' : ok ? 'dim' : ''} onPress={() => chooseMc(i)} />
        ))}
        {fb}
      </View>
    );
  }

  if (k === 'blank') {
    const parts = (q.prompt || q.q).split('___');
    return (
      <View>
        <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink, lineHeight: 26, marginTop: 4 }}>
          {parts[0]}
          <Text style={{ color: C.green, textDecorationLine: 'underline' }}>{blank || '______'}</Text>
          {parts[1] || ''}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {(q.bank || []).map((w) => {
            const state = blank === w && w === q.blank ? 'ok' : blank === w ? 'bad' : ok && w !== q.blank ? 'dim' : '';
            return (
              <Tap key={w} disabled={ok} onPress={() => chooseBlank(w)} style={{
                backgroundColor: state === 'ok' ? C.mint : state === 'bad' ? C.coral : C.card,
                borderRadius: 14, borderWidth: 1.5, borderColor: C.line, paddingVertical: 12, paddingHorizontal: 14, minWidth: '46%',
                opacity: state === 'dim' ? 0.4 : 1,
              }}>
                <Text style={{ fontWeight: '800', color: state === 'ok' || state === 'bad' ? '#fff' : C.ink, textAlign: 'center' }}>{w}</Text>
              </Tap>
            );
          })}
        </View>
        {fb}
      </View>
    );
  }

  if (k === 'match') {
    return (
      <View>
        <Text style={{ color: C.mute, fontWeight: '700', marginBottom: 8 }}>Tippe links einen Begriff, dann rechts die passende Erklärung.</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            {(q.left || []).map((lab, i) => {
              const locked = done[i] !== undefined;
              const on = selL === i;
              return (
                <Tap key={lab} onPress={() => tapLeft(i)} disabled={locked} style={{
                  marginTop: 8, padding: 12, borderRadius: 14, borderWidth: 2,
                  borderColor: locked ? C.mint : on ? C.green : C.line,
                  backgroundColor: locked ? C.okBg : C.card,
                }}>
                  <Text style={{ fontWeight: '800', color: C.ink }}>{lab}</Text>
                </Tap>
              );
            })}
          </View>
          <View style={{ flex: 1 }}>
            {rightOrder.map((ri) => {
              const used = Object.values(done).includes(ri);
              return (
                <Tap key={ri} onPress={() => tapRight(ri)} disabled={used || selL === null} style={{
                  marginTop: 8, padding: 12, borderRadius: 14, borderWidth: 2,
                  borderColor: used ? C.mint : bad === ri ? C.coral : C.line,
                  backgroundColor: used ? C.okBg : bad === ri ? C.badBg : C.card,
                  opacity: selL === null && !used ? 0.7 : 1,
                }}>
                  <Text style={{ fontWeight: '700', color: C.ink, fontSize: 13 }}>{q.right?.[ri]}</Text>
                </Tap>
              );
            })}
          </View>
        </View>
        {ok && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 }}><Ionicons name="checkmark-circle" size={20} color={C.mint} /><Text style={{ fontWeight: '800', color: C.mint, flex: 1 }}>Passt! {q.why}</Text></View>}
        {ok && <Btn t={isLast ? 'Lektion abschließen' : 'Weiter'} go={onNext} />}
      </View>
    );
  }

  return (
    <View>
      {(q.o || []).map((o, i) => (
        <Choice key={o} letter={'ABCD'[i]} text={o} color={QC[i % QC.length][0]} edge={QC[i % QC.length][1]} disabled={ok}
          state={i === q.a && ok ? 'ok' : pick === i ? 'bad' : ok ? 'dim' : ''} onPress={() => chooseMc(i)} />
      ))}
      {fb}
    </View>
  );
}
