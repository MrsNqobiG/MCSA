import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';

/** F254 (A16) — without an account, search finds a real event by words in it and opens it; his words never leave the phone; no signal says so. 320 px. */
test('search finds a lesson, talk or event on the phone', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const w = 'zebraword' + Math.random().toString(36).slice(2, 8), box = page.locator('[data-screen-label="A16 Search"] input'), found = page.getByRole('region', { name: 'Lessons, talks and events' });
  const by = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'admin', 'x') RETURNING id`, [`sl_${w.slice(9)}`])).rows[0].id;
  try {
    await db.query(`INSERT INTO operational.events (kind, title, about, host, province, place, starts_at, ends_at, posted_by, code) VALUES ('walk', $1, 'A made-up walk for a test.', 'MCSA test', 'Limpopo', 'A made-up park', now() + interval '2 days', now() + interval '3 days', $2, 'ABCDEF')`, [`Walk ${w}`, by]);
    await page.setViewportSize({ width: 320, height: 640 }); const list = page.waitForResponse('**/api/learn/titles'); await page.goto('/?screen=search'); await list;
    const sent: string[] = []; page.on('request', (r) => { if (r.url().includes('zebra') || r.postData()?.includes('zebra')) sent.push(r.url()); });
    await box.fill(`limpopo ${w}`); await expect(found.getByRole('link')).toHaveCount(1); await expect(found).toContainText('Limpopo'); await expect(page.locator('[data-screen-label="A16 Search"]')).not.toContainText('Nothing matches');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    for (const theme of ['light', 'dark']) { await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished.catch(() => null)))); expect((await new AxeBuilder({ page }).include('[data-screen-label="A16 Search"]').options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); }
    await box.fill('zzqx-nothing'); await expect(found).toHaveCount(0); await expect(page.locator('[data-screen-label="A16 Search"]')).toContainText('Nothing matches');
    await box.fill(w); expect(sent).toEqual([]); await found.getByRole('link').click(); await expect(page).toHaveURL(/\/events\/on\//); await expect(page.getByRole('heading', { level: 1 })).toContainText(w);
    await page.route('**/api/learn/titles', (r) => r.abort()); await page.goto('/?screen=search'); await box.fill(w); await expect(page.getByText('Lessons, talks and events could not be loaded.')).toBeVisible();
  } finally { await db.query('DELETE FROM operational.events WHERE posted_by = $1', [by]); await db.query('DELETE FROM operational.accounts WHERE id = $1', [by]); await db.end(); }
});
