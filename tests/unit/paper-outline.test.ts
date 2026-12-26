import { describe, expect, it } from 'vitest';
import { HEADINGS, MOST_PAPER, outline } from '../../src/lib/server/paper-outline';

const PAPER = `THE QUIET FATHER

Table of contents
1. Introduction ........ 3
2. How fathers listen ........ 7

Abstract
We asked forty fathers about listening. Fathers said listening is hard.

1. Introduction
A father who listens is a father who stays. The family talks more.

2. How fathers listen
Most fathers wait, then answer.
2.1 At the table
Food makes it easier. He said this in 2019.
Chapter 3: What helps
Children notice.

References
Nobody, N. (2020). A made-up book.`;
describe('F249: an outline from a paper, by fixed rules', () => {
  it('finds each heading once, without its number or page; leaves out sentences and the parts no man needs', () => { expect(outline(PAPER).headings).toEqual(['The quiet father', 'Introduction', 'How fathers listen', 'At the table', 'What helps']); });
  it('names the words used most and the theme they point to', () => { const o = outline(PAPER); expect(o.words[0]).toBe('fathers'); expect(o.words).not.toContain('about'); expect(o.topics).toEqual(['Fatherhood & relationships']); expect(o.sensitive).toBe(false); expect(outline('Debt grows. Debt hurts.').sensitive).toBe(true); });
  it('a year at the end stays', () => { expect(outline('1. Fathers in 2019').headings).toEqual(['Fathers in 2019']); });
  it('plain running text gives no headings, and nothing is made up', () => { expect(outline('he sat down and spoke, and then he left.\nit was late.')).toEqual({ headings: [], words: [], topics: [], sensitive: false }); });
  it('a whole thesis is quick and stops at its limits', () => { const big = ('1. Part one\n' + 'a a a, '.repeat(400) + '\n').repeat(80) + Array.from({ length: 60 }, (_, i) => `\nPart ${String.fromCharCode(97 + (i % 26))}${'x'.repeat(i % 9)}y\n`).join(''); const t = performance.now(); outline(big.padEnd(MOST_PAPER, 'x ')); outline('. '.repeat(MOST_PAPER / 2)); outline('1'.repeat(MOST_PAPER)); for (const l of ['.'.repeat(199) + 'a', ' .'.repeat(99) + 'a', 'A' + ' '.repeat(198) + 'b', '1.'.repeat(99)]) outline((l + '\n').repeat(1000)); expect(performance.now() - t).toBeLessThan(2000); expect(outline(Array.from({ length: 60 }, (_, i) => `1. Part ${'x'.repeat(i + 1)}`).join('\n')).headings).toHaveLength(HEADINGS); });
});
