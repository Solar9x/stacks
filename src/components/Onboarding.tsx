import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from './Extras';
import { SpringPressable } from './Spring';
import { C, onStyles } from '../lib/feedback';

// Erster Start: nur noch der Name. Das frühere Anfangs-Quiz ("Wie fit bist du schon?") ist weg, weil es die Lektionen nicht verändert hat.
export default function Onboarding({ onDone }: { onDone: (name: string) => void }) {
  const [name, setName] = useState('');
  const clean = name.replace(/\s+/g, ' ').trim();
  const ok = clean.length >= 1;
  const go = () => { if (ok) onDone(clean.slice(0, 20)); };
  return (
    <SafeAreaView style={st.page}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Animated.View entering={FadeInDown.duration(420)} style={st.body}>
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
            returnKeyType="done"
            onSubmitEditing={go}
            style={st.input}
            accessibilityLabel="Dein Name"
          />
          <SpringPressable onPress={go} disabled={!ok} style={[st.btn, !ok && { opacity: 0.4 }]}>
            <Text style={st.btnT}>Los geht’s</Text>
          </SpringPressable>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const mkSt = () => StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  body: { flex: 1, padding: 24, justifyContent: 'center' },
  h1: { fontSize: 32, fontWeight: '900', letterSpacing: -1, color: C.ink, textAlign: 'center', lineHeight: 37 },
  p: { fontSize: 17, lineHeight: 25, color: C.ink, opacity: 0.75, textAlign: 'center', marginTop: 12, marginBottom: 18 },
  input: { backgroundColor: C.card, borderWidth: 2, borderColor: C.line, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 16, fontSize: 20, color: C.ink, fontFamily: 'Nunito_800ExtraBold', textAlign: 'center' },
  btn: { backgroundColor: C.accent, borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginTop: 16 },
  btnT: { color: C.onAccent, fontSize: 17, fontWeight: '900' },
});

let st: any;
onStyles(() => { st = mkSt(); });
