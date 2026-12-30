import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { letters } from './made-up';
import { signInAsSyntheticExpert } from './targets';
const SHAPE = ['0' + '1'.repeat(2), '1'.repeat(3), '1'.repeat(4)].join(' '); // the shape of a phone number, never a real one

/** F261 (PR-40): a professional finds a rally nobody qualified has written on, answers it where men read it, and pins a resource. Synthetic people. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
test('he answers a waiting rally, a brother reads it at once, and it no longer waits; then a pin goes up and comes off', async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 320, height: 640 });
  const handle = await signInAsSyntheticExpert(page); test.skip(!handle, 'NO DATABASE — this test DID NOT RUN');
  const sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect();
  const c = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 } }), headers = { origin: baseURL! }, tag = letters(); // F465: letters only; eight digits by chance look like a phone number, and the pin is rightly refused
  try {
    expect((await c.request.post('/api/auth/signup', { headers, data: { handle: `er_${tag}`, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
    const post = (await (await c.request.post('/api/posts', { headers, data: { roomId: 'father', body: `Rally words ${tag}` } })).json()).postId as string;
    await sql.query(`UPDATE operational.posts SET rally_opened_at = now() - interval '500 days', rally_answer = 'yes' WHERE id = $1`, [post]); // as a moderator opens it (tests/tier1/rally.test.ts); long ago, so it is on the first page

    await page.goto('/expert/rallies'); const row = page.locator(`[data-rally="${post}"]`); await expect(row).toContainText('Nobody has written yet.'); await expect(page.locator('main')).not.toContainText(tag); await clean(page); // neither his name nor his words
    await row.getByRole('link').click(); const rally = page.locator('[data-screen-label="A12 Rally moment"]'); await expect(rally).toContainText(`Rally words ${tag}`);
    await rally.getByPlaceholder('Say something to him, bra').fill(`A small step ${tag}`); await rally.locator('[data-action="sendComment"]').click(); await expect(rally.locator('.words')).toContainText(`A small step ${tag}`);
    await expect.poll(async () => (await sql.query('SELECT count(*)::int n FROM operational.posts WHERE parent_id = $1', [post])).rows[0].n).toBe(1);
    const view = await (await c.request.get(`/api/rally/${post}`)).json(), word = (view.words ?? view.rally?.words)[0]; expect(word).toMatchObject({ handle, body: `A small step ${tag}`, pending: false }); expect(word.badge).toBeTruthy();
    await page.goto('/expert/rallies'); await expect(row).toHaveCount(0);

    const name = `Synthetic guide ${tag}`; await page.getByLabel('Fireside').selectOption({ label: 'Fatherhood' });
    await page.getByLabel('Its name').fill(`Call ${SHAPE}`); await page.getByRole('button', { name: 'Pin it' }).click(); await expect(page.getByRole('alert')).toContainText('looks like a phone number'); await expect(page.getByLabel('Its name')).toHaveValue(`Call ${SHAPE}`);
    await page.getByLabel('Its name').fill(name); await page.getByLabel('Link (you can leave this out)').fill('https://example.org/guide'); await page.getByRole('button', { name: 'Pin it' }).click(); await expect(page.getByRole('status').first()).toContainText('Pinned.');
    const pinned = async () => JSON.stringify(await (await c.request.get('/api/rooms/father/about')).json()).includes(name); expect(await pinned()).toBe(true);
    await clean(page); await page.locator(`[data-pin="${name}"]`).getByRole('button').click(); await expect(page.getByRole('status').first()).toContainText('Taken off.'); expect(await pinned()).toBe(false);
  } finally { await c.close(); await sql.end(); }
});
test('only a checked professional opens it', async ({ request, browser, baseURL }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const c = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  expect((await c.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: 'er_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
  expect((await c.request.get('/expert/rallies')).status()).toBe(403); await c.close();
});
test('from the notice to the rally: his own words and the brothers\', never a sample; a rally that is gone or did not load says so', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const c = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 } }), page = await c.newPage(), headers = { origin: baseURL! }, tag = randomBytes(5).toString('hex');
  test.skip(!(await (await c.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect();
  try {
    expect((await c.request.post('/api/auth/signup', { headers, data: { handle: 'ro_' + tag, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
    const post = (await (await c.request.post('/api/posts', { headers, data: { roomId: 'father', body: `Stand with me ${tag}` } })).json()).postId as string, rally = page.locator('[data-screen-label="A12 Rally moment"]');
    await page.goto(`/?screen=rally&post=${post}`); await expect(rally.getByRole('status')).toHaveText('This rally is not open, or its post is gone.'); await expect(rally.getByPlaceholder('Say something to him, bra')).toHaveCount(0); await clean(page);
    await sql.query(`UPDATE operational.posts SET rally_opened_at = now(), rally_answer = 'yes' WHERE id = $1`, [post]);
    await page.goto(`/posts/${post}`); await page.getByRole('link', { name: 'A rally is open. Read it, or write a word' }).click(); await expect(rally).toContainText(`Stand with me ${tag}`); await expect(rally.locator('.cmt')).toHaveCount(0);

    await page.route('**/api/rally/*', (r) => r.abort()); await page.goto(`/?screen=rally&post=${post}`); await expect(rally.getByRole('status')).toContainText("didn't load"); await expect(rally.locator('.cmt')).toHaveCount(0);
    await page.unroute('**/api/rally/*'); await rally.getByRole('button', { name: 'Try again' }).click(); await expect(rally).toContainText(`Stand with me ${tag}`); await expect(rally.getByPlaceholder('Say something to him, bra')).toBeVisible();
  } finally { await c.close(); await sql.end(); }
});
