import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';
import { signInAsSyntheticExpert, submitForm } from './targets';

/** F364 (PR-52, BM-41) — he finishes a tool, sees the count, sends it; his professional opens it; he stops it. Real screens. */
const clean = async (page: Page) => {
  await page.waitForLoadState();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('only the numbers he saw leave his phone, and he can close them again', async ({ page, browser, baseURL }) => {
  test.setTimeout(180_000); await page.setViewportSize({ width: 320, height: 640 });
  const expert = await signInAsSyntheticExpert(page); test.skip(!expert || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const mc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce', ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' }), origin = new URL(baseURL!).origin, handle = 'tu_' + randomBytes(4).toString('hex');
  const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try {
    expect((await mc.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } })).ok()).toBeTruthy();
    await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) SELECT m.id, e.id, 'Text', 'Thu 18', '10:00', now() - interval '1 day', 'confirmed' FROM operational.accounts m, operational.accounts e WHERE m.handle = $1 AND e.handle = $2`, [handle, expert]);
    const m = await mc.newPage(), posted: string[] = []; m.on('request', (r) => { if (r.method() !== 'GET') posted.push(decodeURIComponent((r.postData() ?? '').replace(/\+/g, ' ').replace(/%(?![0-9a-f]{2})/gi, '%25'))); });
    await m.goto('/better-man/share-tools'); await expect(m.locator('main')).toContainText('there is nothing to send'); await clean(m);
    await m.goto('/better-man/tools/grounding/after'); await m.getByRole('button', { name: 'Not really' }).click(); await expect(m.locator('main')).toHaveAttribute('data-kept', 'yes');
    await m.goto('/better-man/tools/patterns'); await m.getByRole('link', { name: 'Show a professional how often you use each tool' }).click(); await expect(m.getByRole('heading', { name: 'This is what you send' })).toBeVisible();
    await expect(m.locator('[data-tool="grounding"]')).toContainText('1 of 12'); await clean(m); const go = m.getByRole('button', { name: 'Send', exact: true }); await expect(go).toBeDisabled(); posted.length = 0;
    await m.getByLabel('Send it to').selectOption({ label: `${expert}` }); await m.getByRole('checkbox').check(); await go.click(); await expect(m.getByRole('status')).toContainText('Sent.'); await expect(m.locator('main')).toContainText('They can open it.'); await clean(m);
    expect(posted.join(' ')).toContain('"tool":"grounding"'); expect(posted.join(' ')).not.toContain('Not really');

    await page.goto('/expert/bookings'); await page.getByRole('link', { name: 'Tools men used' }).click(); await page.getByRole('link', { name: handle }).click(); await expect(page.getByRole('heading', { name: 'Tools he used' })).toBeVisible(); await expect(page.locator('table')).toHaveCount(0); await clean(page); const mine = page.url();
    await submitForm(page, page.getByRole('button', { name: 'Open what he sent' })); await expect(page.locator('[data-tool="grounding"]')).toContainText('1 of 12'); await expect(page.locator('main')).toContainText('Too few to show over time.'); await clean(page);
    await m.goto('/privacy/access'); await expect(m.locator('main')).toContainText('opened the tool count you sent');
    await m.goto('/better-man/share-tools'); await m.getByRole('button', { name: 'Stop sharing my tools' }).click(); await expect(m.getByRole('status')).toContainText('Stopped.'); await expect(m.locator('main')).toContainText('Closed to them.'); await clean(m);
    await page.goto(mine); await expect(page.locator('main')).toContainText('There is nothing you can open here.'); await expect(page.getByRole('button', { name: 'Open what he sent' })).toHaveCount(0);
  } finally { await db.end(); await mc.close(); }
});
