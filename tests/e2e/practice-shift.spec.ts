import { test, expect } from '@playwright/test';
import AxeBuilder from './axe';
import practice from '../../config/practice-shift.v0.json' with { type: 'json' };
import { settled, signInAsDemoModerator } from './targets';

/** MD-20 (L1155): a whole practice shift with scripts, the start of one without; the suggestion is not on the page before they decide. */
test('a moderator practises on made-up reports', async ({ browser, request }) => {
  test.slow();
  expect((await request.get('/moderate/practice')).status()).toBe(403);
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } }), page = await ctx.newPage();
  test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/moderate/rules'); await page.getByRole('link', { name: 'Practice shift' }).click(); await page.waitForURL('**/moderate/practice');
  await page.keyboard.press('Tab'); await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  const check = async () => { for (const dark of [false, true]) {
    await page.evaluate((d) => document.documentElement.toggleAttribute('data-theme', d) && document.documentElement.setAttribute('data-theme', 'dark'), dark); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  } };
  await check(); await page.getByRole('link', { name: 'Start' }).click();
  for (const [n, i] of practice.items.entries()) {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Report ${n + 1} of ${practice.items.length}`); await expect(page.locator('.mark')).toContainText('Not a real person');
    expect(await page.content(), 'the suggestion is there before he decides').not.toContain(i.why.slice(0, 30));
    if (!n) await check();
    const pick = n === 1 ? 'remove' : i.fits[0]; await page.getByLabel(practice.choices.find((c) => c.id === pick)!.label, { exact: true }).check(); await page.getByRole('button', { name: 'Decide' }).click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(n === 1 ? 'We would do something else' : 'We would do the same'); await expect(page.locator('main')).toContainText(i.why);
    if (n === 1) { await check(); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/practice.png', fullPage: true }); }
    await page.getByRole('link', { name: n + 1 === practice.items.length ? 'Finish' : 'Next report' }).click();
  }
  await expect(page.getByRole('status')).toContainText('Nothing you chose was saved');
  const off = await (await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: await ctx.cookies(), origins: [] } })).newPage();
  await off.goto('/moderate/practice?n=1'); if (process.env.SHOT) await off.screenshot({ path: process.env.SHOT + '/practice1.png' });
  await off.getByLabel('Keep it', { exact: true }).check(); await off.getByRole('button', { name: 'Decide' }).click(); await expect(off.getByRole('heading', { level: 2 })).toHaveText('We would do something else');
});
