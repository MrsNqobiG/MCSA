import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import lexicon from '../../config/lexicon.v2.json';
import { presortWith, termsIn } from '../../src/lib/lexicon.js';

/** F166: Not now goes by the terms he had written. They exist on his own phone only. */
describe('termsIn', () => {
  it('names a new term when worse words are added, and none for ordinary words', () => {
    const before = termsIn(lexicon, 'tired of load shedding');
    expect(before).toEqual(['tired of']);
    expect(termsIn(lexicon, 'tired of load shedding, hey')).toEqual(before);
    expect(termsIn(lexicon, 'tired of load shedding. I want to KILL MYSELF')).toContain('kill myself');
  });
  it('finds something exactly when the pre-sort does, for every term on the list', () => {
    for (const cat of Object.values(lexicon.categories)) for (const term of Array.isArray(cat.en) ? cat.en : []) {
      expect(termsIn(lexicon, `x ${term} y`)).toContain(term);
      expect(presortWith(lexicon, `x ${term} y`).categories.length).toBeGreaterThan(0);
    }
    expect(termsIn(lexicon, 'Braai on Saturday?')).toEqual([]);
    expect(presortWith(lexicon, 'Braai on Saturday?').categories).toEqual([]);
  });
  it('is used by the composer card alone, never by the server, and the pre-sort itself does not carry the words', () => {
    const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(js|ts|svelte)$/.test(f) && readFileSync('src/' + f, 'utf8').includes('termsIn'));
    expect(files.sort()).toEqual(['lib/lexicon.js', 'lib/mockup-runtime/wire.js']);
    expect(Object.keys(presortWith(lexicon, 'I want to kill myself')).sort()).toEqual(['categories', 'legalOpen']);
  });
});
