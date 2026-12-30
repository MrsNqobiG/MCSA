import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { withoutNotes } from '../../tools/vite/client-copy.mjs';

/** F345: the phone gets every word of the distress list as the clinician will read it, and none of the notes beside them. */
const full = JSON.parse(fs.readFileSync('config/lexicon.v2.json', 'utf8')), phone = withoutNotes('lexicon.v2.json', full);
describe('the word list on the phone', () => {
  it('has every word, language and category, and says it is unsigned', () => {
    expect(phone.status).toBe(full.status); expect(Object.keys(phone.categories)).toEqual(Object.keys(full.categories));
    for (const [c, langs] of Object.entries(full.categories) as [string, Record<string, unknown>][]) for (const l of ['en', 'xh', 'zu']) expect(phone.categories[c][l], `${c} ${l}`).toEqual(langs[l]);
  });
  it('keeps the rule the code reads: which words need a lawyer', () => { expect(phone.categories.gbv_own_behaviour.legalOpen).toBe(full.categories.gbv_own_behaviour.legalOpen); });
  it('has no note on where a list came from', () => { for (const c of Object.values(phone.categories) as object[]) expect(Object.keys(c).filter((k) => !['en', 'xh', 'zu', 'legalOpen'].includes(k))).toEqual([]); });
});
