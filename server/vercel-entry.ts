import { existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRuntime } from './src/runtime';
import { ensureBrowseSeed } from './src/universe/seed';
import seedBytes from '../api/universe-seed.db';

let app: ReturnType<typeof createRuntime>['app'] | null = null;
let seedNote = 'pending';

function seedFile() {
  // The deployed copy sits on a read-only disk. SQLite refuses to open it there, so the bytes baked into this function are written to the writable temp directory.
  const baked = join(tmpdir(), 'divito-universe-seed.db');
  if (!existsSync(baked)) writeFileSync(baked, Buffer.from(seedBytes));
  return baked;
}

function getApp() {
  if (!app) {
    const started = Date.now();
    process.env.UNIVERSE_SYNC_SCHEDULED = 'false';
    process.env.LOGO_BACKGROUND = 'false';
    if (!process.env.CORS_ORIGINS) process.env.CORS_ORIGINS = '*';
    // Accounts live in Supabase. This file only holds the schema, the per-instance depot shadow,
    // and a copy of the saved browse list. The full market cache is not opened here.
    process.env.DATABASE_PATH = '/tmp/divito.db';
    delete process.env.DATABASE_READONLY;
    process.stderr.write(`[divito] db tmp ${Date.now() - started}\n`);
    const runtime = createRuntime({ background: false });
    try {
      const loaded = ensureBrowseSeed(runtime.db, seedFile());
      seedNote = loaded ? 'loaded' : 'skip';
      console.log(`[divito] universe seed ${seedNote} ${Date.now() - started}`);
    } catch (error) {
      seedNote = error instanceof Error ? error.message.slice(0, 180) : 'failed';
      console.error('[divito] universe seed failed', error);
    }
    process.env.DIVITO_SEED = seedNote;
    app = runtime.app;
    process.stderr.write(`[divito] app ready ${Date.now() - started}\n`);
  }
  return app;
}

// The rewrite sends /api/auth/supabase to this one function. The original path
// travels in __path because the function file itself only occupies /api.
function withOriginalPath(request: Request): Request {
  const url = new URL(request.url);
  const marker = url.searchParams.get('__path');
  if (!marker) return request;
  url.searchParams.delete('__path');
  if (url.pathname === '/api' || url.pathname === '/api/') {
    url.pathname = '/api/' + marker.replace(/^\/+/, '');
  }
  return new Request(url, request);
}

// Vercel only consumes a returned Response from the Web fetch export.
// A plain default function is called as (req, res) and then waits until the 60s limit.
export default {
  async fetch(request: Request) {
    try {
      return await getApp().fetch(withOriginalPath(request));
    } catch (error) {
      console.error(error);
      return Response.json({ error: { code: 'internal', message: 'Interner Fehler. Bitte später nochmal versuchen.' } }, { status: 500 });
    }
  },
};
