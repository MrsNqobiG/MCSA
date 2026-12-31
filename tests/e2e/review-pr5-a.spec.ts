import { test, expect, type Browser, type Page } from '@playwright/test';
import pg from 'pg';
import fs from 'node:fs';
import { hintKept } from './kept-on-phone';

/** F131: faults found by the supervisor's review of PR 5 (25 Dec 2026), each held by a test that failed first. */
const send = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [method, path, body] as const);
async function man(browser: Browser, baseURL: string) {
  const ctx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
  const page = await ctx.newPage();
  await page.goto('/help');
  const handle = 'rv_' + Math.random().toString(36).slice(2, 10);
  expect((await send(page, 'POST', '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  return { ctx, page, handle };
}
const asked = async (postId: string, handle: string) => {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { return (await db.query('select 1 from operational.rally_requests q join operational.accounts a on a.id = q.account_id where q.post_id = $1 and a.handle = $2', [postId, handle])).rowCount; } finally { await db.end(); }
};

test('Home: "Ask for a rally" really asks, a second tap takes it back, and a failed ask does not say "Rally asked"', async ({ browser, baseURL, request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const words = 'synthetic heavy week ' + b.handle;
  const postId = (await send(b.page, 'POST', '/api/posts', { roomId: 'father', body: words })).body.postId as string;
  await send(a.page, 'POST', '/api/rooms/join', { roomId: 'father' });
  await a.page.goto('/?screen=home');
  const post = a.page.locator('.post', { hasText: words }), ask = post.locator('[data-action="p.requestRally"]');
  await expect(ask).toHaveText(/Ask for a rally/);
  await ask.click();
  await expect(ask).toHaveText(/Rally asked/);
  await expect.poll(() => asked(postId, a.handle)).toBe(1); // the first tap asks: it used to send the opposite
  await ask.click();
  await expect(ask).toHaveText(/Ask for a rally/);
  await expect.poll(() => asked(postId, a.handle)).toBe(0);
  // MCSA gives no answer: the button goes back, and he is told
  await a.page.route('**/api/rally/**', (r) => r.abort());
  await ask.click();
  await expect(ask).toHaveText(/Ask for a rally/);
  await expect(a.page.getByText('Your ask for a rally did not go through')).toBeVisible();
  expect(await asked(postId, a.handle)).toBe(0);
  await a.ctx.close(); await b.ctx.close();
});

test('an unfinished log-out never takes a man off a help page', async ({ page }) => {
  for (const owed of ['w', 'ow']) for (const path of ['/help/numbers', '/help/someone-else']) {
    await page.goto('/help');
    await page.evaluate((v) => localStorage.setItem('mcsa.out.v1', v), owed);
    await page.goto(path);
    await page.waitForTimeout(1500); // the old code left at once, or re-loaded once the sign-out answered
    expect(new URL(page.url()).pathname, `${path} with ${owed} owed`).toBe(path);
    await expect(page.locator('a[href^="tel:"]').first(), path).toBeVisible();
  }
  // any other page still finishes the log-out first
  await page.evaluate(() => localStorage.setItem('mcsa.out.v1', 'w'));
  await page.goto('/wins');
  await page.waitForURL((u) => u.pathname === '/');
});

test('"Is this normal?" says that no clinician has signed its cards', async ({ page }) => {
  await page.goto('/better-man/tools/is-this-normal');
  await expect(page.locator('main[data-screen-code="BM-39"]')).toContainText('No clinician has signed off these cards yet.');
});

test('deleting a Plan while signed out says the other man keeps his copy, and where to take it back', async ({ browser, baseURL, request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  const a = await man(browser, baseURL!);
  // the phone notes that a man is signed in here, once the app has asked who he is. F132: the wait starts BEFORE the page is
  // opened (on Firefox the answer had already come, and a wait begun afterwards never ended)
  await Promise.all([a.page.waitForResponse((r) => r.url().endsWith('/api/me')), a.page.goto('/?screen=home')]);
  await hintKept(a.page);
  await a.page.goto('/better-man/plans/new');
  await a.page.getByLabel('Body & fitness').check();
  await a.page.getByLabel('Your goal, in your own words').fill('Synthetic plan to delete');
  await a.page.getByLabel('When…').fill('Sunday comes');
  await a.page.getByLabel('I will…').fill('walk with my son');
  await a.page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(a.page).toHaveURL(/\/better-man\/plans\/\d+/);
  const plan = a.page.url();
  // his sign-in ends (not a log-out: the Plan stays on the phone)
  await a.ctx.clearCookies();
  await a.page.goto(plan);
  // F319: MCSA answers that nobody is signed in, so the Plan is hidden and nobody can delete it before signing in
  await expect(a.page.locator('[data-private-hidden]').getByRole('link', { name: 'Sign in' })).toBeVisible();
  await expect(a.page.getByRole('button', { name: 'Delete', exact: true })).toBeHidden();
  // when that question gets no answer the page stays open, and then the warning still has to be there
  await a.page.route('**/api/me', (r) => r.abort());
  await a.page.goto(plan);
  await a.page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(a.page.getByRole('alert').filter({ hasText: 'Delete this Plan' })).toContainText('keeps his copy until you sign in and take it back under Plans to back');
  await a.page.getByRole('button', { name: 'Yes, delete it' }).click();
  await a.page.waitForURL((u) => u.pathname !== new URL(plan).pathname);
  expect(a.page.url(), 'he is taken to where the copy is taken back (through sign-in), not left on a silent list').not.toMatch(/\/better-man\/plans$/);
  await a.ctx.close();
});

test('Plans to back shows the "a copy may be left" warning even when he has no list to show', async ({ browser, baseURL, request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  const a = await man(browser, baseURL!);
  await a.page.goto('/cosign?left=1');
  await expect(a.page.getByRole('alert').filter({ hasText: 'a copy you shared may not be' })).toBeVisible();
  await a.ctx.close();
});

test('the help offer shows and stays when heavy words are sent as a reply, and when a post is edited to them', async ({ browser, baseURL, request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  const HEAVY = `Synthetic test: ${JSON.parse(fs.readFileSync('config/lexicon.v2.json', 'utf8')).categories.distress.en[0]}`;
  const a = await man(browser, baseURL!);
  await send(a.page, 'POST', '/api/rooms/join', { roomId: 'father' });
  const postId = (await send(a.page, 'POST', '/api/posts', { roomId: 'father', body: 'synthetic ordinary words ' + a.handle })).body.postId as string;
  const offer = a.page.locator('main .heavy-offer a[href="/help"]');
  await a.page.goto('/posts/' + postId);
  const box = a.page.locator('textarea[name="replyBody"]');
  await expect(offer).toHaveCount(0);
  await box.fill(HEAVY);
  await expect(offer).toBeVisible();
  await a.page.locator('form', { has: box }).locator('button[type="submit"]').click();
  await expect(box).toHaveValue('');
  await expect(offer).toBeVisible(); // sent: it stays
  await a.page.goto(`/posts/${postId}/edit`);
  await expect(offer).toHaveCount(0);
  await a.page.getByLabel('Your words').fill(HEAVY);
  await expect(offer).toBeVisible();
  await a.page.locator('form button[type="submit"]').click();
  await expect(a.page.locator('main')).toHaveAttribute('data-state', 'done');
  await expect(offer).toBeVisible(); // saved: it stays
  await a.ctx.close();
});
