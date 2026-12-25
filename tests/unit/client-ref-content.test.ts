import { describe, it, expect } from 'vitest';
import { refForContent } from '../../src/lib/client-ref.js';

/** F2 review: an edit made after a lost answer was answered "posted" with the old words, because it carried the old reference. */
describe('one reference per exact content', () => {
  it('the same content keeps its reference; any change gets a new one', () => {
    const ref = refForContent();
    const first = ref('words', 'Fatherhood', false);
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(ref('words', 'Fatherhood', false)).toBe(first);
    for (const other of [['new words', 'Fatherhood', false], ['words', 'Health', false], ['words', 'Fatherhood', true]]) expect(ref(...other)).not.toBe(first);
  });
});
