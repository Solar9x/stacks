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

// Only the SHA-256 of a session token is stored, so a leaked database does not leak usable sessions.
export function createSession(db: DB, userId: string, now: number, days: number) {
  const token = randomBytes(32).toString('base64url');
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(sha(token), userId, now, now + days * 864e5);
  return token;
}

export function sessionUser(db: DB, token: string, now: number): string | null {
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
