import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from './Extras';
import { FadeUp, SpringPressable } from './Spring';
import { C, feedback, onStyles } from '../lib/feedback';
import { DAILY_GOALS } from '../lib/profile';

// Erster Start in zwei Schritten: erst der Name, dann gleich das Tagesziel (später änderbar unter „Mehr“).
// Das frühere Anfangs-Quiz ("Wie fit bist du schon?") ist weg, weil es die Lektionen nicht verändert hat.
const GOAL_INFO: Record<number, [string, string, string]> = {
  10: ['leaf', 'Locker', 'Ein kleiner Schritt pro Tag'],
  20: ['walk', 'Normal', 'Ungefähr eine Lektion am Tag'],
  30: ['bicycle', 'Ehrgeizig', 'Eine Lektion und etwas Übung'],
  50: ['rocket', 'Profi', 'Mehrere Lektionen am Tag'],
};

export default function Onboarding({ onDone }: { onDone: (name: string, goal: number) => void }) {
  const [step, setStep] = useState<'name' | 'goal'>('name');
  const [name, setName] = useState('');
  const [goal, setGoal] = useState(20);
  const clean = name.replace(/\s+/g, ' ').trim();
  const ok = clean.length >= 1;
  const next = () => { if (ok) { feedback.tap(); setStep('goal'); } };
  const finish = () => { feedback.levelUp(); onDone(clean.slice(0, 20), goal); };

  // Fortschritt oben: zwei Punkte
  const dots = (
    <View style={st.dots}>
      {[0, 1].map((k) => <View key={k} style={[st.dot, (k === 0 || step === 'goal') && st.dotOn]} />)}
    </View>
  );

  if (step === 'goal') {
    return (
      <SafeAreaView style={st.page}>
        <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
          <View style={st.top}>
            <SpringPressable onPress={() => setStep('name')} style={st.back} accessibilityLabel="Zurück"><Ionicons name="chevron-back" size={24} color={C.ink} /></SpringPressable>
            {dots}
            <View style={{ width: 44 }} />
          </View>
          <Animated.View entering={FadeInRight.duration(380)}>
            <View style={st.flag}><Ionicons name="flag" size={44} color={C.onAccent} /></View>
            <Text style={st.h1}>Hi {clean}! Wie viel willst du am Tag lernen?</Text>
            <Text style={st.p}>Dein Tagesziel zählt die XP, die du an einem Tag sammelst. Schaffst du es, gibt es 5 Münzen extra.</Text>
          </Animated.View>
          {DAILY_GOALS.map((g, i) => {
            const [ic, t, sub] = GOAL_INFO[g] || ['flag', g + ' XP', ''];
            const on = goal === g;
            return (
              <FadeUp key={g} i={3 + i * 2}>
                <SpringPressable onPress={() => { feedback.tap(); setGoal(g); }} style={[st.goal, on && st.goalOn]} accessibilityLabel={t + ', ' + g + ' XP pro Tag'}>
                  <View style={[st.goalIc, on && { backgroundColor: C.accent }]}><Ionicons name={ic as any} size={24} color={on ? C.onAccent : C.green} /></View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={st.goalT}>{t}</Text>
                      {g === 20 ? <View style={st.tag}><Text style={st.tagT}>Empfohlen</Text></View> : null}
                    </View>
                    <Text style={st.goalS}>{sub}</Text>
                  </View>
                  <View style={st.xp}><Text style={st.xpN}>{g}</Text><Text style={st.xpL}>XP</Text></View>
                  <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={on ? C.green : C.line} />
                </SpringPressable>
              </FadeUp>
            );
          })}
          <SpringPressable onPress={finish} style={st.btn}><Text style={st.btnT}>Los geht’s</Text></SpringPressable>
          <Text style={st.note}>Du kannst dein Ziel jederzeit unter „Mehr“ ändern.</Text>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={st.page}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Animated.View entering={FadeInDown.duration(420)} style={st.body}>
          <View style={{ alignItems: 'center', marginBottom: 18 }}>{dots}</View>
          <Ionicons name="person-circle" size={88} color={C.green} style={{ alignSelf: 'center', marginBottom: 12 }} />
          <Text style={st.h1}>Wie sollen wir dich nennen?</Text>
          <Text style={st.p}>Nimm einen Spitznamen, deinen echten Namen brauchst du nicht. Du kannst ihn später unter „Mehr“ ändern.</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={20}
            placeholder="z. B. Alex"
            placeholderTextColor={C.mute}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={next}
            style={st.input}
            accessibilityLabel="Dein Name"
          />
          <SpringPressable onPress={next} disabled={!ok} style={[st.btn, !ok && { opacity: 0.4 }]}>
            <Text style={st.btnT}>Weiter</Text>
          </SpringPressable>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const mkSt = () => StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  body: { flex: 1, padding: 24, justifyContent: 'center' },
  scroll: { padding: 22, paddingBottom: 36 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 26, height: 7, borderRadius: 4, backgroundColor: C.line },
  dotOn: { backgroundColor: C.accent },
  flag: { width: 84, height: 84, borderRadius: 42, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 14 },
  h1: { fontSize: 29, fontWeight: '900', letterSpacing: -0.9, color: C.ink, textAlign: 'center', lineHeight: 35 },
  p: { fontSize: 16.5, lineHeight: 24, color: C.ink, opacity: 0.75, textAlign: 'center', marginTop: 10, marginBottom: 16 },
  input: { backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 16, fontSize: 20, color: C.ink, fontFamily: 'Nunito_800ExtraBold', textAlign: 'center' },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 22, borderWidth: 2, borderColor: C.line, padding: 14, marginTop: 10 },
  goalOn: { borderColor: C.accent, backgroundColor: C.okBg },
  goalIc: { width: 46, height: 46, borderRadius: 15, backgroundColor: C.tile, alignItems: 'center', justifyContent: 'center' },
  goalT: { color: C.ink, fontSize: 18, fontWeight: '900' },
  goalS: { color: C.mute, fontSize: 14, fontWeight: '600', marginTop: 1 },
  tag: { backgroundColor: C.accent, borderRadius: 99, paddingVertical: 2, paddingHorizontal: 8 },
  tagT: { color: C.onAccent, fontSize: 11, fontWeight: '900' },
  xp: { alignItems: 'center', minWidth: 40 },
  xpN: { color: C.ink, fontSize: 20, fontWeight: '900', lineHeight: 22 },
  xpL: { color: C.mute, fontSize: 11, fontWeight: '800' },
  btn: { backgroundColor: C.accent, borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginTop: 18 },
  btnT: { color: C.onAccent, fontSize: 17, fontWeight: '900' },
  note: { color: C.mute, fontSize: 13, textAlign: 'center', marginTop: 12 },
});

let st: any;
onStyles(() => { st = mkSt(); });
