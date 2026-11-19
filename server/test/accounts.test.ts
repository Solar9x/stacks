import { beforeEach, describe, expect, it } from 'vitest';
import { supabaseAccounts } from '../src/accounts/supabase';
import { hashPassword } from '../src/auth';
import { createApp } from '../src/app';
import { setup } from './helpers';

const HOST = 'https://abcdefghij1234567890.supabase.co';
const KEY = 'service-role-test';

function cloud() {
  const rows = new Map<string, { id: string; username: string; username_key: string; display_name: string; password_hash: string; created_at: string; email_key?: string | null }>();
  const calls: string[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push((init?.method ?? 'GET') + ' ' + url.origin + url.pathname);
    expect(url.origin).toBe(HOST);
    expect(url.pathname).toBe('/rest/v1/app_users');
    const headers = new Headers(init?.headers);
    expect(headers.get('authorization')).toBe('Bearer ' + KEY);
    expect(url.toString().includes(KEY)).toBe(false);
    expect(String(init?.body ?? '').includes('sicheres-passwort')).toBe(false);
    if ((init?.method ?? 'GET') === 'POST') {
      const row = JSON.parse(String(init?.body));
      if ([...rows.values()].some((r) => r.username_key === row.username_key || (row.email_key && r.email_key === row.email_key))) return new Response(JSON.stringify({ code: '23505' }), { status: 409 });
      rows.set(row.id, row);
      return new Response(JSON.stringify([row]), { status: 201 });
    }
    if (init?.method === 'DELETE') {
      const id = url.searchParams.get('id')?.replace(/^eq\./, '') ?? '';
      rows.delete(id);
      return new Response(null, { status: 204 });
    }
    const emailKey = (url.searchParams.get('email_key') ?? '').replace(/^eq\./, '').replace(/^"|"$/g, '');
    const filter = url.searchParams.get('username_key') ?? '';
    const key = filter.replace(/^eq\./, '').replace(/^"|"$/g, '');
    const id = (url.searchParams.get('id') ?? '').replace(/^eq\./, '');
    const row = id ? rows.get(id) : emailKey ? [...rows.values()].find((r) => r.email_key === emailKey) : [...rows.values()].find((r) => r.username_key === key);
    return new Response(JSON.stringify(row ? [row] : []), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  return { accounts: supabaseAccounts(HOST, KEY, fetchImpl)!, calls, rows };
}

describe('supabase accounts', () => {
  let s: ReturnType<typeof setup>;
  beforeEach(() => { s = setup(); });

  it('rejects any host other than the supabase project', () => {
    const fetchImpl = (() => { throw new Error('requested'); }) as typeof fetch;
    expect(supabaseAccounts('https://evil.example', KEY, fetchImpl)).toBeNull();
    expect(supabaseAccounts(HOST, '', fetchImpl)).toBeNull();
  });

  it('registers, logs in and deletes through Supabase while the depot stays local', async () => {
    const cloudDir = cloud();
    const app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now, accounts: cloudDir.accounts });
    const call = async (method: string, path: string, body?: unknown, token?: string) => {
      const res = await app.request(path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: res.status, json: (await res.json()) as any };
    };
    const created = await call('POST', '/api/auth/register', { username: 'lena_k', password: 'sicheres-passwort', displayName: 'Lena' });
    expect(created.status).toBe(201);
    expect(created.json.user.displayName).toBe('Lena');
    const stored = [...cloudDir.rows.values()][0];
    expect(stored.password_hash.startsWith('scrypt$')).toBe(true);
    expect(stored.username_key).toBe('lena_k');
    const portfolio = await call('GET', '/api/portfolio', undefined, created.json.token);
    expect(portfolio.json.cash).toBe('10000.00');
    expect((await call('POST', '/api/auth/register', { username: 'LENA_k', password: 'anderes-passwort' })).status).toBe(409);
    expect((await call('POST', '/api/auth/login', { username: 'lena_k', password: 'falsch-falsch' })).status).toBe(401);
    const again = await call('POST', '/api/auth/login', { username: 'lena_k', password: 'sicheres-passwort' });
    expect(again.status).toBe(200);
    expect((await call('DELETE', '/api/me', { password: 'falsch-falsch' }, again.json.token)).status).toBe(401);
    expect((await call('DELETE', '/api/me', { password: 'sicheres-passwort' }, again.json.token)).status).toBe(200);
    expect(cloudDir.rows.size).toBe(0);
    expect(cloudDir.calls.every((c) => c.includes(HOST))).toBe(true);
  });

  it('still accepts an account that exists only on this server', async () => {
    const cloudDir = cloud();
    const hash = await hashPassword('sicheres-passwort');
    s.db.prepare('INSERT INTO users (id, username, display_name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run('11111111-1111-4111-8111-111111111111', 'lia', 'Lia', hash, 1);
    const app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now, accounts: cloudDir.accounts });
    const res = await app.request('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'lia', password: 'sicheres-passwort' }) });
    expect(res.status).toBe(200);
    expect(cloudDir.rows.size).toBe(0);
  });
});
