import { describe, expect, it, vi } from 'vitest';

// Der Speicher des Handys wird hier nicht gebraucht
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {} } }));
vi.mock('react', () => ({ useEffect: () => {}, useState: () => [0, () => {}] }));

import { Hearts, MAX_HEARTS, view } from '../../src/lib/hearts';
import { whyAfterMiss, winReward } from '../../src/lib/boss';

describe('Leben', () => {
  it('is one pool of 5 that every mistake drains, until nothing can be played', () => {
    Hearts.reset();
    expect(MAX_HEARTS).toBe(5);
    expect([1, 2, 3, 4, 5].map(() => Hearts.miss())).toEqual([4, 3, 2, 1, 0]);
    expect(Hearts.canPlay()).toBe(false);
    expect(Hearts.miss()).toBe(0); // nie unter null
    expect(view().hearts).toBe(0);
  });

  it('explains a mistake without praise', () => {
    expect(whyAfterMiss('Genau: Angebot und Nachfrage.')).toBe('Angebot und Nachfrage.');
    expect(whyAfterMiss('Richtig. Mit einem Plan geht es.')).toBe('Mit einem Plan geht es.');
    expect(whyAfterMiss('Genau das musst du nicht.')).toBe('Genau das musst du nicht.');
  });

  it('pays more for every life left, up to all 5', () => {
    expect(winReward(5, 6)).toEqual({ xp: 50, coins: 63 });
    expect(winReward(1, 6).coins).toBeLessThan(winReward(2, 6).coins);
  });
});
