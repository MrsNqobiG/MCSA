import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F239 (N65) — an admin writes a late request down, takes it on, and closes it only with an answer. 320 px, light and dark. */
test('a data request is written down, worked and closed', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), mod = await c.newPage();
  test.skip(!(await signInAsSyntheticAdmin(page)) || !(await signInAsDemoModerator(mod)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const clean = async (p: Page) => {
    expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  };
  await page.goto('/admin'); await page.getByRole('link', { name: /^Data requests/ }).first().click(); await expect(page.locator('[data-state="list"]')).toBeVisible(); await clean(page);
  // the other browsers may have closed one in the same database already
  const done = async () => { const y = page.locator('[data-year]').first(); return (await y.count()) ? Number(/(\d+) done/.exec((await y.textContent())!)![1]) : 0; }, was = await done();
  const late = new Date(Date.now() - 40 * 86_400_000).toISOString().slice(0, 10);
  await page.locator('select[name="kind"]').selectOption('delete'); await page.locator('select[name="way"]').selectOption('letter'); await page.locator('input[name="came"]').fill(late); await page.getByRole('button', { name: 'Write it down' }).click();
  await expect(page.locator('[data-clock="late"]')).toContainText('days late'); await expect(page.locator('main')).toContainText('He does it himself'); await clean(page);
  const ref = (await page.getByRole('heading', { level: 1 }).innerText()).replace('Request ', ''); expect(ref).toMatch(/^[A-Z2-9]{6}$/);
  await page.getByRole('button', { name: "I'll do this one" }).click(); await expect(page.locator('[data-step="taken"]')).toHaveCount(1);
  // too long for the box: the server refuses it, stays on this request and keeps his words
  const close = page.locator('form[action*="/close"]'), box = close.locator('textarea'); await box.evaluate((t) => t.removeAttribute('maxlength')); await close.locator('select').selectOption('refused'); await box.fill('synthetic '.repeat(70)); await close.getByRole('button').click();
  await expect(page.getByRole('alert')).toContainText('not more than fits'); await expect(box).toHaveValue(/^synthetic /); await expect(close.locator('select')).toHaveValue('refused'); await expect(page.locator('[data-state="open"]')).toHaveCount(1);
  await page.goto('/admin'); await page.getByRole('region', { name: 'Waiting for you' }).getByRole('link', { name: /^Data requests .*late/ }).click(); await page.getByRole('link', { name: new RegExp(ref) }).click();
  await close.locator('select').selectOption('done'); await box.fill('synthetic: told him where to do it'); await close.getByRole('button').click(); await expect(page.locator('[data-state="closed"]')).toContainText('Done');
  await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await page.reload(); await expect(page.locator('html[data-theme="dark"]')).toHaveCount(1); await expect(page.locator('[data-state="closed"]')).toContainText('Done'); await clean(page);
  await page.getByRole('link', { name: 'All requests' }).click(); await expect(page.locator('[data-state="list"]')).toContainText(ref); expect(await done()).toBe(was + 1); await clean(page);
  expect((await c.request.get('/admin/rights')).status()).toBe(403); await c.close();
});
