import { test, expect, type Page, type Browser } from '@playwright/test';
import { BASE } from './base';

/**
 * Recovery screen + the real feed/rooms, through the UI, against the real backend.
 * Two separate browser contexts stand in for two men. Needs a database (CI).
 */
const call = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: res.status, json: await res.json().catch(() => null) };
  }, [path, body] as const);

async function join(page: Page, prefix: string) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = prefix + '_' + Math.random().toString(36).slice(2, 10);
  const su = await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  expect(su.status).toBe(200);
  return { handle, codes: su.json.recoveryCodes as string[] };
}

async function open(page: Page, query: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/feed')), page.goto('/' + query)]);
  await page.waitForTimeout(200);
}

async function newMan(browser: Browser, prefix: string) {
  const ctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const who = await join(page, prefix);
  return { ctx, page, ...who };
}

test('recovery: a saved code gets him back in, changes the passphrase, burns the code, and offers a fresh set', async ({ page }) => {
  const me = await join(page, 'rec');
  await call(page, '/api/auth/signout', {});

  await page.goto('/signin');
  await page.getByRole('link', { name: /recovery code/i }).click();
  await expect(page).toHaveURL(/\/recover$/);
  await expect(page.locator('a[href="/help"]').first()).toBeVisible(); // help is here too

  // a wrong code says nothing about whether the handle exists
  await page.fill('input[name="handle"]', me.handle);
  await page.fill('input[name="code"]', 'AAAA-BBBB-CCCC-DDDD');
  await page.fill('input[name="passphrase"]', 'a brand new passphrase');
  await page.locator('form.fields button').click();
  await expect(page.locator('[role="alert"]')).toContainText('do not match');

  // the real code, typed sloppily (lower case, spaces) still works
  await page.fill('input[name="handle"]', me.handle);
  await page.fill('input[name="code"]', me.codes[1].toLowerCase().replace(/-/g, ' '));
  await page.fill('input[name="passphrase"]', 'a brand new passphrase');
  await page.locator('form.fields button').click();
  await expect(page.getByRole('heading', { name: "You're back in." })).toBeVisible();
  await expect(page.locator('[data-remaining]')).toHaveAttribute('data-remaining', '4');
  expect((await call(page, '/api/me')).json.signedIn).toBe(true);

  // a fresh set, shown once; his passphrase first (F69: an open session is what someone holding his phone has)
  await page.fill('input[name="passphrase"]', 'not his passphrase');
  await page.getByRole('button', { name: /five new codes/i }).click();
  await expect(page.locator('[role="alert"]')).toContainText('not your passphrase');
  await expect(page.locator('.codes')).toHaveCount(0);
  await page.fill('input[name="passphrase"]', 'a brand new passphrase');
  await page.getByRole('button', { name: /five new codes/i }).click();
  await expect(page.locator('.codes li')).toHaveCount(5); // L77: wait for them — WebKit draws later than Chromium
  const fresh = await page.locator('.codes li').allInnerTexts();
  expect(fresh).toHaveLength(5);
  expect(fresh.some((c) => me.codes.includes(c))).toBe(false);

  // the old passphrase is dead, the new one works
  await call(page, '/api/auth/signout', {});
  await page.goto('/signin');
  await page.fill('input[name="handle"]', me.handle);
  await page.fill('input[name="passphrase"]', 'correct horse battery');
  await page.locator('form button').click();
  await expect(page.locator('.err')).toBeVisible();
  await page.fill('input[name="handle"]', me.handle);
  await page.fill('input[name="passphrase"]', 'a brand new passphrase');
  await page.locator('form button').click();
  await page.waitForURL(/screen=home/);
});

