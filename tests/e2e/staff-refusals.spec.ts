import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** L822: what someone turned away from a staff area sees, in a real browser. Synthetic account. */
test('a member at a staff page: help first, plain words, one way back, and it fits a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  expect((await page.goto('/moderate'))?.status()).toBe(403); // signed out
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is for moderators only');
  await expect(page.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/signin');

  await page.goto('/help');
  expect(await page.evaluate(async (handle) => (await fetch('/api/auth/signup', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ handle, passphrase: 'correct horse battery', acks: [true, true, true], consents: [false, false, false, false] })
  })).status, 'gate_' + Math.random().toString(36).slice(2, 10))).toBe(200);

  const res = await page.goto('/admin/a-page-nobody-wrote');
  expect(res?.status()).toBe(403);
  expect(res?.headers()['cache-control']).toContain('no-store');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page is for admins only');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('section')!).backgroundColor), 'its own style is allowed to run').toBe('rgb(255, 250, 244)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  await page.getByRole('link', { name: 'Back to the start' }).click();
  await expect(page).toHaveURL((u) => u.pathname === '/');
});
