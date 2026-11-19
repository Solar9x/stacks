import { describe, expect, it } from 'vitest';
import type { AccountDirectory, RemoteUser } from '../src/accounts/supabase';
import { createApp } from '../src/app';
import { createSession } from '../src/auth';
import { initProfile } from '../src/learning/service';
import { setup } from './helpers';

const HOST = 'https://abcdefghij1234567890.supabase.co';
const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signaturevalue';
const AUTH_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

function googleUser(patch: Record<string, unknown> = {}) {
  return {
    id: AUTH_ID,
    email: 'lia@example.com',
    email_confirmed_at: '2026-01-01T00:00:00Z',
    user_metadata: { sub: '999' },
    identities: [{ provider: 'google', provider_id: '123456789', identity_data: { email: 'lia@example.com', email_verified: true, sub: '123456789', given_name: 'Lia' } }],
    ...patch,
  };
}

function appWith(s: ReturnType<typeof setup>, user: unknown, status = 200, accounts?: AccountDirectory | null) {
  s.cfg.supabase = { url: HOST, serviceRoleKey: 'service-role-test' };
  const calls: string[] = [];
  const authFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push(url.origin + url.pathname);
    expect(url.pathname).toBe('/auth/v1/user');
    expect(new Headers(init?.headers).get('apikey')).toBe('service-role-test');
    expect(url.toString().includes(TOKEN)).toBe(false);
    expect(url.toString().includes('service-role-test')).toBe(false);
    return new Response(JSON.stringify(user), { status, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { app: createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now, authFetch, accounts }), calls };
}

function remembered(user: RemoteUser) {
  let lookups = 0;
  const accounts: AccountDirectory = {
    findByUsername: async () => null,
    findById: async (id) => { lookups += 1; return id === user.id ? user : null; },
    findByGoogleSub: async (sub) => sub === user.googleSub ? user : null,
    findByEmail: async (email) => email === user.email ? user : null,
    findByAuthUserId: async (id) => id === user.authUserId ? user : null,
    link: async () => {},
    setStart: async () => {},
    insert: async () => 'ok',
    remove: async () => {},
  };
  return { accounts, lookups: () => lookups };
}

async function post(app: ReturnType<typeof createApp>, token = TOKEN) {
  const res = await app.request('http://localhost:8791/api/auth/supabase', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accessToken: token }) });
  return { status: res.status, json: await res.json() as { token?: string; user?: { id: string; username: string }; error?: { message: string } } };
}

