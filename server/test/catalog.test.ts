import { describe, expect, it } from 'vitest';
import { LESSONS } from '../../src/components/Lessons';
import { BOSS_EVERY_N_CHAPTERS } from '../../src/lib/gameConfig';
import { CHAPTERS, buildChapters, unlocked } from '../../src/lib/chapters';
import { createApp } from '../src/app';
import { CATALOG, seedCatalog } from '../src/market/catalog';
import { setup } from './helpers';

describe('catalog', () => {
  it('has the starter library and the verified Europe listing', () => {
    expect(CATALOG.filter((a) => a.kind === 'stock')).toHaveLength(20);
    expect(CATALOG.filter((a) => a.kind === 'etf')).toHaveLength(10);
    expect(CATALOG.filter((a) => a.kind === 'crypto')).toHaveLength(10);
    expect(CATALOG.some((a) => a.key === 'DOGE:CRYPTO')).toBe(true);
    expect(new Set(CATALOG.map((a) => a.key)).size).toBe(CATALOG.length);
    const europe = CATALOG.find((a) => a.isin === 'IE00B4K48X80');
    expect(europe?.key).toBe('EUNK:XETR');
    expect(europe?.sourceUrl).toContain('ishares.com');
    expect(CATALOG.some((a) => a.key.startsWith('IMEA:'))).toBe(false);
  });

  it('seeds twice without a second copy and search finds catalog names', async () => {
    const s = setup();
    seedCatalog(s.db, 1);
    seedCatalog(s.db, 2);
    createApp({ db: s.db, market: s.market, cfg: s.cfg, now: s.clock.now });
    const row = s.db.prepare('SELECT COUNT(*) AS n FROM knowledge_assets').get() as { n: number };
    expect(row.n).toBe(CATALOG.length);
    expect((await s.market.search('bitcoin'))[0]?.key).toBe('BTC:CRYPTO');
    expect((await s.market.search('nvidia'))[0]?.key).toBe('NVDA:NASDAQ');
    expect((await s.market.search('IE00B4L5Y983'))[0]?.key).toBe('EUNL:XETR');
    expect(await s.market.search('')).toEqual([]);
  });
});

describe('learning path', () => {
  it('keeps the first lessons and fills five, five and three modules', () => {
    expect(CHAPTERS[0].n).toBe('Preise und Aktien');
    expect(LESSONS.slice(0, 3).map((l) => l.id)).toEqual(['inflation', 'realzins', 'zins']);
    expect(LESSONS[0].xp).toBe(40);
    expect(CHAPTERS.filter((c) => c.sub === 'Anfänger')).toHaveLength(5);
    expect(CHAPTERS.filter((c) => c.sub === 'Mittelstufe')).toHaveLength(5);
    expect(CHAPTERS.filter((c) => c.sub === 'Fortgeschritten')).toHaveLength(3);
    expect(CHAPTERS.filter((c) => c.sub === 'Aufbau')).toHaveLength(3);
    const sizes = CHAPTERS.map((c) => c.lessons.length);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(2);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(5);
    expect(new Set(sizes).size).toBeGreaterThan(1);
    expect(CHAPTERS.some((c) => c.miles.some((m) => m.kind === 'boss'))).toBe(false);
    expect(CHAPTERS.flatMap((c) => c.lessons)).toEqual(LESSONS.map((l) => l.id));
    const path = buildChapters(LESSONS.map((l) => l.id));
    const bosses = path.flatMap((c, i) => c.miles.filter((m) => m.kind === 'boss').map(() => i + 1));
    expect(bosses).toEqual(path.map((_, i) => i + 1).filter((n) => n % BOSS_EVERY_N_CHAPTERS === 0));
    const done = new Set(path[4].lessons);
    const isDone = (id: string) => done.has(id);
    const next = LESSONS.findIndex((l) => l.id === path[5].lessons[0]);
    expect(unlocked(next, LESSONS, isDone, false, [])).toBe(false);
    expect(unlocked(next, LESSONS, isDone, false, ['boss-after-k5'])).toBe(true);
    const lastId = path[path.length - 1].lessons[path[path.length - 1].lessons.length - 1];
    expect(unlocked(LESSONS.findIndex((l) => l.id === lastId), LESSONS, (id) => id === lastId, false, [])).toBe(true);
    for (const lesson of LESSONS) {
      expect(lesson.cards.length).toBeGreaterThanOrEqual(2);
      expect(lesson.quiz.length).toBeGreaterThanOrEqual(3);
      expect(lesson.xp).toBeGreaterThan(0);
      for (const question of lesson.quiz) expect(question.why.length).toBeGreaterThan(10);
    }
  });
});
