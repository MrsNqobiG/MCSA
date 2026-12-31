import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/** L1403: Home needs the numbers and the few words beside them. The help pages' own words travelled along on every first visit. */
const from = (f: string) => [...fs.readFileSync(f, 'utf8').matchAll(/from '([^']+)'/g)].map((m) => m[1]);
describe('what Home loads for the numbers', () => {
  it('the parts every page shares never import the help pages\' own words', () => {
    for (const f of ['src/lib/help-lines.js', 'src/lib/components/PlainNumbersBlock.svelte']) expect(from(f).filter((i) => i.includes('help-pages')), f).toEqual([]);
    const shared = JSON.parse(fs.readFileSync('config/help-safety.v0.json', 'utf8'));
    expect(Object.keys(shared).sort()).toEqual(['checkNotes', 'hp01', 'status', 'version']);
    expect(Object.keys(shared.hp01).sort()).toEqual(['copiedLabel', 'copyFailedLabel', 'copyLabel']);
  });
  it('each help page has its own words', () => {
    for (const p of ['numbers', 'someone-else', 'write']) expect(from(path.join('src/routes/help', p, '+page.svelte')).some((i) => i.endsWith('help-pages.v0.json')), p).toBe(true);
  });
});
