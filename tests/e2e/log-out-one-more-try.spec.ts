import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
/* `hold`: WebKit forgets a stand-in put on `indexedDB` unless something keeps hold of it, and the test would check nothing (L1418) */

/**
 * F338: a request for a person that has not gone when he logs out. The operator: "Let it complete" (29 Nov), "One more try first" (30 Nov),
 * "wait and date them" (1 Dec). A log-out used to delete it. One try, with an end; then his own choice, told plainly; the numbers all the while.
 */
test.use({ serviceWorkers: 'block', actionTimeout: 8000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
const name = () => 'om_' + Math.random().toString(36).slice(2, 10);
const TICKETS = '**/api/crisis/tickets', panel = (page: Page) => page.locator('[data-host-screen="delete-logout"]');
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: b })).status, [path, JSON.stringify(body)]);
const waiting = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}));
const signedIn = (page: Page) => page.evaluate(async () => (await (await fetch('/api/me')).json()).signedIn);
async function tickets(handle: string) {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { return (await db.query(`SELECT count(*)::int n FROM clinical.crisis_tickets t JOIN operational.accounts a ON a.id = t.raised_by WHERE a.handle = $1`, [handle])).rows[0].n as number; } finally { await db.end(); }
}
async function open(page: Page, screen: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=' + screen)]);
  await page.waitForLoadState('networkidle');
}
/** he asks for a person and it does not go; then he is on his settings again */
async function asked(page: Page) {
  const handle = name();
  await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBeLessThan(300);
  expect(await post(page, '/api/consent', { purpose: 'crisis_features', granted: true })).toBe(200);
  await open(page, 'profile');
  await page.route(TICKETS, (r) => r.abort());
  await page.locator('[data-action="goHelp"], [data-action="tb.go"]:has-text("Help")').first().click();
  await page.getByRole('button', { name: /not safe/i }).first().click();
  await expect.poll(() => waiting(page)).toBe(1);
  await expect(page.locator('.phone')).toContainText(/saved on this phone|when (there is|there's|you have) signal/i);
  await page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click();
  await page.locator('[data-action="tb.go"]', { hasText: 'You' }).click(); // no reload: the page that asked is the page that logs out
  return handle;
}
const press = async (page: Page) => {
  if (!page.url().includes('screen=settings')) await page.locator('[data-action="goSettings"]').first().click();
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
};
const numbers = (page: Page) => expect(panel(page).locator('a[href^="tel:"]').first()).toBeVisible();

test('there is signal now: his request goes first, as his, and he is told before he is logged out', async ({ page }) => {
  const handle = await asked(page);
  await page.unroute(TICKETS);
  await press(page);
  await expect(panel(page)).toContainText('Your request reached the on-call team', { timeout: 20_000 });
  expect(await tickets(handle)).toBe(1); expect(await waiting(page)).toBe(0);
  expect(await signedIn(page), 'not logged out behind his back: an answer reaches him only here').toBe(true);
  await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await signedIn(page)).toBe(false);
});

test('it still can not go: he is told, with the numbers, and nothing happens until he chooses', async ({ page }) => {
  const handle = await asked(page); await press(page);
  await expect(panel(page)).toContainText('Your request has not gone', { timeout: 20_000 }); await numbers(page);
  expect(await signedIn(page)).toBe(true); expect(await waiting(page)).toBe(1);
  await page.getByRole('button', { name: 'Stay signed in' }).click();
  await expect(panel(page)).toHaveCount(0); expect(await waiting(page)).toBe(1);
  await page.unroute(TICKETS); await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => tickets(handle), { timeout: 20_000 }).toBe(1); // it still goes as his
});

test('he logs out all the same: the button says what is lost, and it does what it says', async ({ page }) => {
  const handle = await asked(page); await press(page);
  await page.getByRole('button', { name: 'Log out: my request will not be sent' }).click({ timeout: 20_000 });
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  await page.unroute(TICKETS);
  expect(await signedIn(page)).toBe(false); expect(await waiting(page)).toBe(0);
  await page.waitForTimeout(1500); expect(await tickets(handle)).toBe(0);
});

test('nothing answers at all: the try has an end, the numbers and "Stay" are there meanwhile', async ({ page }) => {
  await asked(page);
  await page.unroute(TICKETS); await page.route(TICKETS, () => {}); // on its way for ever
  await press(page);
  await expect(panel(page)).toContainText('Trying once more'); await numbers(page);
  await expect(page.getByRole('button', { name: 'Stay signed in' })).toBeVisible();
  await expect(panel(page)).toContainText('Your request has not gone', { timeout: 16_000 });
});

