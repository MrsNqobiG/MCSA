import { randomUUID } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticAdmin } from './targets';

/** F381 (N65) — a deletion that did not happen is on the admin's home and on the page, in numbers; nothing says who. 320 px, light and dark. */
test('an admin sees a deletion that did not happen, and it goes when it is done', async ({ page }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  test.skip(!(await signInAsSyntheticAdmin(page)) || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const clean = async (p: Page) => {
    expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  };
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), id = randomUUID(), handle = `dp_${id.slice(0, 8)}`; await db.connect();
  const n = async (k: string) => Number(await page.locator(`[data-n="${k}"] dd`).textContent()), late = async () => ((await page.locator('[data-late]').count()) ? Number(await page.locator('[data-late]').getAttribute('data-late')) : 0);
  try {
    await page.goto('/admin/rights'); await expect(page.getByRole('heading', { name: 'Deletions men asked for in the app' })).toBeVisible(); const before = { waiting: await n('waiting'), late: await late() }; await clean(page);
    await db.query(`INSERT INTO operational.accounts (id, handle, pass_hash, role, deletion_requested_at) VALUES ($1, $2, 'x', 'member', now() - interval '2 days')`, [id, handle]);
    await page.reload(); expect([await n('waiting'), await late()]).toEqual([before.waiting + 1, before.late]);
    await db.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = $1`, [id]);
    await page.goto('/admin'); await page.getByRole('region', { name: 'Waiting for you' }).getByRole('link', { name: /^Data requests .*did not happen/ }).click();
    await expect(page.locator('[data-late]')).toContainText('The app tries again every hour'); expect(await late()).toBe(before.late + 1); expect(await page.content()).not.toContain(handle); await clean(page);
    await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await page.reload(); await expect(page.locator('html[data-theme="dark"]')).toHaveCount(1); await expect(page.locator('[data-late]')).toHaveCount(1); await clean(page);
    await db.query('DELETE FROM operational.accounts WHERE id = $1', [id]); await page.reload(); expect(await late()).toBe(before.late);
  } finally { await db.query('DELETE FROM operational.accounts WHERE id = $1', [id]); await db.end(); }
});
