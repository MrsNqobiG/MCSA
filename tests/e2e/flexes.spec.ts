import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';

/** F439 (X-41) — joining, the team's board, his own part, and leaving. Real screens at 320 px; the team is made up. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const };
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await settled(page);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
const JOIN = 'Join Flexes, my team\'s board', LAST_WEEK = `((date_trunc('week', now() AT TIME ZONE 'Africa/Johannesburg') - interval '4 days') AT TIME ZONE 'Africa/Johannesburg')`;

test('a moderator has no board until he joins, sees the team and never a name, sees his own part, and leaves', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000); await page.setViewportSize(VP.viewport);
  test.skip(!(await signInAsDemoModerator(page)), 'NO DEMO MODERATOR — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), tag = randomBytes(4).toString('hex'); await db.connect();
  const me = (await (await page.request.get('/api/me')).json()).handle as string, mine = (sql: string) => db.query(sql, [me]);
  const wipe = async () => { await mine(`DELETE FROM operational.staff_choices WHERE what = 'flexes' AND account_id = (SELECT id FROM operational.accounts WHERE handle = $1)`); await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', [`fx_${tag}%`]); };
  try {
    await wipe(); await page.goto('/staff/flexes'); await expect(page).toHaveURL(/\/staff\/choices$/);
    const box = page.getByRole('checkbox', { name: JOIN }); await expect(box).not.toBeChecked(); await expect(page.locator('main')).toContainText('never under my name'); await clean(page);
    await box.check(); await page.getByRole('button', { name: 'Save' }).click(); await page.getByRole('link', { name: "Your team's board" }).click(); await expect(page).toHaveURL(/\/staff\/flexes$/);
    await expect(page.getByRole('status')).toHaveText('Nothing to show for the last 4 full weeks.'); await clean(page); // alone: the same words as a team that did nothing

    const wording = (await mine(`SELECT wording FROM operational.staff_choices WHERE what = 'flexes' AND account_id = (SELECT id FROM operational.accounts WHERE handle = $1)`)).rows[0].wording;
    for (let i = 0; i < 3; i++) {
      const id = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'moderator', 'x') RETURNING id`, [`fx_${tag}${i}`])).rows[0].id;
      await db.query(`INSERT INTO operational.staff_choices (account_id, what, yes, wording, said_at) VALUES ($1, 'flexes', true, $2, now() - interval '60 days')`, [id, wording]);
      if (!i) await db.query(`INSERT INTO operational.staff_shifts (account_id, started_at, ended_at, note_enc) VALUES ($1, ${LAST_WEEK} - interval '4 hours', ${LAST_WEEK}, 'x'::bytea)`, [id]);
    }
    await page.reload(); await expect(page.getByRole('status')).toHaveText('Your team: 1 Flex in the last 4 full weeks.'); await expect(page.locator('main')).toContainText('A shift ended with a note for the next person: 1 of 4 weeks'); await expect(page.locator('main')).not.toContainText(tag); await clean(page);
    await page.getByRole('link', { name: 'My record' }).click(); await expect(page.locator('[data-flexes]')).toContainText('A shift ended with a note for the next person: 0 of 4 weeks'); await clean(page); // his own part: he did none

    await page.goto('/staff/flexes'); await page.getByRole('link', { name: 'Leave Flexes: your choices' }).click(); await box.uncheck(); await page.getByRole('button', { name: 'Save' }).click(); await expect(page.getByRole('status')).toHaveText('Saved.'); await expect(page.getByRole('link', { name: "Your team's board" })).toHaveCount(0);
    await page.goto('/staff/flexes'); await expect(page).toHaveURL(/\/staff\/choices$/); await page.goto('/staff/record'); await expect(page.locator('[data-flexes]')).toHaveCount(0);

    // an admin is not asked, and has no board to open
    const boss = await (await browser.newContext({ ...VP, baseURL })).newPage(); expect(await signInAsSyntheticAdmin(boss)).toBeTruthy(); expect((await boss.goto('/staff/flexes'))!.status()).toBe(403);
    await boss.goto('/staff/choices'); await expect(boss.getByRole('checkbox', { name: 'Ask me how the pilot is going' })).toBeVisible(); await expect(boss.getByRole('checkbox', { name: JOIN })).toHaveCount(0); await boss.context().close();
  } finally { await wipe(); await db.end(); }
});

test('a grootman joins on his own page, and his own part is on his record', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000);
  const tag = randomBytes(4).toString('hex'), [hm, hg] = [`fm_${tag}`, `fg_${tag}`], db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), ctx = await browser.newContext({ ...VP, baseURL }), ctx2 = await browser.newContext({ ...VP, baseURL }); await db.connect();
  try {
    for (const [c, handle] of [[ctx, hg], [ctx2, hm]] as const) expect((await c.request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: baseURL! } })).ok()).toBe(true);
    const g = await ctx.newPage(); await g.goto('/grootman/flexes'); await expect(g).toHaveURL(/\/grootman\/choices$/); await expect(g.getByRole('checkbox')).toHaveCount(0); // he walks with nobody
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'e2e' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    await g.goto('/grootman/choices'); await g.getByRole('checkbox', { name: JOIN }).check(); await g.getByRole('button', { name: 'Save' }).click(); await expect(g.locator('.said')).toHaveText('Saved.'); await clean(g);
    await db.query(`UPDATE operational.staff_choices SET said_at = now() - interval '60 days' WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [hg]);
    await db.query(`INSERT INTO operational.grootman_support (grootman_id, talked_on) SELECT id, (${LAST_WEEK} AT TIME ZONE 'Africa/Johannesburg')::date FROM operational.accounts WHERE handle = $1`, [hg]);
    await g.getByRole('link', { name: "Your team's board" }).click(); await g.waitForURL('**/grootman/flexes'); await expect(g.getByRole('status')).toHaveText('Nothing to show for the last 4 full weeks.'); await clean(g); // alone on it
    await g.getByRole('link', { name: "What's recorded about you" }).click(); await g.waitForURL('**/grootman/record'); await expect(g.locator('[data-flexes]')).toContainText('A grootman had a support talk with the team: 1 of 4 weeks'); await clean(g);
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[hm, hg]]); await db.end(); await ctx.close(); await ctx2.close(); }
});
