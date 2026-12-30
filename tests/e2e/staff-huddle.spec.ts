import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsDemoModerator } from './targets';

/** F203 (GM-48, X-42, N59) — the staff huddles through the real screens: written, answered, skipped, taken down, and read by the others who serve. */
test.use({ viewport: { width: 320, height: 640 } });
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await settled(page);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
test('a grootman and a moderator each have their own huddle, and share one', async ({ page: g, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(150_000);
  const tag = randomBytes(4).toString('hex'), [hg, hm] = ['hg_' + tag, 'hm_' + tag], db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), origin = baseURL!;
  const ctx = await browser.newContext({ baseURL: origin, viewport: { width: 320, height: 640 } }), m = await ctx.newPage();
  try {
    for (const h of [hm, hg]) {
      await g.context().clearCookies();
      expect((await g.context().request.post(origin + '/api/auth/signup', { data: { handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } })).ok()).toBe(true);
    }
    expect((await g.goto('/grootman/huddle'))!.status()).toBe(403); // he walks with nobody yet
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT x.id, y.id, 'e2e' FROM operational.accounts x, operational.accounts y WHERE x.handle = $1 AND y.handle = $2`, [hm, hg]);
    await g.goto('/grootman/support'); await g.getByRole('link', { name: "Open the grootmen's huddle" }).click();
    const main = g.locator('main[data-screen-code="GM-48"]');
    await expect(main).toContainText('We lift men, so men can lift each other, and South Africa rises with them.');
    await main.getByRole('button', { name: 'Skip this month' }).click(); await expect(main).toContainText('You skipped this month. Only you can see that.');
    await main.getByRole('button', { name: 'Show me the question' }).click();
    await main.getByLabel('Your answer').fill('round ' + tag); await main.getByRole('button', { name: 'Send my answer' }).click(); await expect(main).toContainText("You answered this month's question.");
    // the signal is gone: his words wait on the phone, encrypted, and he is not told they went (F498; more in tests/e2e/kept-huddle.spec.ts)
    const say = main.getByLabel('To the huddle'), send = main.getByRole('button', { name: 'Send to the huddle' });
    await g.context().setOffline(true); await say.fill('hello ' + tag); await send.click();
    await expect(main.locator('[data-waiting="1"]')).toContainText('hello ' + tag); await expect(main.locator('[data-waiting]').getByRole('status')).toContainText('kept on your phone, encrypted'); await expect(say).toHaveValue('');
    await g.context().setOffline(false); await expect(main.locator('[data-waiting="0"]')).toContainText('What waited on your phone was sent.');
    await g.reload(); await expect(main.locator('[data-word]').filter({ hasText: 'hello ' + tag })).toHaveCount(1); await expect(main.locator('[data-word]').filter({ hasText: 'round ' + tag })).toContainText('On the question:');
    await clean(g);
    // the huddle for everyone who serves: a moderator reads him, and takes the words down
    await g.getByRole('link', { name: 'Huddle for everyone who serves' }).click();
    const all = g.locator('main[data-screen-code="X-42"]'); await all.getByLabel('To the huddle').fill('shared ' + tag); await all.getByRole('button', { name: 'Send to the huddle' }).click(); await expect(all.getByRole('status')).toContainText('Sent.');
    await signInAsDemoModerator(m); expect((await m.goto('/grootman/huddle'))!.status()).toBe(403); expect((await m.goto('/expert/huddle'))!.status()).toBe(403);
    await m.goto('/moderate/huddle'); await expect(m.locator('main[data-screen-code="N59"]')).toContainText('Only moderators read this.'); await clean(m);
    await m.getByRole('link', { name: 'Huddle for everyone who serves' }).click();
    const row = m.locator('[data-word]').filter({ hasText: 'shared ' + tag }); await expect(row).toContainText('Grootman');
    await row.getByText('Take this down').click(); await row.getByRole('button', { name: `Erase the words ${hg} said` }).click();
    await expect(m.getByRole('status')).toContainText('Taken down. The words are erased.');
    await g.reload(); await expect(all).toContainText('Someone in the huddle took this down because it could point to a man.'); await expect(all).not.toContainText('shared ' + tag);
    expect((await db.query(`SELECT 1 FROM operational.staff_huddle_words WHERE body = $1`, ['shared ' + tag])).rowCount).toBe(0);
  } finally { await ctx.close(); await db.end(); }
});
