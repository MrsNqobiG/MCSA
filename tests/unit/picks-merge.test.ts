import { describe, it, expect } from 'vitest';
import { mergePicks, samePicks } from '../../src/lib/picks-merge';

/** F260 (X-11): every way two phones can change his picks. */
const P = (province: string | null, ...languages: string[]) => ({ province, languages });
describe('his picks from two phones (X-11)', () => {
  it('keeps what each phone added, and never brings back what either took off', () => {
    expect(mergePicks(P(null, 'a', 'b'), P(null, 'b', 'c'), P(null, 'a', 'd'))).toEqual({ clash: false, province: null, languages: ['d', 'c'] });
    expect(mergePicks(P('X', 'a'), P('X', 'a'), P(null))).toEqual({ clash: false, province: null, languages: [] });
  });
  it('a province changed on one phone stands; on both, only two different ones clash', () => {
    expect(mergePicks(P('X'), P('Y'), P('X'))).toMatchObject({ clash: false, province: 'Y' });
    expect(mergePicks(P('X'), P('X'), P('Y'))).toMatchObject({ clash: false, province: 'Y' });
    expect(mergePicks(P('X'), P('Y'), P('Y'))).toMatchObject({ clash: false, province: 'Y' });
    expect(mergePicks(P('X'), P('Y'), P(null))).toMatchObject({ clash: true });
  });
  it('one phone alone changes nothing about a plain save, in any order', () => {
    expect(samePicks(mergePicks(P('X', 'a'), P(null, 'b', 'c'), P('X', 'a')), P(null, 'c', 'b'))).toBe(true);
    expect(samePicks(P('X', 'a'), P('X', 'a', 'b'))).toBe(false);
  });
});
