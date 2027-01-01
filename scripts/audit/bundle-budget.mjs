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
 * BUNDLE_CLIENT_DIR / BUNDLE_APP_JS override the build paths, BUNDLE_LATE_SHARED the file of L1700 (tests/unit/bundle-budget.test.ts uses them).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const clientDir = process.env.BUNDLE_CLIENT_DIR || path.join(ROOT, '.svelte-kit', 'output', 'client');
const { loadGraph, appJsPath } = createRequire(import.meta.url)('./first-load.cjs');
const appJs = process.env.BUNDLE_APP_JS || appJsPath(ROOT);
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

// ---- the build's import graph (shared with .size-limit.cjs through scripts/audit/first-load.cjs) ----------
const g = loadGraph(clientDir, appJs);
const { manifest, nodeKey, entryKeys, routes } = g;
if (entryKeys.length === 0) { console.error('bundle-budget FAIL: no client entry in the manifest'); process.exit(1); }
const gzCache = new Map();
function gz(file) {
  if (!gzCache.has(file)) gzCache.set(file, zlib.gzipSync(fs.readFileSync(path.join(clientDir, file))).length);
  return gzCache.get(file);
}
const kb = (keys) => [...keys].map((k) => manifest[k].file).filter((f) => f.endsWith('.js')).reduce((s, f) => s + gz(f), 0) / 1024;

const pageNodes = new Set(routes.map((r) => r.page));
const nestedLayouts = new Set(routes.flatMap((r) => r.layouts).filter((n) => n !== 0));

// ---- shell: must pull in no page and no nested layout -----------------------------------------------------
const shell = g.shell;
for (const n of [...pageNodes, ...nestedLayouts]) {
  const k = nodeKey(n);
  if (k && shell.has(k)) failures.push(`lazy route code in the first load: node ${n} (${manifest[k].file}) is statically imported by the shell`);
}

// ---- every route's first load -----------------------------------------------------------------------------
let worst = { route: '', kb: 0 };
let home = null;
for (const r of routes) {
  const own = g.routeLoad(r);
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

// ---- L1700: a screen fetched later needs no file that can fail inside it ------------------------------------
// WebKit never asks again for a file that failed inside another, so "Try again" could not work. Each file these screens share is
// asked for by name first, in the steps shared() really has (src/lib/look/late-shared.js), or is in the first load.
const sharedJs = fs.readFileSync(process.env.BUNDLE_LATE_SHARED || path.join(ROOT, 'src', 'lib', 'look', 'late-shared.js'), 'utf8');
const steps = (/export const shared = (.*)/.exec(sharedJs)?.[1] ?? '').split('.then(').map((s) => [...s.matchAll(/import\('([^']+)'\)/g)].map((m) => path.basename(m[1], '.svelte')));
const homeRoute = routes.find((r) => r.route === '/');
const later = Object.keys(manifest).filter((k) => /^src\/lib\/screens\/.+\.svelte$/.test(k) && manifest[k].isDynamicEntry);
const named = new Set(fs.readFileSync(path.join(ROOT, 'src', 'lib', 'mockup', 'Phone.svelte'), 'utf8').match(/(?<=<LaterScreen load=\{\(\) => import\('\.\.\/)screens\/\w+\.svelte/g));
if (!process.env.BUNDLE_CLIENT_DIR || later.length) {
  const missing = [...named].filter((n) => !later.includes('src/lib/' + n));
  if (!process.env.BUNDLE_CLIENT_DIR && (!named.size || missing.length)) failures.push(`later screens not found in the build: ${missing.join(', ') || 'all'}`);
  const have = g.routeLoad(homeRoute);
  const inside = (k) => [...g.closure([k])].filter((x) => x !== k && !have.has(x)).map((x) => manifest[x].name ?? x);
  for (const step of steps) { // files of one step start together, so none of them may need another
    const keys = step.map((name) => [name, Object.keys(manifest).find((x) => manifest[x].name === name && !x.startsWith('node_modules/'))]);
    for (const [name, k] of keys) if (k && inside(k).length) failures.push(`${name} needs ${inside(k).join(', ')}, not asked for before it in late-shared.js`);
    for (const [, k] of keys) if (k) have.add(k);
  }
  for (const k of later) if (inside(k).length) failures.push(`${k} shares ${inside(k).join(', ')}: ask for it in shared(), late-shared.js`);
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
