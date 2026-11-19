import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, ApiError } from './api';
import { setToken } from './session';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

export const supabaseConfigured = url.startsWith('https://') && key.startsWith('sb_publishable_');

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url, key, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: false,
        persistSession: true,
        autoRefreshToken: true,
        storage: Platform.OS === 'web' ? undefined : AsyncStorage,
      },
    })
  : null;

export async function signInWithGoogle(redirectTo: string) {
  if (!supabase) return { error: 'Die Anmeldung mit Google ist noch nicht eingerichtet.' };
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, queryParams: { prompt: 'select_account' }, skipBrowserRedirect: false },
  });
  return { error: error ? 'Google hat die Anmeldung nicht gestartet. Prüfe die Einrichtung und versuch es noch einmal.' : null };
}

export async function signOutGoogle() {
  if (!supabase) return;
  await supabase.auth.signOut().catch(() => undefined);
}

// Supabase sends the user back to the site root when the callback path is not on the
// allow list. The code is then in the query string, and the start page has to finish it.
let finishing: Promise<'ok' | string | null> | null = null;

export function completeGoogleReturn(): Promise<'ok' | string | null> {
  if (finishing) return finishing;
  finishing = finishGoogleReturn().finally(() => { finishing = null; });
  return finishing;
}

async function finishGoogleReturn(): Promise<'ok' | string | null> {
  if (Platform.OS !== 'web' || typeof location === 'undefined') return null;
  const params = new URLSearchParams(location.search);
  const error = params.get('error');
  const code = params.get('code');
  if (!error && !code) return null;
  const clean = () => history.replaceState(null, '', location.pathname);
  if (error) {
    clean();
    return error === 'access_denied' ? 'Die Anmeldung mit Google wurde abgebrochen.' : params.get('error_description') || 'Google hat die Anmeldung nicht abgeschlossen.';
  }
  if (!supabase || !code) {
    clean();
    return 'Die Anmeldung mit Google ist noch nicht eingerichtet.';
  }
  const exchanged = await supabase.auth.exchangeCodeForSession(code);
  const accessToken = exchanged.data.session?.access_token;
  if (exchanged.error || !accessToken) {
    clean();
    return 'Die Google-Anmeldung ist abgelaufen. Versuch es noch einmal.';
  }
  try {
    const session = await api<{ token: string }>('POST', '/api/auth/supabase', { accessToken });
    await setToken(session.token);
    clean();
    return 'ok';
  } catch (e) {
    clean();
    return e instanceof ApiError ? e.message : 'Die Anmeldung konnte nicht abgeschlossen werden.';
  }
}
