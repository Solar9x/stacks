import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createRuntime } from './src/runtime';

let app: ReturnType<typeof createRuntime>['app'] | null = null;

function getApp() {
  if (!app) {
    const started = Date.now();
    const src = join(process.cwd(), 'server', 'data', 'e2e.db');
    process.stderr.write(`[divito] db ${existsSync(src) ? statSync(src).size : 'missing'} ${Date.now() - started}\n`);
    process.env.DATABASE_PATH = src;
    process.env.DATABASE_READONLY = '1';
    process.env.UNIVERSE_SYNC_SCHEDULED = 'false';
    process.env.LOGO_BACKGROUND = 'false';
    if (!process.env.CORS_ORIGINS) process.env.CORS_ORIGINS = '*';
    app = createRuntime({ background: false }).app;
    process.stderr.write(`[divito] app ready ${Date.now() - started}\n`);
  }
  return app;
}

export default function handler(request: Request) {
  return getApp().fetch(request);
}
