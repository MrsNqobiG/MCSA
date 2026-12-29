import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { turn } from './targets';

/** F461 (ST-22, PR-45) — a professional asks for his account to be deleted: the man reads that his session is off, and the professional who changes his mind reads what stopped. 320 px, light and dark. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
const post = (page: Page, url: string, body: unknown) => page.evaluate(async ([u, b]) => { const r = await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return r.status; }, [url, body] as const);
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
test('his booked man is told, and coming back he reads that he is off call', async ({ page, browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000);
  const tag = Math.random().toString(36).slice(2, 10), pro = 'sdp_' + tag, man = 'sdm_' + tag, word = 'correct horse battery';
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  const other = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, viewport: { width: 320, height: 640 }, reducedMotion: 'reduce', serviceWorkers: 'block' }), his = await other.newPage();
  try {
    for (const [p, h] of [[page, pro], [his, man]] as const) { await p.goto('/help'); expect(await post(p, '/api/auth/signup', { handle: h, passphrase: word, role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toBe(200); }
    // the test makes him a checked professional who is on call, with one session
    const id = (await db.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE handle = $1 RETURNING id`, [pro])).rows[0].id;
    await db.query('INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true) ON CONFLICT (account_id) DO UPDATE SET active = true', [id]);
    const b = (await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status, decided_at) SELECT id, $1, 'Text', 'Mon 4 Jan', '10:00', now() + interval '30 hours', 'confirmed', now() FROM operational.accounts WHERE handle = $2 RETURNING id`, [id, man])).rows[0].id;

    expect(await post(page, '/api/me/delete', { confirm: 'DELETE', passphrase: word })).toBe(200);
    expect((await db.query('SELECT status FROM operational.bookings WHERE id = $1', [b])).rows[0].status).toBe('declined'); expect((await db.query('SELECT active FROM operational.on_call WHERE account_id = $1', [id])).rows[0].active).toBe(false);
    await expect.poll(async () => JSON.stringify(await (await his.request.get('/api/notifications')).json())).toContain(`${pro} can't make Mon 4 Jan, 10:00 after all. It is not about you.`);

    // he changes his mind
    await page.goto('/signin'); await page.fill('input[name="handle"]', pro); await page.fill('input[name="passphrase"]', word); await page.locator('form button').first().click();
    await expect(page).toHaveURL(/\/settings\/keep-account/); const main = page.locator('main'); await expect(main).toContainText('You came off call and off the duty plan when you asked to delete'); await clean(page);
    await turn(page, 'dark'); await clean(page); await turn(page, 'light');
    await page.getByRole('button', { name: 'Keep my account' }).click(); await expect(page.getByRole('heading', { name: 'Your account stays' })).toBeVisible(); await expect(main).toContainText('Keeping your account does not bring them back.'); await clean(page);
    expect((await db.query('SELECT role, deletion_requested_at FROM operational.accounts WHERE id = $1', [id])).rows[0]).toEqual({ role: 'expert', deletion_requested_at: null });
    // a man who is not on staff reads none of it
    expect(await post(his, '/api/me/delete', { confirm: 'DELETE', passphrase: word })).toBe(200);
    await his.goto('/signin'); await his.fill('input[name="handle"]', man); await his.fill('input[name="passphrase"]', word); await his.locator('form button').first().click();
    await expect(his).toHaveURL(/\/settings\/keep-account/); await expect(his.locator('main')).toContainText('It will be deleted after'); await expect(his.locator('main')).not.toContainText('off call');
  } finally { await db.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [[pro, man]]); await db.end(); await other.close(); }
});
