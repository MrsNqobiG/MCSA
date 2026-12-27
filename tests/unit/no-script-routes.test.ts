import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { noScript, withoutRoutes } from '../../tools/vite/no-script-routes.mjs';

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
    expect(noScript('src/routes', '/')).toBe(false); expect(noScript('src/routes', '/journal')).toBe(false); expect(noScript('src/routes', '/expert/hours')).toBe(true);
  });
  it('is in the build', () => { expect(fs.readFileSync('vite.config.ts', 'utf8')).toMatch(/^\s*noScriptRoutes\(\),/m); });
});
