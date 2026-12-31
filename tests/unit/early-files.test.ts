import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { earlyFiles } from '../../tools/vite/early-files.mjs';

describe('the list of addresses Home downloads (F390)', () => {
  it('beside an address Home names the style files only; a script that opens another keeps its whole list', () => {
    const deps = ['../nodes/9.a.js', '../chunks/b.js', '../assets/9.c.css'];
    expect(earlyFiles('../nodes/9.a.js', deps, { hostId: '_app/immutable/entry/app.C6oS_b_4.js' })).toEqual(['../assets/9.c.css']);
    expect(earlyFiles('../chunks/b.js', deps, { hostId: '_app/immutable/nodes/7.x.js' })).toEqual(deps);
  });
  it('is in the build', () => { expect(fs.readFileSync('vite.config.ts', 'utf8')).toMatch(/^\s*earlyFilesPlugin\(\),/m); });
});
