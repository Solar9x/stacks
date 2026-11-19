import { createHash, createHmac, createPublicKey, randomBytes, timingSafeEqual, verify as verifySignature } from 'node:crypto';

const COOKIE = 'divito_google';
const GOOGLE_AUTH = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';
const GOOGLE_CERTS = 'https://www.googleapis.com/oauth2/v3/certs';

export const GOOGLE_RETURN_ORIGINS = ['http://localhost:8081', 'http://127.0.0.1:8081', 'http://localhost:19006', 'https://divito.vercel.app'];

export function googleConfigured(clientId: string, clientSecret: string) {
  return clientId.length > 0 && clientSecret.length > 0;
}

export function usernameBase(email: string) {
  const local = (email.split('@')[0] ?? '').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 16);
  return local.length >= 3 ? local : 'google';
}

export function displayFromGoogle(given: string | undefined, username: string) {
  const name = (given ?? '').trim().replace(/\s+/g, ' ').slice(0, 24);
  return name || username;
}

export function allowedReturn(raw: string | undefined, extra: string[] = []) {
  const allowed = new Set([...GOOGLE_RETURN_ORIGINS, ...extra.filter((o) => o.startsWith('http://') || o.startsWith('https://'))]);
  if (raw && allowed.has(raw)) return raw;
  return 'http://localhost:8081';
}

type Pending = { v: string; ret: string; exp: number; state: string };

function sign(body: string, secret: string) {
  return createHmac('sha256', secret).update(body).digest('base64url');
}

export function pendingCookie(pending: Pending, secret: string, secure: boolean) {
  const body = Buffer.from(JSON.stringify(pending)).toString('base64url');
  const value = body + '.' + sign(body, secret);
  return `${COOKIE}=${value}; HttpOnly; Path=/api/auth/google; Max-Age=600; SameSite=Lax${secure ? '; Secure' : ''}`;
}

export function readPending(cookieHeader: string | undefined, secret: string, now: number): Pending | null {
  const match = (cookieHeader ?? '').split(';').map((p) => p.trim()).find((p) => p.startsWith(COOKIE + '='));
  if (!match) return null;
  const raw = match.slice(COOKIE.length + 1);
  const dot = raw.lastIndexOf('.');
  if (dot < 1) return null;
  const body = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = sign(body, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const pending = JSON.parse(Buffer.from(body, 'base64url').toString()) as Pending;
    if (!pending.v || !pending.ret || !pending.state || pending.exp < now) return null;
    return pending;
  } catch {
    return null;
  }
}

export function authorizationRedirect(o: { clientId: string; redirectUri: string; state: string; verifier: string }) {
  const challenge = createHash('sha256').update(o.verifier).digest('base64url');
  const url = new URL(GOOGLE_AUTH);
  url.searchParams.set('client_id', o.clientId);
  url.searchParams.set('redirect_uri', o.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', o.state);
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('prompt', 'select_account');
  return url.toString();
}

export function newVerifier() {
  return randomBytes(32).toString('base64url');
}

type GoogleIdentity = { sub: string; email: string; givenName?: string };

export async function exchangeCode(o: { code: string; clientId: string; clientSecret: string; redirectUri: string; verifier: string; fetchImpl?: typeof fetch }): Promise<string> {
  const body = new URLSearchParams({
    code: o.code, client_id: o.clientId, client_secret: o.clientSecret, redirect_uri: o.redirectUri,
    grant_type: 'authorization_code', code_verifier: o.verifier,
  });
  const res = await (o.fetchImpl ?? fetch)(GOOGLE_TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body, redirect: 'manual' });
  if (!res.ok) throw new Error('token');
  const json = await res.json() as { id_token?: string };
  if (!json.id_token) throw new Error('token');
  return json.id_token;
}

function b64url(s: string) {
  return Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

export async function verifyGoogleIdToken(idToken: string, clientId: string, fetchImpl: typeof fetch = fetch, now = Date.now()): Promise<GoogleIdentity> {
  const [h, p, s] = idToken.split('.');
  if (!h || !p || !s) throw new Error('token');
  const header = JSON.parse(b64url(h).toString()) as { alg?: string; kid?: string };
  if (header.alg !== 'RS256' || !header.kid) throw new Error('token');
  const certs = await fetchImpl(GOOGLE_CERTS, { redirect: 'manual' });
  if (!certs.ok) throw new Error('certs');
  const jwks = await certs.json() as { keys?: (JsonWebKey & { kid?: string })[] };
  const jwk = jwks.keys?.find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('token');
  const key = createPublicKey({ key: jwk, format: 'jwk' });
  const ok = verifySignature('RSA-SHA256', Buffer.from(`${h}.${p}`), key, b64url(s));
  if (!ok) throw new Error('token');
  const payload = JSON.parse(b64url(p).toString()) as { iss?: string; aud?: string; exp?: number; sub?: string; email?: string; email_verified?: boolean; given_name?: string };
  const issOk = payload.iss === 'https://accounts.google.com' || payload.iss === 'accounts.google.com';
  if (!issOk || payload.aud !== clientId || !payload.exp || payload.exp * 1000 < now) throw new Error('token');
  if (!payload.email_verified || !payload.sub || !payload.email || !/^[0-9]{1,30}$/.test(payload.sub)) throw new Error('token');
  return { sub: payload.sub, email: payload.email, givenName: payload.given_name };
}
