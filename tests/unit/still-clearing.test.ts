import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'node:fs';

/** L1118 */
describe('still clearing the last log-out', () => {
  const kept = new Map<string, string>();
  beforeEach(() => { kept.clear(); vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null }); });
  it('is true only for a store that is owed, in the place of the man who is here', async () => {
    const { stillClearing } = await import('../../src/lib/still-clearing.js');
    expect(stillClearing('mcsa-goals')).toBe(false);
    kept.set('mcsa.left.mcsa-goals', 'x');
    expect(stillClearing('mcsa-goals')).toBe(true); expect(stillClearing('mcsa-journal')).toBe(false); expect(stillClearing('mcsa-journal', 'mcsa-goals')).toBe(true);
    kept.set('mcsa.whose.v1', JSON.stringify({ now: 1, men: ['a', 'b'], used: [] })); // the place being cleared is not his
    expect(stillClearing('mcsa-goals')).toBe(false);
  });
  it('is false where storage is blocked', async () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); } });
    const { stillClearing } = await import('../../src/lib/still-clearing.js');
    expect(stillClearing('mcsa-goals')).toBe(false);
  });
  it('reads the name private-wipe.js writes, and no page blames the browser without looking first', () => {
    expect(fs.readFileSync('src/lib/private-wipe.js', 'utf8')).toContain("LEFT = 'mcsa.left.'");
    const bare = fs.globSync('src/routes/**/+page.svelte').filter((f) => fs.readFileSync(f, 'utf8').split('\n').some((l) => /(This browser won't let the app (keep anything on the phone|open your)|won't open its private storage)/.test(l) && !l.includes('<StillClearing ')));
    expect(bare).toEqual([]);
  });
});
