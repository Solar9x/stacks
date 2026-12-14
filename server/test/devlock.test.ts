import { describe, expect, it } from 'vitest';
import { checkDevPassword, devUnlocked, lockDev, sha256Hex } from '../../src/lib/devLock';

describe('Entwickler-Sperre', () => {
  it('rechnet SHA-256 richtig (Prüfwerte aus der Norm)', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
    expect(sha256Hex('Börse')).toBe(sha256Hex('Börse'));
  });

  it('bleibt bei einem falschen Passwort zu', () => {
    lockDev();
    expect(checkDevPassword('')).toBe(false);
    expect(checkDevPassword('passwort')).toBe(false);
    expect(devUnlocked()).toBe(false);
  });
});
