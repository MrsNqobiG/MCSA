import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert, submitForm } from './targets';

/** F350 (PR-23): the professional says they did not meet, the man reads it without blame, and it can be taken back. 320 px. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('we did not meet: said, read by the man, taken back', async ({ browser, baseURL }) => {
  test.setTimeout(90_000); const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const, baseURL: origin }, ec = await browser.newContext(VP), mc = await browser.newContext(VP);
  const { default: pg } = await import('pg'), db = process.env.PG_URL_OWNER ? new pg.Client({ connectionString: process.env.PG_URL_OWNER }) : null;
  try {
    const e = await ec.newPage(), m = await mc.newPage(), pro = await signInAsSyntheticExpert(e); test.skip(!pro || !db, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); await db!.connect();
    const man = 'nm_' + Math.random().toString(36).slice(2, 10); expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle: man, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    await db!.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) SELECT m.id, e.id, 'Text', 'Mon', '08:00', now() - interval '2 hours', 'confirmed' FROM operational.accounts m, operational.accounts e WHERE m.handle = $1 AND e.handle = $2`, [man, pro]);
    await e.goto('/expert/bookings'); await clean(e); await submitForm(e, e.getByRole('button', { name: `We did not meet: ${man}` })); await expect(e.getByRole('status')).toContainText('He is told'); await expect(e.locator('main')).toContainText('You did not meet.'); await clean(e);
    await m.goto('/bookings'); await expect(m.locator('main')).toContainText('You did not meet. Nothing is held against you.'); await clean(m);
    await submitForm(e, e.getByRole('button', { name: `We did meet: ${man}` })); await expect(e.getByRole('status')).toContainText('counts as a session again'); await m.reload(); await expect(m.locator('main')).toContainText('This time has passed.');
  } finally { await db?.end(); await ec.close(); await mc.close(); }
});
