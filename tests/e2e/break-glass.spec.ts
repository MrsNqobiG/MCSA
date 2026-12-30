import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** F192 (AD-04) — an admin opens the distress queue; he can't clear his own visit; another admin reads why and looks at it. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('his reason is shown to another admin, who looks at it; he himself can not', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 });
  const second = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, viewport: { width: 320, height: 640 } }), other = await second.newPage(), why = `Nobody on call ${Date.now()}`;
  try {
    test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); expect(await signInAsSyntheticAdmin(other)).toBeTruthy();
    expect((await page.goto('/review?why=' + encodeURIComponent(why)))?.status()).toBe(200);
    await page.goto('/admin'); await page.getByRole('link', { name: /Opened when normally closed/ }).click(); const mine = page.locator('[data-use]', { hasText: why }); await expect(mine).toContainText('This was you.'); await expect(mine.getByRole('button')).toHaveCount(0); await clean(page);
    const key = (await mine.getAttribute('data-use'))!;
    await other.goto('/admin/break-glass'); const his = other.locator(`[data-use="${key}"]`); await expect(his).toContainText(why); await clean(other); const upto = await his.locator('input[name=upto]').getAttribute('value');
    // sent by hand, his own look is refused
    const own = await page.request.post('/admin/break-glass', { headers: { origin: new URL(baseURL!).origin, accept: 'text/html' }, form: { key, upto: upto!, note: 'mine is fine' } }); expect(own.status()).toBe(409); expect(await own.text()).toContain('A different admin must');
    await his.getByLabel('What you found').fill('Asked him. The rota was empty.'); await his.getByRole('button', { name: /^I have looked at this/ }).click();
    await expect(other.getByRole('status')).toContainText('Saved.'); await expect(other.locator(`[data-use="${key}"]`)).toHaveCount(0); await expect(other.locator('main')).toContainText('Asked him. The rota was empty.'); await clean(other);
    await page.reload(); await expect(page.locator('main')).not.toContainText(why);
  } finally { await second.close(); }
});
