import { afterEach, expect, it, vi } from 'vitest';
/** L795 C — an account deletion clears the whole phone. The app may be killed at any moment of it: until "this phone still needs clearing" is written
 *  down, the note that a deletion was asked for (leave-check.ts) must still be there, or the clearing is forgotten. The browser is stood in for. */
afterEach(() => vi.unstubAllGlobals());
async function clearing(everything: boolean, full = false) {
  vi.resetModules(); const seen: Map<string, string>[] = [], kept = new Map<string, string>([['mcsa.leaving.v1', '1'], ['mcsa.theme.v1', 'dark'], ['mcsa.whose.v1', JSON.stringify({ now: 0, men: ['a'.repeat(16)], used: [1], ...(everything ? {} : { out: 'a'.repeat(16) }) })], ...(everything ? [] : [['mcsa.out.v1', 'ow'] as [string, string]])]);
  if (full) kept.set('mcsa.filler.v1', 'x'.repeat(5000));
  const size = () => [...kept].reduce((n, [k, v]) => n + k.length + v.length, 0), most = full ? size() : Infinity;
  const put = (k: string, v: string) => { const was = kept.get(k); kept.set(k, v); if (size() > most) { if (was === undefined) kept.delete(k); else kept.set(k, was); throw new Error('QuotaExceededError'); } };
  const after = (f: () => void) => { f(); seen.push(new Map(kept)); };
  vi.stubGlobal('localStorage', new Proxy({ getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => after(() => put(k, v)), removeItem: (k: string) => after(() => kept.delete(k)), clear: () => after(() => kept.clear()) }, { ownKeys: () => [...kept.keys()], getOwnPropertyDescriptor: (_t, k) => (kept.has(String(k)) ? { enumerable: true, configurable: true, value: kept.get(String(k)) } : undefined) }));
  vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {} }); vi.stubGlobal('document', { cookie: '' });
  const { beginClearing } = await import('../../src/lib/private-wipe.js'); expect(beginClearing(everything)).toBe(true); return { seen, kept };
}
for (const full of [false, true]) it(`an account deletion killed at any step is still known: asked for, or owed${full ? ', also when the phone is full' : ''}`, async () => {
  const { seen, kept } = await clearing(true, full); expect(seen.length).toBeGreaterThan(5);
  for (const at of seen) expect(at.has('mcsa.leaving.v1') || !!at.get('mcsa.out.v1')?.includes('w'), JSON.stringify([...at.keys()])).toBe(true);
  expect(kept.has('mcsa.leaving.v1')).toBe(false); expect(kept.has('mcsa.theme.v1')).toBe(false);
});
it('a log-out makes room first, and is owed all the way', async () => { for (const at of (await clearing(false)).seen) expect(at.get('mcsa.out.v1')).toContain('w'); });
