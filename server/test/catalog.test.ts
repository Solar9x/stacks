import { describe, expect, it } from 'vitest';
import { LESSONS } from '../../src/components/Lessons';
import { CHAPTERS } from '../../src/lib/chapters';
import { createApp } from '../src/app';
import { CATALOG, seedCatalog } from '../src/market/catalog';
import { setup } from './helpers';

describe('catalog', () => {
  it('has the starter library and the verified Europe listing', () => {
    expect(CATALOG.filter((a) => a.kind === 'stock')).toHaveLength(20);
    expect(CATALOG.filter((a) => a.kind === 'etf')).toHaveLength(10);
    expect(CATALOG.filter((a) => a.kind === 'crypto')).toHaveLength(9);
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
    expect(LESSONS.slice(0, 3).map((l) => l.id)).toEqual(['inflation', 'aktie', 'boerse']);
    expect(LESSONS[0].xp).toBe(40);
    expect(CHAPTERS.filter((c) => c.sub === 'Anfänger')).toHaveLength(5);
    expect(CHAPTERS.filter((c) => c.sub === 'Mittelstufe')).toHaveLength(5);
    expect(CHAPTERS.filter((c) => c.sub === 'Fortgeschritten')).toHaveLength(3);
    expect(CHAPTERS.filter((c) => c.sub === 'Aufbau')).toHaveLength(10);
    for (const chapter of CHAPTERS) expect(chapter.lessons.length).toBeGreaterThanOrEqual(2);
    expect(CHAPTERS.flatMap((c) => c.lessons)).toEqual(LESSONS.map((l) => l.id));
    for (const lesson of LESSONS) {
      expect(lesson.cards.length).toBeGreaterThanOrEqual(2);
      expect(lesson.quiz.length).toBeGreaterThanOrEqual(3);
      expect(lesson.xp).toBeGreaterThan(0);
      for (const question of lesson.quiz) expect(question.why.length).toBeGreaterThan(10);
    }
  });
});
