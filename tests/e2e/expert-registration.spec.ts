import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticExpert } from './targets';

/** F253 (PR-05) — a professional reads his own registration check: due, then what was found. 320 px, large text, no script needed; nobody else gets in. */
test('due now, then what the admin found and when the next one is', async ({ page, browser, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const handle = await signInAsSyntheticExpert(page); test.skip(!handle || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const other = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }); expect((await other.request.get('/expert/registration')).status()).not.toBe(200); await other.close();
  const clean = async () => { expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]); };
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const id = (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [handle])).rows[0].id, main = page.locator('main');
  try {
    await page.goto('/expert'); await page.getByRole('link', { name: 'Your registration check' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your registration check'); await expect(main).toContainText('every 6 months'); await clean();
    await db.query(`INSERT INTO operational.register_checks (account_id, checked_by, result, note, note_shown, checked_at) VALUES ($1, $1, 'changed', 'A synthetic note.', true, now() + interval '1 second')`, [id]);
    await page.reload(); await expect(main).toContainText('Something on the register had changed.'); await expect(main).toContainText('What the admin wrote: A synthetic note.'); await expect(main).toContainText('Your next check is due on'); await expect(main).toContainText('Nothing changes by itself'); await clean();
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; }); await clean(); await page.getByRole('link', { name: 'Write to the team' }).click(); await expect(page).toHaveURL(/\/settings\/contact$/);
  } finally { await db.query('DELETE FROM operational.register_checks WHERE account_id = $1', [id]); await db.end(); }
});