test('kept from an earlier opening of the app: that one goes first too', async ({ page }) => {
  const handle = await asked(page);
  await page.unroute(TICKETS); await page.route(TICKETS, (r) => r.abort());
  await open(page, 'settings'); expect(await waiting(page)).toBe(1);
  await page.unroute(TICKETS); await press(page);
  await expect(panel(page)).toContainText('Your request reached the on-call team', { timeout: 20_000 });
  expect(await tickets(handle)).toBe(1); expect(await waiting(page)).toBe(0);
});

test('MCSA answers no: he is never told it went', async ({ page }) => {
  await asked(page);
  await page.unroute(TICKETS); await page.route(TICKETS, (r) => r.fulfill({ status: 400, contentType: 'application/json', body: '{"ok":false,"helpUrl":"/help"}' }));
  await press(page);
  await expect(panel(page)).toContainText('Your request did not reach the on-call team', { timeout: 20_000 }); await numbers(page);
  await expect(panel(page)).not.toContainText('reached the on-call team.');
});

test('he closes the app during the one more try: nothing is lost, he is still signed in, and it goes at the next open', async ({ page, context }) => {
  const handle = await asked(page);
  await page.unroute(TICKETS); await page.route(TICKETS, () => {});
  await press(page); await expect(panel(page)).toContainText('Trying once more');
  const next = await context.newPage(); await page.close();
  await open(next, 'home');
  expect(await signedIn(next)).toBe(true);
  await expect.poll(() => tickets(handle), { timeout: 20_000 }).toBe(1);
  expect(await waiting(next)).toBe(0);
});

test('a shared phone: he logs out all the same, and the next man never sees the question or the request, and never sends it', async ({ page }) => {
  const handle = await asked(page); await press(page);
  await page.getByRole('button', { name: 'Log out: my request will not be sent' }).click({ timeout: 20_000 });
  await page.waitForURL((u) => u.pathname === '/' && !u.search); await page.unroute(TICKETS);
  const next = name(); await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle: next, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBeLessThan(300);
  await open(page, 'settings');
  await page.locator('[data-action="logOut"]').click(); await expect(page.locator('[data-action="logOutNow"]')).toBeVisible();
  await expect(panel(page)).not.toContainText(/request|ask for help/i);
  await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 15_000 });
  expect(await tickets(handle)).toBe(0); expect(await tickets(next)).toBe(0);
});

