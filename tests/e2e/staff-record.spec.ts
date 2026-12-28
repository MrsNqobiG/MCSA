import { test, expect } from '@playwright/test';
import AxeBuilder from './axe';
import { settled, signInAsSyntheticExpert } from './targets';

/** MD-22 and PR-42 (L1143): a staff member's own record, with and without scripts. Synthetic accounts only. */
test('a professional reads their own record; a man and a visitor are refused', async ({ browser, request }) => {
  test.slow();
  expect((await request.get('/staff-record')).status()).toBe(403);
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } }), page = await ctx.newPage();
  const expert = await signInAsSyntheticExpert(page); test.skip(!expert, 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/expert'); await page.getByRole('link', { name: 'My record' }).click(); await page.waitForURL('**/staff-record');
  await page.keyboard.press('Tab'); await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  await expect(page.locator('main li').first()).toBeVisible(); await expect(page.locator('main')).not.toContainText(expert as string);
  for (const dark of [false, true]) {
    await page.evaluate((d) => document.documentElement.toggleAttribute('data-theme', d) && document.documentElement.setAttribute('data-theme', 'dark'), dark); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  const off = await (await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: await ctx.cookies(), origins: [] } })).newPage();
  await off.goto('/expert/hours'); await off.getByRole('button', { name: 'Save my hours' }).click(); await off.goto('/staff-record'); await expect(off.locator('main')).toContainText('You changed your hours');

  const man = await (await browser.newContext()).newPage(); await man.goto('/help');
  const joined = await man.request.post('/api/auth/signup', { headers: { origin: new URL(man.url()).origin }, data: { handle: 'sr_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } });
  expect(joined.status()).toBe(200); expect((await man.request.get('/staff-record')).status()).toBe(403);
});
