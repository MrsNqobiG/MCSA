import { describe, it, expect, vi } from 'vitest';
import { newClientRef, refForContent } from '../../src/lib/client-ref.js';

/** F2 review: an edit made after a lost answer was answered "posted" with the old words, because it carried the old reference. */
it('an older phone without randomUUID still gives a request its own reference; with nothing to make one from, it goes without', () => {
  const real = globalThis.crypto;
  try {
    vi.stubGlobal('crypto', { getRandomValues: (b: Uint8Array<ArrayBuffer>) => real.getRandomValues(b) }); const made = Array.from({ length: 50 }, () => newClientRef());
    for (const ref of made) expect(ref).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); expect(new Set(made).size).toBe(50);
    vi.stubGlobal('crypto', undefined); expect(newClientRef()).toBeUndefined();
  } finally { vi.unstubAllGlobals(); }
});
describe('one reference per exact content', () => {
  it('the same content keeps its reference; any change gets a new one', () => {
    const ref = refForContent();
    const first = ref('words', 'Fatherhood', false);
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(ref('words', 'Fatherhood', false)).toBe(first);
    for (const other of [['new words', 'Fatherhood', false], ['words', 'Health', false], ['words', 'Fatherhood', true]]) expect(ref(...other)).not.toBe(first);
  });
});
