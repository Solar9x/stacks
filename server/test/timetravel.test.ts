import { describe, expect, it } from 'vitest';
import { MISSIONS, ONE_CARD, allInOne, missionReward, path, rightChoices, whatIf } from '../../src/lib/timetravel';
import { ACH, achShown, isDone } from '../../src/lib/achievements';
import { LESSONS } from '../../src/components/Lessons';

const combos = (m: (typeof MISSIONS)[number]) =>
  m.decisions.reduce<Record<string, string>[]>((acc, d) => acc.flatMap((p) => d.choices.map((c) => ({ ...p, [d.id]: c.id }))), [{}]);

describe('Zeitreise', () => {
  it('path hits the fixed points exactly', () => {
    const p = path([[0, 1], [10, 0.7], [20, 1.2]], 20, 0.05, 3);
    expect(p).toHaveLength(21);
    expect(p[0]).toBeCloseTo(1, 6);
    expect(p[10]).toBeCloseTo(0.7, 6);
    expect(p[20]).toBeCloseTo(1.2, 6);
  });

  it('every mission belongs to a real lesson and has a full timeline', () => {
    const ids = new Set(LESSONS.map((l) => l.id));
    for (const m of MISSIONS) {
      expect(ids.has(m.lesson)).toBe(true);
      for (const p of combos(m)) {
        const r = m.run(p);
        expect(r.v).toHaveLength(m.steps + 1);
        expect(r.v.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
        expect([1, 2, 3]).toContain(m.stars(p));
        expect(m.verdict(p).length).toBeGreaterThan(10);
      }
    }
  });

  it('a decision never changes what happened before it', () => {
    for (const m of MISSIONS) {
      for (const d of m.decisions) {
        const runs = d.choices.map((c) => m.run({ [d.id]: c.id }).v);
        for (const v of runs) expect(v.slice(0, d.at + 1)).toEqual(runs[0].slice(0, d.at + 1));
      }
    }
  });

  it('the choice that fits the lesson gets 3 stars', () => {
    const best = (id: string) => MISSIONS.find((m) => m.id === id)!;
    expect(best('crash').stars({ move: 'sell' })).toBe(1);
    expect(best('crash').stars({ move: 'hold' })).toBe(3);
    expect(best('gebuehren').stars({ fund: 'cheap' })).toBe(3);
    expect(best('schneeball').stars({ start: 'now', gains: 'keep' })).toBe(3);
    expect(whatIf(best('hype'), { jump: 'plan' }).find((x) => x.mine)?.stars).toBe(3);
  });

  it('every decision has a solution, at least one wrong choice and an explanation', () => {
    const right = Object.fromEntries(MISSIONS.flatMap((m) => m.decisions.map((d) => {
      const ok = rightChoices(m, d);
      expect(ok.length).toBeGreaterThan(0);
      expect(ok.length).toBeLessThan(d.choices.length);
      expect(d.why.length).toBeGreaterThan(20);
      return [m.id + '.' + d.id, ok];
    })));
    expect(right).toEqual({
      'start.buy': ['mix'], 'korb.buy': ['four', 'etf'], 'schneeball.start': ['now'], 'schneeball.gains': ['keep'],
      'crash.move': ['hold', 'add'], 'sparplan.dip': ['keep'], 'gebuehren.fund': ['cheap'], 'hype.jump': ['plan'],
    });
  });

  it('texts match the numbers', () => {
    const by = (id: string) => MISSIONS.find((m) => m.id === id)!;
    for (const m of MISSIONS) for (const p of combos(m)) {
      expect(m.verdict(p), m.id).not.toMatch(/[-+]\d+ % unter/); // „-29 % unter“ wäre doppelt gemoppelt
      expect(m.verdict(p), m.id).not.toMatch(/NaN|undefined|-0 €/);
    }
    expect(by('korb').verdict({ buy: 'one' })).toContain('400 €');
    // Der Gebühren-Unterschied lässt sich aus den gezeigten Beträgen nachrechnen
    const w = whatIf(by('gebuehren'), { fund: 'cheap' }), diff = Math.abs(Math.round(w[0].end) - Math.round(w[1].end));
    expect(by('gebuehren').verdict({ fund: 'cheap' }).replace('.', '')).toContain(diff + ' €');
    // Erträge ausgeben: Auch das ausgegebene Geld wird genannt
    expect(by('schneeball').verdict({ start: 'now', gains: 'spend' })).toContain('ausgegeben');
  });

  it('„Was wäre wenn?“ shows how much was paid in, otherwise pausing looks worse than it is', () => {
    const by = (id: string) => MISSIONS.find((m) => m.id === id)!;
    expect(whatIf(by('sparplan'), { dip: 'keep' }).map((x) => [x.c.id, x.paid])).toEqual([['pause', 350], ['keep', 600]]);
    expect(whatIf(by('schneeball'), { start: 'now', gains: 'keep' }).map((x) => [x.c.id, x.paid])).toEqual([['now', 9000], ['later', 6000]]);
    expect(whatIf(by('crash'), { move: 'hold' }).every((x) => x.paid === undefined)).toBe(true);
  });

  it('rewards only new stars', () => {
    expect(missionReward(0, 2)).toEqual({ xp: 15, coins: 20 });
    expect(missionReward(2, 3)).toEqual({ xp: 0, coins: 10 });
    expect(missionReward(3, 2)).toEqual({ xp: 0, coins: 0 });
  });

  it('prints the end values for a quick look', () => {
    for (const m of MISSIONS) {
      const out = combos(m).map((p) => JSON.stringify(p) + ' -> ' + Math.round(m.run(p).v[m.steps]) + ' (' + m.stars(p) + '*)');
      console.log(m.id, '\n  ' + out.join('\n  '));
    }
  });
});

describe('Zeitreise: Lernimpulse statt blindem Vorspulen', () => {
  it('explains every news item in one short sentence and stops there, never on top of a decision', () => {
    for (const m of MISSIONS) {
      for (const k of m.run({}).marks) {
        const onDecision = m.decisions.some((d) => d.at === k.at);
        if (!k.why) { expect(onDecision).toBe(true); continue; }
        expect(onDecision).toBe(false);
        expect(k.why.length).toBeLessThanOrEqual(110);
        expect(k.why.trim().endsWith('.')).toBe(true);
      }
    }
  });

  it('ends with a slim result: a dividend hint and a short rule of thumb', () => {
    for (const m of MISSIONS) {
      expect(m.div.length).toBeGreaterThan(20);
      expect(m.div.length).toBeLessThanOrEqual(170);
      expect(m.takeaway.length).toBeLessThanOrEqual(200);
    }
  });

  it('warns about putting everything in one firm, but only after such a choice', () => {
    const start = MISSIONS.find((m) => m.id === 'start')!, hype = MISSIONS.find((m) => m.id === 'hype')!;
    expect(allInOne(start, {})).toBe(false);
    expect(allInOne(start, { buy: 'game' })).toBe(true);
    expect(allInOne(start, { buy: 'mix' })).toBe(false);
    expect(allInOne(hype, { jump: 'all' })).toBe(true);
    expect(allInOne(hype, { jump: 'some' })).toBe(false);
    expect(ONE_CARD).toMatch(/^Alles auf eine Karte/);
    for (const m of MISSIONS) for (const d of m.decisions) for (const c of d.choices) if (c.one) expect(c.t).toMatch(/^Alles in/);
  });

  it('gives Zeitreise badges for missions and never again for the old free year', () => {
    const ctx = (missions: Record<string, number>) => ({ P: { missions }, xp: 0, lessonTotal: LESSONS.length });
    const get = (id: string) => ACH.find((a) => a.id === id)!;
    expect(isDone(get('tt1'), ctx({}))).toBe(false);
    expect(isDone(get('tt1'), ctx({ start: 1 }))).toBe(true);
    expect(isDone(get('tt3'), ctx({ start: 2 }))).toBe(false);
    expect(isDone(get('tt3'), ctx({ korb: 3 }))).toBe(true);
    const all = Object.fromEntries(MISSIONS.map((m) => [m.id, 3]));
    expect(isDone(get('ttall'), ctx(all))).toBe(true);
    expect(isDone(get('ttstars'), ctx(all))).toBe(true);
    expect(isDone(get('ttstars'), ctx({ ...all, start: 2 }))).toBe(false);
    for (const a of ACH.filter((x) => x.old)) expect(isDone(a, ctx(all))).toBe(false);
    expect(achShown([]).some((a) => a.old)).toBe(false); // alte Abzeichen sieht nur, wer sie schon hat
    expect(achShown(['buy1']).some((a) => a.id === 'buy1')).toBe(true);
  });
});
