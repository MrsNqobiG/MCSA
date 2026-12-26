import { describe, it, expect } from 'vitest';
import { presortWith, termsIn } from '../../src/lib/lexicon.js';

/** L804: how a post is matched to a word list, with a made-up list: the clinicians' own words are not repeated or judged here. */
const LIST = { categories: {
  first: { en: ["can't sing", 'Blue Kite'] },
  second: { en: ['blue kite'], legalOpen: true },
  waiting: { en: '⟦NEEDS-SOURCE⟧' as unknown as string[], legalOpen: true }, // a language nobody has filled in yet
  empty: { en: [], legalOpen: true }
} };

describe('the pre-sort', () => {
  it("finds the words however the phone types them: a curly apostrophe, a slanted one, capitals", () => {
    for (const said of ["I can't sing", 'I can’t sing', 'I can`t sing', "I CAN'T SING"]) expect(presortWith(LIST, said), said).toEqual({ categories: ['first'], legalOpen: false });
    for (const other of ['I cant sing', "I can't  sing", 'I can"t sing']) expect(presortWith(LIST, other).categories, other).toEqual([]);
  });

  it('names every list a post matches, and marks the open legal question only when that list is one of them', () => {
    expect(presortWith(LIST, 'a blue kite')).toEqual({ categories: ['first', 'second'], legalOpen: true });
    expect(termsIn(LIST, 'a blue kite, I can’t sing')).toEqual(["can't sing", 'Blue Kite', 'blue kite']);
  });

  it('nothing written, or a list nobody has filled in, matches nothing and never fails', () => {
    for (const nothing of ['', null, undefined, 'plain words', 'needs-source']) {
      expect(presortWith(LIST, nothing as string)).toEqual({ categories: [], legalOpen: false });
      expect(termsIn(LIST, nothing as string)).toEqual([]);
    }
    const nullish = { categories: { odd: { en: ['stryker', 'null', 'undefined'] } } };
    for (const nothing of [null, undefined]) expect(presortWith(nullish, nothing as unknown as string).categories).toEqual([]);
  });
});
