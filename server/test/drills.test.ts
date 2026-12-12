import { describe, expect, it } from 'vitest';
import {
  checkChartLow, checkChartTrend, checkLimit, checkPanic, checkRebalance, checkSavings, checkSpread,
  chartLow, DRILLS, LIMIT, panicOutcome, savingsBest, spreadOutcome,
} from '../../src/lib/drills';
import { LESSONS } from '../../src/components/Lessons';

describe('Mini-Übungen: Regeln', () => {
  it('jede Übung hängt an genau einer Frage und jede Frage zeigt auf eine bekannte Übung', () => {
    const used = LESSONS.flatMap((l) => l.quiz.map((q: any) => q.drill).filter(Boolean));
    expect([...used].sort()).toEqual(DRILLS.map((d) => d.id).sort());
  });

  it('Streuen: ganzes Geld, mindestens drei Firmen, keine über 500 €', () => {
    expect(checkSpread({ pix: 300, sprint: 300, klang: 400, quell: 0 }).ok).toBe(true);
    expect(checkSpread({ pix: 300, sprint: 300, klang: 300, quell: 0 }).ok).toBe(false); // 100 € übrig
    expect(checkSpread({ pix: 500, sprint: 500, klang: 0, quell: 0 }).ok).toBe(false); // nur zwei Firmen
    expect(checkSpread({ pix: 600, sprint: 200, klang: 200, quell: 0 }).ok).toBe(false); // eine über 500 €
    expect(spreadOutcome({ pix: 250, sprint: 250, klang: 250, quell: 250 })).toEqual({ after: 938, allIn: 600, hit: 250 });
  });

  it('Chart: tiefster Monat ist Juli, das Jahr endet im Plus', () => {
    expect(chartLow()).toBe(6);
    expect(checkChartLow(6).ok).toBe(true);
    expect(checkChartLow(7).ok).toBe(false);
    expect(checkChartTrend('up').ok).toBe(true);
    expect(checkChartTrend('down').ok).toBe(false);
  });

  it('Panik: Verkaufen ist falsch, Halten und Sparplan sind richtig', () => {
    expect(checkPanic('sell').ok).toBe(false);
    expect(checkPanic('hold').ok).toBe(true);
    expect(checkPanic('plan').ok).toBe(true);
    const o = panicOutcome('plan');
    expect(o.sold).toBe(750);
    expect(o.held).toBe(1060);
    expect(o.paid).toBe(200);
    expect(o.plan).toBeGreaterThan(o.held + o.paid); // die günstig gekauften Raten sind am Ende mehr wert
  });

  it('Limit: nur eine Limitorder zwischen Wochentief und 40 € ist richtig', () => {
    expect(checkLimit('market', 0).ok).toBe(false);
    expect(checkLimit('limit', 40).ok).toBe(true);
    expect(checkLimit('limit', 39.5).ok).toBe(true);
    expect(checkLimit('limit', 39).ok).toBe(false); // nie ausgeführt
    expect(checkLimit('limit', 41).ok).toBe(false); // zufällig günstig, aber Limit zu hoch
    expect(checkLimit('limit', 43).ok).toBe(false); // zu 42,50 € ausgeführt
    expect(LIMIT.week[0]).toBe(LIMIT.now);
  });

  it('Sparplan und Rebalancing', () => {
    expect(savingsBest()).toBe(2);
    expect(checkSavings(2).ok).toBe(true);
    expect(checkSavings(0).ok).toBe(false);
    expect(checkRebalance(700, 300).ok).toBe(true);
    expect(checkRebalance(750, 250).ok).toBe(false);
    expect(checkRebalance(650, 350).ok).toBe(false);
  });
});
