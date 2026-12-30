import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { BASE } from './base';
import { waitsHere } from './jobs-kept';
import { letters } from './made-up';
import { settled } from './targets';

/** F498 (GM-48, PR-53, X-42, N59): what he wrote with no signal waits on his phone, encrypted, and goes once. */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const HUDDLE = '/grootman/huddle', NEEDS = 'NO DATABASE — this test DID NOT RUN';
const db = () => new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
const signUp = async (page: Page, handle: string) => {
  await page.context().clearCookies();
  expect((await page.context().request.post(BASE + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin: BASE } })).status()).toBe(200);
};
/** a grootman with one man, in his huddle */
async function grootman(page: Page, pool: pg.Pool) {
  const [man, him] = ['km_' + letters(), 'kg_' + letters()];
  await signUp(page, man); await signUp(page, him);
  await pool.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT x.id, y.id, 'e2e' FROM operational.accounts x, operational.accounts y WHERE x.handle = $1 AND y.handle = $2`, [man, him]);
  await page.goto(HUDDLE); await settled(page);
  return { him, man, main: page.locator('main[data-screen-code="GM-48"]') };
}
const said = async (pool: pg.Pool, body: string) => (await pool.query('SELECT a.handle FROM operational.staff_huddle_words w JOIN operational.accounts a ON a.id = w.account_id WHERE w.body = $1', [body])).rows.map((r) => r.handle);
const write = async (page: Page, body: string) => { const m = page.locator('main'); await m.getByLabel('To the huddle').fill(body); await m.getByRole('button', { name: 'Send to the huddle' }).click(); await expect(m.locator('[data-waiting="1"]')).toContainText(body); };
const gone = async (pool: pg.Pool, ...h: string[]) => { await pool.query('DELETE FROM operational.accounts WHERE handle = ANY($1)', [h]); await pool.end(); };

test('he writes with no signal, goes to another page, and it goes by itself, once', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, NEEDS); const pool = db(), { him, man, main } = await grootman(page, pool), body = 'kept ' + letters();
  try {
    await page.route('**/grootman/huddle?/say', (r) => r.abort());
    await write(page, body); await expect(main.getByLabel('To the huddle')).toHaveValue('');
    await settled(page); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect(await said(pool, body)).toEqual([]);
    // "Not sent yet" names it, without his words
    await page.goto('/settings/waiting'); const list = page.locator('main[data-state="ok"]'); await expect(list).toContainText('your words to the huddle'); await expect(list).not.toContainText(body);
    await page.unroute('**/grootman/huddle?/say');
    await page.goto('/better-man'); // any page
    await expect.poll(() => said(pool, body)).toEqual([him]); await expect.poll(() => waitsHere(page)).toEqual([]);
    await page.goto(HUDDLE); await expect(main.locator('[data-word]').filter({ hasText: body })).toHaveCount(1); await expect(main.locator('[data-waiting="0"]')).toHaveCount(1);
  } finally { await gone(pool, him, man); }
});

test('MCSA had it and only the answer was lost: sent again, it is there once; and one he takes back never goes', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, NEEDS); const pool = db(), { him, man, main } = await grootman(page, pool), [one, two] = ['once ' + letters(), 'back ' + letters()];
  try {
    await page.route('**/grootman/huddle?/say', async (r) => { await r.fetch(); await r.abort(); });
    await write(page, one); expect(await said(pool, one)).toEqual([him]);
    await page.unroute('**/grootman/huddle?/say');
    await main.getByRole('button', { name: 'Send what waits' }).click(); await expect(main.locator('[data-waiting="0"]')).toContainText('What waited on your phone was sent.');
    expect(await said(pool, one)).toEqual([him]); await expect(main.locator('[data-word]').filter({ hasText: one })).toHaveCount(1);
    await page.route('**/grootman/huddle?/say', (r) => r.abort());
    await write(page, two); await main.getByRole('button', { name: 'Take it back' }).click();
    await expect(main.getByLabel('To the huddle')).toHaveValue(two); expect(await waitsHere(page)).toEqual([]);
    await page.unroute('**/grootman/huddle?/say'); await page.reload(); await settled(page); expect(await said(pool, two)).toEqual([]);
  } finally { await gone(pool, him, man); }
});

test("a clear no is told in MCSA's words, and his words can go back in the box", async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, NEEDS); const pool = db(), { him, man, main } = await grootman(page, pool), body = 'no ' + letters();
  try {
    await page.route('**/grootman/huddle?/say', (r) => r.abort()); await write(page, body); await page.unroute('**/grootman/huddle?/say');
    await page.route('**/grootman/huddle?/say', (r) => r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ type: 'failure', status: 400, data: JSON.stringify([{ message: 1 }, 'Keep it shorter. Your words are still here.']) }) }));
    await main.getByRole('button', { name: 'Send what waits' }).click(); await expect(main.locator('[data-waiting="1"]')).toContainText('Keep it shorter.');
    expect(await waitsHere(page)).toEqual([expect.objectContaining({ no: 'Keep it shorter. Your words are still here.' })]);
    await main.getByRole('button', { name: 'Put it back in the box' }).click(); await expect(main.getByLabel('To the huddle')).toHaveValue(body); expect(await waitsHere(page)).toEqual([]);
  } finally { await gone(pool, him, man); }
});

test("somebody else signs in on this phone: it never goes in his name, he never sees it; and a log-out deletes a man's own", async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, NEEDS); const pool = db(), { him, man, main } = await grootman(page, pool), body = 'mine ' + letters(), other = 'ko_' + letters();
  try {
    await page.route('**/grootman/huddle?/say', (r) => r.abort()); await write(page, body); await page.unroute('**/grootman/huddle?/say');
    const mine = await page.context().cookies(); await signUp(page, other); // his sign-in ran out; another man signs in
    await pool.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT x.id, y.id, 'e2e' FROM operational.accounts x, operational.accounts y WHERE x.handle = $1 AND y.handle = $2 ON CONFLICT DO NOTHING`, [him, other]);
    await page.goto(HUDDLE); await settled(page); await expect(main).not.toContainText(body);
    await page.goto('/settings/waiting'); await expect(page.locator('main[data-state="ok"]')).toContainText('Nothing is waiting');
    expect(await said(pool, body)).toEqual([]);
    // the first man is back: it is still his, and it goes in his name
    await page.context().clearCookies(); await page.context().addCookies(mine); await page.goto(HUDDLE); await expect.poll(() => said(pool, body)).toEqual([him]);
    // his own log-out takes what waits with it
    await page.route('**/grootman/huddle?/say', (r) => r.abort()); await write(page, 'last ' + body); expect(await waitsHere(page)).toHaveLength(1);
    await page.goto('/?screen=settings'); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await expect.poll(() => waitsHere(page).catch(() => null)).toEqual([]);
    expect(await said(pool, 'last ' + body)).toEqual([]);
  } finally { await gone(pool, him, man, other); }
});
