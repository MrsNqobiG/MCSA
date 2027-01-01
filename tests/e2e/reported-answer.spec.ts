import { test, expect, type Browser } from '@playwright/test';
import AxeBuilder from './axe';
import { enrolMfaIfAsked, signInAsDemoModerator } from './targets';

/** L1164 (MD-08; operator, 1 Jan 2027: "Yes, and log it"): a moderator who opens a reported reply also reads the post it answered, and the man who wrote that post sees that a moderator read it. */
async function man(browser: Browser, baseURL: string) {
  const c = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } }), handle = 'ra_' + Math.random().toString(36).slice(2, 10);
  const send = async (url: string, data: object) => { const r = await c.request.post(url, { data, headers: { origin: new URL(baseURL).origin } }); expect(r.status(), url).toBe(200); return r.json(); };
  await send('/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
  return { c, handle, send };
}
test('a reported reply comes with the post it answered, and its writer can see that a moderator read it', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const writer = await man(browser, baseURL!), other = await man(browser, baseURL!), reporter = await man(browser, baseURL!), tag = Math.random().toString(36).slice(2, 8);
  const top = await writer.send('/api/posts', { roomId: 'father', body: `what he asked ${tag}` }), re = await other.send('/api/posts', { roomId: 'father', body: `the answer ${tag} ` + 'x'.repeat(80), parentId: top.postId });
  const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { // the sorting job has been past both, and his report is the oldest, so it is on the first page of the list
    await db.query('UPDATE operational.posts SET presort_due = false WHERE id = ANY($1)', [[top.postId, re.postId]]);
    await reporter.send('/api/reports', { kind: 'post', ref: re.postId, roomId: 'father', reason: 'y'.repeat(120) });
    await db.query(`UPDATE operational.reports SET created_at = '1999-01-01' WHERE target_ref = $1`, [re.postId]);
    const m = await (await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 } })).newPage();
    await signInAsDemoModerator(m); await m.goto('/moderate'); await enrolMfaIfAsked(m); await m.goto('/moderate?why=a%20synthetic%20check');
    const item = m.locator('article.item', { hasText: `the answer ${tag}` }); await expect(item.locator('[data-answered]')).toHaveText(`what he asked ${tag}`); await expect(item).toContainText(`A reply to ${writer.handle}, who wrote:`);
    expect((await new AxeBuilder({ page: m }).include('article.item').analyze()).violations).toEqual([]);
    const wide = () => m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); expect(await wide()).toBe(0); // a very long word, in the post and in the reason, never stretches the page
    await item.getByRole('link', { name: 'Read it in its thread' }).click(); await expect(m.locator('main')).toContainText(`the answer ${tag}`); expect(await wide()).toBe(0);
    const his = await writer.c.newPage(); await his.goto('/privacy/access'); await expect(his.locator('main')).toContainText(/moderator/i); await expect(his.locator('main')).not.toContainText(reporter.handle);
  } finally { await db.query(`DELETE FROM operational.reports WHERE target_ref = $1`, [re.postId]); await db.end(); }
});
