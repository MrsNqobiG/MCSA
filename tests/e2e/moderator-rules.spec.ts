import { test, expect } from '@playwright/test';
import AxeBuilder from './axe';
import { settled, signInAsDemoModerator } from './targets';

/** MD-19 (L1152): a moderator looks up a rule, with and without scripts; nobody else opens it. */
test('a moderator finds a rule', async ({ browser, request }) => {
  test.slow();
  expect((await request.get('/moderate/rules')).status()).toBe(403);
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } }), page = await ctx.newPage();
  test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/moderate'); await page.getByRole('link', { name: 'Rules and how we work' }).click(); await page.waitForURL('**/moderate/rules');
  await page.keyboard.press('Tab'); await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  for (const dark of [false, true]) {
    await page.evaluate((d) => document.documentElement.toggleAttribute('data-theme', d) && document.documentElement.setAttribute('data-theme', 'dark'), dark); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  if (process.env.SHOT) { await page.evaluate(() => document.documentElement.removeAttribute('data-theme')); await settled(page); await page.screenshot({ path: process.env.SHOT + '/rules.png', fullPage: true }); }
  await page.getByRole('link', { name: 'Write to the operator' }).click(); await page.waitForURL('**/settings/contact');
  await expect(page.getByRole('heading', { name: 'Say it to us.' })).toBeVisible(); await expect(page.getByText('What it is about').or(page.getByRole('group')).first()).toBeVisible(); // signed in as staff, he can write here
  const off = await (await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: await ctx.cookies(), origins: [] } })).newPage();
  await off.goto('/moderate/rules'); await off.getByLabel('Find a word').fill('headphones'); await off.getByRole('button', { name: 'Search' }).click();
  await expect(off.getByRole('heading', { level: 2 })).toHaveCount(1); await expect(off.getByLabel('Find a word')).toHaveValue('headphones');
  await off.getByRole('link', { name: 'Clear search' }).click(); await expect(off.getByRole('heading', { name: 'House rules' })).toBeVisible();
});
