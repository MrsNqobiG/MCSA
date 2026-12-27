import { describe, expect, it } from 'vitest';
import { globSync, readFileSync } from 'node:fs';
import { PRIVATE_PAGE } from '../../src/lib/private-pages.js';

// F319: every page that reads a private store is one that hides once nobody is signed in, or says here why not
const FINE: Record<string, string> = {
  '/tools/[id]': 'only writes that a tool was used; shows nothing kept'
};
const STORE = /\$lib\/(journal|goals|courses|growth|week|private)-store/;
const pages = globSync('src/routes/**/+page.svelte').map((f) => ({ path: f.replace(/^src\/routes|\/\+page\.svelte$/g, ''), text: readFileSync(f, 'utf8') }));

describe('the pages that hide', () => {
  it('are all the pages that read a private store', () => {
    const read = pages.filter((p) => STORE.test(p.text)).map((p) => p.path);
    expect(read.length).toBeGreaterThan(15);
    expect(read.filter((p) => !PRIVATE_PAGE.test(p) && !FINE[p])).toEqual([]);
  });
  it('are never a help page, the sign-in or the first page', () => {
    for (const p of ['/', '/help', '/help/write', '/care', '/signin', '/recover', '/tools', '/better-man/tools', '/journalism', '/better-man/welcome']) expect(PRIVATE_PAGE.test(p), p).toBe(false);
    for (const p of ['/better-man', '/better-man/', '/journal', '/better-man/plans/7/journal', '/better-man/tools/box/after']) expect(PRIVATE_PAGE.test(p), p).toBe(true);
  });
});
