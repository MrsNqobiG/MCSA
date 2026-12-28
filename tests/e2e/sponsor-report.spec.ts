import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticAdmin, submitForm } from './targets';
import { letters, madeUpCrew } from './made-up';

/** F368 (N75, SP-05, N78) — one admin sends a sponsor's totals, another agrees and makes the link; the sponsor reads and downloads them signed out, without scripts; the link is stopped. Real screens and database, 320 px. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('two admins, one link, totals and no names', async ({ page, browser, baseURL }) => {
  test.setTimeout(150_000); const VP = { ignoreHTTPSErrors: true, baseURL, viewport: { width: 320, height: 640 } }, ctx = await browser.newContext(VP), two = await ctx.newPage(), tag = letters(), name = `Synthetic Works ${tag}`, first = `A Synthetic Firm ${tag}`;
  await page.setViewportSize({ width: 320, height: 640 }); test.skip(!(await signInAsSyntheticAdmin(page)) || !(await signInAsSyntheticAdmin(two)) || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); let crew = '';
  try {
    const id = (await db.query('INSERT INTO operational.sponsors (name, sessions_per_year, sessions_left) VALUES ($1, 6, 100) RETURNING id', [name])).rows[0].id;
    await db.query('INSERT INTO operational.sponsors (name, sessions_per_year, sessions_left) VALUES ($1, 6, 100)', [first]); // F378: one that stands before it in the list
    await page.goto('/admin/sponsors'); await page.getByRole('link', { name: 'Reports for sponsors' }).click(); await page.waitForURL('**/admin/sponsors/report'); await page.getByLabel('Sponsor').selectOption(id); const q = await page.getByLabel('Which months').inputValue(), day = `${q.slice(0, 4)}-${String(Number(q.slice(6)) * 3 - 1).padStart(2, '0')}-10`;
    await submitForm(page, page.getByRole('button', { name: 'Show', exact: true })); await expect(page.locator('main')).toContainText('Fewer than 10 men have joined, so there is nothing to send.'); await expect(page.getByRole('button', { name: 'Send to a second admin' })).toHaveCount(0);
    await db.query(`WITH m AS (INSERT INTO operational.accounts (handle, role, pass_hash) SELECT 'sq_${tag}_' || i, 'member', 'x' FROM generate_series(1, 25) i RETURNING id, handle), j AS (INSERT INTO operational.sponsor_members (account_id, sponsor_id, captured_at) SELECT id, $1, $2::date FROM m),
      p AS (INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ('sq_${tag}_pro', 'expert', 'x') RETURNING id) INSERT INTO operational.bookings (member_account_id, expert_account_id, starts_at, mode, day, time, status, source) SELECT m.id, p.id, $2::date + make_interval(hours => right(m.handle, 1)::int + 24 * length(m.handle)), 'Video', 'e2e', 'e2e', 'confirmed', 'e2e' FROM m, p WHERE substring(m.handle from '[0-9]+$')::int <= 12`, [id, day]);
    // F399: twelve of them came to a huddle; all 25 had read that huddles are counted
    await db.query(`UPDATE operational.sponsor_members SET told = 2 WHERE sponsor_id = $1`, [id]); crew = await madeUpCrew(db);
    await db.query(`INSERT INTO operational.crew_huddle_presence (crew_id, day, account_id, first_at, last_at) SELECT $1, $2::date, id, $2::date + interval '18 hours', $2::date + interval '19 hours' FROM operational.accounts WHERE handle LIKE $3 ORDER BY handle LIMIT 12`, [crew, day, `sq_${tag}\\_%`]);
    await page.reload(); await expect(page.locator('[data-draft] [data-figure="joined"] dd')).toHaveText('20 or more'); await expect(page.locator('[data-draft] [data-figure="huddles"] dd')).toHaveText('10 or more'); await expect(page.locator('[data-draft] [data-figure="sessions"] dd')).toHaveText('10 or more'); await clean(page);
    await submitForm(page, page.getByRole('button', { name: 'Send to a second admin' })); await expect(page.getByRole('status')).toContainText('A different admin must agree.'); await expect(page.getByRole('button', { name: /^Agree/ })).toHaveCount(0);
    await two.goto('/admin/releases'); await two.getByRole('link', { name: new RegExp(`Sponsor report: ${name}`) }).click(); await expect(two.getByRole('heading', { level: 1 })).toHaveText('Reports for sponsors'); await two.waitForLoadState();
    await submitForm(two, two.getByRole('button', { name: /^Agree/ })); await submitForm(two, two.getByRole('button', { name: 'Make the link' })); await expect(two.getByRole('status')).toContainText(`Copy this link for ${name} now.`); await expect(two.getByRole('heading', { name: `${name}: sent` })).toBeVisible(); const link = new URL((await two.locator('[data-link]').textContent())!.trim()).pathname; await clean(two);
    const out = await browser.newContext({ ...VP, javaScriptEnabled: false, acceptDownloads: true }), s = await out.newPage(); await s.goto(link); await expect(s.getByRole('heading', { level: 1 })).toHaveText(name); await expect(s.locator('[data-figure="joined"] dd')).toHaveText('20 or more'); await expect(s.locator('[data-figure="sessions"] dd')).toHaveText('10 or more');
    expect(await s.content()).not.toContain(`sq_${tag}`); const [file] = await Promise.all([s.waitForEvent('download'), s.getByRole('link', { name: /Download it/ }).click()]), text = readFileSync(await file.path(), 'utf8'); expect(text).toContain('Men who joined with your code: 20 or more'); expect(text).toContain('men who came to a crew huddle in these months: 10 or more'); expect(text).not.toContain(`sq_${tag}`);
    const any = await browser.newContext(VP), v = await any.newPage(); await v.goto(link); await clean(v); await v.goto('/transparency'); await expect(v.locator('[data-out="sponsor"]').first()).toContainText('Totals for a sponsor'); expect(await v.content()).not.toContain(name); await clean(v);
    await submitForm(two, two.getByRole('button', { name: 'Stop the link' })); await expect(two.getByRole('status')).toContainText('does not work any more'); await s.goto(link); await expect(s.locator('main')).toContainText('This link does not work, or not any more.'); expect((await out.request.get(`${link}/file`)).status()).toBe(404); await any.close(); await out.close();
  } finally { await db.query('DELETE FROM operational.sponsors WHERE name = ANY($1)', [[name, first]]); await db.query('DELETE FROM operational.accounts WHERE handle LIKE $1', [`sq_${tag}_%`]); await db.query('DELETE FROM operational.crews WHERE id = $1', [crew]); await db.end(); await ctx.close(); }
});
