import { describe, expect, it, vi } from 'vitest';

// Der Speicher des Handys und React Native werden hier nicht gebraucht
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {} } }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));

import { BUDGET_START, BUDGET_STEP, buy, emptyDepot, playBudget, sell, syncBudget } from '../../src/lib/realMarket';
import { CHAPTERS } from '../../src/lib/chapters';

// Die ersten n Kapitel sind geschafft
const upTo = (n: number) => { const ids = new Set(CHAPTERS.slice(0, n).flatMap((c) => c.lessons)); return (id: string) => ids.has(id); };

describe('Spielgeld fürs Lernen', () => {
  it('starts small and grows with every finished chapter, not with every lesson', () => {
    expect(BUDGET_START).toBeGreaterThanOrEqual(250);
    expect(BUDGET_START).toBeLessThanOrEqual(500);
    expect(playBudget(() => false).target).toBe(BUDGET_START);
    const one = playBudget(upTo(1));
    expect(one.target).toBe(BUDGET_START + BUDGET_STEP);
    expect(one.next?.id).toBe(CHAPTERS[1].id);
    const first = CHAPTERS[1].lessons[0], d = upTo(1);
    expect(playBudget((id) => d(id) || id === first).target).toBe(one.target); // eine einzelne Lektion zählt noch nicht
    const all = playBudget(() => true);
    expect(all.target).toBe(BUDGET_START + CHAPTERS.length * BUDGET_STEP);
    expect(all.next).toBeNull();
  });

  it('pays the start money once and new money only for new chapters', () => {
    const a = syncBudget(emptyDepot(), 500);
    expect(a.news).toEqual({ kind: 'first', added: 500, total: 500 });
    expect(a.d.cash).toBe(500);
    expect(syncBudget(a.d, 500).news).toBeNull();
    const b = buy(a.d, 'k', 200, 10);
    if (!b.ok) throw new Error(b.err);
    expect(b.d.got).toBe(500);
    const c = syncBudget(b.d, 750);
    expect(c.news).toEqual({ kind: 'more', added: 250, total: 750 });
    expect(c.d.cash).toBe(550);
    expect(c.d.pos.k.sh).toBeCloseTo(20, 6);
  });

  it('moves an old 10.000 € depot to the new rule and keeps every share', () => {
    const old: any = { cash: 3500, pos: { k: { sh: 10, cost: 6500 } }, tx: [{ ts: 1, side: 'buy', key: 'k', eur: 6500, sh: 10, px: 650 }] };
    const r = syncBudget(old, 750);
    expect(r.news?.kind).toBe('rule');
    expect(r.d.pos).toEqual(old.pos);
    expect(r.d.tx).toEqual(old.tx);
    expect(r.d.cash).toBe(0); // es steckte schon mehr drin, als bisher erlernt ist
    expect(r.d.got).toBe(750);
    expect(syncBudget(r.d, 1000).d.cash).toBe(250); // danach gilt die normale Regel
    expect(syncBudget({ cash: 10000, pos: {}, tx: [] } as any, 750).d.cash).toBe(750);
    expect(syncBudget({ cash: 10050, pos: {}, tx: [] } as any, 500).d.cash).toBe(550); // Gewinn aus einem Verkauf bleibt
  });

  it('keeps the ledger when buying and selling', () => {
    const a = syncBudget(emptyDepot(), 500).d;
    const b = buy(a, 'k', 100, 10);
    if (!b.ok) throw new Error(b.err);
    const s = sell(b.d, 'k', 'all', 12);
    if (!s.ok) throw new Error(s.err);
    expect(s.d.got).toBe(500);
    expect(s.d.cash).toBeCloseTo(520, 2);
    expect(buy(a, 'k', 600, 10).ok).toBe(false); // mehr als frei ist, geht nicht
  });
});
