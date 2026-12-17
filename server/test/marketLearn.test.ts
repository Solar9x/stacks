import { describe, expect, it } from 'vitest';
import { LESSONS } from '../../src/components/Lessons';
import { ACH, ACH_HERE, isDone } from '../../src/lib/achievements';
import type { Candle, QuoteResult } from '../../src/lib/api';
import * as L from '../../src/lib/marketLearn';
import { BITCOIN, STARTERS, WORLD, marketFor, starter } from '../../src/lib/starters';
import { STARTER_KEYS } from '../src/market/starter';

const NOW = new Date(2026, 11, 17, 12, 0).getTime(); // Donnerstag, 17.12.2026, mittags
const WED = Date.UTC(2026, 11, 16, 21, 0); // New York schließt am Mittwoch

const quote = (changePercent: string | null, o: { asOf?: number; open?: boolean | null } = {}): QuoteResult =>
  ({ ok: true, freshness: 'closed', fetchedAt: NOW, fallback: false, quote: { price: '100', currency: 'USD', changePercent, asOf: o.asOf ?? WED, isMarketOpen: o.open === undefined ? false : o.open } }) as unknown as QuoteResult;
// Tageskerzen mit festen Schlusskursen, beginnend an einem Montag
const days = (closes: number[], start = Date.UTC(2026, 10, 2)): Candle[] => {
  const out: Candle[] = [];
  let t = start;
  for (const c of closes) {
    while ([0, 6].includes(new Date(t).getUTCDay())) t += 864e5;
    out.push({ t, o: String(out.length ? out[out.length - 1].c : c), h: String(c + 1), l: String(c - 1), c: String(c), v: null } as Candle);
    t += 864e5;
  }
  return out;
};
const wobble = (n: number, step: number) => Array.from({ length: n }, (_, i) => (i % 2 ? 100 * (1 + step) : 100)); // jeden Tag etwa step rauf oder runter
const all = (change: string, world: string, open = false) => Object.fromEntries(STARTERS.map((s) => [s.key, quote(s.key === WORLD ? world : change, { open })]));

describe('Startliste', () => {
  it('passt zur Liste auf dem Server und zu echten Lektionen', () => {
    expect(STARTERS.map((s) => s.key)).toEqual([...STARTER_KEYS]);
    const ids = new Set(LESSONS.map((l) => l.id));
    for (const s of STARTERS) {
      expect(ids.has(s.lesson), s.key).toBe(true);
      for (const t of [s.about, s.look, s.link]) { expect(t.length, s.key).toBeLessThanOrEqual(135); expect(t).not.toMatch(/\p{Extended_Pictographic}/u); }
    }
  });
  it('bietet echte Kurse nur nach passenden Lektionen an', () => {
    expect(marketFor('aktie')).toEqual({ key: 'SONY:NYSE', label: 'Sony in echt ansehen' });
    expect(marketFor('panik')!.key).toBe(WORLD);
    expect(marketFor('chart')).toEqual({ key: null, label: 'Echte Kurse ansehen' }); // erster Besuch: die Übersicht mit der Anleitung
    expect(marketFor('notgroschen')).toBeNull();
    expect(marketFor('betrug')).toBeNull();
  });
});

describe('Wie viel ist viel?', () => {
  it('nennt den Börsentag so, wie man ihn sagen würde', () => {
    expect(L.dayWord(NOW, NOW)).toBe('Heute');
    expect(L.dayWord(WED, NOW)).toBe('Gestern');
    expect(L.dayWord(Date.UTC(2026, 11, 16, 23, 59, 59), NOW)).toBe('Gestern'); // Bitcoin-Tag endet um Mitternacht UTC
    expect(L.dayWord(Date.UTC(2026, 11, 11, 21), NOW)).toBe('Am Freitag');
    expect(L.dayWord(Date.UTC(2026, 11, 3, 21), NOW)).toBe('Am 03.12.');
  });
  it('vergleicht mit den letzten 20 Tagen, der Tag selbst zählt nicht mit', () => {
    const c = days([...wobble(25, 0.02), 150]); // am letzten Tag ein riesiger Sprung
    expect(L.typicalMove(c)!).toBeCloseTo(1.98, 1);
    expect(L.typicalMove(days([100, 101, 102]))).toBeNull(); // zu wenig Tage
    expect([0.5, 2, 4, 9].map((x) => L.daySize(x, 2))).toEqual([0, 1, 2, 3]);
    expect(L.daySize(5, null)).toBeNull();
  });
});

