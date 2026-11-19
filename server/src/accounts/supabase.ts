// Account directory in Supabase. The service role stays on the server.
// The anon key is never used, and the table has no policy for it, so the app cannot read password hashes.

export type RemoteUser = {
  id: string;
  username: string;
  displayName: string;
  passwordHash: string;
  createdAt: number;
  googleSub?: string | null;
  email?: string | null;
  authUserId?: string | null;
  onboarded?: boolean;
  startLevel?: 1 | 2 | 3;
};

export type AccountDirectory = {
  findByUsername(username: string): Promise<RemoteUser | null>;
  findById(id: string): Promise<RemoteUser | null>;
  findByGoogleSub(sub: string): Promise<RemoteUser | null>;
  findByEmail(email: string): Promise<RemoteUser | null>;
  findByAuthUserId(id: string): Promise<RemoteUser | null>;
  link(id: string, patch: { googleSub?: string | null; email?: string | null; authUserId?: string | null }): Promise<void>;
  setStart(id: string, level: 1 | 2 | 3): Promise<void>;
  insert(user: RemoteUser): Promise<'ok' | 'taken'>;
  remove(id: string): Promise<void>;
};

export class AccountError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

const HOST = /^[a-z0-9]{8,40}\.supabase\.co$/;
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function restRoot(raw: string): URL | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.port || !HOST.test(u.hostname)) return null;
  u.pathname = '/rest/v1/app_users';
  u.search = '';
  u.hash = '';
  return u;
}

const quote = (v: string) => `"${v.replace(/["\\]/g, '')}"`;

const FIELDS = 'id,username,display_name,password_hash,created_at,google_sub,email,auth_user_id,onboarded,start_level';

type Row = { id: string; username: string; display_name: string; password_hash: string | null; created_at: string; google_sub?: string | null; email?: string | null; auth_user_id?: string | null; onboarded?: boolean | null; start_level?: number | null };

function toUser(row: Row): RemoteUser | null {
  const createdAt = Date.parse(row.created_at);
  if (!row?.id || !row.username || !Number.isFinite(createdAt)) return null;
  const startLevel = row.start_level === 2 || row.start_level === 3 ? row.start_level : 1;
  return { id: row.id, username: row.username, displayName: row.display_name, passwordHash: row.password_hash ?? '', createdAt, googleSub: row.google_sub ?? null, email: row.email ?? null, authUserId: row.auth_user_id ?? null, onboarded: row.onboarded === true, startLevel };
}

export function supabaseAccounts(url: string, serviceRoleKey: string, fetchImpl: typeof fetch = fetch): AccountDirectory | null {
  const root = restRoot(url);
  if (!root || !serviceRoleKey) return null;
  const headers = { apikey: serviceRoleKey, Authorization: 'Bearer ' + serviceRoleKey, Accept: 'application/json' };

  const request = async (search: string, init: RequestInit): Promise<{ status: number; body: unknown }> => {
    const target = new URL(root);
    target.search = search;
    let res: Response;
    try {
      res = await fetchImpl(target, { ...init, redirect: 'manual', signal: AbortSignal.timeout(15_000), headers: { ...headers, ...(init.headers ?? {}) } });
    } catch {
      throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
    }
    if (res.status >= 300 && res.status < 400) throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
    const text = await res.text();
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = null;
      }
    }
    return { status: res.status, body };
  };

  const one = (body: unknown): RemoteUser | null => {
    const row = Array.isArray(body) ? body[0] : null;
    return row ? toUser(row as Row) : null;
  };

  return {
    async findByUsername(username) {
      const key = username.toLowerCase();
      const { status, body } = await request('?select=' + FIELDS + '&username_key=eq.' + quote(key), { method: 'GET' });
      if (status === 200) return one(body);
      throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
    },
    async findById(id) {
      if (!ID.test(id)) return null;
      const { status, body } = await request('?select=' + FIELDS + '&id=eq.' + id, { method: 'GET' });
      if (status === 200) return one(body);
      throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
    },
    async findByGoogleSub(sub) {
      if (!/^[0-9]{1,30}$/.test(sub)) return null;
      const { status, body } = await request('?select=' + FIELDS + '&google_sub=eq.' + sub, { method: 'GET' });
      if (status === 200) return one(body);
      throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
    },
    async findByEmail(email) {
      const key = email.toLowerCase();
      if (!/^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/.test(key)) return null;
      const { status, body } = await request('?select=' + FIELDS + '&email_key=eq.' + quote(key), { method: 'GET' });
      if (status === 200) return one(body);
      throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
    },
    async findByAuthUserId(id) {
      if (!ID.test(id)) return null;
      const { status, body } = await request('?select=' + FIELDS + '&auth_user_id=eq.' + id, { method: 'GET' });
      if (status === 200) return one(body);
      throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
    },
    async link(id, patch) {
      if (!ID.test(id)) throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
      const body: Record<string, string | null> = {};
      if (patch.googleSub !== undefined) body.google_sub = patch.googleSub;
      if (patch.email !== undefined) {
        body.email = patch.email;
        body.email_key = patch.email ? patch.email.toLowerCase() : null;
      }
      if (patch.authUserId !== undefined) body.auth_user_id = patch.authUserId;
      const { status } = await request('?id=eq.' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(body) });
      if (status !== 204 && status !== 200) throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
    },
    async setStart(id, level) {
      if (!ID.test(id)) throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
      const { status } = await request('?id=eq.' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ onboarded: true, start_level: level }) });
      if (status !== 204 && status !== 200) throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
    },
    async insert(user) {
      const { status, body } = await request('', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify({
          id: user.id, username: user.username, username_key: user.username.toLowerCase(), display_name: user.displayName,
          password_hash: user.passwordHash || null, google_sub: user.googleSub ?? null, email: user.email ?? null, email_key: user.email ? user.email.toLowerCase() : null, auth_user_id: user.authUserId ?? null, created_at: new Date(user.createdAt).toISOString(),
        }),
      });
      if (status === 201) return 'ok';
      const code = body && typeof body === 'object' && 'code' in body ? String((body as { code: unknown }).code) : '';
      if (status === 409 || code === '23505') return 'taken';
      throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
    },
    async remove(id) {
      if (!ID.test(id)) throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
      const { status } = await request('?id=eq.' + id, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      if (status !== 204 && status !== 200) throw new AccountError(503, 'accounts_unavailable', 'Die Konten sind gerade nicht erreichbar. Versuch es gleich noch einmal.');
    },
  };
}
