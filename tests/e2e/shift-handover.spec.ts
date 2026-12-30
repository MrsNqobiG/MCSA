import { test, expect } from '@playwright/test';
import AxeBuilder from './axe';
import { settled, signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** MD-18 (L1151): one moderator leaves a note, another reads it and it is gone; with and without scripts. Synthetic only. */
test('a shift note goes from one moderator to the next, once', async ({ browser, request }) => {
  test.slow();
  expect((await request.get('/moderate/handover')).status()).toBe(403);
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } }), page = await ctx.newPage();
  test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/moderate'); await page.getByRole('link', { name: /^Shift handover/ }).click(); await page.waitForURL('**/moderate/handover');
  await page.keyboard.press('Tab'); await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  const tag = Math.random().toString(36).slice(2, 7), words = `Two reports look alike, read them together ${tag}`;
  await page.getByLabel('For the next moderator').fill('Phone him on 082 000 0000'); await page.getByRole('button', { name: 'Leave this note' }).click();
  await expect(page.getByRole('alert')).toContainText('Take out the number'); await expect(page.getByLabel('For the next moderator')).toHaveValue('Phone him on 082 000 0000');
  await page.getByLabel('For the next moderator').fill(words); await page.getByRole('button', { name: 'Leave this note' }).click();
  await expect(page.getByRole('status')).toContainText('Saved.'); await expect(page.locator('.mine', { hasText: words })).toContainText('Nobody has read it yet');
  for (const dark of [false, true]) {
    await page.evaluate((d) => document.documentElement.toggleAttribute('data-theme', d) && document.documentElement.setAttribute('data-theme', 'dark'), dark); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }

  const actx = await browser.newContext(), admin = await actx.newPage(); test.skip(!(await signInAsSyntheticAdmin(admin)), 'NO admin sign-in — the second half DID NOT RUN');
  const off = await (await browser.newContext({ viewport: { width: 360, height: 740 }, javaScriptEnabled: false, storageState: { cookies: await actx.cookies(), origins: [] } })).newPage();
  await off.goto('/moderate'); await expect(off.getByRole('link', { name: /^Shift handover: \d+ notes? to read$/ })).toBeVisible();
  await off.goto('/moderate/handover'); if (process.env.SHOT) await off.screenshot({ path: process.env.SHOT + '/shift.png', fullPage: true });
  await off.locator('article', { hasText: words }).getByRole('button', { name: "I've read it" }).click();
  await expect(off.getByRole('status')).toContainText('Marked as read, and deleted.'); await expect(off.locator('main')).not.toContainText(words);
  await page.goto('/moderate/handover'); await expect(page.locator('main')).not.toContainText(words);
});