describe('Was bedeutet das?', () => {
  const apple = starter('AAPL:NASDAQ')!;
  it('erklärt einen ruhigen Tag ohne nach Gründen zu suchen', () => {
    const n = L.explainDay(apple, quote('-0.34'), 1.1, quote('0.67'), NOW)!;
    expect(n.title).toBe('Ein ruhiger Tag');
    expect(n.what).toMatch(/^Gestern ging es für Apple um 0,34.% nach unten\. Zuletzt waren es im Schnitt etwa 1,1.% am Tag/);
    expect(n.why).toContain('keinen besonderen Grund');
  });
  it('unterscheidet bei starken Bewegungen Firma und ganzen Markt', () => {
    expect(L.explainDay(apple, quote('-4'), 1.1, quote('0.6'), NOW)!.why).toContain('anders als der Rest');
    expect(L.explainDay(apple, quote('9'), 1.1, quote('0.6'), NOW)!.why).toContain('viel stärker bewegt');
    expect(L.explainDay(apple, quote('-3'), 1.1, quote('-2.4'), NOW)!.why).toContain('der ganze Markt');
  });
  it('behauptet keinen Grund, wenn der Vergleich fehlt', () => {
    for (const n of [L.explainDay(apple, quote('-4'), null, quote('0.6'), NOW)!, L.explainDay(apple, quote('-4'), 1.1, undefined, NOW)!, L.explainDay(apple, quote('-4'), 1.1, quote('2', { asOf: WED - 3 * 864e5 }), NOW)!]) {
      expect(n.why).toBe('Den Grund verrät der Kurs nicht.');
    }
    expect(L.explainDay(apple, quote(null), 1.1, undefined, NOW)).toBeNull();
    expect(L.explainDay(apple, undefined, 1.1, undefined, NOW)).toBeNull();
  });
  it('spricht bei offener Börse in der Gegenwart', () => {
    expect(L.explainDay(apple, quote('1.2', { asOf: NOW, open: true }), 1.1, undefined, NOW)!.what).toMatch(/^Heute geht es für Apple bisher um 1,20.% nach oben\./);
    expect(L.explainDay(starter(WORLD)!, quote('0.01', { asOf: NOW, open: true }), 1, undefined, NOW)!.what).toMatch(/^Heute bewegt sich der MSCI World ETF bisher fast gar nicht\./);
  });
});

describe('Der ganze Markt', () => {
  it('erkennt, ob sich alles oder nur ein paar Firmen bewegen', () => {
    expect(L.marketMood(all('-1.5', '-1.2'), NOW)).toMatchObject({ when: 'Gestern', title: 'Die meisten im Minus', up: 0, down: 12 });
    expect(L.marketMood(all('-1.5', '-1.2'), NOW)!.text).toContain('Dann bewegt sich der ganze Markt');
    expect(L.marketMood(all('-1.5', '0.7'), NOW)!.text).toContain('nicht der ganze Markt');
    const mixed = all('1', '0.3'); STARTERS.slice(0, 6).forEach((s) => { mixed[s.key] = quote('-1'); });
    expect(L.marketMood(mixed, NOW)).toMatchObject({ title: 'Mal rauf, mal runter', up: 6, down: 6 });
    expect(L.marketMood({}, NOW)).toBeNull();
    // Firmen gemischt, aber der Welt-ETF macht einen großen Schritt: Dann ist es nicht nur „jede Firma für sich“
    const strong = (w: string, open = false) => { const m = all('1', w, open); STARTERS.slice(0, 6).forEach((s) => { m[s.key] = quote('-1', { open }); }); return L.marketMood(m, NOW)!; };
    expect(strong('2.4', true)).toMatchObject({ title: 'Der Markt steigt deutlich' });
    expect(strong('2.4', true).text).toContain('Der ganze Markt geht also nach oben, aber nicht jede Firma macht mit.');
    expect(strong('-1.6').text).toContain('Der ganze Markt ging also nach unten, aber nicht jede Firma machte mit.');
    expect(strong('0.6').text).toContain('jede Firma ihre eigenen Gründe');
  });
  it('erklärt, warum die Kurse stillstehen', () => {
    expect(L.openHint(all('1', '1'))).toMatchObject({ open: false });
    expect(L.openHint(all('1', '1', true))).toMatchObject({ open: true });
    expect(L.openHint({})).toBeNull();
  });
});

describe('Chart in einem Satz', () => {
  it('schneidet kürzere Zeiträume aus dem Jahr und rechnet mit 100 Dollar', () => {
    const c = days(Array.from({ length: 250 }, (_, i) => 100 + i), Date.UTC(2026, 0, 5));
    expect(L.cut(c, '1M').length).toBeLessThan(L.cut(c, '6M').length);
    expect(L.cut(c, '1Y').length).toBe(250);
    expect(L.rangeText(days([100, 120, 90, 110]), '1M')).toBe('Aus 100 Dollar wären in einem Monat 110 Dollar geworden. Vom höchsten Punkt aus ging es zwischendurch auch mal 25 % runter. Wie es weitergeht, zeigt der Chart nicht.');
    expect(L.rangeText(days([100, 120, 80]), '1Y')).toContain('zwischendurch sogar 33');
    expect(L.rangeText(days([100, 97, 94]), '1M')).toBe('Aus 100 Dollar wären in einem Monat 94 Dollar geworden. Wie es weitergeht, zeigt der Chart nicht.'); // nur bergab: nichts doppelt sagen
    expect(L.rangeText(days([100]), '1Y')).toBeNull();
  });
  it('macht aus Tagen Wochenkerzen mit richtigem Anfang, Hoch, Tief und Ende', () => {
    const c = days([100, 104, 98, 103, 102, 107, 109]); // Montag bis Freitag, dann Montag und Dienstag
    const w = L.toWeeks(c);
    expect(w.length).toBe(2);
    expect(w[0]).toMatchObject({ o: '100', h: '105', l: '97', c: '102', t: c[4].t });
    expect(w[1]).toMatchObject({ o: '102', c: '109' });
    expect(c[0].c).toBe('100'); // die Tageskerzen bleiben unverändert
    expect(L.candleText(w, true)).toContain('Jede Kerze ist eine Woche');
  });
});

