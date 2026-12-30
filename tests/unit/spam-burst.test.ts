import { describe, it, expect } from 'vitest';
import { groups, runs } from '../../src/lib/server/spam-burst';

/** F207 (MD-27): what counts as almost the same. Fixed counting, no AI. */
const of = (texts: string[]) => groups(texts.map((body, i) => ({ id: String(i), body }))).map((g) => g.map((p) => p.id).join(''));
describe('F207: near-copies', () => {
  const ad = (n: string) => `Brothers I made R${n} last week with this app, sign up here https://a.test/${n} before Friday closes`;
  it('sees through a changed number, link, case and marks', () => {
    expect(of([ad('100'), ad('2500').toUpperCase(), ad('9') + '!!!', ad('77').replace('Brothers', 'Majita'), ad('5').replace(',', '')])).toEqual(['01234']);
  });
  it('leaves men who write about the same thing in their own words alone', () => {
    expect(of(['My father never said he was proud of me and I am trying to do better with my son', 'I am trying to be a better father than mine was, my son is four now and he copies me', 'My son asked me why I am always working and I had nothing to tell him about it', 'My father passed on last year and I still pick up the phone to call him on Sundays', 'He was a hard man my father, I only understood him once I had children of my own'])).toEqual([]);
  });
  it('is measured against the first one, so a chain of small changes does not grow for ever', () => {
    const w = 'alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey xray yankee zulu'.split(' ');
    const chain = Array.from({ length: 24 }, (_, i) => w.map((x, k) => (k < i ? x + 'x' : x)).join(' '));
    const got = groups(chain.map((body, i) => ({ id: String(i), body }))); expect(got.length).toBeGreaterThan(0); for (const g of got) expect(Number(g.at(-1)!.id) - Number(g[0].id)).toBeLessThan(12);
  });
  it('handles two thousand different posts quickly', () => {
    const many = Array.from({ length: 2000 }, (_, i) => ({ id: String(i), body: Array.from({ length: 60 }, (_, k) => 'w' + String.fromCharCode(97 + ((i * 7 + k * 3) % 26), 97 + ((i + k) % 26), 97 + (Math.floor(i / 26) % 26))).join(' ') }));
    const t = performance.now(); groups(many); expect(performance.now() - t).toBeLessThan(5000); // loose on purpose: it catches a loop over every pair, not a slow machine
  });
  it('has nothing to compare in an empty or a wordless post', () => { expect(runs('')).toEqual(new Set()); expect(of(Array(6).fill('🔥'.repeat(50)))).toEqual([]); });
});
