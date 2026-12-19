'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Icon } from './Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from './Extras';
import { Btn, Notice, Segmented } from './ui';
import { C, onStyles } from '../lib/feedback';
import { api, ApiError, type User } from '../lib/api';
import { setToken } from '../lib/session';
import { signInWithGoogle } from '../lib/supabase';

const USERNAME = /^[a-zA-Z0-9_.-]{3,20}$/;
const EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/i;

// Anmelden oder Konto anlegen. Bewusst ohne E-Mail, Telefonnummer oder echten Namen.
function PressableGoogle({ onPress, busy }: { onPress: () => void; busy: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityState={{ busy, disabled: busy }} accessibilityLabel="Mit Google fortfahren" style={[a.google, busy && { opacity: 0.65 }]}>
      {busy ? <ActivityIndicator color={C.ink} /> : <Icon name="logo-google" size={18} color={C.ink} />}
      <Text style={a.googleT}>{busy ? 'Weiter zu Google…' : 'Mit Google fortfahren'}</Text>
    </Pressable>
  );
}

export default function Auth({ onAuthed, offline, startError }: { onAuthed: (u: User) => void; offline?: string | null; startError?: string | null }) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [name, setName] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(startError ?? null);
  const [sent, setSent] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);

  const reg = mode === 'register';
  let problem: string | null = null;
  if (reg && email && !EMAIL.test(email.trim())) problem = 'Die E-Mail-Adresse sieht nicht richtig aus.';
  else if (reg && username && !USERNAME.test(username)) problem = 'Benutzername: 3 bis 20 Zeichen, nur Buchstaben, Zahlen, Punkt, Strich oder Unterstrich.';
  else if (!reg && username && !USERNAME.test(username) && !EMAIL.test(username.trim())) problem = 'Gib deinen Benutzernamen oder deine E-Mail ein.';
  else if (reg && password && password.length < 8) problem = 'Das Passwort braucht mindestens 8 Zeichen.';
  else if (reg && password2 && password !== password2) problem = 'Die Passwörter sind nicht gleich.';
  const identOk = reg ? USERNAME.test(username) : USERNAME.test(username) || EMAIL.test(username.trim());
  const codeReady = /^[0-9]{6}$/.test(code);
  const ready = challenge ? codeReady : identOk && (!reg || EMAIL.test(email.trim())) && password.length >= (reg ? 8 : 1) && (!reg || password === password2) && !problem;

  const submit = async () => {
    setBusy(true); setErr(null);
    try {
      if (reg && challenge) {
        const r = await api<{ token: string; user: User }>('POST', '/api/auth/email/verify', { challenge, code });
        await setToken(r.token);
        onAuthed(r.user);
        return;
      }
      if (reg) {
        const r = await api<{ sent: true; challenge: string; message: string }>('POST', '/api/auth/email', { username, email: email.trim(), password, displayName: name.trim() || undefined });
        setChallenge(r.challenge);
        setCode('');
        setSent(r.message);
        return;
      }
      if (challenge) {
        const r = await api<{ token: string; user: User }>('POST', '/api/auth/email/verify', { challenge, code });
        await setToken(r.token);
        onAuthed(r.user);
        return;
      }
      const r = await api<{ token?: string; user?: User; sent?: true; challenge?: string; message?: string }>('POST', '/api/auth/login', { username, password });
      if (r.challenge) {
        setChallenge(r.challenge);
        setCode('');
        setSent(r.message ?? 'Wir haben dir einen neuen Code geschickt.');
        return;
      }
      if (!r.token || !r.user) throw new ApiError(500, 'error', 'Die Anmeldung konnte nicht abgeschlossen werden.');
      await setToken(r.token);
      onAuthed(r.user);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const field = (v: string, set: (s: string) => void, ph: string, icon: any, o: { secure?: boolean; label: string; hint?: string; type?: any } ) => (
    <>
      <Text style={a.lab}>{o.label}</Text>
      <View style={a.field}>
        <Icon name={icon} size={20} color={C.mute} />
        <TextInput value={v} onChangeText={(t) => { set(t); setErr(null); }} placeholder={ph} placeholderTextColor={C.mute} style={a.input}
          secureTextEntry={o.secure && !show} autoCapitalize="none" autoCorrect={false} textContentType={o.type} accessibilityLabel={o.label} onSubmitEditing={ready ? submit : undefined} />
        {o.secure && <Pressable onPress={() => setShow(!show)} hitSlop={10} accessibilityRole="button" accessibilityLabel={show ? 'Passwort verbergen' : 'Passwort zeigen'}><Icon name={show ? 'eye-off' : 'eye'} size={20} color={C.mute} /></Pressable>}
      </View>
      {o.hint ? <Text style={a.hint}>{o.hint}</Text> : null}
    </>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
            <View style={{ width: 30, height: 30 }}>
              {[0, 1, 2].map((k) => <View key={k} style={{ position: 'absolute', bottom: k * 8, left: (k % 2) * 3, width: 24, height: 11, borderRadius: 6, backgroundColor: k === 2 ? C.lime : C.green, borderWidth: 2, borderColor: C.ink }} />)}
            </View>
            <Text style={a.word}>Divito</Text>
          </View>
          <Text style={a.h}>{challenge ? 'Code aus der Mail' : reg ? 'Leg dein Konto an' : 'Willkommen zurück'}</Text>
          <Text style={a.sub}>{challenge ? 'Jede Anmeldung bekommt einen neuen Code. Er gilt 15 Minuten und nur einmal.' : reg ? 'Wir schicken dir einen neuen Code. Erst wenn du ihn hier eingibst, ist das Konto angelegt.' : 'Melde dich mit Benutzername oder E-Mail an. Danach schicken wir einen neuen Code.'}</Text>

          <View style={{ marginTop: 18 }}>
            <Segmented items={[['register', 'Neu hier'], ['login', 'Anmelden']]} value={mode} onChange={(v) => { setMode(v); setErr(null); setSent(null); setChallenge(null); setCode(''); }} />
          </View>
          {Platform.OS === 'web' && (
            <>
              <PressableGoogle busy={googleBusy} onPress={() => {
                setGoogleBusy(true);
                setErr(null);
                void signInWithGoogle(location.origin + '/auth/callback').then((result) => {
                  if (result.error) {
                    setErr(result.error);
                    setGoogleBusy(false);
                  }
                });
              }} />
              <View style={a.or}><View style={a.orLine} /><Text style={a.orT}>oder</Text><View style={a.orLine} /></View>
            </>
          )}

          {offline && <Notice tone="bad" icon="cloud-offline" title="Server nicht erreichbar">{offline}</Notice>}

          {challenge ? (
            <>
              <Text style={a.lab}>CODE</Text>
              <View style={a.field}>
                <Icon name="keypad" size={20} color={C.mute} />
                <TextInput value={code} onChangeText={(t) => { setCode(t.replace(/\D/g, '').slice(0, 6)); setErr(null); }} placeholder="123456" placeholderTextColor={C.mute} style={[a.input, a.code]}
                  keyboardType="number-pad" inputMode="numeric" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} accessibilityLabel="Code aus der Mail" onSubmitEditing={codeReady ? submit : undefined} />
              </View>
            </>
          ) : (
            <>
          {reg && field(email, setEmail, 'du@example.com', 'mail', { label: 'E-MAIL', hint: 'Dorthin schicken wir den Code.', type: 'emailAddress' })}
          {field(username, setUsername, reg ? 'z. B. blauerfuchs27' : 'Benutzername oder E-Mail', 'person', { label: reg ? 'BENUTZERNAME' : 'BENUTZERNAME ODER E-MAIL', hint: reg ? 'Nimm einen Spitznamen, nicht deinen echten Namen.' : undefined, type: 'username' })}
          {reg && field(name, setName, 'optional', 'happy', { label: 'WIE SOLLEN WIR DICH NENNEN?', hint: 'Wird nur dir in der App angezeigt.' })}
          {field(password, setPassword, reg ? 'mindestens 8 Zeichen' : 'Passwort', 'lock-closed', { label: 'PASSWORT', secure: true, type: reg ? 'newPassword' : 'password' })}
          {reg && field(password2, setPassword2, 'nochmal eingeben', 'lock-closed', { label: 'PASSWORT WIEDERHOLEN', secure: true, type: 'newPassword' })}
            </>
          )}

          {problem && !challenge && <Notice tone="warn" icon="alert-circle">{problem}</Notice>}
          {sent && <Notice tone="ok" icon="mail">{sent}</Notice>}
          {err && <Notice tone="bad" icon="alert-circle">{err}</Notice>}
          <Btn t={challenge ? 'Code bestätigen' : reg ? 'Code schicken' : 'Anmelden'} busy={busy} off={!ready} go={submit} />
          {challenge && <Btn t="Neuen Code schicken" alt go={() => { setChallenge(null); setCode(''); setSent(null); setErr(null); }} />}

          <View style={a.priv}>
            <Icon name="shield-checkmark" size={20} color={C.green} />
            <Text style={a.privT}>
              Für ein neues Konto schicken wir einen Code an die Adresse, die du angibst. Den gibst du hier ein. Eine Telefonnummer fragen wir nicht. Mit Google bekommen wir nur die Kennung des Google-Kontos und den Vornamen, den Google nennt. Du kannst dein Konto in den Einstellungen jederzeit löschen.
            </Text>
          </View>
          <Text style={a.fine}>Divito ist ein Lernspiel.  Das Depot nutzt echte Börsenkurse, aber nur virtuelles Geld. Es gibt keine echten Käufe, Einzahlungen oder Auszahlungen.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const mkA = () => StyleSheet.create({
  word: { fontSize: 24, fontWeight: '800', letterSpacing: -0.6, color: C.ink },
  h: { fontSize: 30, fontWeight: '800', letterSpacing: -0.8, color: C.ink, marginTop: 28 },
  sub: { fontSize: 15.5, color: C.mute, fontWeight: '600', marginTop: 6, lineHeight: 22 },
  lab: { color: C.mute, fontSize: 11.5, fontWeight: '800', letterSpacing: 1, marginTop: 16, marginBottom: 6 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  input: { flex: 1, fontSize: 16, color: C.ink, paddingVertical: 13, fontFamily: 'Nunito_600SemiBold' },
  code: { fontSize: 22, letterSpacing: 6, fontWeight: '800' },
  hint: { color: C.mute, fontSize: 12.5, fontWeight: '600', marginTop: 5 },
  priv: { flexDirection: 'row', gap: 10, backgroundColor: C.tint, borderRadius: 18, padding: 14, marginTop: 22 },
  privT: { flex: 1, color: C.ink, fontSize: 13.5, lineHeight: 19, fontWeight: '600' },
  fine: { color: C.mute, fontSize: 12.5, lineHeight: 18, marginTop: 12, textAlign: 'center' },
  google: { marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingVertical: 14 },
  googleT: { color: C.ink, fontSize: 16, fontWeight: '800' },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  orLine: { flex: 1, height: 1, backgroundColor: C.line },
  orT: { color: C.mute, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
});
let a: any;
onStyles(() => { a = mkA(); });
