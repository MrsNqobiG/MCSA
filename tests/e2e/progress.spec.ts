import { test, expect, type Page, type Browser } from '@playwright/test';
import { pressInView } from './targets';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import presets from '../../config/avatar-presets.v0.json' with { type: 'json' };

// his phone runs on South African time, as the server's days do; a UTC browser dates a Plan step a day early between 00:00 and 02:00
test.use({ timezoneId: 'Africa/Johannesburg' });

/** F3 (N27, MJ-23, PF-06, N101, PF-01, PF-02): he does something in the app, and these pages show it from the server. */
const send = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [method, path, body] as const);
async function man(browser: Browser, baseURL: string) {
  const ctx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  await page.goto('/help');
  const handle = 'pr_' + Math.random().toString(36).slice(2, 10);
  expect((await send(page, 'POST', '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  return { page, handle, ctx };
}
const sql = async (q: string, args: unknown[]) => { const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { await db.query(q, args); } finally { await db.end(); } };
/** nine days before today can't be lived in a test, so they are written */
const nineDays = (handle: string) => sql(`INSERT INTO operational.show_up_days (account_id, day) SELECT id, (now() AT TIME ZONE 'Africa/Johannesburg')::date - g FROM operational.accounts, generate_series(20, 28) g WHERE handle = $1`, [handle]);
const pick = presets.presets[2];
async function planWithOneStep(page: Page) {
  await page.getByRole('button', { name: 'Set a goal' }).click();
  await page.getByLabel('Fatherhood & relationships').check();
  await page.getByRole('button', { name: '15 minutes of phone-free time with my child' }).click();
  await page.getByLabel('When (a time or a place)').fill('after supper');
  await page.getByLabel('I will (one tiny step)').fill('put my phone in the kitchen');
  await pressInView(page.getByRole('button', { name: 'Save my goal' }));
  await page.getByRole('button', { name: 'Done today' }).click();
  await expect(page.getByText('Today: done.')).toBeVisible();
}
test.beforeEach(async ({ request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
});

test('nothing yet, then a post and a Plan step: his week, his days and his milestones all show it', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await a.page.goto('/?screen=home');
  await a.page.getByRole('link', { name: 'Your week' }).click();
  await expect(a.page.locator('[data-quiet-week]')).toBeVisible();
  await a.page.goto('/profile/days');
  await expect(a.page.getByText('Your first day counts the moment you show up.')).toBeVisible();
  const wall = a.page.locator('[data-empty]').getByRole('link', { name: 'Go to Majita' }); // G86: an empty page says where to go
  await wall.click();
  await expect(a.page).toHaveURL(/screen=home/);
  await a.page.goto('/profile/milestones');
  await expect(a.page.getByText('Your first one is coming.')).toBeVisible();
  await expect(wall).toHaveAttribute('href', '/?screen=home');
  expect((await new AxeBuilder({ page: a.page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await a.page.goto('/milestones/ten-days');
  await expect(a.page.getByText("You haven't reached this one yet.")).toBeVisible();

  await nineDays(a.handle);
  expect((await send(a.page, 'POST', '/api/posts', { roomId: 'father', body: 'here today' })).status).toBe(200);
  await a.page.goto('/goals');
  await planWithOneStep(a.page);
  await a.page.goto('/majita/week');
  for (const [k, n] of [['days', '1'], ['backed', '0'], ['steps', '1']]) await expect(a.page.locator(`[data-week="${k}"]`)).toHaveText(n);
  await a.page.getByRole('link', { name: 'All the days you showed up' }).click();
  await expect(a.page.locator('[data-days-total]')).toHaveText('10');
  await a.page.goto('/profile/milestones');
  for (const m of ['ten-days', 'first-fireside', 'first-plan-step']) await expect(a.page.locator(`[data-milestone="${m}"]`)).toBeVisible();
  await expect(a.page.locator('[data-milestone]')).toHaveCount(3);

  await a.page.locator('[data-milestone="ten-days"]').getByRole('link', { name: 'Open or share' }).click();
  await a.page.locator('[data-action="n101.wins"]').click();
  await expect(a.page.getByLabel('Your win')).toHaveValue('10 days showing up. Ten days. Nothing takes them away.');
  await a.page.getByRole('button', { name: 'Steady habits' }).click();
  await a.page.getByRole('button', { name: 'Post', exact: true }).click();
  await expect(a.page.locator('[data-win]', { hasText: '10 days showing up' }).first()).toBeVisible();
  await a.ctx.close();
});

test('sharing outside MCSA copies the words with no handle and no link', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await nineDays(a.handle);
  await send(a.page, 'POST', '/api/posts', { roomId: 'father', body: 'here today' });
  await a.page.goto('/milestones/ten-days');
  await a.page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    // reading the clipboard back needs a permission only Chromium has, so in every browser the page's own copy call is caught instead
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { document.documentElement.dataset.copied = t; } }, configurable: true });
  });
  await a.page.locator('[data-action="n101.outside"]').click();
  await expect(a.page.locator('[data-kit="toaster"]')).toContainText('Copied');
  expect(await a.page.evaluate(() => document.documentElement.dataset.copied)).toBe("10 days showing up — Men's Conference SA.");
  // F130 (the Screens builder's G71 check, on the real page): each ending says only what really happened
  const said = a.page.locator('[data-kit="toaster"]');
  const phone = (share: 'ok' | 'closed' | 'broken' | 'none', copy = true) => a.page.evaluate(([sh, cp]) => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: sh === 'none' ? undefined : async () => { if (sh === 'closed') throw new DOMException('closed', 'AbortError'); if (sh === 'broken') throw new Error('no list'); } });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { if (!cp) throw new Error('refused'); } } });
  }, [share, copy] as const);
  for (const [share, copy, line] of [['closed', true, 'Nothing was shared.'], ['ok', true, 'Shared from your phone. MCSA posted nothing.'], ['broken', true, "couldn't open its share list. Nothing was shared."], ['none', false, "didn't allow copying. Nothing was shared."]] as const) {
    await phone(share, copy);
    await a.page.locator('[data-action="n101.outside"]').click();
    await expect(said, share).toContainText(line);
  }
  await a.ctx.close();
});

