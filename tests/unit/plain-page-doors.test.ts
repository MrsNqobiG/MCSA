import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/** F505: the app's own router does not know a page whose code is not loaded (csr = false). Where such a page lies beside one like /lessons/[id], a press on its link
 *  opened that one instead, with "could not be loaded". So every link to it must open it the browser's own way. */
const ROOT = 'src/routes', has = (dir: string, re: RegExp) => ['+page.server.ts', '+page.ts'].some((f) => fs.existsSync(path.join(dir, f)) && re.test(fs.readFileSync(path.join(dir, f), 'utf8')));
const plain = (dir: string) => has(dir, /export const csr = false/), dirs = fs.globSync(ROOT + '/**/+page.svelte').map((f) => path.dirname(f));
const shadowed = () => dirs.filter((d) => plain(d) && dirs.some((o) => !plain(o) && path.dirname(o) === path.dirname(d) && /^\[[^\]=]+\]$/.test(path.basename(o)))).map((d) => '/' + path.relative(ROOT, d));
describe('links to a plain page beside a page with an id', () => {
  it('there is one, so the look works', () => expect(shadowed()).toContain('/expert/lessons/from-paper'));
  it('each opens the browser\'s own way', () => {
    const bad: string[] = [], those = shadowed();
    for (const f of fs.globSync('src/**/*.svelte')) for (const [tag, href] of fs.readFileSync(f, 'utf8').matchAll(/<a\b[^>]*?href="([^"?#{]+)[^>]*>/g)) if (those.includes(href) && !tag.includes('data-sveltekit-reload') && !plain(path.dirname(f))) bad.push(`${f}: ${href}`);
    expect(bad).toEqual([]);
  });
});
