import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { photoFirst, codeGivesWay } from '../../src/lib/server/photo-first.js';

/** L1019: on Home the app's code files give way to the photo; nowhere else, and never on a help screen. */
describe('Home\'s photo is not kept waiting by the app\'s code', () => {
  const at = (a: string) => photoFirst(new URL(a, 'https://mcsa.test'));
  it('is for Home only, never a help screen or another page', () => {
    for (const a of ['/', '/?screen=home', '/?x=1']) expect(at(a), a).toBe(true);
    for (const a of ['/help', '/?screen=crisis', '/?x=1&screen=tier', '/?screen=homely', '/?screen=', '/signin', '/journal']) expect(at(a), a).toBe(false);
  });
  it('every code file gives way, and nothing else in the page changes', () => {
    const css = '<link href="./_app/a.css" rel="stylesheet">', js = '<link href="./_app/b.js" rel="modulepreload">';
    expect(codeGivesWay(css + js + js)).toBe(css + (js.slice(0, -1) + ' fetchpriority="low">').repeat(2));
    const his = '<p>&lt;link href="x" rel="modulepreload"></p>';
    expect(codeGivesWay(his)).toBe(his);
  });
  it('the page is made with it', () => {
    expect(fs.readFileSync('src/hooks.server.ts', 'utf8')).toContain('photoFirst(event.url) ? { transformPageChunk: ({ html }) => codeGivesWay(html) } : undefined');
  });
});
