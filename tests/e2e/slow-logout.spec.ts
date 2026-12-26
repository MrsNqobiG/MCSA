import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { submitForm } from './targets';

/** F244 — a log-out whose delete takes too long (held open here on purpose) clears what was the leaving man's, once, and never the next man's. */
test.use({ serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000); });
const PASS = 'correct horse battery', name = () => 'sl_' + Math.random().toString(36).slice(2, 10);
const make = async (page: Page, handle: string) => { await page.goto('/help'); expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, [handle, PASS])).toBe(200); };
/** through the real sign-in page; it ends on Home */
const signIn = async (page: Page, handle: string) => { await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await submitForm(page, page.locator('form button')); await page.waitForURL(/screen=home/); };
const settings = (page: Page) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
const write = async (page: Page, words: string) => { if (new URL(page.url()).pathname !== '/journal') await page.goto('/journal'); await page.getByLabel('Write what you want').fill(words); await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.getByRole('status')).toHaveText('Saved on this phone.'); };
const owed = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.out.v1')), main = (page: Page) => page.locator('main');
/** another tab keeps these stores open and does not let go, as a slow phone would. Each has the shape the app gives it. */
async function hold(context: BrowserContext, names: string[]) {
  const tab = await context.newPage(); await tab.goto('/works-offline.html');
  await tab.evaluate(async (all) => { const g = globalThis as { held?: IDBDatabase[] }; g.held = [];
    for (const n of all) g.held.push(await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(n); r.onupgradeneeded = () => { r.result.createObjectStore(n === 'mcsa-queue' ? 'items' : 'entries', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('keys'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); }, names);
  return () => tab.close();
}
const logOut = async (page: Page) => { await settings(page); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.waitForURL((u) => u.pathname === '/' && !u.search); };
const over = (page: Page) => expect.poll(() => owed(page), { timeout: 15_000 }).toBeNull();
const theme = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.theme.v1'));

test('A logs out and the delete is slow; B signs in, writes and sets the app: the next open takes nothing of his', async ({ page, context }) => {
  const a = name(), b = name(); await make(page, b); await context.clearCookies(); await make(page, a); await signIn(page, a); await write(page, 'Words of the first man'); await page.evaluate(() => localStorage.setItem('mcsa.old.scrap', 'his'));
  const go = await hold(context, ['mcsa-messages']); await logOut(page); expect(await owed(page)).toBe('w');
  await signIn(page, b); await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet'); expect(new URL(page.url()).pathname, 'not bounced to the start').toBe('/journal');
  await write(page, 'Words of the second man'); await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark'));
  await page.goto('/?screen=home'); await page.waitForTimeout(3500); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the second man'); expect(new URL(page.url()).pathname).toBe('/journal');
  await go(); await over(page); await page.goto('/?screen=home'); await page.waitForTimeout(500); await page.goto('/journal');
  await expect(main(page)).toContainText('Words of the second man'); await expect(main(page)).not.toContainText('Words of the first man'); expect(await theme(page)).toBe('dark'); expect(await page.evaluate(() => localStorage.getItem('mcsa.old.scrap'))).toBeNull();
});

test('one man: he logs out slowly, signs back in and writes; his new words stay and the old ones are gone', async ({ page, context }) => {
  const a = name(); await make(page, a); await signIn(page, a); await write(page, 'Old words'); const go = await hold(context, ['mcsa-messages']); await logOut(page); expect(await owed(page)).toBe('w');
  await signIn(page, a); await write(page, 'New words'); await page.goto('/?screen=home'); await page.waitForTimeout(3500); await go(); await over(page);
  await page.goto('/journal'); await expect(main(page)).toContainText('New words'); await expect(main(page)).not.toContainText('Old words');
});

test('the journal itself is what is slow: the next man is told it can\'t open, never shown the other\'s; then it is his', async ({ page, context }) => {
  const a = name(), b = name(); await make(page, b); await context.clearCookies(); await make(page, a); await signIn(page, a); await write(page, 'Words of the first man');
  const go = await hold(context, ['mcsa-journal']); await logOut(page); await signIn(page, b); await page.goto('/journal'); await page.waitForTimeout(4000); await expect(main(page)).not.toContainText('Words of the first man');
  await go(); await over(page); await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet'); await write(page, 'Words of the second man'); await page.goto('/?screen=home'); await page.waitForTimeout(500); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the second man'); await expect(main(page)).not.toContainText('Words of the first man');
});

test('two men keep things here; one leaves slowly and a third takes his place: the other keeps his, and nobody sees the leaver\'s', async ({ page, context }) => {
  const a = name(), b = name(), c = name(); for (const h of [b, c]) { await make(page, h); await context.clearCookies(); } await make(page, a); await signIn(page, a); await write(page, 'Words of the first man'); await context.clearCookies();
  await signIn(page, b); await write(page, 'Words of the second man'); const go = await hold(context, ['mcsa-messages', 'mcsa-goals~1']); await logOut(page);
  await signIn(page, c); await page.goto('/journal'); await page.waitForTimeout(3500); await expect(main(page)).not.toContainText('Words of the'); await go(); await over(page); await page.goto('/?screen=home'); await page.goto('/journal'); await write(page, 'Words of the third man'); await page.goto('/?screen=home'); await page.goto('/journal');
  await expect(main(page)).toContainText('Words of the third man'); await expect(main(page)).not.toContainText('Words of the second man'); await context.clearCookies();
  await signIn(page, a); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the first man');
});

test('what waits to be sent, and the inbox: the leaver\'s go before the next man\'s are kept, and the next man\'s stay', async ({ page, context }) => {
  const a = name(), b = name(); await make(page, b); await context.clearCookies(); await make(page, a); await signIn(page, a);
  const stop = async () => page.route('**/api/consent', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.continue())), flip = async () => { await page.goto('/?screen=privacy'); await page.locator('[data-action="c.toggle"]').nth(2).click(); await expect(page.locator('[data-host-screen="queued"]')).toBeVisible(); };
  const items = () => page.evaluate(() => new Promise<number>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; }; }));
  await stop(); await flip(); expect(await items()).toBe(1); const go = await hold(context, ['mcsa-messages']); await logOut(page); await signIn(page, b); await flip(); expect(await items(), 'his own, and only his').toBe(1);
  await page.goto('/?screen=home'); await page.waitForTimeout(3500); await go(); await over(page); await page.goto('/?screen=home'); await page.waitForTimeout(800); expect(await items(), 'still there after the clearing is over').toBe(1);
});

