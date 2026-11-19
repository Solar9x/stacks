'use no memo'; // Damit sich der Dark Mode sofort überall ändert
import { Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, useFonts } from '@expo-google-fonts/outfit';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StatusBar, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Auth from '../components/Auth';
import { Text } from '../components/Extras';
import MainApp from '../components/MainApp';
import Onboarding from '../components/Onboarding';
import { Btn } from '../components/ui';
import { api, API_URL, getConfig, setUnauthorizedHandler, type ServerConfig } from '../lib/api';
import { C, prefs, themeBus } from '../lib/feedback';
import { getToken, setToken } from '../lib/session';
import { completeGoogleReturn, signOutGoogle } from '../lib/supabase';
import { useProfile } from '../lib/store';

// Im Browser bleibt die App im Handy-Format (höchstens 480 Pixel breit) und steht in der Mitte
const Frame = ({ children }: any) =>
Platform.OS === 'web' ? (
<View style={{ flex: 1, backgroundColor: C.bg }}>{children}</View>
) : (
<>{children}</>
);

function Offline({ msg, retry }: { msg: string; retry: () => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: 28 }}>
      <Ionicons name="cloud-offline" size={56} color={C.mute} style={{ alignSelf: 'center' }} />
      <Text style={{ fontSize: 24, fontWeight: '900', color: C.ink, textAlign: 'center', marginTop: 14 }}>Keine Verbindung</Text>
      <Text style={{ fontSize: 15, color: C.mute, textAlign: 'center', marginTop: 8, lineHeight: 21 }}>{msg}</Text>
      <Text style={{ fontSize: 12, color: C.mute, textAlign: 'center', marginTop: 8 }}>Server: {API_URL}</Text>
      <Btn t="Nochmal versuchen" icon="refresh" go={retry} />
    </View>
  );
}

export default function Index() {
const [fontsOk] = useFonts({ Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold });
const [authed, setAuthed] = useState<boolean | null>(null);
const [cfg, setCfg] = useState<ServerConfig | null>(null);
const [cfgErr, setCfgErr] = useState<string | null>(null);
const store = useProfile(!!authed && !!cfg);
const [, tick] = useState(0);
useEffect(() => {
const f = () => tick((n) => n + 1);
themeBus.add(f);
return () => { themeBus.delete(f); };
}, []);
const loadCfg = useCallback(() => {
  setCfgErr(null);
  getConfig().then(setCfg).catch((e) => setCfgErr(e.message));
}, []);
const [googleErr, setGoogleErr] = useState<string | null>(null);
useEffect(() => {
  setUnauthorizedHandler(() => setAuthed(false));
  let stop = false;
  (async () => {
    if (Platform.OS === 'web' && location.hash.length > 1) {
      const hash = new URLSearchParams(location.hash.slice(1));
      const token = hash.get('auth');
      const error = hash.get('auth_error');
      if (token) await setToken(token);
      if (error) setGoogleErr(error);
      if (token || error) history.replaceState(null, '', location.pathname + location.search);
    }
    const google = await completeGoogleReturn();
    if (!stop && google && google !== 'ok') setGoogleErr(google);
    const t = await getToken();
    if (!stop) setAuthed(!!t);
  })();
  loadCfg();
  return () => { stop = true; setUnauthorizedHandler(null); };
}, [loadCfg]);
const logout = async () => {
  try { await api('POST', '/api/auth/logout'); } catch {}
  await signOutGoogle();
  await setToken(null);
  setAuthed(false);
};
const bar = <StatusBar barStyle={prefs.dark ? 'light-content' : 'dark-content'} />;
const spinner = (
<View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}>
{bar}
<ActivityIndicator color={C.green} />
</View>
);

if (!fontsOk || authed === null) return spinner;
if (!authed) return <Frame>{bar}<Auth offline={cfgErr} startError={googleErr} onAuthed={() => { setAuthed(true); if (!cfg) loadCfg(); }} /></Frame>;
if (cfgErr && !cfg) return <Frame>{bar}<Offline msg={cfgErr} retry={loadCfg} /></Frame>;
if (!cfg) return spinner;
if (!store.profile) {
  if (store.error) return <Frame>{bar}<Offline msg={store.error} retry={store.act.reload} /></Frame>;
  return spinner;
}
if (!store.profile.onboarded) {
return <Frame>{bar}<Onboarding onDone={(level) => store.update({ onboarded: true, level })} /></Frame>;
}
return <Frame>{bar}<MainApp store={store} cfg={cfg} onLogout={logout} /></Frame>;
}
