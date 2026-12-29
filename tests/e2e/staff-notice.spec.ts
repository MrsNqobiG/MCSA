import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** F180 (MD-01) — from the shift page to the notice; read, written down, and the link changes. Real screens. */
test('a staff member reads it once and it is written down; signed out is refused', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 });
  const out = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }); expect((await out.request.get('/staff/notice')).status()).toBe(403); await out.close();
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/staff/shift'); await expect(page.locator('main')).toContainText('You have not read yet what is written down about you.'); await page.getByRole('link', { name: 'Read it now' }).click();
  await expect(page.locator('main')).toContainText('every reason typed'); await expect(page.getByRole('status')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  const fits = async () => { expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); };
  // F433: the first time it leads on, as the staff path goes: his choices, then making it work for him, then his desk
  await page.getByRole('button', { name: 'I have read this' }).click(); await page.waitForURL('**/staff/choices?new'); await expect(page.getByRole('status')).toContainText('Next, what is up to you.'); await expect(page.getByRole('checkbox').first()).not.toBeChecked(); await fits();
  await page.getByRole('button', { name: 'Save and go on' }).click(); await page.waitForURL('**/staff/comfort'); await page.getByRole('link', { name: 'Skip for now, or done: go to your desk' }).click(); await page.waitForURL('**/admin');
  await page.goto('/staff/notice'); await expect(page.getByRole('status')).toContainText('You read this on'); await expect(page.getByRole('button', { name: 'I have read this' })).toHaveCount(0);
  await page.goto('/staff/shift'); await expect(page.getByRole('link', { name: 'What is written down about you', exact: true })).toBeVisible(); await expect(page.locator('main')).not.toContainText('You have not read yet');
  await page.goto('/staff/record'); await expect(page.locator('main')).toContainText('You read what is written down about you');
});
