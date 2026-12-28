// PF-07: the line about what his sponsor offers. F136: never what is used, left, free or paid (no booking records who paid).
import { describe, it, expect } from 'vitest';
import { offerFrom, offerLine } from '../../src/lib/sponsor-sessions';

const m = (over: Partial<Parameters<typeof offerLine>[0]> = {}) => ({ sponsor: 'Synthetic Works', perYear: 6, ...over });
describe('what his sponsor offers', () => {
  it('says whose code is on and what they offer, and never that a session is free, left, used or paid', () => {
    expect(offerLine(m())).toBe('Your code from Synthetic Works is on. They offer 6 sessions a year for each man.');
    expect(offerLine(m({ perYear: 1 }))).toBe('Your code from Synthetic Works is on. They offer 1 session a year for each man.');
    expect(offerLine(m())).not.toMatch(/free|left|used|paid| of /i);
  });
  it('F377: once the contract is over it says so, and offers nothing', () => {
    const o = offerFrom({ mine: { ...m(), over: '2026-11-30' } }); expect(o).toEqual({ ...m(), over: '2026-11-30' }); expect(offerLine(o as Parameters<typeof offerLine>[0])).toMatch(/ended on 30 November 2026\.$/); expect(offerLine(o as Parameters<typeof offerLine>[0])).not.toContain('offer');
    for (const over of [null, '', 'soon', 5]) expect(offerFrom({ mine: { ...m(), over } })).toEqual(m());
  });
  it('reads the server\'s answer strictly: only a plain null is "none", and a broken answer is no answer', () => {
    expect(offerFrom({ ok: true, mine: null })).toBe('none');
    expect(offerFrom({ ok: true, mine: { ...m(), joinedAt: 'x' } })).toEqual(m());
    for (const bad of [null, undefined, 'x', {}, { ok: true }, { mine: undefined }, { mine: {} }, { mine: { ...m(), perYear: '6' } }, { mine: { ...m(), sponsor: '' } }, { mine: { ...m(), perYear: 1.5 } }]) expect(offerFrom(bad), JSON.stringify(bad)).toBe('error');
  });
});
