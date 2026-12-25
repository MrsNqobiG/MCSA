import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** X-05 (F211) — connected, but nothing gets through: he is told while he waits, Help still opens, the page gives up by itself, and one press tries again. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
test('a page whose answer never comes says so, then offers another try that works', async ({ page }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, 'sc_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await page.route('**/api/posts/held', () => new Promise(() => {}));
  await page.goto('/posts/held');
  const state = page.locator('.page-state'), slow = page.getByText('Your connection is slow or stuck.');
  await expect(state).toHaveAttribute('data-page-state', 'loading'); await expect(slow).toHaveCount(0); // not at once: most answers come sooner
  await expect(slow).toBeVisible({ timeout: 8_000 }); await expect(page.getByRole('link', { name: 'I need help now' })).toHaveAttribute('href', '/help');
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await expect(state).toHaveAttribute('data-page-state', 'error', { timeout: 12_000 }); await expect(slow).toHaveCount(0);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await page.getByRole('button', { name: 'Try again' }).click(); await expect(page.locator('main')).toContainText('Nothing of yours is waiting.');
});
