// Verifies a Supabase Auth access token and accepts only a confirmed Google identity.
// The account decision uses the Auth user record, never editable user_metadata.

export type GoogleIdentity = { authUserId: string; email: string; sub: string; givenName?: string };

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUB = /^[0-9]{1,30}$/;
const EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/;

export async function readGoogleIdentity(url: string, apiKey: string, accessToken: string, fetchImpl: typeof fetch = fetch): Promise<GoogleIdentity | 'invalid' | 'unverified' | 'unavailable'> {
  let host: URL;
  try {
    host = new URL(url);
  } catch {
    return 'unavailable';
  }
  if (host.protocol !== 'https:' || !/^[a-z0-9]{8,40}\.supabase\.co$/.test(host.hostname) || !apiKey) return 'unavailable';
  if (!/^[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}$/.test(accessToken)) return 'invalid';
  host.pathname = '/auth/v1/user';
  host.search = '';
  host.hash = '';
  let res: Response;
  try {
    res = await fetchImpl(host, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(15_000), headers: { apikey: apiKey, Authorization: 'Bearer ' + accessToken, Accept: 'application/json' } });
  } catch {
    return 'unavailable';
  }
  if (res.status >= 300 && res.status < 400) return 'unavailable';
  if (res.status === 401 || res.status === 403) return 'invalid';
  if (!res.ok) return 'unavailable';
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return 'invalid';
  }
  return identityFrom(body);
}

function identityFrom(body: unknown): GoogleIdentity | 'invalid' | 'unverified' {
  if (!body || typeof body !== 'object') return 'invalid';
  const user = body as { id?: unknown; email?: unknown; email_confirmed_at?: unknown; identities?: unknown };
  if (typeof user.id !== 'string' || !ID.test(user.id) || !Array.isArray(user.identities)) return 'invalid';
  const google = user.identities.find((item) => item && typeof item === 'object' && (item as { provider?: unknown }).provider === 'google') as { provider_id?: unknown; identity_data?: Record<string, unknown> } | undefined;
  if (!google) return 'invalid';
  const data = google.identity_data ?? {};
  const sub = String(google.provider_id ?? data.sub ?? '');
  const email = String(data.email ?? user.email ?? '').trim().toLowerCase();
  const verified = data.email_verified === true || (typeof user.email_confirmed_at === 'string' && user.email_confirmed_at.length > 0);
  if (!SUB.test(sub) || !EMAIL.test(email)) return 'invalid';
  if (!verified) return 'unverified';
  const given = typeof data.given_name === 'string' ? data.given_name : undefined;
  return { authUserId: user.id, email, sub, givenName: given };
}
