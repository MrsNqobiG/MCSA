import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/** F250 (PR-19) — a professional walks the made-up shift at 320 px, says where a pick went another way, and starts again; also with no JavaScript. */
test('a practice shift from the first ticket to the last, marked PRACTICE all the way', async ({ page, browser }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ reducedMotion: 'reduce' }); test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const clean = async (p = page) => { await expect(p.locator('main')).toContainText('PRACTICE. Not a real person.'); expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
  await page.goto('/expert'); await page.getByRole('link', { name: 'Practise on made-up tickets' }).click(); await clean();
  await page.getByRole('button', { name: 'Claim the Tier 2 ticket' }).click(); await expect(page.locator('[data-last]')).toContainText('The draft guidance says: Claim the Tier 1 ticket.'); await clean();
  for (const b of ['I claimed this ticket and need to reach him', 'Reach him, then press “First contact made”', 'Press “Still with him”']) { await page.getByRole('button', { name: b, exact: true }).click(); await expect(page.locator('[data-last]')).toContainText('The draft guidance says the same.'); }
  await expect(page.locator('main')).toContainText('Returned to the queue'); await page.getByRole('button', { name: /^Leave it for another/ }).click(); await expect(page.getByRole('heading', { name: 'Done. All 5 steps' })).toBeVisible(); await expect(page.locator('main')).toContainText('no button to close a ticket yet'); await clean();
  await page.getByRole('link', { name: 'Start again' }).click(); await expect(page.getByRole('heading', { name: /^Step 1 of 5/ })).toBeVisible();
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: new URL(page.url()).origin, storageState: { cookies: await page.context().cookies(), origins: [] } }); const plain = await ctx.newPage();
  await plain.goto('/expert/practice'); await plain.getByRole('button', { name: 'Claim the Tier 1 ticket' }).click(); await expect(plain.getByRole('heading', { name: /^Step 2 of 5/ })).toBeVisible(); await ctx.close();
});
