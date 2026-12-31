import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { earlyFiles, noScript, withoutRoutes } from '../../tools/vite/no-script-routes.mjs';

/** L1201 (F341): pages that run no script are not on the list Home downloads; every other page keeps its place and its number. */
const APP = `export const nodes = [
	() => import('./nodes/0'),
	() => import('./nodes/1'),
	() => import('./nodes/2'),
	() => import('./nodes/3'),
	() => import('./nodes/4')
];

export const server_loads = [0];

export const dictionary = {
	"/": [2],
	"/admin/x": [~3,[],[1]],
	"/goals": [~4]
};
`;

describe('the list of addresses Home downloads', () => {
  it('leaves out a page with no script, and moves nobody else', async () => {
    const out = withoutRoutes(APP, (r) => r.startsWith('/admin'));
    expect(out).not.toContain('/admin/x'); expect(out).not.toContain("'./nodes/3'");
    const m = await import('data:text/javascript,' + encodeURIComponent(out));
    expect(m.dictionary).toEqual({ '/': [2], '/goals': [~4] });
    expect(m.nodes).toHaveLength(5); expect(3 in m.nodes).toBe(false); expect(String(m.nodes[4])).toContain('nodes/4');
  });
  it('stops the build when it cannot read the list, never cutting it wrongly', () => {
    expect(() => withoutRoutes('export const dictionary = {"/":[2]}', () => true)).toThrow('could not read');
    expect(() => withoutRoutes(APP.replaceAll('import(', 'load('), () => true)).toThrow('could not read');
  });
  it('asks the page itself: Home has a script, a plain staff page has none', () => {
    expect(noScript('src/routes', '/')).toBe(false); expect(noScript('src/routes', '/journal')).toBe(false); expect(noScript('src/routes', '/moderate/held')).toBe(true);
  });
  it('F390: beside an address Home names the style files only; a script that opens another keeps its whole list', () => {
    const deps = ['../nodes/9.a.js', '../chunks/b.js', '../assets/9.c.css'];
    expect(earlyFiles('../nodes/9.a.js', deps, { hostId: '_app/immutable/entry/app.C6oS_b_4.js' })).toEqual(['../assets/9.c.css']);
    expect(earlyFiles('../chunks/b.js', deps, { hostId: '_app/immutable/nodes/7.x.js' })).toEqual(deps);
  });
  it('is in the build', () => { expect(fs.readFileSync('vite.config.ts', 'utf8')).toMatch(/^\s*noScriptRoutes\(\),/m); });
});
