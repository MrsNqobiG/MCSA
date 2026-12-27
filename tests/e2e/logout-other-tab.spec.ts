import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { signedInNoted } from './signed-in-noted';
import { leftOnPhone } from './left-on-phone';

/**
 * F156 (the supervisor's review): he has a page open and logs out in another tab. Nothing the open page does
 * after that may put his words back on the phone, where the next man to sign in would get them.
 * Two real tabs. In most tests the open tab never hears of the log-out ("deaf": a tab the phone has put to sleep), so it is
 * the check at the moment of writing that is proven, not the notice.
 */
const PASS = 'correct horse battery';
const call = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) =>
  (await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) })).status, [method, path, body] as const);
const signUp = async (page: Page) => {
  await page.goto('/help');
  const handle = 'lt_' + Math.random().toString(36).slice(2, 10);
  expect(await call(page, 'POST', '/api/auth/signup', { handle, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toBe(200);
  await page.goto('/'); await signedInNoted(page);
};
const man = async (browser: Browser, baseURL: string) => {
  const ctx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  const b = await ctx.newPage(); await signUp(b);
  return { ctx, b };
};
const tab = async (ctx: BrowserContext, deaf: boolean) => {
  const a = await ctx.newPage();
  if (deaf) await a.addInitScript(() => addEventListener('storage', (e) => e.stopImmediatePropagation(), true));
  return a;
};
const logOut = async (b: Page) => {
  await Promise.all([b.waitForResponse((r) => r.url().endsWith('/api/me')), b.goto('/?screen=settings')]);
  await b.locator('[data-action="logOut"]').click(); await b.locator('[data-action="logOutNow"]').click();
  await b.waitForURL((u) => u.pathname === '/' && !u.search);
};
/** the stores with his own words in them (the week and the messages keep their own gate, tested in their own files) */
const stores = (p: Page) => p.evaluate(async () => (await indexedDB.databases()).map((d) => d.name ?? '').filter((n) => /^mcsa-(drafts|journal|goals|courses|growth)/.test(n)));
/** L795: the open page leaves for the first page once it sees he is out: none of his words on it, and none anywhere on the phone, nor a sealed row. */
const isGone = async (a: Page, b: Page) => {
  await expect(a).toHaveURL((u) => u.pathname === '/');
  await a.waitForTimeout(900);
  await expect(a.locator('body')).not.toContainText('synthetic');
  expect(await a.locator('input, textarea').evaluateAll((xs) => xs.filter((x) => (x as HTMLInputElement).value.includes('synthetic')).length)).toBe(0);
  expect(await leftOnPhone(b, 'synthetic')).toEqual({ found: [], rows: [] });
  expect(await stores(b)).toEqual([]);
};
test.beforeEach(async ({ request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  test.setTimeout(120_000);
});

test('his journal: a page left open writes nothing after a log-out in another tab, and the next man\'s stays his', async ({ browser, baseURL }) => {
  const { ctx, b } = await man(browser, baseURL!), a = await tab(ctx, true);
  await a.goto('/journal'); const box = a.getByLabel('Write what you want'); await expect(box).toBeEnabled();
  await box.fill('synthetic: first entry'); await a.getByRole('button', { name: /^Save/ }).first().click();
  await expect(a.locator('main')).toContainText('synthetic: first entry');
  await logOut(b);
  await expect(a).toHaveURL(/\/journal$/); // it has not heard: this is the check as he writes
  await box.fill('synthetic: after the log-out');
  await isGone(a, b);
  await signUp(b);
  await b.goto('/journal'); await expect(b.getByLabel('Write what you want')).toBeEnabled();
  await expect(b.locator('main')).not.toContainText('synthetic');
  await expect(b.getByLabel('Write what you want')).toHaveValue('');
  await ctx.close();
});

test('an open journal notices the log-out: it leaves for the first page, and his words are off the screen', async ({ browser, baseURL }) => {
  const { ctx, b } = await man(browser, baseURL!), a = await tab(ctx, false);
  await a.goto('/journal'); const box = a.getByLabel('Write what you want'); await expect(box).toBeEnabled();
  await box.fill('synthetic: on the screen');
  await logOut(b);
  await isGone(a, b);
  await ctx.close();
});

test('the page that logged him out itself and stayed open: the next words written on the phone are kept, and his are gone', async ({ browser, baseURL }) => {
  const { ctx, b } = await man(browser, baseURL!);
  await b.goto('/journal'); const box = b.getByLabel('Write what you want'); await expect(box).toBeEnabled();
  await box.fill('synthetic: the first man'); await b.getByRole('button', { name: /^Save/ }).first().click();
  await expect(b.locator('main')).toContainText('synthetic: the first man');
  await b.route('**/api/auth/signout', (r) => r.abort()); // no answer: the page stays, and says so
  await Promise.all([b.waitForResponse((r) => r.url().endsWith('/api/me')), b.goto('/?screen=settings')]);
  await b.locator('[data-action="logOut"]').click(); await b.locator('[data-action="logOutNow"]').click();
  await expect(b.getByRole('heading', { name: 'This phone is cleared' })).toBeFocused();
  await b.unroute('**/api/auth/signout');
  const out = b.waitForResponse((r) => r.url().endsWith('/api/auth/signout') && r.ok());
  await b.evaluate(() => { const a = document.createElement('a'); a.href = '/journal'; a.textContent = 'x'; (document.querySelector('.phone') ?? document.body).append(a); a.click(); });
  await expect(b).toHaveURL((u) => u.pathname === '/'); // L795: MCSA never answered the log-out, so the first page finishes it before anyone can write
  await expect(b.locator('body')).not.toContainText('synthetic');
  await out; await b.waitForLoadState('networkidle');
  await b.goto('/journal'); await expect(box).toBeEnabled();
  await expect(b.locator('main')).not.toContainText('synthetic: the first man');
  await box.fill('synthetic: somebody else'); await b.getByRole('button', { name: /^Save/ }).first().click();
  await expect(b.locator('main')).toContainText('synthetic: somebody else');
  await b.reload(); await expect(b.locator('main')).toContainText('synthetic: somebody else');
  await ctx.close();
});
