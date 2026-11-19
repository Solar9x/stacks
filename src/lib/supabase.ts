import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
