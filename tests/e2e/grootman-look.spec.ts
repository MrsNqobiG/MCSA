import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsSyntheticAdmin } from './targets';

/** F434 (GM-33, GM-44) — a grootman whose role a person ended reads why, asks for a second look, and gets an answer from somebody else. Real screens. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const };
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await settled(page);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
const signUp = async (ctx: BrowserContext, origin: string, handle: string) => {
  const r = await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } });
  expect(r.ok(), 'signup').toBeTruthy();
};

test('he reads why his role ended and asks for a second look; an admin who did not end it answers, and the role is his again', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(90_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`lm_${tag}`, `lg_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1, 2].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg);
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    const [g, a] = await Promise.all([ctxs[1].newPage(), ctxs[2].newPage()]);
    test.skip(!(await signInAsSyntheticAdmin(a)), 'NO SYNTHETIC ADMIN — this test DID NOT RUN');
    await g.goto('/grootman/second-look'); await expect(g).toHaveURL(/\/grootman$/); // nothing of his was ended
    expect((await ctxs[0].request.post('/api/reports', { headers: { origin }, data: { kind: 'member', ref: hg, reason: 'synthetic' } })).ok()).toBeTruthy();
    await a.goto('/admin/grootmen'); const row = a.locator(`[data-paused="${hg}"]`);
    await row.getByText('End his grootman role').click(); await row.getByLabel('Why').fill('He missed four talks'); await row.getByLabel('I am sure').check(); await row.getByRole('button', { name: `End his role: ${hg}` }).click();
    await expect(a.locator(`[data-ended="${hg}"]`)).toContainText('He missed four talks');

    await g.goto('/grootman'); await g.getByRole('link', { name: 'Read why, or ask for a second look' }).click(); await g.waitForURL(/second-look$/);
    await expect(g.locator('main')).toContainText('He missed four talks'); await expect(g.locator('main')).not.toContainText(hm); await clean(g);
    await g.getByLabel('What should they know?').fill('I was in hospital. The team knew.'); await g.getByRole('button', { name: 'Ask for a second look' }).click();
    await expect(g.getByRole('status')).toContainText('You asked on'); await expect(g.locator('main')).toContainText('I was in hospital.'); await clean(g);
    await g.reload(); await expect(g.getByRole('status')).toContainText('You asked on'); await expect(g.getByRole('button', { name: 'Ask for a second look' })).toHaveCount(0);

    // the admin who ended it can't answer: not on the page, and not by sending the form
    await a.goto('/admin/grootmen'); const e = a.locator(`[data-ended="${hg}"]`); await expect(e).toContainText('I was in hospital.'); await expect(e).toContainText('so another admin answers'); await expect(e.getByRole('button', { name: /Send the answer/ })).toHaveCount(0);
    const look = (await db.query('SELECT l.id FROM operational.grootman_looks l JOIN operational.accounts x ON x.id = l.grootman_id WHERE x.handle = $1', [hg])).rows[0].id;
    expect((await ctxs[0].request.post('/admin/grootmen?/look', { headers: { origin }, form: { look, outcome: 'changes', reason: 'x' } })).status()).toBe(403);
    // F510: 21 roles that ended after his, and nobody asked about: he is still on the first page, and the oldest of them can be reached
    await db.query(`WITH n AS (INSERT INTO operational.accounts (handle, pass_hash, role) SELECT $2 || chr(96 + g), 'x', 'member' FROM generate_series(1, 21) g RETURNING id, handle)
      INSERT INTO operational.grootman_step_backs (grootman_id, takes_effect_at, done_at, ended_at, ended_note_enc) SELECT n.id, s.takes_effect_at, s.done_at, s.ended_at + make_interval(secs => 0.001 * ascii(right(n.handle, 1))), s.ended_note_enc FROM n, operational.grootman_step_backs s WHERE s.grootman_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [hg, `lz_${tag}_`]);
    await a.reload(); await expect(a.locator('[data-ended]')).toHaveCount(20); await expect(e).toBeVisible(); const oldest = a.locator(`[data-ended="lz_${tag}_a"]`); await expect(oldest).toHaveCount(0);
    const at = await a.locator('[data-ended]').nth(19).getAttribute('id'); await a.getByRole('link', { name: 'Show older ones' }).click(); await expect(oldest).toHaveCount(1); await expect(a.locator(`[id="${at}"]`)).toBeInViewport(); await expect(e).toBeVisible();
    // the same admin now stands for another one: the role was ended by somebody else
    await db.query('UPDATE operational.grootman_step_backs SET ended_by = (SELECT id FROM operational.accounts WHERE handle = $2) WHERE grootman_id = (SELECT id FROM operational.accounts WHERE handle = $1)', [hg, hm]);
    await a.reload(); await clean(a); await e.getByLabel('The decision changes').check(); await e.getByLabel('Why. He reads this.').fill('He had told us. We were wrong.'); await e.getByRole('button', { name: `Send the answer: ${hg}` }).click();
    await expect(a.getByRole('status').filter({ hasText: 'He can walk with men again' })).toBeVisible(); await expect(a.locator(`[data-ended="${hg}"]`)).toHaveCount(0);

    await g.goto('/?screen=notifs'); await g.getByText('Your second look has an answer').first().click(); await g.waitForURL(/second-look$/);
    await expect(g.getByRole('status')).toContainText('The decision changes.'); await expect(g.locator('main')).toContainText('We were wrong.'); await expect(g.locator('main')).toContainText('it stays paused until that is done'); await clean(g);
    await g.goto('/grootman'); await expect(g.getByRole('heading', { name: 'Your grootman role has ended' })).toHaveCount(0);
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', [`lz_${tag}_%`]); await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});
