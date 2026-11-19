import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { setup } from './helpers';

describe('email account creation', () => {
  it('refuses to send when Resend is not configured', async () => {
    const s = setup();
    s.cfg.resend = { apiKey: '', from: '' };
    const app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now });
    const res = await app.request('http://localhost:8791/api/auth/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'liafuchs', email: 'lia@example.com', password: 'sicheres-passwort' }) });
    expect(res.status).toBe(503);
    const json = await res.json() as { error: { message: string } };
    expect(json.error.message).toContain('noch nicht eingerichtet');
  });

  it('sends a confirmation link and creates the account only after it is opened', async () => {
    const s = setup();
    s.cfg.resend = { apiKey: 're_test_secret', from: 'Divito <onboarding@resend.dev>' };
    const sent: { to: string; subject: string; text: string }[] = [];
    const app = createApp({
      db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now,
      mail: async (mail) => { sent.push(mail); },
    });
    const res = await app.request('http://localhost:8791/api/auth/email?x=1', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'liafuchs', email: 'Lia@Example.com', password: 'sicheres-passwort', displayName: 'Lia', return: 'http://localhost:8081' }),
    });
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('lia@example.com');
    expect(sent[0].text.includes('re_test_secret')).toBe(false);
    expect(sent[0].text.includes('sicheres-passwort')).toBe(false);
    const link = sent[0].text.match(/https?:\/\/\S+/)?.[0] ?? '';
    expect(link.startsWith('http://localhost:8791/api/auth/email/confirm?token=')).toBe(true);
    expect(s.db.prepare('SELECT 1 FROM users WHERE email = ?').get('lia@example.com')).toBeUndefined();
    const confirm = await app.request(link);
    expect(confirm.status).toBe(302);
    const loc = decodeURIComponent(confirm.headers.get('location') ?? '');
    expect(loc.startsWith('http://localhost:8081/#auth=')).toBe(true);
    const row = s.db.prepare('SELECT username, email FROM users WHERE email = ?').get('lia@example.com') as { username: string; email: string };
    expect(row.username).toBe('liafuchs');
    const login = await app.request('http://localhost:8791/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'lia@example.com', password: 'sicheres-passwort' }),
    });
    expect(login.status).toBe(200);
  });

  it('does not send the browser to an unrelated site', async () => {
    const s = setup();
    s.cfg.resend = { apiKey: 're_test_secret', from: 'Divito <onboarding@resend.dev>' };
    let text = '';
    const app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now, mail: async (mail) => { text = mail.text; } });
    await app.request('http://localhost:8791/api/auth/email', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'liafuchs', email: 'lia@example.com', password: 'sicheres-passwort', return: 'https://evil.example' }),
    });
    expect(text.includes('evil.example')).toBe(false);
  });
});
