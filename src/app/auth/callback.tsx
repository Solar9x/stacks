'use no memo';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from '../../components/Extras';
import { Btn } from '../../components/ui';
import { api, ApiError } from '../../lib/api';
import { C } from '../../lib/feedback';
import { setToken } from '../../lib/session';
import { supabase } from '../../lib/supabase';

export default function GoogleCallback() {
  const router = useRouter();
  const started = useRef(false);
  const [message, setMessage] = useState('Anmeldung wird abgeschlossen…');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(location.search);
    const cancelled = params.get('error') === 'access_denied';
    const described = params.get('error_description');
    if (params.get('error')) {
      setFailed(true);
      setMessage(cancelled ? 'Die Anmeldung mit Google wurde abgebrochen.' : described || 'Google hat die Anmeldung nicht abgeschlossen.');
      return;
    }
    const code = params.get('code');
    if (!supabase || !code) {
      setFailed(true);
      setMessage('Die Anmeldung mit Google ist noch nicht eingerichtet.');
      return;
    }
    void (async () => {
      const exchanged = await supabase.auth.exchangeCodeForSession(code);
      const accessToken = exchanged.data.session?.access_token;
      if (exchanged.error || !accessToken) {
        setFailed(true);
        setMessage('Die Google-Anmeldung ist abgelaufen. Versuch es noch einmal.');
        return;
      }
      try {
        const session = await api<{ token: string }>('POST', '/api/auth/supabase', { accessToken });
        await setToken(session.token);
        router.replace('/');
      } catch (e) {
        setFailed(true);
        setMessage(e instanceof ApiError ? e.message : 'Die Anmeldung konnte nicht abgeschlossen werden.');
      }
    })();
  }, [router]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: 28 }}>
      {!failed && <ActivityIndicator color={C.green} />}
      <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink, textAlign: 'center', marginTop: 16 }}>{message}</Text>
      {failed && <Btn t="Zurück zur Anmeldung" go={() => router.replace('/')} />}
    </View>
  );
}
