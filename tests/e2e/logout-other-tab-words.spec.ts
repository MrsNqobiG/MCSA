import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { signedInNoted } from './signed-in-noted';
import { leftOnPhone } from './left-on-phone';

/**
 * F156, the words and picks he had not sent (F124, F128, F141); the journal and the store itself: logout-other-tab.spec.ts.
 * (the supervisor's review of PRs 81 and 83): he has a page open and logs out in another tab. Nothing the open page does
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
const winBox = (p: Page) => p.getByLabel(/win/i).first();
const kept = (p: Page) => expect(p.locator('[data-kept]')).toHaveAttribute('data-kept', 'kept');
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

for (const how of ['types', 'posts', 'leaves'] as const) {
  test(`he logs out in another tab, then ${how} in the page still open: the next man finds nothing of his`, async ({ browser, baseURL }) => {
    const { ctx, b } = await man(browser, baseURL!), a = await tab(ctx, true);
    await a.goto('/wins/new'); await expect(a.getByRole('button', { name: /^Post/ })).toBeEnabled();
    await winBox(a).fill('synthetic: only the first man knows'); await kept(a);
    await a.locator('fieldset button.chip').first().click();
    await logOut(b);
    expect(await stores(b)).toEqual([]);
    if (how === 'types') { await winBox(a).fill('synthetic: only the first man knows, and more'); }
    if (how === 'posts') { await winBox(a).fill('synthetic: only the first man knows, sent'); await a.getByRole('button', { name: /^Post/ }).click({ timeout: 3000 }).catch(() => {}); } // it may have left already
    if (how === 'leaves') { await winBox(a).fill('synthetic: only the first man knows, left'); await a.locator('a[href="/wins"]').first().click({ timeout: 3000 }).catch(() => {}); /* F372: it may have left by itself already, as above */ await expect(a).toHaveURL((u) => ['/', '/wins', '/signin'].includes(u.pathname)); await a.waitForTimeout(900); await expect(a.locator('body')).not.toContainText('synthetic'); }
    if (how === 'leaves') expect(await leftOnPhone(b, 'synthetic')).toEqual({ found: [], rows: [] }); else await isGone(a, b);
    expect(await stores(b)).toEqual([]);
    await signUp(b);
    await b.goto('/wins/new'); await expect(b.getByRole('button', { name: /^Post/ })).toBeEnabled(); await b.waitForTimeout(900);
    await expect(winBox(b)).toHaveValue('');
    await expect(b.getByText('Your unfinished words were still on this phone.')).toHaveCount(0);
    // the next man has begun a win of his own; the first man's page, still open, neither changes it nor takes it away
    await winBox(b).fill('synthetic: the second man'); await kept(b);
    await b.goto('/wins'); await b.goto('/wins/new');
    await expect(winBox(b)).toHaveValue('synthetic: the second man');
    await ctx.close();
  });
}

test('his profile picks: a page left open keeps none after a log-out in another tab', async ({ browser, baseURL }) => {
  const { ctx, b } = await man(browser, baseURL!), a = await tab(ctx, true);
  await a.goto('/profile/edit');
  const form = a.locator('[data-part="details"]');
  await form.getByLabel('Province').selectOption('Limpopo');
  await logOut(b);
  await a.route('**/api/profile/details', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback()));
  await form.getByRole('button', { name: 'Save' }).click();
  await isGone(a, b);
  expect((await leftOnPhone(b, 'Limpopo')).found).toEqual([]);
  await signUp(b);
  await b.goto('/profile/edit');
  await expect(b.locator('[data-part="details"]').getByLabel('Province')).toHaveValue('');
  await ctx.close();
});

test('an open page notices the log-out: it leaves for the first page, and his words are off the screen', async ({ browser, baseURL }) => {
  const { ctx, b } = await man(browser, baseURL!), a = await tab(ctx, false);
  await a.goto('/wins/new'); await expect(a.getByRole('button', { name: /^Post/ })).toBeEnabled();
  await winBox(a).fill('synthetic: on the screen'); await kept(a);
  await logOut(b);
  await isGone(a, b);
  await ctx.close();
});

