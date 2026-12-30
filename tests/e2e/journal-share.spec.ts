import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';
import { signInAsSyntheticExpert, submitForm } from './targets';

/** F361 (PR-48, PR-49, BM-33, BM-34) — asked for journal entries: he picks one, cuts a line, sees what goes, sends it, and stops it. Real screens. */
const clean = async (page: Page) => {
  await page.waitForLoadState();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('only the words he picked leave his phone, and he can close them again', async ({ page, browser, baseURL }) => {
  test.setTimeout(180_000); await page.setViewportSize({ width: 320, height: 640 });
  const expert = await signInAsSyntheticExpert(page); test.skip(!expert || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const mc = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce', ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block' }), origin = new URL(baseURL!).origin, handle = 'js_' + randomBytes(4).toString('hex');
  const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try {
    expect((await mc.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } })).ok()).toBeTruthy();
    await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) SELECT m.id, e.id, 'Text', 'Thu 18', '10:00', now() - interval '1 day', 'confirmed' FROM operational.accounts m, operational.accounts e WHERE m.handle = $1 AND e.handle = $2`, [handle, expert]);
    const m = await mc.newPage(), posted: string[] = []; m.on('request', (r) => { if (r.method() !== 'GET') posted.push(decodeURIComponent((r.postData() ?? '').replace(/\+/g, ' ').replace(/%(?![0-9a-f]{2})/gi, '%25'))); });
    await m.goto('/journal'); const write = async (t: string) => { await m.locator('#entry').fill(t); await m.getByRole('button', { name: 'Save to this phone' }).click(); await expect(m.locator('li .text').first()).toHaveText(t); };
    await write('synthetic private line'); await write('synthetic good week KEEPOUT');
    await page.goto('/expert/journal'); await clean(page); await page.getByLabel('Who').selectOption({ label: handle }); await page.getByLabel('What for').fill('synthetic: how your weeks went'); await submitForm(page, page.getByRole('button', { name: 'Ask him' }));
    await expect(page.getByRole('status')).toContainText('Asked. He decides.'); await expect(page.locator('main')).toContainText('He has not answered.');

    await m.goto('/journal/send'); await expect(m.locator('main')).toContainText('synthetic: how your weeks went'); await clean(m);
    await m.getByRole('button', { name: `Choose entries for ${expert}` }).click(); await m.getByRole('checkbox').first().check(); await m.getByRole('textbox').fill('synthetic good week'); await clean(m);
    await m.getByRole('button', { name: 'See what you send' }).click(); await expect(m.locator('main')).toContainText('synthetic good week'); await expect(m.locator('main')).not.toContainText('KEEPOUT'); const go = m.getByRole('button', { name: `Send to ${expert}` }); await expect(go).toBeDisabled(); await expect(m.locator('main')).toContainText('Nobody reads it straight away.'); await clean(m);
    await m.getByRole('checkbox').check(); await go.click(); await expect(m.getByRole('status')).toContainText('Sent.'); await clean(m);
    expect(posted.join(' ')).toContain('synthetic good week'); expect(posted.join(' ')).not.toMatch(/KEEPOUT|synthetic private line/);

    await page.goto('/expert/journal'); await page.getByRole('link', { name: handle }).click(); await expect(page.locator('main')).not.toContainText('synthetic good week'); const mine = page.url();
    await submitForm(page, page.getByRole('button', { name: 'Open what he sent' })); await expect(page.locator('[data-entry]')).toContainText('synthetic good week'); await clean(page);
    await m.goto('/privacy/access'); await expect(m.locator('main')).toContainText('opened journal entries you sent');
    await m.goto('/journal/send'); await m.getByRole('button', { name: 'Stop sharing my journal' }).click(); await expect(m.getByRole('status')).toContainText('Stopped.'); await expect(m.locator('main')).toContainText('Closed to them.'); await clean(m);
    await page.goto(mine); await expect(page.locator('main')).toContainText('There is nothing you can open here.'); await expect(page.getByRole('button', { name: 'Open what he sent' })).toHaveCount(0);
  } finally { await db.end(); await mc.close(); }
});
