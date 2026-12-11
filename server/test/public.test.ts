import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { STARTER_KEYS } from '../src/market/starter';
import { setup } from './helpers';

let s: ReturnType<typeof setup>;
let app: ReturnType<typeof createApp>;
const get = async (path: string) => {
  const res = await app.request(path);
  return { status: res.status, cache: res.headers.get('Cache-Control'), json: (await res.json()) as any };
};

beforeEach(() => {
  s = setup();
  s.provider.set('AAPL:NASDAQ', '200');
  app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now });
});

describe('Kurse ohne Konto', () => {
  it('liefert die Startliste ohne Anmeldung und mit Zwischenspeicher-Kopf', async () => {
    const r = await get('/api/public/quotes');
    expect(r.status).toBe(200);
    expect(Object.keys(r.json.quotes).sort()).toEqual([...STARTER_KEYS].sort());
    expect(r.json.quotes['AAPL:NASDAQ']).toMatchObject({ ok: true, quote: { price: '200' } });
    expect(r.json.quotes['KO:NYSE'].ok).toBe(false); // ohne Kurs: Fehler pro Wert, kein Absturz
    expect(r.json.usdToEur).toBe('0.8');
    expect(Object.keys(r.json.logos).sort()).toEqual([...STARTER_KEYS].sort()); // ohne geprüftes Logo steht dort null
    expect(r.cache).toContain('s-maxage');
  });

  it('erlaubt das Lesen von jeder Web-Adresse, auch wenn CORS_ORIGINS enger ist', async () => {
    s.cfg.corsOrigins = ['https://divito.vercel.app'];
    app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now });
    const res = await app.request('/api/public/quotes', { headers: { Origin: 'http://localhost:8081' } });
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('gibt Werte außerhalb der Liste nicht heraus', async () => {
    expect((await get('/api/public/history/' + encodeURIComponent('AMD:NASDAQ'))).status).toBe(404);
    expect((await get('/api/public/history/' + encodeURIComponent('AAPL:NASDAQ') + '?range=5Y')).status).toBe(422);
    expect((await get('/api/public/history/' + encodeURIComponent('AAPL:NASDAQ') + '?range=1Y')).status).toBe(200);
  });

  it('lässt alle anderen Kursabfragen hinter der Anmeldung', async () => {
    expect((await get('/api/market/quotes?keys=AAPL:NASDAQ')).status).toBe(401);
  });
});
