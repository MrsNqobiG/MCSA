// L630 (session C): log-out and account deletion delete Better Man's encrypted journal + goals (session B's private-store.js).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PRIVATE_DBS, wipeAllPrivate } from '../../src/lib/private-store.js';

describe('wipeDevice clears the private stores', () => {
  const src = readFileSync('src/lib/MockupApp.svelte', 'utf8');
  it('wipeDevice awaits wipeAllPrivate() before the keepCrisisCard early return', () => {
    const body = src.slice(src.indexOf('async function wipeDevice'));
    const wipeAt = body.indexOf('await wipeAllPrivate()');
    const returnAt = body.indexOf('if (keepCrisisCard');
    expect(wipeAt).toBeGreaterThan(-1);
    expect(returnAt).toBeGreaterThan(-1);
    expect(wipeAt).toBeLessThan(returnAt); // runs for BOTH log-out (keepCrisisCard) and full deletion
  });
  it('private-store names both stores, so neither survives', () => {
    expect([...PRIVATE_DBS].sort()).toEqual(['mcsa-goals', 'mcsa-journal']);
    expect(typeof wipeAllPrivate).toBe('function');
  });
});
