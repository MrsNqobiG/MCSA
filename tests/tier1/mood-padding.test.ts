import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createCipheriv, randomBytes } from 'node:crypto';
import { Component } from '../../src/lib/mockup/logic.js';

/**
 * Tier-1, L303 (found by the 10 Nov demo review): a check-in's mood was stored unpadded (iv 12 + tag 16 + the word), so
 * its size alone said which mood it was: 31, 32, 33 or 34 bytes for low, okay or good, heavy, strong. Every mood is now
 * padded to one width before it is encrypted, and stripped after; rows already stored unpadded still read back unchanged.
 * No database: the cipher is pure. The key is synthetic.
 */
const KEY = 'ab'.repeat(32);
/** key rotation part A: a mood is sealed to its check-in row; any synthetic id serves here */
const ROW = '00000000-0000-4000-8000-00000000c0de';
const MOODS: string[] = new Component({}).renderVals().moods.map((m: { id: string }) => m.id);

async function load() {
  vi.resetModules();
  vi.doMock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'unit-test-session-secret-32-chars-min-x', CLINICAL_FIELD_KEY: KEY } }));
  return import('../../src/lib/server/mood-cipher');
}
/** A row as it was stored before this change: iv || tag || the bare word. */
function oldRow(word: string) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', Buffer.from(KEY, 'hex'), iv);
  const ct = Buffer.concat([c.update(word, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]);
}

describe('the stored mood gives nothing away by its size (Tier 1)', () => {
  beforeEach(() => vi.doUnmock('$lib/server/private-env.js'));

  it('the app still has its moods, and they differ in length (so the test means something)', () => {
    expect(MOODS.length).toBeGreaterThan(1);
    expect(new Set(MOODS.map((m) => m.length)).size).toBeGreaterThan(1);
  });

  it('every mood is stored at the same size', async () => {
    const { sealMood } = await load();
    const sizes = new Set(MOODS.map((m) => sealMood(ROW, m).length));
    expect([...sizes], 'one size for every mood').toHaveLength(1);
  });

  it('each mood reads back exactly as tapped', async () => {
    const { sealMood, openMood } = await load();
    for (const m of MOODS) expect(openMood(ROW, sealMood(ROW, m))).toBe(m);
  });

  it('a row stored before this change still reads back unchanged', async () => {
    const { openMood } = await load();
    for (const m of MOODS) expect(openMood(ROW, oldRow(m))).toBe(m);
  });

  it('two check-ins of the same mood are not the same bytes (a fresh iv each time)', async () => {
    const { sealMood } = await load();
    expect(sealMood(ROW, 'okay').equals(sealMood(ROW, 'okay'))).toBe(false);
  });

  it('a mood longer than the padded width is refused, never stored at a size that gives it away', async () => {
    const { sealMood } = await load();
    expect(() => sealMood(ROW, 'x'.repeat(17))).toThrow('mood id does not fit the padded width');
    expect(() => sealMood(ROW, 'x'.repeat(64))).toThrow('mood id does not fit the padded width');
    expect(() => sealMood(ROW, 'ok\0')).toThrow('mood id does not fit the padded width'); // its own NUL would be lost on reading
  });

  it('one that fills the width exactly is stored and reads back; only the padding at the end is taken off', async () => {
    const { sealMood, openMood } = await load();
    expect(openMood(ROW, sealMood(ROW, 'x'.repeat(16)))).toBe('x'.repeat(16));
    expect(openMood(ROW, oldRow('a\0b\0\0'))).toBe('a\0b');
  });
});