describe('Übungsdepot und Aufgaben', () => {
  const dep = (pos: Record<string, number>, tx: any[] = []) => ({ cash: 1000, pos: Object.fromEntries(Object.entries(pos).map(([k, v]) => [k, { sh: v, cost: v }])), tx });
  const one = () => 1;
  it('gibt einen passenden Hinweis zur Streuung', () => {
    expect(L.depotTip(dep({}), one)).toBeNull();
    expect(L.depotTip(dep({ 'AAPL:NASDAQ': 50 }), one)).toContain('in einer Firma');
    expect(L.depotTip(dep({ [WORLD]: 50 }), one)).toContain('in vielen Firmen');
    expect(L.depotTip(dep({ [BITCOIN]: 50 }), one)).toContain('Krypto');
    expect(L.depotTip(dep({ 'AAPL:NASDAQ': 50, 'SAP:NYSE': 50 }), one)).toContain('selben Branche');
    expect(L.depotTip(dep({ 'AAPL:NASDAQ': 90, 'KO:NYSE': 10 }), one)).toContain('Das meiste steckt in Apple');
    expect(L.depotTip(dep({ 'AAPL:NASDAQ': 50, 'KO:NYSE': 50, 'NKE:NYSE': 50 }), one)).toContain('auf 3 Werte verteilt');
  });
  it('rechnet nach dem Verkauf vor, was endgültig ist', () => {
    const x = starter('AAPL:NASDAQ')!;
    expect(L.sellNote(x, 50, 46).text).toMatch(/Minus von 4,00.€ ist jetzt endgültig/);
    expect(L.sellNote(x, 50, 50).text).toContain('genauso viel');
    expect(L.buyNote(x, 50, 0.16, false).text).toContain('bis die Börse wieder öffnet');
    expect(L.buyNote(x, 50, 0.16, true).text).not.toContain('öffnet');
    expect(L.pieces(x, 1)).toBe('1 Aktie');
    expect(L.pieces(starter(BITCOIN)!, 0.001213)).toBe('0,001213 Bitcoin');
  });
  it('Aufgaben bleiben geschafft, auch wenn man später alles verkauft', () => {
    const l = L.emptyLearn();
    expect(L.tasksDone(l, dep({}), NOW)).toEqual([]);
    const bought = [{ side: 'buy', ts: NOW - 864e5 }];
    const done = L.tasksDone({ ...l, seen: [BITCOIN, WORLD], year: true }, dep({ a: 1, b: 1, c: 1 }, bought), NOW);
    expect(done).toEqual(['open', 'year', 'compare', 'buy', 'spread', 'later']);
    expect(L.tasksDone({ ...l, done }, dep({}), NOW)).toEqual(done);
    expect(L.tasksDone(l, dep({ a: 1 }, [{ side: 'buy', ts: NOW }]), NOW)).toEqual(['buy']); // am selben Tag zählt „später“ noch nicht
  });
  it('zählt für die Abzeichen, und jedes gezeigte Markt-Abzeichen ist erreichbar', () => {
    const d = { pos: { a: { sh: 1, cost: 1 }, b: { sh: 1, cost: 1 }, c: { sh: 1, cost: 1 }, [WORLD]: { sh: 1, cost: 1 } }, tx: [{ ts: NOW, side: 'buy', key: WORLD, eur: 1, sh: 1, px: 1 }] } as any;
    const t = L.marketStats(d, L.TASKS.map((x) => x.id));
    expect(t).toMatchObject({ buys: 1, holdings: 4, hasEtf: true, tasks: L.TASKS.length });
    const ctx = { P: {}, d: null, xp: 0, lessonTotal: LESSONS.length, t };
    const mine = ACH_HERE.filter((a) => a.cat === 'boerse');
    expect(mine.map((a) => a.id)).toEqual(['real1', 'realspread', 'realetf', 'realtasks']);
    expect(mine.every((a) => isDone(a, ctx))).toBe(true);
    expect(mine.some((a) => isDone(a, { ...ctx, t: L.marketStats({ pos: {}, tx: [] }, []) }))).toBe(false);
    expect(ACH.map((a) => a.id)).toEqual(expect.arrayContaining(['reallimit', 'realprofit', 'realwatch'])); // mit Konto gibt es sie weiter
  });
});
