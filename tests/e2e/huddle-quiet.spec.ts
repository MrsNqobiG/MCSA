import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { letters } from './made-up';
import { settled, signInAsSyntheticAdmin } from './targets';
import { onOneDay, saNow } from './sa-midnight';

test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 320, height: 640 } });
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
/** F389 (GM-16): four men, one came. Only the man who opens reads that it is quiet, and he can close it early. Synthetic men. */
test('a quiet huddle: the man who opens is told, no other man is, and the charter is one press away', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO OWNER DATABASE — this test DID NOT RUN'); await onOneDay(test, 90_000);
  // the line comes ten minutes in, and a huddle can't have begun yesterday: just after midnight, wait until one that began today is that old
  const young = 11 * 60_000 - (saNow().getTime() % 86_400_000); if (young > 0) { test.setTimeout(120_000 + young); await new Promise((r) => setTimeout(r, young)); }
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), headers = { origin: baseURL! }; await db.connect();
  const all = await Promise.all([0, 1, 2, 3].map(() => browser.newContext({ ignoreHTTPSErrors: true, baseURL, reducedMotion: 'reduce', viewport: { width: 320, height: 640 } })));
  try {
    const id = 'k-' + randomBytes(5).toString('hex'), name = 'Crew ' + letters(7), sa = saNow(), minute = Math.max(0, sa.getUTCHours() * 60 + sa.getUTCMinutes() - 15), code = letters(8).toUpperCase().replace(/[ILO]/g, 'A');
    const mod = (await db.query(`SELECT id FROM operational.accounts WHERE handle = 'Mod_demo'`)).rows[0].id;
    await db.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, code, status, held_by, charter_version, huddle_weekday, huddle_minute) VALUES ($1, $2, 'skills', 'isiZulu', 'Sunday afternoons (16:00)', $3, 'open', $4, 'v0', $5, $6)`, [id, name, code, mod, sa.getUTCDay(), minute]);
    await db.query(`INSERT INTO operational.rooms (id, name, description, minors, sensitive, tier, held_by) VALUES ($1, $2, 'A crew', false, true, 'crew', $3)`, [id, name, mod]);
    for (const c of all) {
      const handle = 'hq_' + randomBytes(5).toString('hex');
      expect((await c.request.post('/api/auth/signup', { headers, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).status()).toBe(200);
      await db.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) SELECT $1, id, 'v0' FROM operational.accounts WHERE handle = $2`, [id, handle]);
      await db.query(`INSERT INTO operational.room_members (room_id, account_id) SELECT $1, id FROM operational.accounts WHERE handle = $2`, [id, handle]);
    }
    const mine = await Promise.all(all.map(async (c) => (await (await c.request.get(`/api/crews/${id}/huddle`)).json()).huddle)), at = mine.findIndex((h) => h.opener?.me); expect(at).toBeGreaterThanOrEqual(0); expect(mine.map((h) => h.quiet).filter(Boolean)).toHaveLength(1);
    const o = await all[at].newPage(); await o.goto(`/crews/${id}/huddle`); await expect(o.locator('[data-quiet]')).toContainText('Not many men are here yet.'); await clean(o);
    const other = await all[(at + 1) % 4].newPage(); await other.goto(`/crews/${id}/huddle`); await expect(other.locator('[data-opener]')).toBeVisible(); await expect(other.locator('[data-quiet]')).toHaveCount(0);
    await o.getByRole('link', { name: "The crew's charter" }).click(); await expect(o).toHaveURL(new RegExp(`/crews/charter\\?crew=${id}`)); await expect(o.getByRole('heading', { level: 1 })).toBeVisible(); await clean(o);
    await o.goto(`/crews/${id}/huddle`); await o.getByRole('button', { name: 'Close the huddle' }).click(); await expect(o.locator('main')).toHaveAttribute('data-huddle', 'ended'); await expect(o.locator('[data-quiet]')).toHaveCount(0);
  } finally { await Promise.all(all.map((c) => c.close())); await db.end(); }
});
/** F389 (N72): each road in, from the staff list. */
test('an admin finds how each kind of person is brought in', async ({ page }) => {
  test.skip(!(await signInAsSyntheticAdmin(page)), 'NO DATABASE — this test DID NOT RUN');
  for (const [link, url] of [['Invite a moderator', '/admin/invites'], ['Partners', '/admin/partners'], ['Professionals waiting for a check', '/verify']] as const) {
    await page.goto('/admin/access'); const part = page.locator('[data-part="bring-in"]'); await expect(part).toContainText('There is no way to apply yet.');
    await part.getByRole('link', { name: link }).click(); await expect(page).toHaveURL(new RegExp(url)); await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  await page.goto('/admin/access'); await clean(page);
});
