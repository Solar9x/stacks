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

  it('liefert für Sony, Nike und Spotify ein geprüftes Ersatz-Logo', async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>';
    const calls: string[] = [];
    const logoFetch = (async (url: string) => {
      calls.push(url);
      if (url.includes('spotify')) return new Response(svg, { status: 200, headers: { 'content-type': 'image/svg+xml', 'x-logo-fallback': 'tile' } }); // nur eine Buchstaben-Kachel
      if (url.includes('nike')) return new Response('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', { status: 200, headers: { 'content-type': 'image/svg+xml' } });
      return new Response(svg, { status: 200, headers: { 'content-type': 'image/svg+xml' } });
    }) as unknown as typeof fetch;
    app = createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now, logoFetch });
    const q = await get('/api/public/quotes');
    expect(q.json.logos['SONY:NYSE']).toBe('/api/public/logo/' + encodeURIComponent('SONY:NYSE'));
    const sony = await app.request('/api/public/logo/' + encodeURIComponent('SONY:NYSE'));
    expect(sony.status).toBe(200);
    expect(sony.headers.get('Content-Type')).toContain('svg');
    expect(sony.headers.get('Cross-Origin-Resource-Policy')).toBe('cross-origin');
    expect(calls[0]).toBe('https://logoapi.sh/icon/sony.com.svg');
    await app.request('/api/public/logo/' + encodeURIComponent('SONY:NYSE'));
    expect(calls.filter((u) => u.includes('sony'))).toHaveLength(1); // zweiter Abruf aus dem Speicher
    expect((await app.request('/api/public/logo/' + encodeURIComponent('SPOT:NYSE'))).status).toBe(404); // Kachel abgelehnt
    expect((await app.request('/api/public/logo/' + encodeURIComponent('NKE:NYSE'))).status).toBe(404); // Skript abgelehnt
    expect((await app.request('/api/public/logo/' + encodeURIComponent('AMD:NASDAQ'))).status).toBe(404); // nicht in der Liste
  });

  it('lässt alle anderen Kursabfragen hinter der Anmeldung', async () => {
    expect((await get('/api/market/quotes?keys=AAPL:NASDAQ')).status).toBe(401);
  });
});
