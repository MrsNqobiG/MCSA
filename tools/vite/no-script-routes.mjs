/**
 * L1201 (F341): Home's first download carried the address of every page in the app, about 50 bytes each, so 125 new staff pages
 * alone broke its limit. A page with `csr = false` ships no script and never runs in the browser's router: a link to it is a full
 * page load. So the browser's list leaves those out. A link to an address the router does not know IS a full page load
 * (SvelteKit client.js: no route found -> native_navigation), so nothing else changes. Only what the browser gets is changed:
 * the file on disk stays whole, and the audits still measure every page. Guard: tests/unit/no-script-routes.test.ts.
 */
import fs from 'node:fs';
import path from 'node:path';

/** F390: beside each address, Home's list named every script that page would need, so the browser could ask for them early: 4 kB on a
 * first visit, for pages he may never open. It names the style files only (a page can't be drawn without them). The scripts still come: the
 * page's own file asks for them, all at once. That is one more trip to the server, once, for a page that is not on his phone yet.
 * @param {string} _file @param {string[]} deps @param {{ hostId: string }} at */
export const earlyFiles = (_file, deps, { hostId }) => (/[\\/]entry[\\/]app\.[^\\/]+\.js$/.test(hostId) ? deps.filter((d) => d.endsWith('.css')) : deps);

const APP = /[\\/]generated[\\/](?:.*[\\/])?client(?:-optimized)?[\\/]app\.js$/;

/** Does this page say, itself, that it runs no script? A layout that said it would be missed, and the page then stays listed: safe.
 * @param {string} routesDir @param {string} route */
export function noScript(routesDir, route) {
  return ['+page.server.ts', '+page.ts', '+page.js', '+page.server.js'].some((f) => {
    const p = path.join(routesDir, route, f);
    return fs.existsSync(p) && /^export const csr = false;/m.test(fs.readFileSync(p, 'utf8'));
  });
}

/** Throws when SvelteKit writes this file in another way, so the list can never be cut wrongly without a word.
 * @param {string} code @param {(route: string) => boolean} skip */
export function withoutRoutes(code, skip) {
  /** @type {Set<number>} */
  const drop = new Set(), keep = new Set();
  let out = code.replace(/^(\s*)("\/[^"]*"): \[(~?)(\d+)([^\n]*)\](,?)$/gm, (line, _s, id, _t, n) => {
    if (skip(JSON.parse(id))) { drop.add(Number(n)); return ''; }
    keep.add(Number(n)); return line;
  });
  if (!keep.size) throw new Error('no-script-routes: could not read the list of addresses');
  // the place of each page in this list is its number, so one that goes leaves its place empty
  let nodes = 0;
  out = out.replace(/\(\) => import\('\.\/nodes\/(\d+)'\)/g, (all, n) => { nodes++; return drop.has(Number(n)) && !keep.has(Number(n)) ? '' : all; });
  if (nodes < keep.size + drop.size) throw new Error('no-script-routes: could not read the list of pages');
  return out;
}

/** @returns {import('vite').Plugin} */
export function noScriptRoutes() {
  let routes = '';
  return {
    name: 'mcsa-no-script-routes', apply: 'build', enforce: 'pre',
    config: () => ({ build: { modulePreload: { resolveDependencies: earlyFiles } } }),
    configResolved(c) { routes = path.join(c.root, 'src', 'routes'); },
    transform(code, id) {
      if (!APP.test(id.split('?')[0]) || !code.includes('export const dictionary')) return;
      return { code: withoutRoutes(code, (r) => noScript(routes, r)), map: null };
    }
  };
}
