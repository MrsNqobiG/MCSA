import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { BASE } from './base';
import { letters } from './made-up';
import { settled } from './targets';

/** F489 (MJ-18, L1): more open crews and more lessons than one page. He is told there are more, gets them, keeps his place, and can open the last one. The made-up ones sort last, so tests beside this one see what they always see. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const clean = async (page: import('@playwright/test').Page) => { await settled(page); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); };

test('every open crew can be reached', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const w = letters(), mod = 'lm_' + w;
  try {
    expect((await page.request.post('/api/auth/signup', { data: { handle: 'lw_' + w, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).status()).toBe(200);
    const by = (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'moderator', 'x') RETURNING id`, [mod])).rows[0].id;
    await db.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute, held_by)
      SELECT 'k-' || left(md5($1 || i), 10), 'Zz ' || $1 || ' ' || chr(96 + i / 26 + 1) || chr(97 + i % 26), 'fatherhood', 'English', 'Evening', 'open', translate(upper(left(md5($1 || 'c' || i), 8)), '01', 'YZ'), 't', 0, 960, $2 FROM generate_series(1, 51) i`, [w, by]);
    await page.goto('/crews/browse'); const cards = page.locator('[data-crew]'), more = page.getByRole('button', { name: 'Show more crews' }), last = page.getByRole('region', { name: `Zz ${w} bz` });
    await expect(cards).toHaveCount(50); await expect(last).toHaveCount(0); await clean(page);
    await page.route('**/api/crews/open?*', (r) => r.abort()); await more.click(); await expect(page.getByRole('alert')).toContainText('did not come'); await expect(cards).toHaveCount(50); await page.unroute('**/api/crews/open?*');
    await more.focus(); await page.keyboard.press('Enter'); await expect(cards.nth(50).getByRole('link')).toBeFocused(); await expect(page.getByText('did not come')).toHaveCount(0);
    for (let n = 0; n < 5 && !(await last.count()); n++) { const had = await cards.count(); await more.click(); await expect.poll(() => cards.count()).toBeGreaterThan(had); }
    await last.getByRole('link', { name: 'Read the charter' }).click(); await expect(page).toHaveURL(/\/crews\/charter\?crew=k-/);
  } finally { await db.query(`DELETE FROM operational.crews WHERE name LIKE $1`, [`Zz ${w} %`]); await db.query('DELETE FROM operational.accounts WHERE handle = $1', [mod]); await db.end(); }
});

test('every lesson can be reached', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const w = letters(), pro = 'lp_' + w;
  try {
    const by = (await db.query(`INSERT INTO operational.accounts (handle, role, expert_status, pass_hash) VALUES ($1, 'expert', 'verified', 'x') RETURNING id`, [pro])).rows[0].id;
    await db.query(`INSERT INTO operational.pro_lessons (author_id, title, body, sources, status, signed_at, live_at) SELECT $1, 'Old lesson ' || $2 || ' ' || chr(96 + i / 26 + 1) || chr(97 + i % 26), repeat('Made-up words. ', 40), 'Made-up source', 'live', now(), timestamptz '2001-06-01' - (i || ' days')::interval FROM generate_series(1, 101) i`, [by, w]);
    await page.goto('/better-man/lessons'); const rows = page.locator('main.less li'), older = page.getByRole('link', { name: 'Show older lessons' }), last = page.getByRole('link', { name: new RegExp(`Old lesson ${w} dx`) });
    await expect(rows).toHaveCount(100); await expect(last).toHaveCount(0); await older.click();
    await expect(last).toBeVisible(); await expect(older).toHaveCount(0); await expect(rows.nth(99)).toBeInViewport(); await clean(page); // he goes on where he was
    await last.click(); await expect(page.getByRole('heading', { name: new RegExp(`Old lesson ${w} dx`) })).toBeVisible();
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = $1', [pro]); await db.end(); }
});
