import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, turn } from './targets';

/** F443 (A6 on N8) — where words are closed a man can still answer: one sticker, changed, taken back; the author alone reads how many. Real screens at 320 px. */
test('he answers a post without words, changes it, and takes it back; a failed send says so', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000);
  const tag = randomBytes(4).toString('hex'), db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), [h1, h2] = [`p1_${tag}`, `p2_${tag}`];
  const ctxs = await Promise.all([0, 1].map(() => browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', reducedMotion: 'reduce', viewport: { width: 320, height: 640 } }))), headers = { origin: baseURL! };
  try {
    for (const [i, handle] of [h1, h2].entries()) expect((await ctxs[i].request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers })).ok()).toBe(true);
    const id = (await (await ctxs[0].request.post('/api/posts', { data: { roomId: 'father', body: 'synthetic words', repliesClosed: true }, headers })).json()).postId as string;
    const kept = async () => (await db.query('SELECT category FROM operational.post_stickers WHERE post_id = $1', [id])).rows.map((r) => r.category as string);
    const b = await ctxs[1].newPage(), a = await ctxs[0].newPage(), press = (s: string) => b.getByRole('button', { name: s, exact: true }), mine = b.locator('[data-my-sticker]'), author = async (page: Page) => { await page.goto(`/posts/${id}`); return page.locator('[data-counts="own"]'); };
    await b.goto(`/posts/${id}`); await expect(b.locator('[data-replies-locked]')).toBeVisible(); await b.getByText('Answer without words').click();
    await press('Stay standing').click(); await expect(mine).toHaveText('Your sticker: Stay standing'); await expect(press('Stay standing')).toHaveAttribute('aria-pressed', 'true'); expect(await kept()).toEqual(['Stay standing']);
    for (const theme of ['light', 'dark'] as const) {
      await turn(b, theme); await settled(b); expect(await b.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      expect((await new AxeBuilder({ page: b }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
    }
    await press('Celebrate').click(); await expect(mine).toHaveText('Your sticker: Celebrate'); expect(await kept()).toEqual(['Celebrate']);
    await expect(await author(a)).toContainText('1 “Celebrate”'); await expect(a.getByText('Answer without words')).toHaveCount(0); await expect(b.locator('[data-counts]')).toHaveCount(0);

    await b.route('**/api/posts/*/sticker', (r) => r.abort()); await press('Celebrate').click(); await expect(b.getByText(/didn't answer/)).toBeVisible(); await expect(mine).toHaveText('Your sticker: Celebrate'); await b.unroute('**/api/posts/*/sticker');
    await press('Celebrate').click(); await expect(mine).toHaveCount(0); expect(await kept()).toEqual([]); await expect(await author(a)).not.toContainText('Celebrate');
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[h1, h2]]); await db.end(); }
});