test('a shared phone: the next man signed in from another tab while the first man\'s request waited: it is not sent as his', async ({ page, context }) => {
  const handle = await asked(page), next = name();
  await context.clearCookies(); const other = await context.newPage(); await other.goto('/help');
  expect(await post(other, '/api/auth/signup', { handle: next, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBeLessThan(300);
  await page.unroute(TICKETS); await page.locator('[data-action="goSettings"]').first().click();
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await expect(panel(page)).toContainText('without your name', { timeout: 20_000 }); // F41: it goes at once, nameless
  expect(await tickets(next)).toBe(0); expect(await tickets(handle)).toBe(0);
});

test('MCSA has already ended his sign-in: it goes without his name, he is told so, and nobody can write back', async ({ page, context }) => {
  const handle = await asked(page);
  await context.clearCookies({ name: 'mcsa_session' }); await page.unroute(TICKETS);
  await press(page);
  await expect(panel(page)).toContainText('without your name', { timeout: 20_000 }); await numbers(page);
  await expect(panel(page)).not.toContainText('still signed in');
  expect(await tickets(handle)).toBe(0);
  await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 15_000 });
  expect(await waiting(page)).toBe(0);
});

test('this phone can not say what is kept: he is asked, never told that all is well', async ({ page }) => {
  await asked(page); await page.waitForTimeout(500);
  await open(page, 'settings');
  await page.evaluate(() => { (globalThis as unknown as { hold: unknown }).hold = indexedDB; indexedDB.databases = () => Promise.reject(new Error('no')); const real = indexedDB.open.bind(indexedDB); indexedDB.open = (n: string, ...a) => { if (n === 'mcsa-queue') throw new Error('no'); return real(n, ...a); }; });
  await press(page);
  await expect(panel(page)).toContainText('Did you ask for help in the last few minutes?', { timeout: 20_000 }); await numbers(page);
  expect(await signedIn(page)).toBe(true);
});

test('"Stay signed in" while it is still looking: he stays', async ({ page }) => {
  await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle: name(), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBeLessThan(300);
  await open(page, 'settings');
  await page.locator('[data-action="logOut"]').click(); await expect(page.locator('[data-action="logOutNow"]')).toBeVisible();
  await page.evaluate(() => { const real = indexedDB.databases.bind(indexedDB); (globalThis as unknown as { hold: unknown }).hold = indexedDB; indexedDB.databases = () => new Promise((ok) => setTimeout(() => ok(real()), 1500)); });
  await page.locator('[data-action="logOutNow"]').click();
  await page.getByRole('button', { name: 'Stay signed in' }).click();
  await page.waitForTimeout(3000);
  expect(await signedIn(page)).toBe(true); expect(page.url()).toContain('screen=settings');
});

test('his log-out was stopped because he asked for a person, and he closed the app: when he logs out again his request goes first', async ({ page, context }) => {
  const handle = name(), owed = (p: Page) => p.evaluate(() => localStorage.getItem('mcsa.out.v1'));
  await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBeLessThan(300);
  expect(await post(page, '/api/consent', { purpose: 'crisis_features', granted: true })).toBe(200);
  await open(page, 'settings'); await context.route(TICKETS, (r) => r.abort());
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await context.route('**/api/auth/signout', async (r) => { await held; await r.abort().catch(() => {}); });
  const over = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/api/auth/signout'));
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.locator('.help-badge').click();
  await page.getByRole('button', { name: /not safe/i }).first().click(); await expect.poll(() => waiting(page)).toBe(1); go(); await over; await page.waitForTimeout(500);
  expect(await owed(page)).toBe('s');
  const next = await context.newPage(); await page.close(); await context.unroute('**/api/auth/signout');
  await open(next, 'settings'); await expect(next.locator('body')).toContainText('We stopped the log-out'); expect(await waiting(next)).toBe(1); expect(await signedIn(next)).toBe(true);
  await context.unroute(TICKETS);
  await next.getByRole('button', { name: 'Sharp' }).click();
  await next.locator('[data-action="logOut"]').click(); await next.locator('[data-action="logOutNow"]').click();
  await expect(panel(next)).toContainText('Your request reached the on-call team', { timeout: 20_000 });
  expect(await tickets(handle)).toBe(1); expect(await waiting(next)).toBe(0);
  await next.locator('[data-action="logOutNow"]').click(); await next.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await signedIn(next)).toBe(false); await expect.poll(() => owed(next)).toBeNull();
});

test('he opens HELP during the one more try: he is not logged out, his request stays, and he is told when he leaves HELP', async ({ page }) => {
  await asked(page); await page.unroute(TICKETS); await page.route(TICKETS, () => {});
  await press(page); await expect(panel(page)).toContainText('Trying once more'); await page.locator('.help-badge').click();
  await expect(page.locator('.phone[data-screen="help"] a[href^="tel:"]').first()).toBeVisible(); await page.waitForTimeout(14_500);
  await expect(page.getByText('We stopped the log-out')).toHaveCount(0); expect([await signedIn(page), await waiting(page)]).toEqual([true, 1]);
  await page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click();
  await expect(page.getByText('We stopped the log-out')).toBeVisible(); expect(await signedIn(page)).toBe(true);
});

test('the check: nothing is waiting, and one press logs him out as before', async ({ page }) => {
  await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle: name(), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBeLessThan(300);
  await open(page, 'settings'); await press(page);
  await page.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 15_000 });
  expect(await signedIn(page)).toBe(false);
});

for (const shared of [false, true]) test(`it goes while he reads the log-out page${shared ? ', and another man has signed in meanwhile' : ''}: the page no longer says that nobody has seen it, and he hears that it arrived before he is logged out`, async ({ page, context }) => {
  const handle = await asked(page);
  if (shared) { await context.clearCookies(); const other = await context.newPage(); await other.goto('/help'); expect(await post(other, '/api/auth/signup', { handle: name(), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBeLessThan(300); }
  await page.locator('[data-action="goSettings"]').first().click(); await page.locator('[data-action="logOut"]').click();
  await expect(panel(page)).toContainText('Nobody has seen it');
  await page.unroute(TICKETS); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.ok()), page.evaluate(() => { dispatchEvent(new Event('online')); })]);
  await expect(panel(page)).not.toContainText('Nobody has seen it'); await expect(panel(page)).not.toContainText("hasn't been sent yet");
  await page.locator('[data-action="logOutNow"]').click();
  await expect(panel(page)).toContainText('Your request reached the on-call team', { timeout: 10_000 }); if (shared) await expect(panel(page)).toContainText('without your name');
  expect(await tickets(handle)).toBe(shared ? 0 : 1);
  await page.locator('[data-action="logOutNow"]').click(); await page.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 15_000 });
});
