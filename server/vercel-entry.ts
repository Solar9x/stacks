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

export default function handler(request: Request) {
  return getApp().fetch(request);
}
