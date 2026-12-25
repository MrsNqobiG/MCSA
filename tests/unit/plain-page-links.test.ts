import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { hrefFor } from '../../src/lib/server/notifications';

/**
 * A plain page (csr = false) is drawn by the server only. Opened by the app's own router it is blank, numbers and all (found
 * 25 Dec on a notice that led to /care/question). So every link to one, from a page with scripts, asks for a full load.
 */
const plain = fs.globSync('src/routes/**/+page{.server,}.ts').filter((f) => /export const csr = false/.test(fs.readFileSync(f, 'utf8')))
  .map((f) => path.dirname(f).split(path.sep).slice(2).join('/'));
const isPlain = (href: string) => plain.some((p) => new RegExp(`^/${p.replace(/\[[^/]+\]/g, '[^/]+')}([?#].*)?$`).test(href));

describe('links to a plain page', () => {
  it('finds the plain pages', () => {
    expect(plain).toEqual(expect.arrayContaining(['care', 'care/question', 'expert/worries', 'expert/worries/[id]', 'expert/care/[id]']));
    expect(isPlain('/care/question') && isPlain('/expert/care/X') && isPlain('/care?t=X') && !isPlain('/cares')).toBe(true);
  });
  it('each one written in a page asks for a full load', () => {
    const missing: string[] = [];
    for (const f of fs.globSync('src/**/*.svelte')) {
      if (f.endsWith('Body.svelte')) continue; // a plain page itself: no router there
      for (const [tag, href] of fs.readFileSync(f, 'utf8').matchAll(/<a\b[^>]*?href=["{]([^"]*?)["}][^>]*>/g)) {
        if (isPlain(href.replace(/\{[^}]*\}/g, 'X')) && !tag.includes('data-sveltekit-reload')) missing.push(`${f}: ${tag}`);
      }
    }
    expect(missing).toEqual([]);
  });
  it('a notice that leads to one does too', () => {
    const src = fs.readFileSync('src/lib/server/notifications.ts', 'utf8');
    const whys = [...src.slice(src.indexOf('export function hrefFor')).matchAll(/case '(\w+)':/g)].map((m) => m[1]);
    const toPlain = whys.map((w) => hrefFor(w as never, 'X')).filter((h): h is string => !!h && isPlain(h));
    expect(toPlain).toEqual(expect.arrayContaining(['/care/question', '/care', '/net', '/net/call/X']));
    const rule = fs.readFileSync('src/lib/screens/NotifsScreen.svelte', 'utf8').match(/data-sveltekit-reload=\{\/(.+?)\/\.test\(n\.href\)/);
    expect(rule, 'the notice list has its rule').toBeTruthy();
    expect(toPlain.filter((h) => !new RegExp(rule![1]).test(h)), 'would open blank').toEqual([]);
  });
});
