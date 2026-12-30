// first-load — what a phone downloads on a first visit to a route (operator, 20 Dec 2026: "Measure first load").
// Read from the SvelteKit build: .vite/manifest.json (each chunk's static imports) and the generated route dictionary.
// First load = the client entry + the app + the root layout + the route's layouts + its page, with every chunk they
// import statically; dynamic imports stay lazy. One module, used by scripts/audit/bundle-budget.mjs and .size-limit.cjs,
// so the two budgets can never measure different things.
const fs = require('node:fs');
const path = require('node:path');

/** G19 (kit 3): the build's route dictionary. Kit 2 wrote .svelte-kit/generated/client-optimized/app.js; kit 3 writes
 *  it under generated/build/. Only the kit 3 path is read, so a stale kit 2 file can never be measured instead. */
const appJsPath = (root) => path.join(root, '.svelte-kit', 'generated', 'build', 'client-optimized', 'app.js');

function loadGraph(clientDir, appJs) {
  const manifestPath = path.join(clientDir, '.vite', 'manifest.json');
  if (!fs.existsSync(manifestPath) || !fs.existsSync(appJs)) return null;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const nodeKey = (n) => Object.keys(manifest).find((k) => new RegExp(`(^|/)nodes/${n}\\.js$`).test(k));
  const entryKeys = Object.keys(manifest).filter((k) => manifest[k].isEntry && !/(^|\/)nodes\/\d+\.js$/.test(k));
  const src = fs.readFileSync(appJs, 'utf8');
  const dictSrc = src.match(/export const dictionary = (\{[\s\S]*?\n\t?\});/)?.[1];
  if (!dictSrc) throw new Error('first-load: could not read the route dictionary in ' + appJs);
  const dictionary = Function(`"use strict"; return (${dictSrc});`)();
  const unmark = (n) => (n < 0 ? ~n : n); // `~n` marks a node with a server load
  const routes = Object.entries(dictionary).map(([route, v]) => {
    const layouts = (Array.isArray(v[1]) ? v[1] : [0]).filter((n) => n !== undefined && n !== null).map(unmark);
    return { route, page: unmark(v[0]), layouts: [...new Set([0, ...layouts])] };
  });
  /** Every manifest key reachable from `keys` through STATIC imports only. */
  function closure(keys) {
    const seen = new Set();
    const stack = [...keys];
    while (stack.length) {
      const k = stack.pop();
      if (!k || seen.has(k) || !manifest[k]) continue;
      seen.add(k);
      for (const i of manifest[k].imports ?? []) stack.push(i);
    }
    return seen;
  }
  const shell = closure([...entryKeys, nodeKey(0), nodeKey(1)]);
  const routeLoad = (r) => closure([...shell, ...r.layouts.map(nodeKey), nodeKey(r.page)]);
  /** Build-relative files of a set of manifest keys: { js, css }. */
  function files(keys) {
    const js = new Set();
    const css = new Set();
    for (const k of keys) {
      if (manifest[k].file.endsWith('.js')) js.add(manifest[k].file);
      for (const c of manifest[k].css ?? []) css.add(c);
    }
    return { js: [...js], css: [...css] };
  }
  return { manifest, nodeKey, entryKeys, routes, closure, shell, routeLoad, files };
}

/** Absolute paths of the JS and CSS a first visit to `route` downloads (for size-limit). Empty lists if no build. */
function firstLoadFiles(root, route = '/') {
  const clientDir = path.join(root, '.svelte-kit', 'output', 'client');
  const g = loadGraph(clientDir, appJsPath(root));
  if (!g) throw new Error('first-load: no client build found — run npm run build first');
  const r = g.routes.find((x) => x.route === route);
  if (!r) throw new Error(`first-load: no route ${route} in the build`);
  const f = g.files(g.routeLoad(r));
  return { js: f.js.map((p) => path.join(clientDir, p)), css: f.css.map((p) => path.join(clientDir, p)) };
}

/** Operator, 23 Dec 2026 ("Save only those pages"): the JS and CSS the service worker saves at install, build-relative.
 *  The shell and every route in config/saved-pages.v0.json, with what they load later too (a panel that opens on a tap
 *  must open with no signal), but never another route's page, and never a staff screen Home can open (`staffScreens`, L1117). Used by the worker's build and by .size-limit.cjs, so the
 *  limit measures exactly what the phone keeps. */
function savedFiles(root, routes, never) {
  const list = path.join(root, 'config', 'saved-pages.v0.json'), cfg = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : {};
  routes ??= cfg.routes; never ??= cfg.staffScreens ?? [];
  const g = loadGraph(path.join(root, '.svelte-kit', 'output', 'client'), appJsPath(root));
  if (!g) throw new Error('saved-pages: no client build found');
  for (const f of never) if (!g.manifest[f]) throw new Error(`saved-pages: ${f} is on the staffScreens list but not in the build`);
  const seen = new Set();
  const stack = [];
  for (const route of routes) {
    const r = g.routes.find((x) => x.route === route);
    if (!r) throw new Error(`saved-pages: no route ${route} in the build`);
    stack.push(...g.routeLoad(r));
  }
  while (stack.length) {
    const k = stack.pop();
    if (seen.has(k) || !g.manifest[k]) continue;
    seen.add(k);
    stack.push(...(g.manifest[k].imports ?? []), ...(g.manifest[k].dynamicImports ?? []).filter((d) => !/(^|\/)nodes\/\d+\.js$/.test(d) && !never.includes(d)));
  }
  return g.files(seen);
}

module.exports = { loadGraph, firstLoadFiles, savedFiles, appJsPath };
