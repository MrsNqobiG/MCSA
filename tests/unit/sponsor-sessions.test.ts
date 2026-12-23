// PF-07: the line about what his sponsor still covers.
import { describe, it, expect } from 'vitest';
import { coverFrom, coveredLine, sessionsLeft } from '../../src/lib/sponsor-sessions';

const m = (over: Partial<Parameters<typeof coveredLine>[0]> = {}) => ({ sponsor: 'Synthetic Works', perYear: 6, usedThisYear: 0, poolEmpty: false, ...over });
describe('free sessions left', () => {
  it('counts what is left, never below nothing', () => {
    expect(sessionsLeft(m())).toBe(6);
    expect(sessionsLeft(m({ usedThisYear: 4 }))).toBe(2);
    expect(sessionsLeft(m({ usedThisYear: 9 }))).toBe(0);
  });
  it('says how many are left and who pays', () => {
    expect(coveredLine(m({ usedThisYear: 4 }))).toEqual({ kind: 'left', text: '2 of 6 free sessions left this year, paid by Synthetic Works.' });
    expect(coveredLine(m({ perYear: 1 })).text).toBe('1 of 1 free session left this year, paid by Synthetic Works.');
  });
  it('his own year used up comes before the sponsor being out: that is the reason that is true for him', () => {
    expect(coveredLine(m({ usedThisYear: 6, poolEmpty: true })).kind).toBe('used_up');
    expect(coveredLine(m({ usedThisYear: 6 })).text).toBe('You have used the sessions Synthetic Works covers this year. Your count starts again in January.');
    // a sponsor who lowered the number below what he has used: no number is claimed, and nothing is promised for the sponsor
    expect(coveredLine(m({ perYear: 3, usedThisYear: 5, poolEmpty: true })).text).not.toMatch(/\d|open again|all/);
  });
  it('a sponsor with none left for now never shows him a number he cannot use', () => {
    const r = coveredLine(m({ usedThisYear: 1, poolEmpty: true }));
    expect(r.kind).toBe('pool_empty');
    expect(r.text).not.toMatch(/\d/);
  });
  it('reads the server\'s answer strictly: only a plain null is "none", and a broken answer is no answer', () => {
    expect(coverFrom({ ok: true, mine: null })).toBe('none');
    expect(coverFrom({ ok: true, mine: { ...m(), joinedAt: 'x' } })).toEqual(m());
    for (const bad of [null, undefined, 'x', {}, { ok: true }, { mine: undefined }, { mine: {} }, { mine: { ...m(), perYear: '6' } }, { mine: { ...m(), sponsor: '' } }, { mine: { ...m(), poolEmpty: 0 } }, { mine: { ...m(), usedThisYear: 1.5 } }]) expect(coverFrom(bad), JSON.stringify(bad)).toBe('error');
  });
});
