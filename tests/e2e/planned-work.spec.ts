import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsSyntheticAdmin, turn } from './targets';
import { homeThatKnowsHim } from './phone-has';
import { BASE } from './base';

/** F444 (N84) — an admin says when the app is worked on; a man reads it before, during and after, signed in or not. Real screens at 320 px. */
test.describe.configure({ mode: 'serial' });
test('planned, on now, and done: what the admin types is what a man reads', async ({ page: boss, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER || !(await signInAsSyntheticAdmin(boss)), 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(150_000);
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), c = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', reducedMotion: 'reduce', viewport: { width: 320, height: 640 } }), man = await c.newPage();
  await boss.setViewportSize({ width: 320, height: 640 }); await boss.emulateMedia({ reducedMotion: 'reduce' });
  const clean = async (p: Page) => { const plain = await p.locator('[data-plain]').count(); for (const theme of plain ? (['light'] as const) : (['light', 'dark'] as const)) { if (!plain) await turn(p, theme); await settled(p); expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), p.url()).toBe(true); expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${p.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); } };
  // (a plain page has no dark look, on purpose)
  // a phone keeps the answer for two minutes; a man who comes later asks again, so each look here is a new phone's
  const look = async (url: string) => { await man.route('**/api/maintenance', async (r) => { const x = await r.fetch(); await r.fulfill({ response: x, headers: { ...x.headers(), 'cache-control': 'no-store' } }); }); await man.goto(url); return url === '/system/maintenance' ? man.getByRole('status') : man.locator('[data-work]'); };
  const from = boss.locator('input[name="from"]'), tell = boss.getByRole('button', { name: 'Tell the men' }), row = boss.locator('li[data-work]'), at20 = new Date(Date.now() + 22 * 3_600_000).toISOString().slice(0, 16); // F466: in 20 hours, South African time, worked out once: a minute may pass while the test runs
  try {
    await db.query('DELETE FROM operational.planned_work');
    await expect(await look('/system/maintenance')).toHaveText('No work is planned for the next two days.');
    await boss.goto('/admin'); await boss.getByRole('link', { name: 'Planned work on the app' }).click(); await expect(boss.locator('main')).toContainText('Nothing is planned.'); await clean(boss);
    await boss.locator('select[name="what"]').selectOption('sending'); await from.fill('2020-01-01T10:00'); await tell.click(); await expect(boss.getByRole('alert')).toContainText('Pick a time that is not over'); await expect(boss.locator('select[name="what"]')).toHaveValue('sending');
    await from.fill(at20); await tell.click(); await expect(boss.getByRole('status')).toContainText('On the list.'); await expect(row).toHaveCount(1); await expect(row).toContainText('Not started.');
    await from.fill(at20); await tell.click(); await expect(boss.getByRole('alert')).toContainText('Other work is planned in those hours'); await expect(row).toHaveCount(1);

    const page = await look('/system/maintenance'); await expect(page).toContainText('Work on the app is planned. Sending and saving may not work:'); await expect(page).toContainText(at20.slice(11)); await clean(man);
    await expect(await look('/better-man')).toContainText('Work on the app is planned.'); await clean(man); await man.locator('[data-work]').getByRole('link', { name: 'More about this' }).click(); await expect(man).toHaveURL(/\/system\/maintenance$/);

    // F454: and on Home, for a man who is signed in: beside what waits on him, never as something that waits on him
    expect((await man.request.post('/api/auth/signup', { data: { handle: 'wh_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).ok()).toBe(true);
    await homeThatKnowsHim(man);
    const card = man.getByRole('region', { name: 'Today' }), line = card.getByRole('link', { name: /app/ }), home = async () => { await man.goto('/?screen=home'); await expect(card).toHaveAttribute('data-today', 'ok'); };
    await home(); await expect(line).toHaveText(new RegExp(`Work on the app is planned, \\w{3},? ${at20.slice(11)}`)); await expect(card.getByRole('listitem').filter({ hasText: 'app' })).toHaveCount(0);
    for (const theme of ['light', 'dark'] as const) { await turn(man, theme); await settled(man); expect(await man.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); expect((await new AxeBuilder({ page: man }).include('.today-card').options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]); }

    await db.query(`UPDATE operational.planned_work SET starts_at = now() - interval '5 minutes'`); await boss.goto('/staff/status'); await expect(boss.locator('p[data-work="running"]')).toContainText('Work on the app is on now.'); await expect(await look('/system/maintenance')).toContainText('We are working on the app now.');
    await home(); await expect(line).toHaveText('We are working on the app now'); await line.click(); await expect(man).toHaveURL(/\/system\/maintenance$/);
    await boss.goto('/admin/maintenance'); await expect(row).toContainText('On now.'); await clean(boss); await boss.getByRole('button', { name: /^It is done/ }).click(); await expect(boss.getByRole('status')).toContainText('Men now read that it is done.');
    await expect(await look('/system/maintenance')).toHaveText('The work on the app is done.'); await home(); await expect(line).toHaveCount(0);
    await man.unrouteAll(); await man.route('**/api/maintenance', (r) => r.abort()); await man.goto('/system/maintenance'); await expect(man.getByRole('status')).toContainText("We can't say if work is planned just now."); await expect(man.locator('main .help-out a[href="/help"]')).toBeVisible();
    await man.goto('/better-man'); await expect(man.getByText('Your Plans and journal work offline')).toBeVisible(); await expect(man.locator('[data-work]')).toHaveCount(0); // nothing is said when we could not look
  } finally { await db.query('DELETE FROM operational.planned_work'); await db.end(); await c.close(); }
});

/** The page promises that what he sends while the app is down waits and goes by itself. Messages: dm.spec.ts. Check-ins: sync-honest-states.spec.ts. Posts: here. */
test('a post he shares while the server fails is kept on his phone, and goes once when the work is done', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 760 });
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), tag = Math.random().toString(36).slice(2, 10), words = 'work is on ' + tag, landed = async () => (await db.query('SELECT 1 FROM operational.posts WHERE body = $1', [words])).rowCount;
  try {
    expect((await page.request.post('/api/auth/signup', { data: { handle: 'wk_' + tag, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).ok()).toBe(true); await homeThatKnowsHim(page);
    const home = page.locator('[data-screen-label="A4 Home feed"]'), box = page.locator('[data-screen-label="A5 Composer + routing"]'); await page.waitForLoadState('networkidle');
    let tries = 0; await page.route('**/api/posts', (r) => { tries++; return r.fulfill({ status: 500, json: { message: 'Internal Error' } }); });
    await home.locator('[data-action="goComposer"]').click(); await box.getByRole('textbox').fill(words); await box.locator('[data-action="r.pick"]').first().click(); await box.locator('[data-action="v.pick"]', { hasText: 'Trusted' }).click(); await box.locator('[data-action="share"]').click();
    await expect(page.locator('[data-host-screen="queued"]')).toContainText('Saved on this phone, not sent yet'); expect(tries).toBeGreaterThan(0); expect(await landed()).toBe(0);
    await page.unroute('**/api/posts'); await page.goto('/?screen=home'); await expect.poll(landed, { timeout: 20_000 }).toBe(1); await expect(home.locator('.post', { hasText: words })).toHaveCount(1);
  } finally { await db.end(); }
});
