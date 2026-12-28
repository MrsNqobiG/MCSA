import { randomBytes } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { signInAsSyntheticAdmin, submitForm } from './targets';

/**
 * F384 through the real screens (HP-24, HP-25, SP-04). The general pool belongs to everybody, and other tests book at the same time, so it is
 * set here far above what any test uses. The state where it is empty is proven in tests/tier1/session-pools.test.ts, on a database of its own.
 */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const clean = async (page: Page) => {
  await page.waitForLoadState();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
const join = (p: Page, h: string, role: 'member' | 'expert') => p.evaluate(async ([x, r]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: r, acks: [true, true, true], consents: [true, false, false, false] }) })).status, [h, role]);

test('his sponsor pays for the first, the general pool for the next, and when both are used he is told so and nothing is booked', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(120_000);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  const tag = randomBytes(4).toString('hex'), man = `sp_${tag}`, pro = `se_${tag}`, name = `Synthetic Works ${tag}`;
  const ctx = await browser.newContext({ baseURL, viewport: { width: 320, height: 640 } }), ad = await ctx.newPage();
  const id = async (h: string) => (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [h])).rows[0].id as string;
  const book = async (time: string) => {
    await page.goto('/?screen=experts'); await page.locator('[data-screen-label="A22 Find an expert"] button', { hasText: pro }).click();
    await page.getByRole('button', { name: 'Book a session' }).click(); await page.getByRole('button', { name: 'Text' }).click();
    await page.locator('[data-action="bd.pick"]').nth(3).click(); await page.getByRole('button', { name: time }).click();
    const sent = page.waitForResponse((r) => r.url().endsWith('/api/bookings') && r.request().method() === 'POST'); await page.getByRole('button', { name: 'Confirm session' }).click();
    return (await sent).status();
  };
  const paid = async () => (await db.query(`SELECT COALESCE(s.name, 'general') AS by FROM operational.booking_funding f JOIN operational.bookings b ON b.id = f.booking_id LEFT JOIN operational.sponsors s ON s.id = f.sponsor_id WHERE b.member_account_id = $1 ORDER BY f.captured_at`, [await id(man)])).rows.map((r) => r.by);
  try {
    await page.goto('/help'); expect(await join(page, pro, 'expert')).toBe(200); await db.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE handle = $1`, [pro]); await db.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band) VALUES ($1, 'Social worker', '5-10') ON CONFLICT DO NOTHING`, [await id(pro)]);
    await page.context().clearCookies(); await page.goto('/help'); expect(await join(page, man, 'member')).toBe(200);

    test.skip(!(await signInAsSyntheticAdmin(ad)), 'NO ADMIN — this test DID NOT RUN');
    await ad.goto('/admin/sponsors'); await ad.getByLabel('Sessions left in the general pool, not counting the ones already booked').fill('100000'); await ad.getByLabel('For each man a year, from the general pool (1 to 52)').fill('52');
    await ad.getByRole('button', { name: 'Save the general pool' }).click(); await expect(ad.locator('#desk-said')).toHaveText('The general pool is saved.');
    await expect(ad.locator('[data-general]')).toContainText('52 sessions a man a year. At least'); await clean(ad);

    const sponsor = (await db.query(`INSERT INTO operational.sponsors (name, sessions_per_year, sessions_left, starts_on, ends_on) VALUES ($1, 1, 40, current_date - 2, current_date + 400) RETURNING id`, [name])).rows[0].id;
    await db.query('INSERT INTO operational.sponsor_members (account_id, sponsor_id) VALUES ($1, $2)', [await id(man), sponsor]);
    expect(await book('10:00')).toBe(200); expect(await paid()).toEqual([name]);
    expect(await book('12:00')).toBe(200); expect(await paid()).toEqual([name, 'general']);
    await page.goto('/bookings'); await expect(page.getByText(`Free to you. Paid by ${name}.`, { exact: true })).toBeVisible(); await expect(page.getByText('Free to you.', { exact: true })).toBeVisible();
    await ad.reload(); await expect(ad.locator('section', { hasText: name }).locator('[data-left]')).toContainText('At least 30 left. It was set to 40');

    // the rest of his year, had already: in the year the day he picks falls in
    const at = (await db.query('SELECT max(starts_at) AS at FROM operational.bookings WHERE member_account_id = $1', [await id(man)])).rows[0].at as Date, year = new Date(at.getTime() + 2 * 3_600_000).getUTCFullYear();
    await db.query(`WITH b AS (INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) SELECT $1, $2, 'Call', 'Mon 1', '10:00', make_timestamptz($3, 2, 1, 8, 0, 0, 'UTC') + make_interval(days => n), 'confirmed' FROM generate_series(1, 51) n RETURNING id) INSERT INTO operational.booking_funding (booking_id) SELECT id FROM b`, [await id(man), await id(pro), year]);
    expect(await book('14:00')).toBe(400); await page.waitForURL(`**/bookings/sessions?for=${year}`);
    const main = page.locator('main'); await expect(main).toContainText('That session was not booked.'); await expect(main).toContainText(`You have used your free sessions for ${year}`);
    await expect(main).toContainText(`You have used or booked 1 of 1 in ${year}.`); await expect(main).toContainText(`You have used or booked 52 of 52 in ${year}.`); await expect(main.getByRole('link', { name: 'Help now' })).toBeVisible();
    expect((await db.query(`SELECT count(*)::int AS n FROM operational.bookings WHERE member_account_id = $1 AND status = 'requested'`, [await id(man)])).rows[0].n).toBe(2);
    for (const theme of ['light', 'dark']) { await page.evaluate((x) => document.documentElement.setAttribute('data-theme', x), theme); await clean(page); }

    // he cancels one: it is his again
    await db.query(`DELETE FROM operational.bookings WHERE member_account_id = $1 AND day = 'Mon 1'`, [await id(man)]); // deleted, not cancelled: their places go with no man on them
    await page.goto(`/bookings/sessions?for=${year}`); await expect(main).toContainText(`You have used or booked 1 of 52 in ${year}.`); await expect(main.getByRole('link', { name: 'Book a session' })).toBeVisible();
  } finally {
    // the pool stays: taking it away here would pull it from under the same test in another browser
    await db.query('DELETE FROM operational.sponsors WHERE name = $1', [name]); await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[man, pro]]);
    await ctx.close(); await db.end();
  }
});