test('the app is closed before anything is cleared, and the next man signs in: only what was there goes', async ({ page, context }) => {
  const a = name(), b = name(); await make(page, b); await context.clearCookies(); await make(page, a); await signIn(page, a); await write(page, 'Words of the first man'); await page.evaluate(() => localStorage.setItem('mcsa.old.scrap', 'his')); await settings(page);
  await page.route('**/api/auth/signout', () => {}); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await expect.poll(() => owed(page)).toBe('ow'); await page.goto('about:blank'); await page.unroute('**/api/auth/signout');
  await signIn(page, b); await write(page, 'Words of the second man'); await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await over(page); await page.goto('/?screen=home'); await page.waitForTimeout(500); await page.goto('/journal');
  await expect(main(page)).toContainText('Words of the second man'); await expect(main(page)).not.toContainText('Words of the first man'); expect([await theme(page), await page.evaluate(() => localStorage.getItem('mcsa.old.scrap'))]).toEqual(['dark', null]);
});

test('it can\'t be told whose clearing is owed: the man who is here keeps his words and his settings', async ({ page }) => {
  const b = name(); await make(page, b); await signIn(page, b); await write(page, 'Words of the second man'); await page.evaluate(() => { localStorage.setItem('mcsa.theme.v1', 'dark'); localStorage.setItem('mcsa.out.v1', 'w'); });
  await page.goto('/?screen=home'); await page.waitForTimeout(500); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the second man'); expect(await theme(page)).toBe('dark'); await over(page);
});

test('HELP and the app open while a clearing is stuck', async ({ page, context }) => {
  const a = name(); await make(page, a); await signIn(page, a); const go = await hold(context, ['mcsa-messages', 'mcsa-queue', 'mcsa-journal']); await logOut(page);
  const t = Date.now(); await page.goto('/?screen=help'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible({ timeout: 2500 }); expect(Date.now() - t).toBeLessThan(5000); await page.goto('/help'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible({ timeout: 2500 }); await go();
});
