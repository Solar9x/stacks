import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export const EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/;

export type PendingSignup = {
  email: string;
  username: string;
  displayName: string;
  passwordHash: string;
  exp: number;
  codeHash?: string;
  purpose?: 'signup' | 'login';
  userId?: string;
  nonce?: string;
};

export function newEmailCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export function newCodeNonce() {
  return randomBytes(16).toString('base64url');
}

export function hashEmailCode(code: string) {
  return createHash('sha256').update(code).digest('base64url');
}

export function codeOk(pending: PendingSignup, code: string) {
  if (!/^[0-9]{6}$/.test(code) || !pending.codeHash) return false;
  const a = Buffer.from(hashEmailCode(code));
  const b = Buffer.from(pending.codeHash);
  return a.length === b.length && timingSafeEqual(a, b);
}

function sign(body: string, secret: string) {
  return createHmac('sha256', secret).update(body).digest('base64url');
}

export function signupToken(pending: PendingSignup, secret: string) {
  const body = Buffer.from(JSON.stringify(pending)).toString('base64url');
  return `e1.${body}.${sign(body, secret)}`;
}

export function readSignup(token: string | undefined, secret: string, now: number): PendingSignup | null {
  if (!secret || !token?.startsWith('e1.')) return null;
  const [, body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = sign(body, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const pending = JSON.parse(Buffer.from(body, 'base64url').toString()) as PendingSignup;
    if (!EMAIL.test(pending.email) || !pending.username || pending.exp < now) return null;
    if (pending.purpose === 'login') {
      if (!pending.userId || !pending.nonce || !pending.codeHash) return null;
    } else if (!pending.passwordHash) return null;
    return pending;
  } catch {
    return null;
  }
}

export async function sendResend(apiKey: string, from: string, mail: { to: string; subject: string; text: string }, fetchImpl: typeof fetch = fetch) {
  let res: Response;
  try {
    res = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text }),
    });
  } catch {
    throw new Error('send');
  }
  if (!res.ok || (res.status >= 300 && res.status < 400)) throw new Error('send');
}
