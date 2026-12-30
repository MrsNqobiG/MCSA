import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
import { signInAsDemoModerator } from './targets';

/** L988: one very long word in a man's post, in a reason or in a reported name stays on a 320 px screen, also with text at 200%. */
const fits = async (page: Page, where: string) => {
  for (const size of ['100%', '200%']) {
    await page.evaluate((two) => { if (two) document.documentElement.setAttribute('data-access-text', '2'); else document.documentElement.removeAttribute('data-access-text'); }, size === '200%'); // his own text size in Settings (app.css)
    const wide = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main *')].filter((e) => e.getClientRects().length && !e.closest('.sr-only') && (e.getBoundingClientRect().right > innerWidth + 1 || (e.matches('p, h3') && e.scrollWidth > e.clientWidth + 1))).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().right)}/${e.scrollWidth} ${(e.textContent ?? '').trim().slice(0, 30)}`));
    expect.soft(wide, `${where} at ${size}`).toEqual([]);
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${where} at ${size}: the page slides sideways by`).toBeLessThanOrEqual(0);
  }
};

test('one 80-letter word never pushes the safety queue or the reports page past a 320 px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!process.env.PG_URL_OWNER || !(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE: this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  const long = [...randomBytes(80)].map((x) => String.fromCharCode(97 + (x % 26))).join(''), name = long.slice(0, 64), h = 'lw_' + randomBytes(4).toString('hex');
  const man = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, [h])).rows[0].id as string;
  const post = async (covered = false) => (await db.query(`INSERT INTO operational.posts (account_id, room_id, body, covered_at) VALUES ($1, 'father', $2, CASE WHEN $3 THEN now() END) RETURNING id`, [man, long, covered])).rows[0].id as string;
  // dated early: the page lists the oldest first
  const report = (kind: string, ref: string) => db.query('INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, reason, is_demo_target, created_at) VALUES ($1, $2, $3, $4, $5, \'2020-01-01\')', [man, kind, ref, long, kind === 'dm']);
  try {
    const flagged = await post(), hidden = await post(true), reported = await post();
    await db.query(`INSERT INTO operational.post_edits (post_id, account_id, old_body) VALUES ($1, $4, $2), ($3, $4, $2)`, [flagged, long + 'before', reported, man]);
    for (const id of [flagged, hidden]) await db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version) VALUES ($1, $2, 'distress', '{synthetic}', 'lw-synthetic')`, [id, man]);
    await report('post', reported); await report('dm', name);
    await page.goto('/review?why=synthetic'); await expect(page.locator('.body', { hasText: long }).first()).toBeVisible(); await fits(page, '/review');
    await page.goto('/moderate?why=synthetic'); await expect(page.locator('.reason', { hasText: long }).first()).toBeVisible(); await expect(page.getByText(`Target: ${name}`)).toBeVisible(); await fits(page, '/moderate');
  } finally {
    await db.query(`DELETE FROM clinical.review_items WHERE lexicon_version = 'lw-synthetic' AND account_ref = $1`, [man]); await db.query('DELETE FROM operational.reports WHERE reporter_account_id = $1', [man]);
    await db.query('DELETE FROM operational.accounts WHERE id = $1', [man]); await db.end();
  }
});
