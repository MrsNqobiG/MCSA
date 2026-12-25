import { describe, it, expect } from 'vitest';
import { copiesOf } from '../../src/lib/shares-client';

describe('F13: which copies go when he deletes a goal', () => {
  const c = { shares: [{ shareId: 'g', title: 'Walk', cosignedAt: null, declinedAt: null, tweak: null, by: 'Thabo' }], backers: [{ shareId: 'b', ref: 'r1' }] };
  it("a brother's and his grootman's both go", () => expect(copiesOf({ title: 'Walk', ref: 'r1' }, [], c)).toEqual(['b', 'g']));
  it("another goal with the same title keeps his grootman's copy", () => expect(copiesOf({ title: 'Walk', ref: 'r1' }, [{ title: 'Walk' }], c)).toEqual(['b']));
  it('a goal never shared takes nothing', () => expect(copiesOf({ title: 'Read' }, [], c)).toEqual([]));
});
