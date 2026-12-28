import { test, expect } from '@playwright/test';
import AxeBuilder from './axe';
import { settled, signInAsSyntheticExpert } from './targets';

/** N49 (L1148): a professional changes what men see, with and without scripts; a man sees it and can only pick a way that is offered. Synthetic only. */
test('a professional edits what men see; a man reads it and is offered only those ways to talk', async ({ browser, request }) => {
  test.slow();
  expect((await request.get('/expert/profile')).status()).toBe(403);
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } }), page = await ctx.newPage();
  const expert = await signInAsSyntheticExpert(page); test.skip(!expert, 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/expert/sessions'); await page.getByRole('link', { name: 'What men see about me' }).click(); await page.waitForURL('**/expert/profile');
  await page.keyboard.press('Tab'); await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  for (const dark of [false, true]) {
    await page.evaluate((d) => document.documentElement.toggleAttribute('data-theme', d) && document.documentElement.setAttribute('data-theme', 'dark'), dark); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  await page.getByLabel('How I work').fill('Write to me on 082 000 0000'); await page.getByRole('checkbox', { name: 'isiXhosa' }).check(); await page.getByRole('checkbox', { name: 'Call' }).uncheck(); await page.getByRole('checkbox', { name: 'Video' }).uncheck();
  await page.getByRole('button', { name: 'Save my profile' }).click();
  await expect(page.getByRole('alert')).toContainText('Take out the number'); await expect(page.getByLabel('How I work')).toHaveValue('Write to me on 082 000 0000'); await expect(page.getByRole('checkbox', { name: 'Call' })).not.toBeChecked(); // what they typed and ticked is kept
  await page.getByLabel('How I work').fill('I listen first. Then we make a plan you can keep.'); await page.getByRole('button', { name: 'Save my profile' }).click();
  await expect(page.getByRole('status')).toContainText('Saved.'); await expect(page.getByRole('region', { name: 'What men see' })).toContainText('I listen first.');

  // no scripts: the same page saves
  const off = await (await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: await ctx.cookies(), origins: [] } })).newPage();
  await off.goto('/expert/profile'); await expect(off.getByLabel('How I work')).toHaveValue('I listen first. Then we make a plan you can keep.'); await off.getByRole('checkbox', { name: 'Afrikaans' }).check(); await off.getByRole('button', { name: 'Save my profile' }).click();
  await expect(off.getByRole('status')).toContainText('Saved.'); await expect(off.getByRole('region', { name: 'What men see' })).toContainText('isiXhosa, Afrikaans');

  // a man: the words, and only Text to pick
  const man = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage(); await man.goto('/help');
  expect((await man.request.post('/api/auth/signup', { headers: { origin: new URL(man.url()).origin }, data: { handle: 'np_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).status()).toBe(200);
  await expect.poll(async () => ((await (await man.request.get('/api/experts')).json()).experts as { handle: string; modes: string[] }[]).find((e) => e.handle === expert)?.modes, { timeout: 70_000 }).toEqual(['Text']);
  await man.goto('/?screen=experts'); await man.getByRole('button', { name: new RegExp(expert as string) }).click();
  await expect(man.getByText('I listen first. Then we make a plan you can keep.')).toBeVisible();
  await man.getByRole('button', { name: 'Book a session' }).click();
  await expect(man.locator('[data-action="bm.pick"]')).toHaveText(['Text']); await expect(man.locator('[data-action="bm.pick"]')).toHaveAttribute('aria-pressed', 'true');
  await man.locator('[data-action="bt.pick"]:not([disabled])').first().click(); await man.locator('[data-action="confirmBooking"]').click();
  await expect.poll(async () => (await (await man.request.get('/api/bookings')).json()).bookings.map((b: { mode: string }) => b.mode)).toEqual(['Text']);
});
