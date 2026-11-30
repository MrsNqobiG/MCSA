import { test, expect, type APIRequestContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';
import { STAFF_STRINGS } from '../../src/lib/generated/staff-i18n';
import { actionNames, endpointMethodNames, unclassifiedExports } from '../shared/handler-shapes';

/**
 * L374/L375: the /admin role gate in hooks.server.ts, as a browser meets it. The routes are READ FROM src/routes when the
 * test runs (route groups included), so a route added later is covered without editing this file. For each: a
 * signed-out visitor and a moderator get 403 FROM THE HOOK (marked `x-mcsa-gate: admin`) on the page, its page data
 * (SvelteKit's JSON error, not HTML), and every form action and endpoint method; so does a path no route matches yet.
 * The refusal page (7 Nov errors rule): help link first, a 48 dp target, axe-clean at 320 px, says a refused POST did
 * nothing, and offers one next step. An enrolled admin passes the gate, and admin pages still answer private, no-store.
 * L375 (full gate on L374): a failed sign-in must FAIL these tests, not skip them; skips come only from preconditions.
 */
function adminRoutes(): { url: string; dir: string }[] {
  const out: { url: string; dir: string }[] = [];
  const walk = (dir: string) => {
    const files = fs.readdirSync(dir, { withFileTypes: true });
    const url = '/' + path.relative('src/routes', dir).split(path.sep).filter((s) => s && !/^\(.*\)$/.test(s)).map((s) => (/^\[.*\]$/.test(s) ? 'x' : s)).join('/');
    if (/^\/admin(\/|$)/.test(url) && files.some((f) => /^\+(page\.svelte|page\.server\.ts|server\.ts)$/.test(f.name))) out.push({ url, dir });
    for (const f of files) if (f.isDirectory()) walk(path.join(dir, f.name));
  };
  walk('src/routes');
  return out.sort((a, b) => a.url.localeCompare(b.url));
}
// L395 (gate TR-11): the same reading of a handler as the unit source check; a file holding an export neither knows fails
function routeSrc(dir: string, file: string): string | null {
  const p = path.join(dir, file);
  if (!fs.existsSync(p)) return null;
  const src = fs.readFileSync(p, 'utf8');
  expect(unclassifiedExports(src), p + ': an export the walk cannot classify').toEqual([]);
  return src;
}
function actionsOf(dir: string): string[] { const s = routeSrc(dir, '+page.server.ts'); return s ? actionNames(s) : []; }
function endpointMethods(dir: string): string[] {
  const s = routeSrc(dir, '+server.ts');
  return s ? endpointMethodNames(s).map((m) => (m === 'fallback' ? 'PATCH' : m)) : []; // a fallback answers any method; PATCH stands for it
}
const FUTURE = '/admin/zz-not-built-yet/deep';
const health = async (req: APIRequestContext) => { try { return Boolean((await (await req.get('/api/health')).json()).accounts); } catch { return false; } };

async function expectGated(req: APIRequestContext, baseURL: string, who: string) {
  const routes = adminRoutes();
  const urls = routes.map((r) => r.url);
  for (const must of ['/admin/chain', '/admin/decrypt', '/admin/security', '/admin/security/evidence']) expect(urls, 'the walk finds the known admin routes').toContain(must);
  expect(actionsOf(routes.find((r) => r.url === '/admin/security')!.dir), 'the action walk finds the security console actions').toEqual(expect.arrayContaining(['lock', 'unlock']));
  for (const { url, dir } of [...routes, { url: FUTURE, dir: '' }]) {
    const get = await req.get(url, { maxRedirects: 0 });
    expect([get.status(), get.headers()['x-mcsa-gate']], `${who} GET ${url}`).toEqual([403, 'admin']);
    const data = await req.get(`${url.replace(/\/$/, '')}/__data.json`, { maxRedirects: 0 });
    expect([data.status(), data.headers()['x-mcsa-gate'], data.headers()['content-type']], `${who} page data of ${url}`).toEqual([403, 'admin', 'application/json']);
    for (const a of dir ? actionsOf(dir) : []) {
      const post = await req.post(`${url}?/${a}`, { headers: { origin: baseURL, accept: 'text/html' }, form: { reason: 'gate test (synthetic)' }, maxRedirects: 0 });
      expect([post.status(), post.headers()['x-mcsa-gate']], `${who} POST ${url}?/${a}`).toEqual([403, 'admin']);
      expect(await post.text(), `${who} POST ${url}?/${a} says nothing was done and nothing was saved`).toContain(`<p>${STAFF_STRINGS.EN.staff_gate_nothing_done.value}</p><p>${STAFF_STRINGS.EN.staff_gate_not_saved.value}</p>`);
    }
    for (const m of dir ? endpointMethods(dir) : []) {
      const r = await req.fetch(url, { method: m, headers: { origin: baseURL }, form: { reason: 'gate test (synthetic)' }, maxRedirects: 0 });
      expect([r.status(), r.headers()['x-mcsa-gate']], `${who} ${m} ${url}`).toEqual([403, 'admin']);
    }
  }
}

test('signed out: every /admin route, its page data, actions and endpoint methods, and an unbuilt path, are refused at the hook', async ({ request, baseURL }) => {
  await expectGated(request, baseURL!, 'signed out');
  const res = await request.get('/admin/security');
  expect(res.headers()['cache-control']).toBe('private, no-store');
  const html = await res.text();
  const firstLink = (html.match(/<a\b[^>]*href="([^"]*)"/) ?? [])[1];
  expect(firstLink, 'the first link on the refusal page is the help page').toBe('/help');
  expect(html).toContain('href="/signin"'); // one next step for the error itself
  // a double-encoded path is not an admin path to the router: its 404, not the gate
  const dbl = await request.get('/%2561dmin/chain', { maxRedirects: 0 });
  expect([dbl.status(), dbl.headers()['x-mcsa-gate']]).toEqual([404, undefined]);
});

test('the refusal page: help link first and 48 dp tall, axe-clean at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const res = await page.goto('/admin/security');
  expect(res?.status()).toBe(403);
  const help = page.getByRole('link', { name: 'I need help now' }).first();
  await expect(help).toBeVisible();
  expect((await help.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  expect((await page.getByRole('link', { name: 'Sign in' }).boundingBox())!.height).toBeGreaterThanOrEqual(48);
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => (document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'))).toBe('/help');
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= 320)).toBe(true);
});

test('a moderator: refused at the hook everywhere under /admin', async ({ page, request, baseURL }) => {
  test.skip(!process.env.SEED_MOD_PASSPHRASE || !(await health(request)), 'no SEED_MOD_PASSPHRASE or no database — this test DID NOT RUN');
  expect(await signInAsDemoModerator(page), 'the moderator signs in').toBe(true);
  await expectGated(page.request, baseURL!, 'moderator');
});

test('an enrolled admin passes the gate: pages answer private, no-store; an unbuilt path is the router 404, not the gate', async ({ page, request }) => {
  test.skip(!(await health(request)), 'NO DATABASE — this test DID NOT RUN');
  expect(await signInAsSyntheticAdmin(page), 'the admin signs in and reaches /admin/chain').toBeTruthy();
  for (const p of ['/admin/chain', '/admin/security/verify']) {
    const ok = await page.request.get(p, { maxRedirects: 0 });
    expect([ok.status(), ok.headers()['x-mcsa-gate'], ok.headers()['cache-control']], p).toEqual([200, undefined, 'private, no-store']);
    const data = await page.request.get(`${p}/__data.json`, { maxRedirects: 0 });
    expect([data.status(), data.headers()['cache-control']], `${p} page data`).toEqual([200, 'private, no-store']);
  }
  const unknown = await page.request.get(FUTURE, { maxRedirects: 0 });
  expect([unknown.status(), unknown.headers()['x-mcsa-gate']]).toEqual([404, undefined]);
});
