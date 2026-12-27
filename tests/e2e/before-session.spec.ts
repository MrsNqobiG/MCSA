import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';
import { signInAsSyntheticExpert, submitForm } from './targets';

/** F363 (PR-25) — from his sessions to the checklist; it does not start with a line open; then it is written down. Real screens. */
const clean = async (page: Page) => {
  await page.waitForLoadState();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a session starts only when every line is ticked, and he can see that it started', async ({ page }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 });
  const expert = await signInAsSyntheticExpert(page); test.skip(!expert || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), handle = 'bs_' + randomBytes(4).toString('hex'); await db.connect();
  try {
    const man = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, [handle])).rows[0].id;
    const id = (await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) SELECT $1, id, 'Text', 'Thu 18', '10:00', now() + interval '10 minutes', 'confirmed' FROM operational.accounts WHERE handle = $2 RETURNING id`, [man, expert])).rows[0].id;
    await page.goto('/expert/bookings'); await clean(page); await page.getByRole('link', { name: `Before you start: ${handle}` }).click(); await expect(page.getByRole('heading', { name: 'Before the session' })).toBeVisible(); await clean(page);
    const lines = page.getByRole('checkbox'), go = page.getByRole('button', { name: 'Start the session' }), n = await lines.count(); expect(n).toBe(5);
    for (let i = 0; i < n - 1; i++) await lines.nth(i).check();
    // the browser's own check is switched off: the server says no by itself, and his ticks stay
    await page.evaluate(() => { document.querySelector('main form')!.setAttribute('novalidate', ''); }); await submitForm(page, go);
    await expect(page.getByRole('alert')).toContainText('Not every line is ticked.'); await expect(lines.first()).toBeChecked(); await expect(lines.nth(n - 1)).not.toBeChecked(); await clean(page);
    expect((await db.query('SELECT 1 FROM clinical.session_starts WHERE booking_ref = $1', [id])).rowCount).toBe(0);
    await lines.nth(n - 1).check(); await submitForm(page, go); await expect(page.getByRole('heading', { name: 'The session has started' })).toBeVisible(); await clean(page);
    expect((await db.query('SELECT first_time, cardinality(ticked) AS n FROM clinical.session_starts WHERE booking_ref = $1', [id])).rows).toEqual([{ first_time: true, n }]);
    await page.goto('/expert/bookings'); await expect(page.getByRole('link', { name: `Started. Open it: ${handle}` })).toBeVisible();
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = $1', [handle]); await db.end(); }
});
