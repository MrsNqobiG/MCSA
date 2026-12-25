import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { submitForm } from './targets';

/** F41 (N39): he sees his other phone, signs it out from here, and that phone really is out. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
test('he signs out his other phone; a lost answer is never called done', async ({ page, browser }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const me = 'dv_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, me)).toBe(200);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await page.getByRole('link', { name: 'Where you are signed in' }).click();
  await expect(page.locator('main')).toContainText('You are signed in only here.');
  await clean(page);

  const ctx = await browser.newContext(), old = await ctx.newPage();
  await old.goto('/signin');
  await old.fill('input[name="handle"]', me); await old.fill('input[name="passphrase"]', 'correct horse battery');
  await submitForm(old, old.locator('form button'));
  await expect.poll(async () => (await (await old.request.get('/api/me')).json()).signedIn).toBe(true);

  await page.reload();
  await expect(page.locator('main li')).toHaveCount(2);
  await expect(page.locator('main li').nth(1)).toContainText('Another phone or browser');
  await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await page.reload(); await clean(page);

  const out = page.getByRole('button', { name: 'Sign out everywhere else' });
  await page.route('**/api/me/sessions', (r) => (r.request().method() === 'DELETE' ? r.abort() : r.continue()));
  await out.click();
  await expect(page.getByRole('alert')).toContainText("we can't say if the others are signed out");
  expect((await (await old.request.get('/api/me')).json()).signedIn).toBe(true);
  await page.unroute('**/api/me/sessions');
  await out.click();
  await expect(page.getByText('Done. You are signed in only here now.')).toBeFocused();
  await expect(page.locator('main li')).toHaveCount(1);
  expect((await (await old.request.get('/api/me')).json()).signedIn).toBe(false);
  expect((await (await page.request.get('/api/me')).json()).signedIn).toBe(true);
  await ctx.close();
});
test('signed out: asked to sign in; no answer: says so', async ({ page }) => {
  await page.goto('/settings/devices');
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await page.route('**/api/me/sessions', (r) => r.abort()); await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'error');
  await clean(page);
});