test('feed: what one man shares through the composer, another man sees — and it survives a reload', async ({ browser }) => {
  const a = await newMan(browser, 'fa');
  const b = await newMan(browser, 'fb');
  const text = 'Took my boy fishing ' + Math.random().toString(36).slice(2, 8);

  await open(a.page, '?screen=composer');
  await a.page.locator('textarea').first().fill(text);
  await a.page.locator('[data-action="r.pick"]', { hasText: 'Fatherhood' }).click();
  const saved = a.page.waitForResponse((r) => r.url().endsWith('/api/posts'));
  await a.page.locator('[data-action="share"]').click();
  expect((await saved).status()).toBe(200);
  await expect(a.page.locator('[data-screen-label="A4 Home feed"]')).toContainText(text); // at once, as designed

  await open(b.page, '?screen=home');
  const feedB = b.page.locator('[data-screen-label="A4 Home feed"]');
  await expect(feedB).toContainText(text);
  await expect(feedB).toContainText(a.handle); // his pseudonym, nothing else
  await expect(feedB).toContainText('Three weeks sober today'); // the design's seeded posts are still there…
  await expect(b.page.locator('.demo-chip')).toBeVisible(); // …and still labelled as demo data

  await open(a.page, '?screen=home'); // a reload: it came back from the server, not from memory
  await expect(a.page.locator('[data-screen-label="A4 Home feed"]')).toContainText(text);

  await a.ctx.close(); await b.ctx.close();
});

test('rooms: the message box sends for real; Better Man Journey stays behind its wall until he opens the room', async ({ browser }) => {
  const a = await newMan(browser, 'ra');
  const b = await newMan(browser, 'rb');
  const secret = 'Not told anyone this ' + Math.random().toString(36).slice(2, 8);

  // A opens the room from room discovery and writes in the design's own message box
  await open(a.page, '?screen=rooms');
  await a.page.locator('[data-action="r.open"]', { hasText: 'Better Man Journey' }).click();
  await a.page.locator('input[placeholder="Say something, mfethu"]').fill(secret);
  const saved = a.page.waitForResponse((r) => r.url().endsWith('/api/posts'));
  await a.page.locator('[data-action="sendRoomMsg"]').click();
  expect((await saved).status()).toBe(200);
  const roomA = a.page.locator('[data-screen-label="A10 Room"]');
  await expect(roomA).toContainText(secret);
  await expect(a.page.locator('input[placeholder="Say something, mfethu"]')).toHaveValue(''); // box cleared

  // B has never opened that room: it is NOT on his home feed
  await open(b.page, '?screen=home');
  await expect(b.page.locator('[data-screen-label="A4 Home feed"]')).not.toContainText(secret);
  expect(JSON.stringify((await call(b.page, '/api/feed')).json)).not.toContain(secret);

  // B opens the room: opening is NOT joining (operator, 22 Sep) — the wall still holds
  await open(b.page, '?screen=rooms');
  let loaded = b.page.waitForResponse((r) => /\/api\/rooms\/bmj\/posts$/.test(r.url()));
  await b.page.locator('[data-action="r.open"]', { hasText: 'Better Man Journey' }).click();
  await loaded;
  const roomB = b.page.locator('[data-screen-label="A10 Room"]');
  await expect(roomB).toContainText('I believe you, mfethu'); // the design's thread is there
  await expect(roomB).not.toContainText(secret);

  // he taps JOIN → now he can read it, after the design's own thread
  loaded = b.page.waitForResponse((r) => /\/api\/rooms\/bmj\/posts$/.test(r.url()));
  await b.page.locator('[data-action="joinRoom"]').click();
  await loaded;
  await expect(roomB).toContainText(secret);
  await expect(roomB).toContainText(a.handle);
  await expect(b.page.locator('[data-action="joinRoom"]')).toHaveCount(0); // the pill goes once he is in

  await a.ctx.close(); await b.ctx.close();
});

test('signed out: the room message box asks him to sign in instead of pretending to send', async ({ page }) => {
  await page.goto('/?screen=rooms');
  await page.locator('[data-action="r.open"]').first().click();
  await page.locator('input[placeholder="Say something, mfethu"]').fill('hello');
  await page.locator('[data-action="sendRoomMsg"]').click();
  await expect(page.locator('[data-host-screen="delete-signin"]')).toContainText('You need a handle for this');
});
