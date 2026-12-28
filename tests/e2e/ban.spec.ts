import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator, signInAsSyntheticAdmin, turn } from './targets';

/** F200 (MD-10): a moderator asks, one admin agrees, the man reads why with Help still open, and another admin ends it after his second look. Real screens. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); // F354: a page that has only half arrived has nothing to measure
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('asked, agreed, read, and taken back after a second look', async ({ page: mod, browser, baseURL }) => {
  test.setTimeout(180_000); const viewport = { width: 320, height: 640 }; await mod.setViewportSize(viewport);
  test.skip(!(await signInAsDemoModerator(mod)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const headers = { origin: baseURL! }, tag = Math.random().toString(36).slice(2, 10), handle = `bana_${tag}`, all = await Promise.all([0, 1, 2, 3].map(() => browser.newContext({ ignoreHTTPSErrors: true, baseURL, viewport, serviceWorkers: 'block' })));
  const [hc, oc, a1c, a2c] = all;
  try {
    for (const [c, h] of [[hc, handle], [oc, `banb_${tag}`]] as const) expect((await c.request.post('/api/auth/signup', { headers, data: { handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const r = await hc.request.post('/api/posts', { headers, data: { roomId: 'father', body: `synthetic post ${tag}` } }); expect(r.ok(), await r.text()).toBeTruthy(); const { postId } = await r.json();
    expect((await oc.request.post('/api/reports', { headers, data: { kind: 'post', ref: postId, roomId: 'father', reason: 'synthetic' } })).ok()).toBeTruthy();
    const his = await hc.newPage(), admin = await a1c.newPage(), second = await a2c.newPage(), main = his.locator('main');
    const n1 = await signInAsSyntheticAdmin(admin), n2 = await signInAsSyntheticAdmin(second); expect(n1 && n2).toBeTruthy();

    await mod.goto('/moderate?why=e2e'); await mod.locator('article.item', { hasText: `synthetic post ${tag}` }).getByRole('link', { name: 'Read it in its thread' }).click();
    await mod.getByText('Ask for a ban', { exact: true }).click(); await clean(mod);
    const ask = mod.locator('details', { hasText: 'Ask for a ban' }); await ask.getByLabel('The rule he broke').selectOption('other'); await ask.getByLabel('Why a pause').fill('synthetic: third time'); await ask.getByRole('button').click();
    await expect(mod.getByRole('alert')).toContainText('needs a line to him'); await expect(ask.getByLabel('Why a pause')).toHaveValue('synthetic: third time'); // what he wrote is kept
    await ask.getByLabel('A line he reads').fill('You went on after two warnings.'); await ask.getByRole('button').click();
    await expect(mod.getByRole('status')).toContainText('Nothing has changed for him yet'); await expect(mod.locator('main')).toContainText('A ban was asked for. An admin decides it.');
    await mod.getByRole('link', { name: 'Bans' }).click(); const forMod = mod.locator(`[data-ban="${handle}"]`); await expect(forMod).toContainText('Asked by you'); await expect(forMod.getByRole('button', { name: /^Yes/ })).toHaveCount(0); await clean(mod);
    await his.goto('/?screen=home'); expect(new URL(his.url()).pathname).toBe('/'); // still in

    const row = admin.locator(`[data-ban="${handle}"]`);
    await admin.goto('/admin'); await admin.getByRole('link', { name: /^Bans/ }).click(); await expect(row).toContainText('synthetic: third time'); await clean(admin);
    await row.getByRole('button', { name: `Yes, ban him: ${handle}` }).click(); await expect(admin.getByRole('status')).toContainText('He is banned, signed out, and told why.'); await expect(row).toHaveAttribute('data-state', 'holds');

    expect((await (await hc.request.get('/api/me')).json()).signedIn).toBe(false); // out everywhere
    await his.goto('/signin'); await his.locator('input[name="handle"]').fill(handle); await his.locator('input[name="passphrase"]').fill('correct horse battery'); await his.locator('form button').first().click();
    await expect(his).toHaveURL(/\/banned$/); await expect(main).toContainText('You went on after two warnings.'); await expect(main).toContainText('No end date has been set.');
    for (const never of [n1 as string, 'synthetic: third time', 'Mod_demo']) await expect(main).not.toContainText(never);
    await clean(his); await turn(his, 'dark'); await clean(his); await turn(his, 'light');
    // the community is closed on the server; help, his data and his care are not
    for (const p of ['/api/feed', '/api/rooms/father/posts', '/api/dm']) expect((await hc.request.get(p)).status(), p).toBe(403);
    expect((await hc.request.post('/api/posts', { headers, data: { roomId: 'father', body: 'x' } })).status()).toBe(403);
    for (const p of ['/', '/firesides', '/wins', '/grootman']) { await his.goto(p); await expect(his, p).toHaveURL(/\/banned$/); }
    for (const p of ['/help', '/care', '/settings/contact', '/?screen=privacy']) { const g = await hc.request.get(p, { maxRedirects: 0 }); expect(g.status(), p).toBe(200); }
    expect((await hc.request.post('/api/me/export', { headers, data: { passphrase: 'correct horse battery' } })).status(), 'his own data').toBe(200);
    await his.goto('/settings/contact'); await expect(his.locator('main')).toBeVisible();

    await his.goto('/banned'); await his.getByLabel('What should they know?').fill('synthetic: that was not me\nI lost my phone'); await his.getByRole('button', { name: 'Ask for a second look' }).click();
    await expect(his.getByRole('status')).toContainText('Sent.'); await expect(main).toContainText('It has no answer yet.'); await expect(his.getByRole('button', { name: 'Ask for a second look' })).toHaveCount(0);
    await admin.reload(); await expect(row).toContainText('so a different admin answers'); await expect(row.getByRole('button', { name: /^Send the answer/ })).toHaveCount(0);
    const other = second.locator(`[data-ban="${handle}"]`); await second.goto('/moderate/bans'); await expect(other).toContainText('I lost my phone'); await clean(second);
    await other.getByLabel('The ban ends now').check(); await other.getByLabel('Why (he reads this)').fill('synthetic: we believe you'); await other.getByRole('button', { name: /^Send the answer/ }).click();
    await expect(second.getByRole('status')).toContainText('Your answer is sent to him.'); await expect(other).toHaveAttribute('data-state', 'over');
    await his.goto('/banned'); await expect(main).toContainText('The ban was ended.'); await expect(main).toContainText('synthetic: we believe you'); await clean(his);
    expect((await hc.request.post('/api/posts', { headers, data: { roomId: 'father', body: `synthetic back ${tag}` } })).ok()).toBeTruthy();
  } finally { await Promise.all(all.map((c) => c.close())); }
});
