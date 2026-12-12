import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { setup } from './helpers';

let s: ReturnType<typeof setup>;
let app: ReturnType<typeof createApp>;

const call = async (method: string, path: string, body?: unknown, token?: string) => {
  const res = await app.request(path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json()) as any };
};
const register = async (username = 'lena_k', password = 'sicheres-passwort') => (await call('POST', '/api/auth/register', { username, password })).json.token as string;

beforeEach(() => {
  s = setup();
  s.provider.set('AAPL:NASDAQ', '100');
  app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now });
});

describe('auth', () => {
  it('registers with only a username and password and opens a virtual account', async () => {
    const token = await register();
    const me = await call('GET', '/api/me', undefined, token);
    expect(me.status).toBe(200);
    expect(me.json.user.username).toBe('lena_k');
    expect(Object.keys(me.json.user).sort()).toEqual(['createdAt', 'displayName', 'id', 'username']);
    const p = await call('GET', '/api/portfolio', undefined, token);
    expect(p.json).toMatchObject({ cash: '10000.00', total: '10000.00', holdings: [] });
  });

  it('never stores the plain password', async () => {
    await register('max', 'mein-geheimes-pw');
    const row = s.db.prepare("SELECT password_hash FROM users WHERE username = 'max'").get() as any;
    expect(row.password_hash).not.toContain('mein-geheimes-pw');
    expect(row.password_hash.startsWith('scrypt$')).toBe(true);
  });

  it('rejects weak input, duplicate names, wrong passwords and missing sessions', async () => {
    expect((await call('POST', '/api/auth/register', { username: 'a', password: 'x' })).status).toBe(422);
    await register('lena');
    expect((await call('POST', '/api/auth/register', { username: 'LENA', password: 'anderes-passwort' })).status).toBe(409);
    expect((await call('POST', '/api/auth/login', { username: 'lena', password: 'falsch-falsch' })).status).toBe(401);
    expect((await call('POST', '/api/auth/login', { username: 'lena', password: 'sicheres-passwort' })).status).toBe(200);
    expect((await call('GET', '/api/portfolio')).status).toBe(401);
    expect((await call('GET', '/api/portfolio', undefined, 'forged')).status).toBe(401);
  });

  it('ends the session on logout and deletes all data on account deletion', async () => {
    const token = await register();
    await call('POST', '/api/orders', { clientOrderId: 'abcdefgh-1', key: 'AAPL:NASDAQ', side: 'buy', type: 'market', quantity: '1' }, token);
    expect((await call('DELETE', '/api/me', { password: 'sicheres-passwort' }, token)).status).toBe(200);
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM orders').get()).toEqual({ n: 0 });
    expect(s.db.prepare('SELECT COUNT(*) AS n FROM ledger').get()).toEqual({ n: 0 });
    expect((await call('GET', '/api/me', undefined, token)).status).toBe(401);
  });
});

describe('trading over HTTP', () => {
  it('places an order, ignores client-sent prices, and returns updated learning stats', async () => {
    const token = await register();
    const r = await call('POST', '/api/orders', { clientOrderId: 'abcdefgh-2', key: 'AAPL:NASDAQ', side: 'buy', type: 'market', quantity: '2', price: '0.01' }, token);
    expect(r.status).toBe(201);
    expect(r.json.order.fillPrice).toBe('100');
    expect(r.json.events.achievements).toContain('real1');
    const dup = await call('POST', '/api/orders', { clientOrderId: 'abcdefgh-2', key: 'AAPL:NASDAQ', side: 'buy', type: 'market', quantity: '2' }, token);
    expect(dup.status).toBe(200);
    expect(dup.json.duplicate).toBe(true);
    const p = await call('GET', '/api/portfolio', undefined, token);
    expect(p.json.cash).toBe('9839.00');
    expect((await call('GET', '/api/portfolio/verify', undefined, token)).json.ok).toBe(true);
  });

  it('keeps users isolated from each other', async () => {
    const a = await register('anna');
    const b = await register('ben');
    const r = await call('POST', '/api/orders', { clientOrderId: 'abcdefgh-3', key: 'AAPL:NASDAQ', side: 'buy', type: 'limit', quantity: '1', limitPrice: '50' }, a);
    expect(r.json.order.status).toBe('pending');
    expect((await call('DELETE', '/api/orders/' + r.json.order.id, undefined, b)).status).toBe(422);
    expect((await call('GET', '/api/orders', undefined, b)).json.orders).toEqual([]);
  });

  it('persists the watchlist', async () => {
    const token = await register();
    await call('PUT', '/api/watchlist/' + encodeURIComponent('AAPL:NASDAQ'), {}, token);
    const w = await call('GET', '/api/watchlist', undefined, token);
    expect(w.json.items).toHaveLength(1);
    expect(w.json.items[0].quote).toMatchObject({ ok: true, quote: { price: '100' } });
    await call('DELETE', '/api/watchlist/' + encodeURIComponent('AAPL:NASDAQ'), undefined, token);
    expect((await call('GET', '/api/watchlist', undefined, token)).json.items).toEqual([]);
  });

  it('validates instrument keys', async () => {
    const token = await register();
    expect((await call('GET', '/api/market/instrument/' + encodeURIComponent('../etc'), undefined, token)).status).toBe(422);
  });
});

describe('learning over HTTP', () => {
  it('completes a lesson server-side and persists the progress', async () => {
    const token = await register();
    const r = await call('POST', '/api/learning/lessons/inflation/complete', { mistakes: 0 }, token);
    expect(r.json.profile.xp).toBe(40);
    const me = await call('GET', '/api/me', undefined, token);
    expect(me.json.profile.lessons).toEqual(['inflation']);
    expect(me.json.profile.xp).toBe(40);
  });

  it('opens developer tools only after the developer password', async () => {
    const previous = process.env.DEV_PASSWORD;
    process.env.DEV_PASSWORD = 'test-only-dev-password';
    try {
      const token = await register('devuser', 'sicheres-passwort');
      const locked = await call('PATCH', '/api/me/profile', { unlockAll: true }, token);
      expect(locked.status).toBe(403);
      const wrong = await call('POST', '/api/dev/unlock', { password: 'falsch' }, token);
      expect(wrong.status).toBe(401);
      delete process.env.DEV_PASSWORD;
      const closed = await call('POST', '/api/dev/unlock', { password: 'test-only-dev-password' }, token);
      expect(closed.status).toBe(401);
      process.env.DEV_PASSWORD = 'test-only-dev-password';
      const ok = await call('POST', '/api/dev/unlock', { password: 'test-only-dev-password' }, token);
      expect(ok.status).toBe(200);
      const open = await call('PATCH', '/api/me/profile', { unlockAll: true }, token);
      expect(open.status).toBe(200);
      expect(open.json.profile.unlockAll).toBe(true);
    } finally {
      if (previous === undefined) delete process.env.DEV_PASSWORD;
      else process.env.DEV_PASSWORD = previous;
    }
  });
});
