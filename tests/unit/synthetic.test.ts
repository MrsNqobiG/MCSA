// K1: the synthetic-data helper is repeatable and never makes real-looking people, numbers or filler text.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { makeSynth } from '../../tools/synthetic.mjs';

describe('synthetic data (tools/synthetic.mjs)', () => {
  it('same seed, same data', () => {
    const a = makeSynth(7), b = makeSynth(7);
    const run = (s: ReturnType<typeof makeSynth>) => [s.int(1, 999), s.pick(['a', 'b', 'c']), s.recent().toISOString(), s.id(), s.chance(0.5)];
    expect(run(a)).toEqual(run(b));
  });
  it('handles are always marked demo', () => expect(makeSynth(1).handle(4)).toBe('Member004_demo'));
  it('never uses faker modules that make people, numbers, places, emails or filler text', () => {
    const src = fs.readFileSync('tools/synthetic.mjs', 'utf8');
    expect(src).not.toMatch(/\.(person|phone|location|internet|lorem|company|finance|word|commerce|music|animal)\b/);
  });
});
