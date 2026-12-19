#!/usr/bin/env node
/**
 * bundle-budget — Gate 0.1 C2, measured as the operator decided on 20 Dec 2026 ("Measure first load"):
 *  - FIRST LOAD ≤ 300 KB gz: what a phone downloads on a first visit to a route = the client entry + the app
 *    + the root layout + that route's layouts + its page, each with every chunk it imports statically.
 *    Checked for EVERY route (a man can arrive on any shared link), reported for "/" as the headline.
 *  - LAZY ROUTES STAY LAZY: the shell (entry + app + root layout + root error) may not statically pull in any
 *    page or nested layout, and no route's first load may pull in another route's page. Either one fails.
 *  - The total of all chunks is printed for information only (it grows with every lazily loaded screen).
 *  - Crisis card ≤ 50 KB raw with zero <script>, ABSOLUTE, for both the generated card and static/help-card.html.
 * Runs against the build output; loudly SKIPs (exit 2) when there is no build.
 * BUNDLE_CLIENT_DIR / BUNDLE_APP_JS override the build paths (tests/unit/bundle-budget.test.ts uses them).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const clientDir = process.env.BUNDLE_CLIENT_DIR || path.join(ROOT, '.svelte-kit', 'output', 'client');
const appJs = process.env.BUNDLE_APP_JS || path.join(ROOT, '.svelte-kit', 'generated', 'client-optimized', 'app.js');
const BUDGET_KB = 300; // never raised (operator, 20 Dec 2026)
const CARD_MAX = 50 * 1024;
const failures = [];

// ---- crisis cards (independent of the vite build) ---------------------------------------------------------
for (const rel of [path.join('src', 'lib', 'generated', 'crisis-card.html'), path.join('static', 'help-card.html')]) {
  const card = path.join(ROOT, rel);
  if (!fs.existsSync(card)) { failures.push(`${rel} missing${rel.includes('generated') ? ' (npm run gen)' : ''}`); continue; }
  const html = fs.readFileSync(card);
  if (html.length > CARD_MAX) failures.push(`${rel} ${html.length} bytes > 50 KB`);
  if (/<script/i.test(html.toString())) failures.push(`${rel} contains <script>`);
}

const manifestPath = path.join(clientDir, '.vite', 'manifest.json');
if (!fs.existsSync(clientDir) || !fs.existsSync(manifestPath) || !fs.existsSync(appJs)) {
  console.error('bundle-budget SKIP: no client build (.svelte-kit/output/client with .vite/manifest.json) — run npm run build first');
  if (failures.length) console.error('bundle-budget FAIL:\n  ' + failures.join('\n  '));
  process.exit(failures.length ? 1 : 2);
}

// ---- the build's import graph -----------------------------------------------------------------------------
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const nodeKey = (n) => Object.keys(manifest).find((k) => new RegExp(`(^|/)nodes/${n}\\.js$`).test(k));
const entryKeys = Object.keys(manifest).filter((k) => manifest[k].isEntry && !/(^|\/)nodes\/\d+\.js$/.test(k));
if (entryKeys.length === 0) { console.error('bundle-budget FAIL: no client entry in the manifest'); process.exit(1); }

/** Every manifest key reachable from `keys` through STATIC imports only (dynamic imports stay lazy). */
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
const gzCache = new Map();
function gz(file) {
  if (!gzCache.has(file)) gzCache.set(file, zlib.gzipSync(fs.readFileSync(path.join(clientDir, file))).length);
  return gzCache.get(file);
}
const kb = (keys) => [...keys].map((k) => manifest[k].file).filter((f) => f.endsWith('.js')).reduce((s, f) => s + gz(f), 0) / 1024;

// route → [page node, layout nodes] from the generated client app (`~n` marks a server load; n is ~value).
const src = fs.readFileSync(appJs, 'utf8');
const dictSrc = src.match(/export const dictionary = (\{[\s\S]*?\n\t?\});/)?.[1];
if (!dictSrc) { console.error('bundle-budget FAIL: could not read the route dictionary in ' + path.relative(ROOT, appJs)); process.exit(1); }
const dictionary = Function(`"use strict"; return (${dictSrc});`)();
const unmark = (n) => (n < 0 ? ~n : n);
const routes = Object.entries(dictionary).map(([route, v]) => {
  const page = unmark(v[0]);
  const layouts = (Array.isArray(v[1]) ? v[1] : [0]).filter((n) => n !== undefined && n !== null).map(unmark);
  return { route, page, layouts: [...new Set([0, ...layouts])] };
});
const pageNodes = new Set(routes.map((r) => r.page));
const nestedLayouts = new Set(routes.flatMap((r) => r.layouts).filter((n) => n !== 0));

// ---- shell: must pull in no page and no nested layout -----------------------------------------------------
const shell = closure([...entryKeys, nodeKey(0), nodeKey(1)]);
for (const n of [...pageNodes, ...nestedLayouts]) {
  const k = nodeKey(n);
  if (k && shell.has(k)) failures.push(`lazy route code in the first load: node ${n} (${manifest[k].file}) is statically imported by the shell`);
}

// ---- every route's first load -----------------------------------------------------------------------------
let worst = { route: '', kb: 0 };
let home = null;
for (const r of routes) {
  const own = closure([...shell, ...r.layouts.map(nodeKey), nodeKey(r.page)]);
  for (const n of pageNodes) {
    if (n === r.page) continue;
    const k = nodeKey(n);
    if (k && own.has(k) && !shell.has(k)) failures.push(`lazy route code in the first load of ${r.route}: another route's page (node ${n}) is statically imported`);
  }
  const size = kb(own);
  if (r.route === '/') home = size;
  if (size > worst.kb) worst = { route: r.route, kb: size };
  if (size > BUDGET_KB) failures.push(`first load of ${r.route} ${size.toFixed(1)} KB gz > ${BUDGET_KB} KB budget`);
}

// ---- information only ------------------------------------------------------------------------------------
function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}
let totalGz = 0;
for (const f of walk(clientDir)) if (f.endsWith('.js')) totalGz += zlib.gzipSync(fs.readFileSync(f)).length;

console.log(`first load "/": ${home === null ? 'no "/" route' : home.toFixed(1) + ' KB gz'} (budget ${BUDGET_KB}); shell alone ${kb(shell).toFixed(1)} KB gz`);
console.log(`heaviest first load: ${worst.route} ${worst.kb.toFixed(1)} KB gz across ${routes.length} routes`);
console.log(`all client JS chunks together: ${(totalGz / 1024).toFixed(1)} KB gz (information only: lazy routes load when opened)`);

if (failures.length) {
  console.error('bundle-budget FAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('bundle-budget OK');
