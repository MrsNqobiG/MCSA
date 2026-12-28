import { test, expect } from '@playwright/test';
import AxeBuilder from './axe';
import { settled, signInAsSyntheticExpert } from './targets';

/** N45 (L1140): a professional sets the week, with and without scripts; the man's list of times follows. Synthetic accounts only. */
test('a professional sets their hours, and only those are open to men; nobody else can open the page', async ({ browser, request }) => {
  test.slow();
  expect((await request.get('/expert/hours')).status()).toBe(403);
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } }), page = await ctx.newPage();
  const expert = await signInAsSyntheticExpert(page); test.skip(!expert, 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const open = async () => ((await (await page.request.get(`/api/experts/${expert}/availability`)).json()).days as { dow: string; times: { time: string; off: boolean }[] }[]).flatMap((d) => d.times.filter((t) => !t.off).map((t) => `${d.dow} ${t.time}`));
  await page.goto('/expert/sessions'); await page.getByRole('link', { name: 'Set my hours' }).click(); await page.waitForURL('**/expert/hours');
  await page.keyboard.press('Tab'); await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  await expect(page.getByRole('checkbox')).toHaveCount(42); expect(await page.getByRole('checkbox', { checked: true }).count()).toBe(42);
  for (const dark of [false, true]) {
    await page.evaluate((d) => document.documentElement.toggleAttribute('data-theme', d) && document.documentElement.setAttribute('data-theme', 'dark'), dark); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  for (const b of await page.getByRole('checkbox').all()) if (!/^(tue|sat) 1/.test(await b.getAttribute('value') ?? '')) await b.uncheck();
  await page.getByRole('button', { name: 'Save my hours' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved. Men see these times now.');
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(10); await expect(page.getByLabel('Tuesday 10:00')).toBeChecked();
  for (const t of await open()) expect(t).toMatch(/^(Tue|Sat) 1/);

  const off = await (await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: await ctx.cookies(), origins: [] } })).newPage();
  await off.goto('/expert/hours'); for (const b of await off.locator('input[name="open"]').all()) await b.uncheck();
  await off.getByRole('button', { name: 'Save my hours' }).click();
  await expect(off.getByRole('status')).toContainText("Men can't ask you for new sessions"); expect(await open()).toEqual([]);
  await off.goto('/expert/sessions'); await expect(off.getByText("You've closed every time")).toBeVisible();
  // as it was: other tests book this professional
  await off.goto('/expert/hours'); for (const b of await off.locator('input[name="open"]').all()) await b.check(); await off.getByRole('button', { name: 'Save my hours' }).click();
  expect((await open()).length).toBeGreaterThan(18);
});
