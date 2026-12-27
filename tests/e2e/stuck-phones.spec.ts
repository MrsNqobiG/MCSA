import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin } from './targets';

/** L951: what a man's phone reports about a request it can't send is on the admin's first page, as a number and an age, and nobody else can see it. */
test.use({ serviceWorkers: 'block' });
test('a phone reports a stuck request: the admin home shows it, at 320 px, with help still first', async ({ page, browser, baseURL }) => {
  const report = (ageBucket: string) => page.request.post('/api/telemetry/net', { headers: { origin: baseURL! }, data: { event: 'help_queue_stuck', deviceClass: 'android', ageBucket } });
  expect((await page.goto('/admin'))?.status()).toBe(403);
  const ctx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
  try {
    const ad = await ctx.newPage();
    test.skip(!(await signInAsSyntheticAdmin(ad)), 'NO ADMIN — this test DID NOT RUN');
    expect(await (await report('30m')).json()).toEqual({ ok: true });
    await ad.goto('/admin');
    const panel = ad.locator('[data-stuck="some"]');
    await expect(panel.getByRole('heading', { name: "Requests still on men's phones" })).toBeVisible();
    await expect(panel.locator('li').filter({ hasText: /^30 minutes or longer: \d+$/ })).toBeVisible();
    await expect(panel).toContainText("A phone with no signal can't report until it is back.");
    expect(await ad.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(await ad.evaluate(() => { const first = document.querySelector('a[href], button'); return first?.getAttribute('href'); })).toMatch(/^\/help/);
    expect((await new AxeBuilder({ page: ad }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  } finally { await ctx.close(); }
});
