// L132: the in-app A8 rows follow the card — label corrections, the approved extra row, and never a withdrawn row.
import { describe, it, expect } from 'vitest';
import { mergeCrisisLines, dropWithdrawnNumbers } from '../../src/lib/crisis-merge.js';

const design = [{ href: 'tel:a', name: 'A', what: 'a' }, { href: 'tel:b', name: 'B (old label)', what: 'b' }, { href: 'tel:c', name: 'C', what: 'c' }];
const extra = [{ href: 'tel:x', name: 'X', what: 'Extra.', age: 1, insertAt: 1 }];
const base = { labelOverrides: { 'tel:b': { name: 'B' } }, extraCrisisLines: extra, withdrawnLines: [] as string[] };

describe('in-app crisis rows (L132)', () => {
  it('applies label corrections and inserts the approved extra row', () => {
    const r = mergeCrisisLines(design, base);
    expect(r.map((l) => l.href)).toEqual(['tel:a', 'tel:x', 'tel:b', 'tel:c']);
    expect(r[2].name).toBe('B');
    expect(r[1].what).toMatch(/Not yet checked by phone/);
  });
  it('drops exactly the withdrawn rows, the extra row included', () => {
    expect(mergeCrisisLines(design, { ...base, withdrawnLines: ['tel:b'] }).map((l) => l.href)).toEqual(['tel:a', 'tel:x', 'tel:c']);
    expect(mergeCrisisLines(design, { ...base, withdrawnLines: ['tel:x'] }).map((l) => l.href)).toEqual(['tel:a', 'tel:b', 'tel:c']);
  });
  it('a saved "Number" item for a withdrawn number is dropped; others stay', () => {
    const saved = [{ kind: 'Number', text: '11 22 · talk' }, { kind: 'Number', text: '33 44 · talk' }, { kind: 'Post', text: '11 22' }];
    expect(dropWithdrawnNumbers(saved, ['tel:1122'])).toEqual([saved[1], saved[2]]);
    expect(dropWithdrawnNumbers(saved, [])).toBe(saved);
  });
  it('never shows an empty screen', () => {
    expect(mergeCrisisLines(design, { ...base, withdrawnLines: ['tel:a', 'tel:b', 'tel:c', 'tel:x'] }).length).toBe(4);
  });
});
