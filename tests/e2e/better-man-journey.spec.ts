import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import gbv from '../../config/gbv.v0.json' with { type: 'json' };
import { letters } from './made-up';
import { settled } from './targets';

/** MJ-05 through the real screens: two men in the sensitive Fireside. No replies, only gentle stickers, no counts for others, a rally only after his yes, and nobody outside sees it. */
const ROOM = '[data-screen-label="A10 Room"]', NAME = gbv.room.name;
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) { await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await settled(page); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); }
};

test('two men in the sensitive Fireside: no replies, gentle stickers only, counts for its author alone, and no word of it outside', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(150_000);
  const tag = letters(), [ha, hb, hc] = [`ja_${tag}`, `jb_${tag}`, `jc_${tag}`], words = `I want to do better at home ${tag}`, db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  const ctx = await Promise.all([0, 1, 2].map(() => browser.newContext({ viewport: { width: 320, height: 760 }, ignoreHTTPSErrors: true, serviceWorkers: 'block', reducedMotion: 'reduce', baseURL })));
  try {
    for (const [i, handle] of [ha, hb, hc].entries()) expect((await ctx[i].request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: baseURL! } })).ok()).toBe(true);
    const [a, b, c] = await Promise.all(ctx.map((x) => x.newPage())), room = (p: Page) => p.locator(ROOM), row = (p: Page) => room(p).getByRole('listitem').filter({ hasText: words });
    await a.goto('/?screen=room&room=bmj'); await expect(a.locator('.demo-chip')).toHaveCount(0); await room(a).getByRole('textbox').fill(words); await room(a).getByRole('button', { name: 'Send' }).click(); await expect(row(a).getByRole('button', { name: 'Replies' })).toBeVisible(); await clean(a);
    const saved = (await db.query('SELECT p.id FROM operational.posts p JOIN operational.accounts o ON o.id = p.account_id WHERE o.handle = $1 AND p.room_id = $2', [ha, 'bmj'])).rows; expect(saved).toHaveLength(1); const id = saved[0].id as string;

    // a man who is not in it: not on his Home, and its address opens nothing
    await Promise.all([c.waitForResponse((r) => r.url().endsWith('/api/feed')), c.goto('/?screen=home')]); await settled(c); await expect(c.locator('body')).not.toContainText(words); await c.goto(`/posts/${id}`); await expect(c.locator('main')).toContainText("This post isn't here."); await expect(c.locator('body')).not.toContainText(words);

    // a brother opens the Fireside: he can read it and stand by him, and there is no box to answer in
    await b.goto('/?screen=room&room=bmj'); const join = b.locator('[data-action="joinRoom"]'); await expect(join).toBeVisible(); await expect(b.locator('.demo-chip')).toHaveCount(0); await expect(room(b)).not.toContainText(words); await clean(b); await join.click(); await expect(row(b)).toBeVisible(); await row(b).getByRole('button', { name: 'Replies' }).click(); await b.waitForURL(`**/posts/${id}`); await expect(b.locator('[data-replies-locked]')).toContainText('Replies are closed on this post.'); await expect(b.getByRole('textbox')).toHaveCount(0);
    expect((await ctx[1].request.post('/api/posts', { data: { roomId: 'bmj', body: 'an answer', parentId: id }, headers: { origin: baseURL! } })).ok(), 'nor past the screen').toBe(false);
    const stand = b.locator('[data-action="n8.solidarity"]'); await Promise.all([b.waitForResponse((r) => r.request().method() !== 'GET' && r.url().includes(id)), stand.click()]); await expect(stand).toHaveAttribute('aria-pressed', 'true'); await expect(b.locator('[data-counts]')).toHaveCount(0); await clean(b); await b.reload(); await expect(stand).toHaveAttribute('aria-pressed', 'true');
    await b.locator('[data-action="n8.rally"]').click(); await b.waitForURL(/\/rally\/request/); await clean(b);

    // on the brother's Home the sheet offers the gentle stickers of this Fireside and no other
    await b.goto('/?screen=home'); await b.locator('[data-action="p.open"]', { hasText: words }).locator('xpath=..').locator('[data-action="p.sticker"]').click(); const kinds = b.locator('[data-action="s.pick"]'); await expect(kinds.first()).toBeVisible();
    expect((await kinds.allInnerTexts()).map((x) => x.trim()).sort()).toEqual([...gbv.room.allowedStickerCategories].sort());
    await kinds.filter({ hasText: 'I hear you' }).click(); const sent = b.waitForResponse((r) => r.url().endsWith(`/api/posts/${id}/sticker`)); await b.locator('[data-action="s.send"]').first().click(); expect((await sent).status()).toBe(200);

    // its author: his counts are his own, no rally opened by itself, and what tells him names no Fireside
    await a.goto(`/posts/${id}`); await expect(a.locator('[data-counts="own"]')).toContainText('1 Solidarity'); await clean(a);
    const now = (await db.query('SELECT rally_opened_at, (SELECT count(*)::int FROM operational.posts r WHERE r.parent_id = p.id) AS replies FROM operational.posts p WHERE p.id = $1', [id])).rows[0]; expect(now).toEqual({ rally_opened_at: null, replies: 0 });
    await expect.poll(async () => (await db.query('SELECT count(*)::int AS n FROM operational.notifications n JOIN operational.accounts o ON o.id = n.account_id WHERE o.handle = $1', [ha])).rows[0].n).toBeGreaterThan(0);
    for (const n of (await db.query('SELECT n.text FROM operational.notifications n JOIN operational.accounts o ON o.id = n.account_id WHERE o.handle = $1', [ha])).rows) expect(n.text).not.toContain(NAME);
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[ha, hb, hc]]); await db.end(); for (const x of ctx) await x.close(); }
});
