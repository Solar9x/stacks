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

  it('sends a code and creates the account only after the code is entered', async () => {
    const s = setup();
    s.cfg.resend = { apiKey: 're_test_secret', from: 'Divito <onboarding@resend.dev>' };
    const sent: { to: string; subject: string; text: string }[] = [];
    const app = createApp({
      db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now,
      mail: async (mail) => { sent.push(mail); },
    });
    const res = await app.request('http://localhost:8791/api/auth/email?x=1', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'liafuchs', email: 'Lia@Example.com', password: 'sicheres-passwort', displayName: 'Lia' }),
    });
    expect(res.status).toBe(200);
    const body = await res.json() as { challenge: string };
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('lia@example.com');
    expect(sent[0].text.includes('re_test_secret')).toBe(false);
    expect(sent[0].text.includes('sicheres-passwort')).toBe(false);
    expect(sent[0].text.includes('http')).toBe(false);
    const code = sent[0].text.match(/\b(\d{6})\b/)?.[1] ?? '';
    expect(code).toMatch(/^\d{6}$/);
    expect(s.db.prepare('SELECT 1 FROM users WHERE email = ?').get('lia@example.com')).toBeUndefined();
    const wrong = await app.request('http://localhost:8791/api/auth/email/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challenge: body.challenge, code: code === '000000' ? '000001' : '000000' }),
    });
    expect(wrong.status).toBe(401);
    const confirm = await app.request('http://localhost:8791/api/auth/email/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challenge: body.challenge, code }),
    });
    expect(confirm.status).toBe(200);
    const row = s.db.prepare('SELECT username, email FROM users WHERE email = ?').get('lia@example.com') as { username: string; email: string };
    expect(row.username).toBe('liafuchs');
    const login = await app.request('http://localhost:8791/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'lia@example.com', password: 'sicheres-passwort' }),
    });
    expect(login.status).toBe(200);
    const first = await login.json() as { challenge: string };
    const again = await app.request('http://localhost:8791/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'lia@example.com', password: 'sicheres-passwort' }),
    });
    const second = await again.json() as { challenge: string };
    const codes = sent.map((mail) => mail.text.match(/\b(\d{6})\b/)?.[1] ?? '');
    expect(codes[1]).toMatch(/^\d{6}$/);
    expect(codes[2]).toMatch(/^\d{6}$/);
    expect(codes[1]).not.toBe(codes[2]);
    expect(codes[0]).not.toBe(codes[1]);
    const stale = await app.request('http://localhost:8791/api/auth/email/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challenge: first.challenge, code: codes[1] }),
    });
    expect(stale.status).toBe(401);
    const entered = await app.request('http://localhost:8791/api/auth/email/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challenge: second.challenge, code: codes[2] }),
    });
    expect(entered.status).toBe(200);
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
