import { describe, it, expect } from 'vitest';
import { expertFilters } from '../../src/lib/mockup-runtime/expert-filters.js';

/** L829: the buttons on "Find an expert" go by what a profile really holds: the languages he ticked. No topic is guessed. */
const e = (handle: string, ...languages: string[]) => ({ handle, profession: 'Clinical psychologist', languages });
const all = [e('a', 'English'), e('b', 'isiZulu', 'English'), e('c', 'Sesotho')];
const labels = (x: { pills: { label: string }[] }) => x.pills.map((p) => p.label);

describe('the filters on "Find an expert"', () => {
  it('All, then only the languages somebody on the list speaks, once each; never a topic', () => {
    expect(labels(expertFilters(all, 'All'))).toEqual(['All', 'English', 'isiZulu', 'Sesotho']);
    expect(labels(expertFilters([e('d')], 'All'))).toEqual(['All']);
  });
  it('a language shows those who speak it, in the same order, and its button is the one pressed', () => {
    const x = expertFilters(all, 'English');
    expect(x.shown.map((s: { handle: string }) => s.handle)).toEqual(['a', 'b']);
    expect(x.pills.filter((p: { on: boolean }) => p.on).map((p: { label: string }) => p.label)).toEqual(['English']);
  });
  it('a filter with no button (the design\'s own, or a language nobody speaks now) hides nobody', () => {
    for (const picked of ['Money', 'isiXhosa', undefined]) {
      const x = expertFilters(all, picked);
      expect(x.shown).toHaveLength(3);
      expect(x.pills[0]).toEqual({ label: 'All', on: true });
    }
  });
  it('a profile without languages is still on the list under All', () => {
    expect(expertFilters([{ handle: 'x', profession: 'Counsellor' }], 'All').shown).toHaveLength(1);
  });
});
