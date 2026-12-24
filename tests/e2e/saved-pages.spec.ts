import { appSaved } from './offline';
import { createRequire } from 'node:module';
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './signal';

// Operator, 23 Dec 2026 ("Save only those pages"). The phone holds Home and the pages that work with no signal, and what
// is on it is the same whatever a man opens. Signal is really cut (GC17), and
// each page opened then is one this browser never opened before, so only what the worker saved can answer.
const { savedFiles } = createRequire(import.meta.url)('../../scripts/audit/first-load.cjs') as { savedFiles: (root: string) => { js: string[]; css: string[] } };
test.use({ serviceWorkers: 'allow' });

const onPhone = (page: import('@playwright/test').Page) => page.evaluate(async () => {
  const out: string[] = [];
  for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) out.push(new URL(r.url).pathname);
  return out.filter((p) => /\/_app\/immutable\/.*\.(js|css)$/.test(p)).map((p) => p.slice(1)).sort();
});

test('the phone saves the listed scripts and styles, and opening another page adds nothing', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const f = savedFiles(process.cwd());
  await expect.poll(() => onPhone(page)).toEqual([...f.js, ...f.css].sort());
  // read from the saved scripts themselves, not from the list: nothing one of them needs at once may be missing
  const gaps = await page.evaluate(async () => {
    const out: string[] = [];
    for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) if (/immutable\/.*\.js$/.test(r.url)) {
      const src = await (await caches.match(r.url))!.text();
      for (const [, spec] of src.matchAll(/(?:from|import)\s*["'](\.{1,2}\/[^"']+\.js)["']/g)) { const u = new URL(spec, r.url).href; if (!(await caches.match(u))) out.push(`${r.url} needs ${u}`); }
    }
    return out;
  });
  expect(gaps).toEqual([]);
  const before = await onPhone(page);
  await page.goto('/better-man/brothers-fund');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(await onPhone(page)).toEqual(before);
});

const PAGES = [['/better-man/courses', 'L1'], ['/help/numbers', 'HP-01'], ['/settings/shared-phone', 'ST-22'], ['/worried', 'MJ-14'], ['/lock/pin', 'N4'], ['/settings/area', 'ST-25'], ['/profile/avatar', 'PF-02'], ['/better-man/downloads', 'BM-06'], ['/wins', 'N96']] as const;
const tap = (page: import('@playwright/test').Page, href: string) => page.evaluate((h) => { const a = document.createElement('a'); a.href = h; a.textContent = 'go'; document.body.append(a); a.click(); a.remove(); }, href);

test('with no signal: saved pages he never opened open from a link, each as itself', async ({ page, signal }) => {
  await page.goto('/better-man');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await expect.poll(async () => (await onPhone(page)).length).toBeGreaterThan(100);
  await appSaved(page); // G63
  await page.waitForLoadState('networkidle');
  await signal.cut(page);
  for (const [href, code] of PAGES) {
    await tap(page, href);
    await expect(page, href).toHaveURL((u) => u.pathname === href);
    await expect(page.locator(`[data-screen-code="${code}"]`).first(), href).toBeVisible();
    await expect(page.locator('[data-screen-code="X-15"]'), href).toHaveCount(0);
  }
});

test('with no signal: another page says it did not load, keeps help on it, and Try again never strands him', async ({ page, signal }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/better-man');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await expect.poll(async () => (await onPhone(page)).length).toBeGreaterThan(100);
  await appSaved(page); // G63
  await page.waitForLoadState('networkidle');
  await signal.cut(page);
  await tap(page, '/majita/new-brothers');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page didn't load.");
  const main = page.locator('main');
  await expect(main).toContainText('It may be your signal, or our side.');
  await expect(main).not.toContainText('Internal Error');
  await expect(main.locator('a[href^="tel:"]').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'I need help now' })).toHaveAttribute('href', '/help');
  await page.getByRole('link', { name: 'Try again' }).click();
  await expect(main.getByRole('status')).toHaveText('Still no answer.');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page didn't load.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  await page.getByRole('link', { name: 'Go home' }).click();
  await expect(page).toHaveURL((u) => u.pathname === '/');
  await expect(page.getByText('Real talk. Real backup.')).toBeVisible();
  await expect(page.locator('[data-screen-code="HP-01"], [data-screen-code="X-15"]')).toHaveCount(0);
});

test.describe('without the worker', () => {
  test.use({ serviceWorkers: 'block' }); // WebKit hides a controlled page's requests from the route below
test('signal back: Try again opens the page', async ({ page }) => {
  await page.goto('/better-man');
  await page.waitForLoadState('networkidle');
  let down = true;
  await page.route('**/_app/immutable/**', (r) => (down ? r.abort() : r.continue()));
  await tap(page, '/majita/new-brothers');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page didn't load.");
  down = false;
  await page.getByRole('link', { name: 'Try again' }).click();
  await expect(page.locator('[data-screen-code="X-15"]')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
});