describe('supabase google sign-in', () => {
  it('creates an account from the verified Google identity and ignores user metadata', async () => {
    const s = setup();
    const { app, calls } = appWith(s, googleUser());
    const created = await post(app);
    expect(created.status).toBe(200);
    expect(created.json.user?.username).toBe('lia');
    expect(calls).toEqual([HOST + '/auth/v1/user']);
    const row = s.db.prepare('SELECT google_sub, email, auth_user_id FROM users WHERE username = ?').get('lia') as { google_sub: string; email: string; auth_user_id: string };
    expect(row).toEqual({ google_sub: '123456789', email: 'lia@example.com', auth_user_id: AUTH_ID });
    const again = await post(app);
    expect(again.status).toBe(200);
    expect(again.json.user?.id).toBe(created.json.user?.id);
    expect(s.db.prepare('SELECT count(*) AS n FROM users').get()).toEqual({ n: 1 });
  });

  it('keeps the answered placement when Google signs in to that account', async () => {
    const s = setup();
    const user: RemoteUser = { id: '11111111-1111-4111-8111-111111111111', username: 'solar', displayName: 'Solar', passwordHash: '', createdAt: 1, googleSub: '123456789', email: 'lia@example.com', authUserId: AUTH_ID, onboarded: true, startLevel: 2 };
    const saved = remembered(user);
    const { app } = appWith(s, googleUser(), 200, saved.accounts);
    const created = await post(app);
    expect(created.status).toBe(200);
    expect(created.json.user?.id).toBe(user.id);
    const me = await app.request('http://localhost:8791/api/me', { headers: { Authorization: 'Bearer ' + created.json.token } });
    const body = await me.json() as { profile: { onboarded: boolean; level: number } };
    expect(body.profile.onboarded).toBe(true);
    expect(body.profile.level).toBe(2);
  });

  it('restores an answered placement when this server copy lost it', async () => {
    const s = setup();
    const user: RemoteUser = { id: '11111111-1111-4111-8111-111111111111', username: 'solar', displayName: 'Solar', passwordHash: '', createdAt: 1, googleSub: '123456789', email: 'lia@example.com', authUserId: AUTH_ID, onboarded: true, startLevel: 1 };
    const saved = remembered(user);
    s.db.prepare('INSERT INTO users (id, username, display_name, password_hash, created_at, email, google_sub, auth_user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(user.id, user.username, user.displayName, '', user.createdAt, user.email, user.googleSub, user.authUserId);
    initProfile(s.db, user.id, user.createdAt);
    const token = createSession(s.db, user.id, s.clock.now(), s.cfg.sessionDays);
    const { app } = appWith(s, googleUser(), 200, saved.accounts);
    const first = await app.request('http://localhost:8791/api/me', { headers: { Authorization: 'Bearer ' + token } });
    expect(((await first.json()) as { profile: { onboarded: boolean } }).profile.onboarded).toBe(true);
    const after = saved.lookups();
    const second = await app.request('http://localhost:8791/api/me', { headers: { Authorization: 'Bearer ' + token } });
    expect(((await second.json()) as { profile: { onboarded: boolean } }).profile.onboarded).toBe(true);
    expect(saved.lookups()).toBe(after);
  });

  it('links Google to the account that already uses the same confirmed email', async () => {
    const s = setup();
    s.db.prepare('INSERT INTO users (id, username, display_name, password_hash, created_at, email) VALUES (?, ?, ?, ?, ?, ?)').run('11111111-1111-4111-8111-111111111111', 'liafuchs', 'Lia', 'scrypt$existing', 1, 'lia@example.com');
    const { app } = appWith(s, googleUser());
    const linked = await post(app);
    expect(linked.status).toBe(200);
    expect(linked.json.user?.id).toBe('11111111-1111-4111-8111-111111111111');
    expect(linked.json.user?.username).toBe('liafuchs');
    const row = s.db.prepare('SELECT google_sub, auth_user_id FROM users WHERE id = ?').get(linked.json.user?.id) as { google_sub: string; auth_user_id: string };
    expect(row.google_sub).toBe('123456789');
    expect(row.auth_user_id).toBe(AUTH_ID);
  });

  it('refuses to attach Google when that email already belongs to another Google account', async () => {
    const s = setup();
    s.db.prepare('INSERT INTO users (id, username, display_name, password_hash, created_at, email, google_sub) VALUES (?, ?, ?, ?, ?, ?, ?)').run('11111111-1111-4111-8111-111111111111', 'liafuchs', 'Lia', '', 1, 'lia@example.com', '555');
    const { app } = appWith(s, googleUser());
    const res = await post(app);
    expect(res.status).toBe(409);
    expect(res.json.error?.message).toContain('anderen Konto');
  });

  it('rejects an unconfirmed address and a token Google did not issue', async () => {
    const s = setup();
    const unverified = appWith(s, googleUser({ email_confirmed_at: null, identities: [{ provider: 'google', provider_id: '123456789', identity_data: { email: 'lia@example.com', email_verified: false, sub: '123456789' } }] }));
    expect((await post(unverified.app)).status).toBe(401);
    const notGoogle = appWith(s, { id: AUTH_ID, email: 'lia@example.com', email_confirmed_at: '2026-01-01T00:00:00Z', identities: [], user_metadata: { sub: '123456789' } });
    expect((await post(notGoogle.app)).status).toBe(401);
  });
});
