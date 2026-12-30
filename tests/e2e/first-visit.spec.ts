import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import AxeBuilder from './axe';
import { settled } from './targets';
import { openGate } from './gate';

/** F29: ON-03 (what this phone saved, said on the landing) and ON-01 (the home-screen offer, and a "Not now" that is remembered). */
test.use({ serviceWorkers: 'allow', viewport: { width: 320, height: 640 } });
const line = (page: Page) => page.locator('[data-saving]');
const offer = (page: Page) => page.locator('[data-notice="install"]');
/** what Chrome does when the app can be put on the home screen */
const canInstall = (page: Page) => page.evaluate(() => { dispatchEvent(new Event('beforeinstallprompt', { cancelable: true })); });
// G97: the page as it stands: its two late buttons and its line fade in until 3.8 s, and read half-way they fail contrast (Firefox on CI)
const clean = async (page: Page) => { await settled(page); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => v.id)).toEqual([]); };
const looked = (page: Page) => expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 20_000 }).toBe(true);

test('ON-03: a first visit says the phone is saving, then that it is saved, and it is true; a later visit says nothing', async ({ page }) => {
  await page.addInitScript(() => { // G78: every line he was shown, in order
    const said: string[] = ((window as unknown as { said: string[] }).said = []);
    new MutationObserver(() => { const t = document.querySelector('[data-saving]')?.textContent; if (t && said.at(-1) !== t) said.push(t); }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  await page.goto('/');
  await expect(line(page)).toHaveText('Saved on this phone: the help numbers and the app open with no signal.', { timeout: 30_000 });
  expect((await page.evaluate(() => (window as unknown as { said: string[] }).said)).filter((t) => t.startsWith('Help is saved.')), 'called it finished while the rest was still coming').toEqual([]);
  expect(await page.evaluate(async () => [Boolean(await caches.match('/help')), Boolean(await caches.match('/'))])).toEqual([true, true]);
  await clean(page);
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(line(page)).toHaveText('');
});

test('ON-03: the worker is in charge before the words arrive (a slow phone): he is still told what is saved', async ({ page }) => {
  await page.addInitScript(() => { // the page's own code waits until the worker has taken over
    const sw = navigator.serviceWorker, add = sw.addEventListener.bind(sw);
    (window as unknown as { over: Promise<void> }).over = new Promise((ok) => add('controllerchange', () => setTimeout(ok, 300), { once: true }));
  });
  const late = Promise.withResolvers<void>();
  const file = JSON.parse(fs.readFileSync('.svelte-kit/output/client/.vite/manifest.json', 'utf8'))['src/lib/app-notice.ts'].file as string;
  await page.route('**/' + file, async (r) => { if (r.request().serviceWorker()) return r.continue(); await late.promise; await r.continue(); });
  await page.goto('/');
  await looked(page); await page.evaluate(() => (window as unknown as { over: Promise<void> }).over); late.resolve();
  await expect(line(page)).toHaveText('Saved on this phone: the help numbers and the app open with no signal.', { timeout: 40_000 });
});

test('ON-03: when nothing could be saved it says so, never that it is ready', async ({ browser }) => {
  const gate = await openGate();
  gate.on('/service-worker.js', { status: 503, body: '' });
  const ctx = await browser.newContext({ baseURL: gate.url, serviceWorkers: 'allow', viewport: { width: 320, height: 640 } }); const page = await ctx.newPage();
  await page.goto('/');
  await expect(line(page)).toHaveText('Not saved on this phone this time. Help still opens with signal.', { timeout: 20_000 });
  await ctx.close(); await gate.close();
});

test('ON-01: offered on Home on a later visit, once; Not now is kept, and he is not asked again until 30 days later', async ({ page }) => {
  await page.goto('/?screen=home');
  await canInstall(page); await page.waitForTimeout(400);
  await expect(offer(page)).toHaveCount(0); // never on a first visit
  await looked(page); // the worker is in place
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle');
  await canInstall(page);
  await expect(offer(page)).toContainText('Keep MCSA one tap away: add it to your home screen.');
  await clean(page);
  await page.locator('.phone [data-action="openCheckin"]').first().click(); // nor over the check-in
  await expect(page.getByRole('dialog')).toBeVisible(); await expect(offer(page)).toBeHidden();
  await page.getByRole('dialog').getByRole('button', { name: /not today/i }).click(); await expect(offer(page)).toBeVisible();
  await page.locator('.phone').getByRole('button', { name: /help/i }).last().click(); // not in the way of Help, and not on it
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'help'); await expect(offer(page)).toBeHidden();
  await page.locator('[data-action="back"]').first().click();
  await offer(page).getByRole('button', { name: 'Not now' }).click();
  await expect(offer(page)).toHaveCount(0);
  const later = async () => { await page.evaluate(() => sessionStorage.clear()); await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await canInstall(page); await page.waitForTimeout(500); };
  await later(); await expect(offer(page)).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem('mcsa.install.v1', String(Date.now() - 31 * 86_400_000)));
  await later(); await expect(offer(page)).toBeVisible();
  await offer(page).getByRole('link', { name: 'Show me how' }).click();
  await expect(page.locator('main[data-screen-code="ON-01"]')).toBeVisible();
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByText("You can find this in Settings any time.")).toBeVisible();
  expect(await page.evaluate(() => Date.now() - Number(localStorage.getItem('mcsa.install.v1')))).toBeLessThan(60_000);
});

test('ON-01 on an iPhone: the steps, and "Not now" that stays once the page is ready', async ({ page }) => {
  await page.goto('/welcome/install?platform=ios'); await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-install-state="ios"]')).toBeVisible();
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByText('You can find this in Settings any time.')).toBeVisible();
  expect(await page.evaluate(() => Date.now() - Number(localStorage.getItem('mcsa.install.v1')))).toBeLessThan(60_000);
});
