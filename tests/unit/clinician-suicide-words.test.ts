import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import lex from '../../config/lexicon.v2.json';
import { presortWith } from '../../src/lib/lexicon.js';

/** F202: the page a clinician signs once said its words were not live, while they were. So the page is checked against the list the app uses. */
const page = fs.readFileSync('docs/quality/signoff/clinician-suicide-words.md', 'utf8');
const part = (from: string, to: string) => page.slice(page.indexOf(from), page.indexOf(to));
const rows = (text: string) => [...text.matchAll(/^\| (.+?) \|/gm)].map((m) => m[1]).filter((x) => !['Phrase', 'What he wrote'].includes(x));
const caught = (text: string) => presortWith(lex, text).categories.includes('distress');
const live = rows(part('## Part 1.', '## Part 2.')), proposed = rows(part('## Part 2.', '## Mistakes it makes'));

describe('the one list a clinician signs', () => {
  it('part 1 is the live list, every phrase once', () => {
    expect([...live].sort()).toEqual([...lex.categories.distress.en].sort());
    expect(page).toContain(`Live today, not signed (${live.length} phrases)`);
  });
  it('part 2 holds only phrases the app does not catch today', () => {
    expect(proposed.length).toBeGreaterThan(5); expect(page).toContain(`should any go in? (${proposed.length} phrases)`);
    expect(proposed.filter(caught)).toEqual([]);
  });
  it('each mistake in the table is what happens today, or would if the phrase went in', () => {
    const table = [...part('## Mistakes it makes', '## Not on this page').matchAll(/^\| (.+?) \| (.+?) \| (matches|only if added) \|$/gm)];
    expect(table.length).toBeGreaterThan(5);
    for (const [, said, phrase, today] of table) {
      expect(said.toLowerCase(), said).toContain(phrase); expect([said, caught(said)]).toEqual([said, today === 'matches']); expect(today === 'matches' ? live : proposed).toContain(phrase);
    }
  });
  it('the page says unsigned for as long as the list does', () => { expect(lex.status).toBe('CLINICIAN-UNSIGNED'); expect(page).toContain('**Status: NOT SIGNED.**'); });
});
