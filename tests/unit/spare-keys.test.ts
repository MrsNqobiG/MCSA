import { describe, expect, it } from 'vitest';
import { asText, spokenLines } from '../../src/lib/spare-keys.js';

/** N3 (F115): what "Copy all" puts on the clipboard and what "Read them aloud" says. Synthetic codes. */
const CODES = ['ABCD-EFGH-JKMN-PQRS', 'TUVW-XYZ2-3456-789A'];

describe('spare keys: copy all and read aloud', () => {
  it('copies every code, one a line, and nothing that says where they are from', () => {
    expect(asText(CODES)).toBe('ABCD-EFGH-JKMN-PQRS\nTUVW-XYZ2-3456-789A');
    expect(asText(CODES)).not.toMatch(/mcsa|conference|code|key/i);
  });

  it('reads each code one character at a time, says which code it is, and never says a dash', () => {
    const lines = spokenLines(CODES);
    expect(lines[0]).toBe('Code 1 of 2.');
    expect(lines.slice(1, 5)).toEqual(['A, B, C, D.', 'E, F, G, H.', 'J, K, M, N.', 'P, Q, R, S.']);
    expect(lines[5]).toBe('Code 2 of 2.');
    expect(lines.at(-1)).toBe('That was the last code.');
    expect(lines.join(' ')).not.toContain('-');
    // every character of every code is said, in order
    expect(lines.filter((l) => /^[A-Z0-9](, [A-Z0-9])*\.$/.test(l)).join('').replace(/[^A-Z0-9]/g, '')).toBe(CODES.join('').replaceAll('-', ''));
  });

  it('a code with no dashes is still read in fours; nothing to read says nothing', () => {
    expect(spokenLines(['ABCDEFGH'])).toEqual(['Code 1 of 1.', 'A, B, C, D.', 'E, F, G, H.', 'That was the last code.']);
    expect(spokenLines([])).toEqual([]);
    expect(asText([])).toBe('');
  });
});
