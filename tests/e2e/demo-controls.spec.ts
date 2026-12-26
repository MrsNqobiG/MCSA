import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** F244 (AD-16) — an admin sees that demo is on, walks a path, and what he saved is there after a reload. 320 px, light, dark and big text. */
test('demo state, a walk saved with the step that went wrong, then one that worked', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE — this test DID NOT RUN');
  const clean = async () => { expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
  await page.goto('/admin'); await page.getByRole('link', { name: /^Demo and hallway test/ }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demo and hallway test');
  await expect(page.locator('[data-demo="on"]')).toContainText('Made-up accounts and made-up words only'); await expect(page.locator('[data-role="moderator"]')).toContainText('Mod_demo'); await clean();
  await page.getByText('What must still be signed').click(); await expect(page.locator('details li').first()).toBeVisible();
  const path = page.locator('[data-path="failure"]'), how = path.locator('select[name="how"]'), save = path.getByRole('button', { name: 'Save how it went: It fails, and comes back' });
  await how.selectOption({ label: 'Step 2 went wrong' }); await save.click(); await expect(page.getByRole('status')).toHaveText('Saved: It fails, and comes back.'); await page.goto('/admin/demo'); await expect(path.locator('[data-last]')).toContainText('step 2 went wrong');
  await how.selectOption('well'); await save.click(); await expect(page.getByRole('status')).toBeVisible(); await page.goto('/admin/demo'); await expect(path.locator('[data-last]')).toContainText('all of it worked');
  await path.getByRole('link', { name: 'Open step 3 of It fails, and comes back' }).click(); await expect(page).toHaveURL(/\/help$/); await page.goto('/admin/demo');
  await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await page.reload(); await expect(page.locator('html[data-theme="dark"]')).toHaveCount(1); await clean();
  await page.addStyleTag({ content: 'html{font-size:200%}' }); expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const out = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }); expect((await out.request.get('/admin/demo', { maxRedirects: 0 })).status()).not.toBe(200); await out.close();
});
