import { test, expect } from '@playwright/test';
import AxeBuilder from './axe';
import { settled, signInAsDemoModerator } from './targets';

/** N60 (L1150): a moderator asks for a change; the man reads the note and sends the same request again, with and without scripts. Synthetic only. */
test('a Fireside request goes back for a change and comes again', async ({ browser }) => {
  test.slow();
  const mctx = await browser.newContext({ viewport: { width: 360, height: 740 } }), mod = await mctx.newPage();
  test.skip(!(await signInAsDemoModerator(mod)), 'NO DATABASE or no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } }), man = await ctx.newPage(); await man.goto('/help');
  const post = (url: string, data: unknown) => man.request.post(url, { headers: { origin: new URL(man.url()).origin }, data });
  expect((await post('/api/auth/signup', { handle: 'fx_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status()).toBe(200);
  const tag = Math.random().toString(36).slice(2, 6), name = 'Low Days ' + tag, better = 'Morning Walkers ' + tag, last = 'Dawn Walkers ' + tag;
  expect((await post('/api/firesides/requests', { name, purpose: 'For men who like to walk early.', language: 'English' })).status()).toBe(200);
  const sendBack = async (n: string, note: string) => {
    await mod.goto('/moderate?why=e2e%20fireside%20changes');
    const item = mod.locator('article.item', { hasText: n }); await item.locator('input[name="note"]').fill(note); await item.getByRole('button', { name: 'Ask for changes to ' + n }).click();
    await expect(mod.getByRole('status').first()).toContainText('sent back'); await expect(mod.locator('article.item', { hasText: n })).toHaveCount(0);
  };
  await sendBack(name, 'Use a word from daily life.');

  await man.goto('/firesides/request'); await expect(man.getByRole('listitem').filter({ hasText: name })).toContainText('Needs a change · Use a word from daily life.');
  await man.getByRole('link', { name: 'Change ' + name }).click();
  await expect(man.getByRole('heading', { name: 'Change it and send it again' })).toBeVisible(); await expect(man.getByLabel('What is this Fireside for?')).toHaveValue('For men who like to walk early.');
  for (const dark of [false, true]) {
    await man.evaluate((d) => document.documentElement.toggleAttribute('data-theme', d) && document.documentElement.setAttribute('data-theme', 'dark'), dark); await settled(man);
    expect(await man.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page: man }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  if (process.env.SHOT) { await man.evaluate(() => document.documentElement.removeAttribute('data-theme')); await settled(man); await man.screenshot({ path: process.env.SHOT + '/fchg.png', fullPage: true }); }
  await man.getByLabel('Fireside name').fill(better); await man.getByRole('button', { name: 'Send request' }).click();
  await expect(man.locator('[data-request-status="pending"]')).toBeVisible();
  const mine = async () => ((await (await man.request.get('/api/firesides/requests')).json()).requests as { name: string; status: string }[]).map((r) => [r.name, r.status]);
  expect(await mine()).toEqual([[better, 'requested']]); // the same one, not a second

  await sendBack(better, 'One more small change.');
  const off = await (await browser.newContext({ javaScriptEnabled: false, storageState: { cookies: await ctx.cookies(), origins: [] } })).newPage();
  await off.goto('/firesides/request'); await off.getByRole('link', { name: 'Change ' + better }).click(); await off.getByLabel('Fireside name').fill(last); await off.getByRole('button', { name: 'Send request' }).click();
  await expect(off.locator('[data-request-status="pending"]')).toBeVisible(); expect(await mine()).toEqual([[last, 'requested']]);
});
