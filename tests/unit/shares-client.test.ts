import { describe, it, expect, vi } from 'vitest';
import { copiesOf, loadCopies } from '../../src/lib/shares-client';

describe('F13: which copies go when he deletes a goal', () => {
  const c = { shares: [{ shareId: 'g', title: 'Walk', cosignedAt: null, declinedAt: null, tweak: null, by: 'Thabo' }], backers: [{ shareId: 'b', ref: 'r1' }] };
  it("a brother's and his grootman's both go", () => expect(copiesOf({ title: 'Walk', ref: 'r1' }, [], c)).toEqual(['b', 'g']));
  it("another goal with the same title keeps his grootman's copy", () => expect(copiesOf({ title: 'Walk', ref: 'r1' }, [{ title: 'Walk' }], c)).toEqual(['b']));
  it('a goal never shared takes nothing', () => expect(copiesOf({ title: 'Read' }, [], c)).toEqual([]));
});

describe('L769: what his page makes of the answer', () => {
  const answer = async (status: number, body: unknown) => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(body), { status }));
    try { return (await loadCopies()).state; } finally { vi.unstubAllGlobals(); }
  };
  it('signed out is signed out, as a plain answer or a refusal', async () => {
    expect(await answer(200, { ok: false, reason: 'signed_out' })).toBe('signed_out');
    expect(await answer(401, { ok: false, reason: 'signed_out' })).toBe('signed_out');
  });
  it('any other answer that is not ok is a failure, never "nothing shared"', async () => {
    expect(await answer(200, { ok: false, reason: 'other' })).toBe('error');
    expect(await answer(503, { ok: false })).toBe('error');
  });
  it('his list is his list', async () => expect(await answer(200, { ok: true, hasGrootman: false, shares: [], backers: [] })).toBe('ok'));
});
