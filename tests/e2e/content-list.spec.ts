import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';
import { awardNamesAlone, letters } from './made-up';
import crews from '../../config/crews-community.v0.json' with { type: 'json' };

/** F373 (N70) — an admin finds an event he can call off, and a lesson that waits for him, from one list, and gets to the page that changes it. Real screens and database, 320 px. */
test('one list of what men can read, and the way to each', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 640 }); test.skip(!(await signInAsSyntheticAdmin(page)) || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), tag = letters(); await db.connect();
  try {
    const pro = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, 'expert', 'x', 'verified') RETURNING id`, [`cl_${tag}`])).rows[0].id;
    const lesson = async (title: string, status: string) => db.query(`INSERT INTO operational.pro_lessons (author_id, title, body, sources, status, signed_at, updated_at) VALUES ($1, $2, 'Made-up words.', 'Made-up source', $3, CASE WHEN $3 = 'draft' THEN NULL ELSE now() END, '2001-01-01')`, [pro, title, status]);
    await lesson(`Ready ${tag}`, 'approved'); await lesson(`Secret draft ${tag}`, 'draft'); await db.query(`INSERT INTO operational.events (kind, title, about, host, starts_at, ends_at) VALUES ('talk', $1, 'Made-up words here.', 'Made-up host', now() + interval '3000 days', now() + interval '3001 days')`, [`Talk ${tag}`]);
    await page.goto('/admin'); await page.getByRole('link', { name: 'What men can read' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('What men can read');
    await expect(page.locator('li[data-item]', { hasText: `Ready ${tag}` })).toContainText(`Lesson, by cl_${tag}`); expect(await page.content()).not.toContain(`Secret draft ${tag}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    await page.getByRole('link', { name: `Ready ${tag}` }).click(); await expect(page).toHaveURL(/\/admin\/lessons\/[0-9a-f-]{36}$/); await expect(page.locator('main')).toContainText(`Ready ${tag}`);
    await page.goto('/admin/content?stage=live'); await page.getByLabel('Which kind').selectOption('event'); await page.getByRole('button', { name: 'Show', exact: true }).click(); await expect(page).toHaveURL(/kind=event/); await expect(page.locator('li[data-item]').first()).toContainText(`Talk ${tag}`); await expect(page.locator('li[data-item]:not([data-kind="event"])')).toHaveCount(0);
    await page.getByRole('link', { name: 'Show every kind' }).click(); await expect(page).not.toHaveURL(/kind=/); await page.goto('/admin/content?stage=made-up&kind=made-up&page=99999'); await expect(page.locator('main')).toContainText('Nothing on this page.');
    // F405 (AD-10): each award name says who decided and when; one nobody read says that
    const done = await awardNamesAlone(), [yes, no, unread] = crews.crews.awardNames, row = (n: string) => page.locator('[data-award-names] li', { hasText: n }), kept = (await db.query('SELECT name, ok, decided_by FROM operational.crew_award_names')).rows;
    try {
      await db.query('DELETE FROM operational.crew_award_names'); for (const [n, ok] of [[yes, true], [no, false]] as const) await db.query('INSERT INTO operational.crew_award_names (name, ok, decided_by) VALUES ($1, $2, $3)', [n, ok, ok ? pro : null]);
      await page.goto('/admin/content'); await expect(row(yes)).toContainText(`In use, by cl_${tag}`); await expect(row(no)).toContainText('Left out, by somebody who no longer works here'); await expect(row(unread)).toContainText('Not read yet'); await expect(page.locator('[data-award-names] li')).toHaveCount(crews.crews.awardNames.length);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    } finally { await db.query('DELETE FROM operational.crew_award_names'); for (const k of kept) await db.query('INSERT INTO operational.crew_award_names (name, ok, decided_by) VALUES ($1, $2, $3)', [k.name, k.ok, k.decided_by]); await done(); }
    const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }), m = await c.newPage(); if (await signInAsDemoModerator(m)) expect((await c.request.get('/admin/content')).status()).toBe(403); await c.close();
  } finally { await db.query('DELETE FROM operational.events WHERE title = $1', [`Talk ${tag}`]); await db.query('DELETE FROM operational.accounts WHERE handle = $1', [`cl_${tag}`]); await db.end(); }
});
