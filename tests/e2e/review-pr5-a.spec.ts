import { test, expect, type Browser, type Page } from '@playwright/test';
import pg from 'pg';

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
