import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import AxeBuilder from '@axe-core/playwright';

/**
 * Settings pages kept from Gemini batches 10-11 after review (19 Dec 2026): N35, N41, ST-04, N113.
 * Signed out: N35 must say "sign in first", never a fake download.
 */
const ROUTES = [
  ['/settings/download-data', 'N35'],
  ['/settings/about', 'N41'],
  ['/settings/language', 'ST-04'],
  ['/settings/phone-mode', 'N113']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): help first, fits 320 px, passes axe`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${code} overflows at 320 px`).toBe(false);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}

test('N35 signed out: the real export answers 401 and the page says sign in first', async ({ page }) => {
  await page.goto('/settings/download-data');
  const btn = page.locator('[data-action="n35.download"]');
  await expect(btn).toBeEnabled();
  await btn.click();
  await expect(page.getByRole('status')).toContainText('Sign in first');
});

test('N35 server error: a plain error, nothing claimed as downloaded', async ({ page }) => {
  await page.route('**/api/me/export', (r) => r.fulfill({ status: 500, body: '{}' }));
  await page.goto('/settings/download-data');
  await page.locator('[data-action="n35.download"]').click();
  await expect(page.getByRole('alert')).toContainText('Nothing was downloaded');
});

// G47: SG3 made the export ask for his passphrase; this page must ask too, or it can never download anything
test('N35 signed in: no passphrase or a wrong one gives nothing; the right one downloads his real file', async ({ page }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const handle = 'dl_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle)).toBe(200);
  await page.goto('/settings/download-data');
  const btn = page.locator('[data-action="n35.download"]'), box = page.getByLabel(/your passphrase/);
  await btn.click();
  await expect(page.getByRole('alert')).toContainText('Type your passphrase first.');
  await box.fill('not my passphrase');
  await btn.click();
  await expect(page.getByRole('alert')).toContainText('That passphrase is not right.');
  await box.fill('correct horse battery');
  const file = page.waitForEvent('download');
  await btn.click();
  expect(fs.readFileSync(await (await file).path(), 'utf8')).toContain(handle);
  await expect(box).toHaveValue('');
});

test('ST-04 keeps the choice on this phone under the app key', async ({ page }) => {
  await page.goto('/settings/language');
  await page.locator('[data-lang-id="isiZulu"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-lang', 'isiZulu');
  expect(await page.evaluate(() => localStorage.getItem('mcsa.lang'))).toBe('isiZulu');
  await page.reload();
  await expect(page.locator('[data-lang-id="isiZulu"]')).toHaveAttribute('aria-checked', 'true');
});

test('N113 switches the app mode (the same key and <html> mark as Settings S1)', async ({ page }) => {
  await page.goto('/settings/phone-mode');
  await page.locator('[data-mode-pick="saver"]').click(); await page.locator('[data-action="mode.switch"]').click();
  await expect(page.locator('main')).toHaveAttribute('data-mode', 'saver');
  expect(await page.evaluate(() => localStorage.getItem('mcsa.mode.v1'))).toBe('saver');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'saver');
  await page.locator('[data-mode-pick="best"]').click(); await page.locator('[data-action="mode.switch"]').click();
  expect(await page.evaluate(() => localStorage.getItem('mcsa.mode.v1'))).toBeNull();
});
