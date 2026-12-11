import { serve } from '@hono/node-server';
import { createRuntime } from './runtime';

const runtime = createRuntime();
const server = serve({ fetch: runtime.app.fetch, port: runtime.cfg.port }, (i) => console.log(`[divito] API listening on http://localhost:${i.port}`));
const stop = () => {
  server.close();
  runtime.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
