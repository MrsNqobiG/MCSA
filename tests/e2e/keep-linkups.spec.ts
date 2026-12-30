import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { BASE } from './base';
import { letters, madeUpCrew } from './made-up';
import { settled } from './targets';

/** F497 (N36, N12): he asked to delete his account and keeps it after all. The page says that his link-up went off meanwhile. That it goes off, and that the men are told, is in tests/tier1/crew-linkups.test.ts. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
test('he keeps his account and reads that his link-up is off; with none, nothing is said', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const handle = 'kl_' + letters(); let crew = '';
  try {
    expect((await page.request.post('/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).status()).toBe(200);
    const me = (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [handle])).rows[0].id, leave = () => db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [me]);
    const keep = async () => { await page.goto('/settings/keep-account'); await page.getByRole('button', { name: 'Keep my account' }).click(); await expect(page.getByRole('heading', { name: 'Your account stays' })).toBeFocused(); };
    await leave(); await keep(); await expect(page.locator('main')).not.toContainText('link-up');
    crew = await madeUpCrew(db); await db.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 't')`, [crew, me]);
    const post = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', 'made-up') RETURNING id`, [me])).rows[0].id;
    await db.query(`INSERT INTO operational.crew_linkups (post_id, crew_id, starts_at, off_at) VALUES ($1, $2, now() + interval '3 days', now())`, [post, crew]);
    await leave(); await keep(); await expect(page.locator('main')).toContainText('The link-up you planned with your crew was called off when you asked to delete, and the men who said they were coming were told. Plan it again if you still want it.');
    await settled(page); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await db.query('SELECT deletion_requested_at AS d FROM operational.accounts WHERE id = $1', [me])).rows[0].d).toBeNull();
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = $1', [handle]); if (crew) await db.query('DELETE FROM operational.crews WHERE id = $1', [crew]); await db.end(); }
});
