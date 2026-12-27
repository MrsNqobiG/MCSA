import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator } from './targets';

/** L978 on real screens: one report, a held post and a burst that the review queue has. No rule is offered, a cover is, and nothing lands on the man. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a report, a held post and a burst with the review queue are covered, never decided with a rule', async ({ page }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!process.env.PG_URL_OWNER || !(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), h = 'rd_' + randomBytes(4).toString('hex'), w = [...randomBytes(8)].map((x) => String.fromCharCode(97 + (x % 26))).join(''); await db.connect();
  const man = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, [h])).rows[0].id as string, ids: string[] = [];
  const post = async (body: string) => { const id = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', $2) RETURNING id`, [man, body])).rows[0].id as string; ids.push(id); return id; };
  const flag = (id: string) => db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version) VALUES ($1, $2, 'distress', '{synthetic}', 'rd-synthetic')`, [id, man]);
  const only = async (id: string) => (await db.query('SELECT covered_at IS NOT NULL AS covered, hidden FROM operational.posts WHERE id = $1', [id])).rows[0];
  try {
    const one = await post(`${h} reported`); await flag(one); const rep = (await db.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, room_id, reason) VALUES ((SELECT id FROM operational.accounts WHERE role = 'member' AND handle <> $2 LIMIT 1), 'post', $1, 'father', 'synthetic') RETURNING id`, [one, h])).rows[0].id;
    await page.goto(`/moderate/report/${rep}?why=synthetic`); await expect(page.getByRole('heading', { name: 'With the review queue' })).toBeVisible(); await expect(page.locator('select')).toHaveCount(0); await expect(page.getByText('Ask for a ban')).toHaveCount(0); await clean(page);
    await page.getByRole('button', { name: 'Cover it for now' }).click(); await expect(page.getByRole('status')).toContainText('Only he sees it now'); expect(await only(one)).toEqual({ covered: true, hidden: false });

    const two = await post(`${h} held`); await flag(two); await db.query('UPDATE operational.posts SET hidden = true WHERE id = $1', [two]); await db.query(`INSERT INTO operational.post_holds (post_id, kind) VALUES ($1, 'link')`, [two]);
    await page.goto('/moderate/held?why=synthetic'); const card = page.locator('article', { hasText: `${h} held` }); await expect(card).toContainText('with the review queue'); await expect(card.locator('select')).toHaveCount(0); await expect(card.getByRole('button', { name: /^Let it through/ })).toBeVisible(); await clean(page);
    await card.getByRole('button', { name: /^Cover it for now/ }).click(); await expect(page.getByRole('status')).toContainText('Nothing is held against him'); await expect(card).toHaveCount(0); expect(await only(two)).toEqual({ covered: true, hidden: false });

    const five: string[] = []; for (let i = 0; i < 6; i++) five.push(await post(`Join the ${w} club ${w} today and double your ${w} money in ${i} days, ask me how to start`)); await flag(five[0]);
    await page.goto('/moderate/burst?why=synthetic'); const up = page.locator('[data-burst="found"]', { hasText: w }); await expect(up).toContainText('The review queue has 1 post of these'); await clean(page);
    await up.getByRole('button', { name: /^Hold all/ }).click(); await expect(page.getByRole('status')).toContainText('Held: 5 posts.'); await expect(page.getByRole('status')).toContainText('Left up: 1 post'); expect(await only(five[0])).toEqual({ covered: false, hidden: false });
    await flag(five[1]); await page.goto('/moderate/burst?why=synthetic'); const held = page.locator('[data-burst="held"]', { hasText: w }); await held.getByText(/^Remove all of held/).click(); await expect(held.getByLabel(/^I have read them/)).toBeVisible(); await expect(held).toContainText('Remove 4 posts.'); await clean(page);
    await held.getByRole('button', { name: /^Cover it for now/ }).click(); await expect(page.getByRole('status')).toContainText('Covered.'); expect(await only(five[1])).toEqual({ covered: true, hidden: false });
    expect((await db.query('SELECT 1 FROM operational.staff_notices WHERE account_id = $1', [man])).rowCount).toBe(0);
  } finally {
    await db.query(`DELETE FROM clinical.review_items WHERE lexicon_version = 'rd-synthetic' AND account_ref = $1`, [man]); await db.query('DELETE FROM operational.reports WHERE target_ref = ANY($1)', [ids]);
    await db.query('DELETE FROM operational.accounts WHERE id = $1', [man]); await db.end();
  }
});
