import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { presetSrc, PRESET_KEY } from '../../src/lib/avatar-describe.js';
import { matchAvatars, PRESETS } from '../../src/lib/avatar-match.js';

/** L150 — "Describe your avatar", pre-made images for now (operator, 8 Nov). */
describe('matching a description to the pre-made pictures', () => {
  it('finds the obvious one', () => {
    expect(matchAvatars('I have dreads and a beard').picks[0].n).toBe(5);
    expect(matchAvatars('older man, grey hair, glasses').picks[0].n).toBe(9);
    expect(matchAvatars('BEANIE and headphones!').picks[0].n).toBe(4);
  });
  it('offers three pictures', () => { expect(matchAvatars('braids').picks).toHaveLength(3); });
  it('never leaves him with nothing, and says when nothing matched', () => {
    for (const t of ['', '   ', 'qwerty', undefined as unknown as string]) {
      const r = matchAvatars(t);
      expect(r.matched).toBe(false);
      expect(r.picks).toHaveLength(3);
    }
    expect(matchAvatars('braids').matched).toBe(true);
  });
  it('matches whole words only', () => { expect(matchAvatars('cold capable').matched).toBe(false); });
});

describe('what is saved', () => {
  it('is only a small number the existing route accepts, so no words can be stored', () => {
    const route = /^[0-6]$/;
    expect(PRESET_KEY).toMatch(route);
    for (const p of PRESETS) { expect(Number.isInteger(p.n)).toBe(true); expect(p.n).toBeGreaterThanOrEqual(0); expect(p.n).toBeLessThanOrEqual(40); }
  });
  it('every picture is found by its number alone, as the set lists it', () => { expect(PRESETS.map((x) => presetSrc({ [PRESET_KEY]: x.n }))).toEqual(PRESETS.map((x) => x.src)); });
  it('restores the right picture, and nothing for anything else', () => {
    expect(presetSrc({ [PRESET_KEY]: 5 })).toBe('/avatars/a5.png');
    for (const bad of [{}, null, { [PRESET_KEY]: 99 }, { [PRESET_KEY]: '5' }, { 0: 5 }]) expect(presetSrc(bad)).toBeNull();
  });
});

describe('the set', () => {
  it('every picture exists and has words for a screen reader', () => {
    expect(new Set(PRESETS.map((p) => p.n)).size).toBe(PRESETS.length);
    for (const p of PRESETS) { expect(fs.existsSync('static' + p.src), p.src).toBe(true); expect(p.alt.length).toBeGreaterThan(5); expect(p.tags.length).toBeGreaterThan(2); }
  });
});
