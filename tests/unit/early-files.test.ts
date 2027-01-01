import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { earlyFiles, OPENED_EARLY } from '../../tools/vite/early-files.mjs';

describe('the list of addresses Home downloads (F390)', () => {
  const deps = ['../nodes/9.a.js', '../chunks/b.js', '../assets/9.c.css'], home = { hostId: '_app/immutable/entry/app.C6oS_b_4.js' };
  it('beside an address Home names the style files only; a script that opens another keeps its whole list', () => {
    expect(earlyFiles('../nodes/9.a.js', deps, home, () => '/events')).toEqual(['../assets/9.c.css']);
    expect(earlyFiles('../nodes/9.a.js', deps, home, () => null)).toEqual(['../assets/9.c.css']);
    expect(earlyFiles('../chunks/b.js', deps, { hostId: '_app/immutable/nodes/7.x.js' })).toEqual(deps);
  });
  it('the pages men open early keep their scripts on it, /directory first, and each of them is a page', () => {
    expect(OPENED_EARLY).toEqual(['/directory', '/better-man', '/crews', '/wins']);
    for (const p of OPENED_EARLY) { expect(earlyFiles('../nodes/9.a.js', deps, home, () => p), p).toEqual(deps); expect(fs.existsSync(`src/routes${p}/+page.svelte`), p).toBe(true); }
  });
  it('is in the build', () => { expect(fs.readFileSync('vite.config.ts', 'utf8')).toMatch(/^\s*earlyFilesPlugin\(\),/m); });
});
