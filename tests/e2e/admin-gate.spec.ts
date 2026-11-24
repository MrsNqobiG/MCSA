import { test, expect, type APIRequestContext } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/**
 * L374: the /admin role gate in hooks.server.ts, as a browser meets it. The routes are READ FROM src/routes/admin when
 * the test runs, so a route added later is covered without editing this file. For each: a signed-out visitor and a
 * moderator get 403 FROM THE HOOK (marked `x-mcsa-gate: admin`) on the page, its page data, and every form action;
 * so does a path no route matches yet. The refusal is plain and its first link is the help page. An enrolled admin
 * passes the gate (a page still answers 200; an unknown path is the router's 404, not the gate's 403).
 */
function adminRoutes(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    const files = fs.readdirSync(dir, { withFileTypes: true });
    if (files.some((f) => /^\+(page\.svelte|page\.server\.ts|server\.ts)$/.test(f.name))) {
      const url = '/' + path.relative('src/routes', dir).split(path.sep).filter((s) => !/^\(.*\)$/.test(s)).map((s) => (/^\[.*\]$/.test(s) ? 'x' : s)).join('/');
      out.push(url);
    }
    for (const f of files) if (f.isDirectory()) walk(path.join(dir, f.name));
  };
  walk('src/routes/admin');
  return out.sort();
}
const actionsOf = (route: string): string[] => {
  const p = path.join('src/routes', route, '+page.server.ts');
  if (!fs.existsSync(p)) return [];
  const src = fs.readFileSync(p, 'utf8');
  const block = src.slice(src.indexOf('export const actions'));
  return block.includes('export const actions') ? [...block.matchAll(/^\s+(\w+): async/gm)].map((m) => m[1]) : [];
};
const FUTURE = '/admin/zz-not-built-yet/deep';

async function expectGated(req: APIRequestContext, baseURL: string, who: string) {
  const routes = adminRoutes();
  expect(routes.length, 'the admin routes were found').toBeGreaterThanOrEqual(4);
  for (const r of [...routes, FUTURE]) {
    const get = await req.get(r, { maxRedirects: 0 });
    expect(get.status(), `${who} GET ${r}`).toBe(403);
    expect(get.headers()['x-mcsa-gate'], `${who} GET ${r} refused at the hook`).toBe('admin');
    const data = await req.get(`${r.replace(/\/$/, '')}/__data.json`, { maxRedirects: 0 });
    expect([data.status(), data.headers()['x-mcsa-gate']], `${who} page data of ${r}`).toEqual([403, 'admin']);
    for (const a of actionsOf(r)) {
      const post = await req.post(`${r}?/${a}`, { headers: { origin: baseURL, accept: 'text/html' }, form: { reason: 'gate test (synthetic)' }, maxRedirects: 0 });
      expect([post.status(), post.headers()['x-mcsa-gate']], `${who} POST ${r}?/${a}`).toEqual([403, 'admin']);
    }
  }
}

test('signed out: every /admin route, its page data and its actions, and a not-yet-built path, are refused at the hook', async ({ request, baseURL }) => {
  await expectGated(request, baseURL!, 'signed out');
  const res = await request.get('/admin/security');
  const html = await res.text();
  expect(html.indexOf('href="/help"'), 'the help link comes first').toBeLessThan(html.indexOf('<h1'));
  expect(res.headers()['cache-control']).toContain('no-store');
});

test('a moderator: refused at the hook everywhere under /admin', async ({ page, baseURL }) => {
  test.skip(!process.env.SEED_MOD_PASSPHRASE || !(await signInAsDemoModerator(page)), 'no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await expectGated(page.request, baseURL!, 'moderator');
});

test('an enrolled admin passes the gate: pages answer, an unknown path is the router 404, not the gate', async ({ page }) => {
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE — this test DID NOT RUN');
  const ok = await page.request.get('/admin/chain', { maxRedirects: 0 });
  expect(ok.status()).toBe(200);
  expect(ok.headers()['x-mcsa-gate']).toBeUndefined();
  const unknown = await page.request.get(FUTURE, { maxRedirects: 0 });
  expect(unknown.status()).toBe(404);
  expect(unknown.headers()['x-mcsa-gate']).toBeUndefined();
});
