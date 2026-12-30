import { test, expect } from '@playwright/test';
import AxeBuilder from './axe';
import { settled, signInAsSyntheticExpert } from './targets';

/** MD-21 (L1149): staff read what the system watches, with and without scripts; nobody else does. */
test('a professional reads what the system watches; a visitor is refused', async ({ browser, request }) => {
  test.slow();
  expect((await request.get('/staff-watch')).status()).toBe(403);
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } }), page = await ctx.newPage();
  test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/staff-record'); await page.getByRole('link', { name: 'What the system watches' }).click(); await page.waitForURL('**/staff-watch');
  await page.keyboard.press('Tab'); await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  await expect(page.locator('main')).toContainText('More than 20 in an hour, by one person');
  for (const dark of [false, true]) {
    await page.evaluate((d) => document.documentElement.toggleAttribute('data-theme', d) && document.documentElement.setAttribute('data-theme', 'dark'), dark); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  const off = await (await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: await ctx.cookies(), origins: [] } })).newPage();
  await off.goto('/staff-watch'); await expect(off.getByRole('heading', { name: 'What can pause your access' })).toBeVisible();
  if (process.env.SHOT) { await page.setViewportSize({ width: 360, height: 800 }); await page.evaluate(() => document.documentElement.removeAttribute('data-theme')); await settled(page); await page.screenshot({ path: process.env.SHOT + '/watch.png', fullPage: true }); }
});
