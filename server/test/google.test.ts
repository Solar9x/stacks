import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { usernameBase } from '../src/auth/google';
import { setup } from './helpers';

describe('google sign-in', () => {
  it('builds a username from the mailbox name', () => {
    expect(usernameBase('lia.fuchs@example.com')).toBe('lia.fuchs');
    expect(usernameBase('a@example.com')).toBe('google');
  });

  it('sends the browser to Google without the client secret', async () => {
    const s = setup();
    s.cfg.google = { clientId: 'client.apps.googleusercontent.com', clientSecret: 'super-secret' };
    const app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now });
    const res = await app.request('http://localhost:8791/api/auth/google?return=http://localhost:8081');
    expect(res.status).toBe(302);
    const loc = res.headers.get('location') ?? '';
    expect(loc.startsWith('https://accounts.google.com/')).toBe(true);
    expect(loc.includes('super-secret')).toBe(false);
    expect(loc.includes('client.apps.googleusercontent.com')).toBe(true);
    expect(res.headers.get('set-cookie') ?? '').toContain('HttpOnly');
  });

  it('returns to the app when Google is not configured', async () => {
    const s = setup();
    const app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now });
    const res = await app.request('http://localhost:8791/api/auth/google?return=https://evil.example');
    expect(res.status).toBe(302);
    const loc = decodeURIComponent(res.headers.get('location') ?? '');
    expect(loc.startsWith('http://localhost:8081/#auth_error=')).toBe(true);
    expect(loc.includes('evil.example')).toBe(false);
    expect(loc.includes('noch nicht eingerichtet')).toBe(true);
  });
});
