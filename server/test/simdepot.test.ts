import { describe, expect, it } from 'vitest';
import { WEEKS, advance, buy, newGame, sell, spread, total, type Depot } from '../../src/lib/market';

// Das freie Börsenjahr in der Zeitreise (src/lib/market.ts, Anzeige in src/components/Depot.tsx)
const ok = (r: ReturnType<typeof buy>): Depot => { if (!r.ok) throw new Error(r.err); return r.d; };

describe('Freies Börsenjahr', () => {
  it('erkennt, ob das Geld wirklich verteilt ist', () => {
    expect(spread(newGame('ruhig', 1)).kind).toBe('leer');
    const start = newGame('klumpen', 1); // 800 von 1.000 € in Nintendo
    expect(spread(start)).toEqual({ kind: 'eine', top: 'Nintendo' });
    // 10 € in eine zweite Firma sind noch keine Streuung
    expect(spread(ok(buy(start, 'coc', 10)))).toEqual({ kind: 'schief', top: 'Nintendo' });
    // auch ein kleiner Anteil im Welt-ETF ändert daran nichts
    expect(spread(ok(buy(start, 'etf', 100))).kind).toBe('schief');
    const half = ok(sell(start, 'nin', 400));
    expect(spread(ok(buy(half, 'coc', 400))).kind).toBe('zwei'); // besser, aber noch keine starke Streuung
    expect(spread(ok(buy(half, 'etf', 400))).kind).toBe('gut'); // im Welt-ETF stecken schon viele Firmen
    expect(spread(ok(buy(ok(buy(half, 'coc', 300)), 'app', 300))).kind).toBe('gut');
    expect(spread(ok(buy(newGame('ruhig', 1), 'etf', 500)))).toEqual({ kind: 'etf', top: 'Welt-ETF' });
  });

  it('verliert beim Kaufen und Verkaufen kein Geld und merkt sich das Plus oder Minus', () => {
    let d = ok(buy(newGame('ruhig', 7), 'nin', 200));
    expect(total(d)).toBeCloseTo(1000, 2);
    d = advance(d, false);
    const before = total(d), cost = d.pos.nin.cost, worth = d.pos.nin.sh * d.px.nin;
    d = ok(sell(d, 'nin', Math.round(worth * 100) / 100));
    expect(total(d)).toBeCloseTo(before, 1);
    expect(d.real).toBeCloseTo(worth - cost, 1);
    expect(d.pos.nin).toBeUndefined();
  });

  it('endet nach genau einem Jahr', () => {
    let d = newGame('krise', 3);
    for (let i = 0; i < 80; i++) d = advance(d, false);
    expect(d.w).toBe(WEEKS);
    expect(d.vh).toHaveLength(WEEKS + 1);
  });
});
