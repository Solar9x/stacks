'use no memo';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Text } from '../../components/Extras';
import { Btn } from '../../components/ui';
import { C } from '../../lib/feedback';
import { completeGoogleReturn } from '../../lib/supabase';

export default function GoogleCallback() {
  const router = useRouter();
  const started = useRef(false);
  const [message, setMessage] = useState('Anmeldung wird abgeschlossen…');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const result = await completeGoogleReturn();
      if (result === 'ok') {
        router.replace('/');
        return;
      }
      setFailed(true);
      setMessage(result ?? 'Die Anmeldung mit Google ist noch nicht eingerichtet.');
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
