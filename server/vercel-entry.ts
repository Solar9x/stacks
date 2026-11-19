import { createRuntime } from './src/runtime';

let app: ReturnType<typeof createRuntime>['app'] | null = null;

function getApp() {
  if (!app) {
    const started = Date.now();
    process.env.UNIVERSE_SYNC_SCHEDULED = 'false';
    process.env.LOGO_BACKGROUND = 'false';
    if (!process.env.CORS_ORIGINS) process.env.CORS_ORIGINS = '*';
    // The market cache is not part of the git deploy, and opening that file here hung the function.
    // Accounts live in Supabase. This file only holds the schema and the per-instance depot shadow.
    process.env.DATABASE_PATH = '/tmp/divito.db';
    delete process.env.DATABASE_READONLY;
    process.stderr.write(`[divito] db tmp ${Date.now() - started}\n`);
    app = createRuntime({ background: false }).app;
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
