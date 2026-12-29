import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled } from './targets';

/** F436 (GM-12) — a man and his grootman write to each other; once they don't walk together both can still read, and neither can write. Real screens. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const };
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await settled(page);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
const signUp = async (ctx: BrowserContext, origin: string, handle: string) => {
  const r = await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } });
  expect(r.ok(), 'signup').toBeTruthy();
};
const LINE = 'If tonight is heavy, Help is one tap away.';

test('his grootman writes first, he answers; when the pairing ends they can read it and not write', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`vm_${tag}`, `vg_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg);
    const [man, g] = await Promise.all(ctxs.map((c) => c.newPage()));
    const pair = (await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id`, [hm, hg])).rows[0].id as string;
    const t = (await db.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by) SELECT LEAST(m.id, g.id), GREATEST(m.id, g.id), g.id FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2 RETURNING id`, [hm, hg])).rows[0].id as string;

    await g.goto(`/messages/${t}`);
    await expect(g.getByText('Your grootman match')).toBeVisible(); await expect(g.getByText('Nothing here yet. Say hello.')).toBeVisible(); await expect(g.getByText(LINE)).toBeVisible();
    await expect(g.getByRole('link', { name: 'Plan a time to talk' })).toHaveAttribute('href', `/grootman/check-in/${pair}`); await expect(g.getByRole('link', { name: 'Set him a task' })).toHaveAttribute('href', `/grootman/task/${pair}`);
    await clean(g);
    await g.getByLabel(`Message ${hm}`).fill('synthetic: sharp, how is the week?'); await g.getByRole('button', { name: 'Send', exact: true }).click(); await expect(g.locator('#dm-write')).toHaveText('Sent.');

    await man.goto(`/messages/${t}`);
    await expect(man.getByText('synthetic: sharp, how is the week?')).toBeVisible(); await expect(man.getByText('Your grootman match')).toBeVisible();
    await expect(man.getByRole('link', { name: 'Set him a task' })).toHaveCount(0); // only a grootman sets one
    await man.getByLabel(`Message ${hg}`).fill('synthetic: better'); await man.getByRole('button', { name: 'Send', exact: true }).click(); await expect(man.locator('#dm-write')).toHaveText('Sent.');
    await man.getByRole('link', { name: 'Plan a time to talk' }).click(); await expect(man).toHaveURL(new RegExp(`/grootman/check-in/${pair}`)); await expect(man.locator('main')).toContainText(hg);

    // the pairing ends while he has the page open, with words in the box: refused, and the words stay
    await man.goto(`/messages/${t}`); await man.getByLabel(`Message ${hg}`).fill('synthetic: one more thing');
    await db.query(`UPDATE operational.mentorship SET status = 'ended' WHERE id = $1`, [pair]);
    await man.getByRole('button', { name: 'Send', exact: true }).click(); await expect(man.locator('#dm-write')).toContainText("You two don't walk together right now");
    expect((await db.query('SELECT count(*)::int n FROM operational.dm_messages WHERE thread_id = $1', [t])).rows[0].n).toBe(2);
    for (const p of [man, g]) {
      await p.goto(`/messages/${t}`);
      await expect(p.getByText("You two don't walk together right now, so you can't write here. You can still read what you two wrote.")).toBeVisible();
      await expect(p.getByText('synthetic: better')).toBeVisible(); await expect(p.getByRole('button', { name: 'Send', exact: true })).toHaveCount(0);
      for (const gone of ['Plan a time to talk', 'Set him a task']) await expect(p.getByRole('link', { name: gone })).toHaveCount(0);
      await expect(p.getByText(LINE)).toHaveCount(0); await clean(p);
    }
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});