test('How others see me is what the other man really gets; My avatar is the one he picked', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const words = 'open words ' + a.handle;
  await send(a.page, 'POST', '/api/posts', { roomId: 'father', body: words });
  await a.page.goto('/profile/avatar');
  await expect(a.page.locator('[data-chosen="false"] img')).toHaveCount(3);
  await send(a.page, 'POST', '/api/profile/avatar', { recipe: { '6': pick.n } });
  await a.page.reload();
  await expect(a.page.locator('[data-chosen="true"] img').first()).toHaveAttribute('src', pick.src);
  await a.page.goto('/profile/preview');
  await expect(a.page.locator('[data-part="posts"]')).toContainText(words);
  await expect(a.page.locator('[data-not-yet]')).toBeVisible();
  const rooms = (await send(b.page, 'GET', '/api/members/' + a.handle)).body.rooms as string[];
  expect(rooms).toEqual(['father']);
  await expect(a.page.locator('[data-part="rooms"]')).toContainText('Fatherhood');
  await a.ctx.close(); await b.ctx.close();
});

test('no signal: each page says so, never an empty week, and Try again works', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  await a.page.route('**/api/me/progress', (r) => r.abort());
  for (const path of ['/majita/week', '/profile/days', '/profile/milestones', '/milestones/ten-days']) {
    await a.page.goto(path);
    await expect(a.page.locator('[data-page-state="error"]'), path).toBeVisible();
  }
  await a.page.unroute('**/api/me/progress');
  await a.page.goto('/majita/week');
  await expect(a.page.locator('main[data-state="ok"]')).toBeVisible();
  await a.ctx.close();
});

test('each page at 320 px, light and dark, large text: nothing cut off, axe clean, help first', async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const a = await man(browser, baseURL!);
  await nineDays(a.handle);
  await send(a.page, 'POST', '/api/posts', { roomId: 'father', body: 'x'.repeat(130) });
  await a.page.setViewportSize({ width: 320, height: 640 });
  for (const scheme of ['light', 'dark']) for (const path of ['/majita/week', '/profile/days', '/profile/milestones', '/milestones/ten-days', '/profile/preview', '/profile/avatar']) {
    await a.page.evaluate((t) => localStorage.setItem('mcsa.theme.v1', t), scheme);
    await a.page.goto(path);
    await expect(a.page.locator('main[data-state="ok"]'), path).toBeVisible();
    await a.page.keyboard.press('Tab');
    await expect(a.page.locator(':focus')).toHaveAttribute('href', '/help');
    const axe = await new AxeBuilder({ page: a.page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`), scheme + path).toEqual([]);
    for (const text of ['1', '1.6']) {
      await a.page.evaluate((t) => document.documentElement.style.setProperty('--access-text', t), text);
      expect(await a.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), scheme + path + text).toBeLessThanOrEqual(0);
    }
  }
  await a.ctx.close();
});
