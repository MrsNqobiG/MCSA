import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, signInAsSyntheticExpert } from './targets';

/** F426 — MS-05: every control on a conversation's info page does its job, and the server holds it. X-37: a professional gets the alerts row. 320 px. */
const clean = async (page: Page) => {
  await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`), page.url()).toEqual([]);
};
test.use({ viewport: { width: 320, height: 640 }, contextOptions: { reducedMotion: 'reduce' } });

test('MS-05: where they met, mute, receipts, report, worried, block, the blocked list and unblock, all from one page', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' }), headers = { origin: baseURL! }, tag = Math.random().toString(36).slice(2, 10), me = `ci_${tag}`, bro = `cb_${tag}`;
  const ask = async (who: 'me' | 'bro', url: string, data: object) => { const r = await (who === 'me' ? page.request : ctx.request).post(url, { headers, data }); expect(r.ok(), `${url} ${await r.text()}`).toBeTruthy(); return r.json(); };
  try {
    for (const [who, handle] of [['me', me], ['bro', bro]] as const) await ask(who, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    await ask('me', '/api/posts', { roomId: 'father', body: 'me one' }); const { postId } = await ask('me', '/api/posts', { roomId: 'father', body: 'me two' }); await ask('bro', '/api/posts', { roomId: 'father', body: 'an answer', parentId: postId });
    const { requestId } = await ask('me', '/api/dm/requests', { handle: bro, note: 'first line' }), { threadId } = await ask('bro', `/api/dm/requests/${requestId}`, { say: 'yes' }), info = `/messages/${threadId}/info`;
    const row = (name: string | RegExp) => page.getByRole('navigation', { name: 'This conversation' }).getByRole(name === 'Report a rule break' ? 'button' : 'link', { name }), go = async (name: string | RegExp, to: string) => { await page.goto(info); await row(name).click(); await page.waitForURL(to); };
    const got = async (url: string) => (await page.request.get(url)).json();

    await page.goto(`/messages/${threadId}`); await page.locator(`a[href="${info}"]`).first().click(); await page.waitForURL('**/info');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(bro); await expect(page.locator('main')).toContainText('Met in a Fireside'); await clean(page);
    await go('Mute or unmute', '**/safety/mute**'); await page.getByRole('button', { name: `Mute ${bro}` }).click(); await expect(page.getByText(`${bro} is muted. He is not told.`)).toBeVisible(); expect((await got('/api/mutes')).muted).toEqual([bro]);
    await go('Read receipts', '**/messages/receipts'); await page.getByRole('switch').click(); await page.getByRole('button', { name: 'Turn off' }).click(); await expect(page.getByRole('switch')).not.toBeChecked(); await expect.poll(async () => (await got('/api/dm/receipts')).on).toBe(false);
    await go("I'm worried about him", '**/worried'); await expect(page.locator('main a[href="/help"]').first()).toBeVisible();
    await page.goto(info); await row('Report a rule break').click(); await page.locator('.cats .cat').first().click(); await page.locator('.rep textarea').fill('synthetic: he asked me for money'); await page.getByRole('button', { name: 'Send report' }).click();
    await expect(page.locator('[data-screen-code="MS-15"]')).toBeVisible(); await page.getByRole('button', { name: 'Close' }).last().click();
    await go(`Block ${bro}`, '**/safety/block**'); await page.locator('[data-action="n10.block"]').click(); await page.getByRole('alertdialog').getByRole('button', { name: /block/i }).click(); await expect(page.getByRole('heading', { name: `@${bro} is blocked` })).toBeVisible();
    await go('Blocked list', '**/settings/blocked'); await expect(page.locator('main')).toContainText(bro);
    await go(`You blocked ${bro}. Unblock`, '**/settings/blocked/unblock**'); await page.locator('[data-action="ms14.unblock"]').click(); await expect(page.getByRole('heading', { name: `${bro} is unblocked` })).toBeVisible();
    await page.goto(info); await expect(row(`Block ${bro}`)).toBeVisible(); await expect(row('See his profile')).toHaveAttribute('href', new RegExp(bro));
    // somebody else's conversation tells him nothing
    const third = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' });
    try { expect((await third.request.post('/api/auth/signup', { headers, data: { handle: `cc_${tag}`, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy(); const t = await third.newPage(); await t.goto(info); await expect(t.locator('main')).toContainText("We can't find that conversation."); await expect(t.locator('main')).not.toContainText(bro); } finally { await third.close(); }
  } finally { await ctx.close(); }
});

test('X-37: a professional finds reading, alerts and his desk on one page, and may skip it', async ({ page }) => {
  test.skip(!(await signInAsSyntheticExpert(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await page.goto('/staff/choices'); await page.getByRole('link', { name: 'Make it work for you' }).click(); await page.waitForURL('**/staff/comfort'); await clean(page);
  await page.getByRole('link', { name: 'Phone alerts' }).click(); await page.waitForURL('**/expert/alerts'); await page.goBack();
  await page.getByRole('link', { name: /^Skip for now/ }).click(); await page.waitForURL('**/expert');
});
