import { createHash, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { DB } from './db';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number, opts: object) => Promise<Buffer>;
const PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 32, PARAMS);
  return `scrypt$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const [alg, N, r, p, salt, key] = stored.split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(key, 'base64');
  const got = await scrypt(pw, Buffer.from(salt, 'base64'), expected.length, { N: Number(N), r: Number(r), p: Number(p), maxmem: PARAMS.maxmem });
  return got.length === expected.length && timingSafeEqual(got, expected);
}

const sha = (t: string) => createHash('sha256').update(t).digest('hex');

// Set DEV_PASSWORD in the environment. An empty value never unlocks developer tools.
export function devPasswordOk(password: string) {
  const expected = process.env.DEV_PASSWORD ?? '';
  if (!expected || !password) return false;
  const got = sha(password);
  const want = sha(expected);
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

// Developer tools stay off until this session entered the developer password.
export class DevSessions {
  private on = new Set<string>();
  unlock(token: string) { this.on.add(sha(token)); }
  clear(token: string) { this.on.delete(sha(token)); }
  has(token: string) { return !!token && this.on.has(sha(token)); }
}

// Only the SHA-256 of a session token is stored, so a leaked database does not leak usable sessions.
function signSession(userId: string, expiresAt: number) {
  const secret = process.env.SESSION_SECRET ?? '';
  const body = Buffer.from(JSON.stringify({ u: userId, e: expiresAt })).toString('base64url');
  const sig = createHash('sha256').update(`s1.${body}.${secret}`).digest('base64url');
  return `s1.${body}.${sig}`;
}

function signedUser(token: string, now: number) {
  const secret = process.env.SESSION_SECRET ?? '';
  if (!secret || !token.startsWith('s1.')) return null;
  const [, body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHash('sha256').update(`s1.${body}.${secret}`).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString()) as { u?: string; e?: number };
    if (!parsed.u || !parsed.e || parsed.e < now) return null;
    return parsed.u;
  } catch {
    return null;
  }
}

export function createSession(db: DB, userId: string, now: number, days: number) {
  const expiresAt = now + days * 864e5;
  if (process.env.SESSION_SECRET) return signSession(userId, expiresAt);
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(sha(token), userId, now, expiresAt);
  return token;
}

export function sessionUser(db: DB, token: string, now: number): string | null {
  const signed = signedUser(token, now);
  if (signed) return signed;
  const row = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?').get(sha(token)) as { user_id: string; expires_at: number } | undefined;
  if (!row || row.expires_at < now) return null;
  return row.user_id;
}

export function endSession(db: DB, token: string) {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
}

export const USERNAME = /^[a-zA-Z0-9_.-]{3,20}$/;
export const newUserId = () => randomUUID();

// Simple in-memory brute-force protection: 8 failed logins per username+IP per 15 minutes.
export class LoginThrottle {
  private fails = new Map<string, number[]>();
  constructor(private max = 8, private windowMs = 15 * 60_000) {}
  blocked(k: string, now: number) {
    const f = (this.fails.get(k) ?? []).filter((t) => now - t < this.windowMs);
    this.fails.set(k, f);
    return f.length >= this.max;
  }
  fail(k: string, now: number) {
    this.fails.set(k, [...(this.fails.get(k) ?? []), now]);
  }
  clear(k: string) {
    this.fails.delete(k);
  }
}
