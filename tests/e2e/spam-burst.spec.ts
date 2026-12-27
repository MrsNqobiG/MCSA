import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsDemoModerator } from './targets';

/** F207 (MD-27) — the same advert five times: a moderator sees it on his queue, holds it all with one press, lets one through and removes the rest. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a burst is held with one press, one is let through, the rest are removed and the man is told', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000);
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.setViewportSize({ width: 320, height: 640 });
  test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const headers = { origin: baseURL! }, tag = randomBytes(5).toString('hex'), only = [...randomBytes(8)].map((x) => String.fromCharCode(97 + (x % 26))).join(''), room = `c-${tag}`, name = `Synthetic ${tag}`;
  const sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect();
  const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL, serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
  const up = async () => (await sql.query(`SELECT count(*)::int AS n FROM operational.posts WHERE room_id = $1 AND NOT hidden`, [room])).rows[0].n;
  try {
    await sql.query(`INSERT INTO operational.rooms (id, name, description, tier, community) VALUES ($1, $2, 'synthetic', 'open', true)`, [room, name]);
    expect((await c.request.post('/api/auth/signup', { headers, data: { handle: `sb_${tag}`, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
    const post = async (i: number) => (await c.request.post('/api/posts', { headers, data: { roomId: room, body: `Join the ${only} club ${only} today and double your ${only} money in ${i} days, ask me how` } })).json();
    // L844: the room went straight into the database, and the app looks for new rooms at most every 5 seconds (posts.ts knownRoom). Only that answer is asked again.
    let first = await post(0); for (let n = 0; n < 8 && first.reason === 'bad_room'; n++) { await page.waitForTimeout(1000); first = await post(0); }
    expect(first).toMatchObject({ ok: true }); for (let i = 1; i < 5; i++) expect(await post(i)).toMatchObject({ ok: true });

    await page.goto('/moderate?why=e2e'); await page.getByRole('link', { name: /Many posts that say almost the same/ }).click();
    const found = page.locator('[data-burst="found"]', { hasText: only }), held = page.locator('[data-burst="held"]', { hasText: only });
    await expect(found.getByRole('heading')).toContainText('5 posts by 1 man'); await expect(found).toContainText(name); expect(await up()).toBe(5); await clean(page);
    await found.getByRole('button', { name: /^Hold all/ }).click(); await expect(page.getByRole('status')).toContainText('Held: 5 posts'); expect(await up()).toBe(0);
    await expect(found).toHaveCount(0); await expect(held.locator('li')).toHaveCount(5); await clean(page);

    const his = await c.newPage(); await his.goto('/posts/held'); await expect(his.locator('[data-held="burst"]')).toHaveCount(5); await expect(his.locator('main')).toContainText('almost the same as many other posts'); await clean(his);
    await held.getByRole('button', { name: /^Let it through: post 1 / }).click(); await expect(page.getByRole('status')).toContainText('The other men can see it now'); expect(await up()).toBe(1);
    await held.locator('summary').click(); await held.getByRole('button', { name: /^Remove all/ }).click(); await expect(page.getByRole('alert')).toContainText('pick a rule'); expect(await up()).toBe(1);
    await held.getByLabel('The rule they broke').selectOption('other'); await held.getByLabel('A line to each man').fill('This is an advert.'); await held.getByRole('checkbox').check(); await clean(page);
    await held.getByRole('button', { name: /^Remove all/ }).click(); await expect(page.getByRole('status')).toContainText('Removed: 4 posts'); await expect(held).toHaveCount(0);
    expect((await sql.query(`SELECT state, count(*)::int AS n FROM operational.post_holds h JOIN operational.posts p ON p.id = h.post_id WHERE p.room_id = $1 GROUP BY 1 ORDER BY 1`, [room])).rows).toEqual([{ state: 'approved', n: 1 }, { state: 'removed', n: 4 }]);

    await his.goto('/messages/notices'); await expect(his.locator('[data-notice="removal"]')).toHaveCount(4);
    expect((await c.request.get('/moderate/burst?why=me')).status()).toBe(403);
    await page.goto('/moderate/burst'); await expect(page).toHaveURL(/\/moderate$/); // no reason given: he is asked for one first
  } finally { await c.close(); await sql.query('DELETE FROM operational.rooms WHERE id = $1', [room]).catch(() => {}); await sql.end(); }
});
