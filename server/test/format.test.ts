import { describe, expect, it } from 'vitest';
import { money } from '../../src/lib/format';

const eur = (v: number, o?: { sign?: boolean }) => money(v, 'EUR', o).replace(/ /g, ' ');
const pnl = (v: number, cur = 'EUR') => money(v, cur, { sign: true }).replace(/ /g, ' ');

describe('Gewinn und Verlust', () => {
  it('zeigt Rundungsreste unter einem Cent als 0,00 €, ohne Vorzeichen', () => {
    for (const v of [0, 0.00000258, -0.00000258, 0.0045, -0.0045]) expect(pnl(v)).toBe('0,00 €');
  });
  it('zeigt echte Beträge mit zwei Stellen und Plus', () => {
    expect(pnl(0.01)).toBe('+0,01 €');
    expect(pnl(1234.5)).toBe('+1.234,50 €');
    expect(pnl(-3.2)).toBe('-3,20 €');
    expect(pnl(0.5, 'USD')).toBe('+0,50 $');
  });
});

describe('Kurse', () => {
  it('zeigt winzige Krypto-Kurse weiter mit genug Stellen', () => {
    expect(eur(0.00000258)).toBe('0,00000258 €');
    expect(money(0.5, 'USD').replace(/ /g, ' ')).toBe('0,5000 $');
  });
});
