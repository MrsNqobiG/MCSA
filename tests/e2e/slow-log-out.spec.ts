import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { submitForm } from './targets';
import { NUMBERS } from './lines';

/**
 * L795: a log-out whose delete takes over 3 s leaves "this phone still needs clearing" written down (F206), and every open of the app
 * clears again until the delete has finished. Once a man has signed in and is the man here now, that clearing cannot tell who is leaving
 * and clears the whole phone (F135's fallback): his own things go. The delete is held open here on purpose, by another page that keeps
 * the leaving man's store open, so nothing depends on timing.
 */
test.use({ serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000); });
const PASS = 'correct horse battery', name = () => 'sl_' + Math.random().toString(36).slice(2, 10);
const owed = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.out.v1'));
const stores = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
/** opens the app, and waits until it has asked who is here and written down whose records these are */
async function open(page: Page, screen = 'home') {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=' + screen)]);
  await expect.poll(() => page.evaluate(() => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{"men":[]}'); return !!w.men[w.now]; }), { timeout: 20_000 }).toBe(true);
}
async function join(page: Page, handle: string) {
  await page.goto('/help');
  expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, [handle, PASS])).toBe(200);
  await open(page);
}
async function signIn(page: Page, handle: string) {
  await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS);
  await submitForm(page, page.locator('form button'));
  await open(page);
}
async function write(page: Page, words: string) {
  await page.goto('/journal'); await page.getByLabel('Write what you want').fill(words);
  await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
}
/** he logs out while something keeps his journal store open: he is told he is out, and the clearing is still owed. Close the page given back to let go. */
async function slowLogOut(page: Page, context: BrowserContext) {
  const holder = await context.newPage(); await holder.goto('/help');
  await holder.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-journal'); r.onsuccess = () => { (window as unknown as { held: IDBDatabase }).held = r.result; ok(); }; }));
  await open(page, 'settings');
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await owed(page)).toBe('w');
  return holder;
}
/** the hold is let go: the delete finishes and nothing is owed any more */
async function letGo(page: Page, holder: Page) { await holder.close(); await expect.poll(async () => { await page.waitForTimeout(500); return owed(page); }, { timeout: 20_000 }).toBeNull(); }
/** how many things wait to be sent from this phone */
const waiting = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}));
/** "I'm not safe" pressed where nothing gets through: it is kept on the phone, and the numbers show */
async function notSafeKept(page: Page) {
  await page.route('**/api/crisis/tickets', (r) => r.abort());
  await open(page, 'crisis');
  await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(NUMBERS).first()).toBeVisible();
  await expect.poll(() => waiting(page)).toBe(1);
}
/** A and B each keep a journal on this phone; A has logged out slowly, and B is signed in and is the man here now */
async function twoMen(page: Page, context: BrowserContext) {
  const a = name(), b = name();
  await join(page, a); await write(page, 'Words of the first man');
  await page.context().clearCookies(); // his session ended by itself
  await join(page, b); await write(page, 'Words of the second man');
  await page.context().clearCookies();
  await signIn(page, a);
  const holder = await slowLogOut(page, context);
  await signIn(page, b);
  expect(await owed(page)).toBe('w');
  return holder;
}

test('the next man\'s journal is not deleted by a clearing the last man left', async ({ page, context }) => {
  const holder = await twoMen(page, context);
  await open(page); // his next open, with the clearing still owed
  await letGo(page, holder);
  await page.goto('/journal');
  await expect(page.locator('main')).toContainText('Words of the second man');
  await expect(page.locator('main')).not.toContainText('Words of the first man');
});

test('the next man\'s kept "I\'m not safe" is not deleted by a clearing the last man left', async ({ page, context }) => {
  const holder = await twoMen(page, context);
  await notSafeKept(page);
  await open(page);
  expect(await waiting(page)).toBe(1);
  await letGo(page, holder);
  expect(await waiting(page)).toBe(1);
});

test('one man: he logs out, signs in again, and what he then keeps is not deleted by his own old clearing', async ({ page, context }) => {
  const a = name();
  await join(page, a); await write(page, 'Words before he logged out');
  const holder = await slowLogOut(page, context);
  await signIn(page, a);
  await notSafeKept(page);
  await open(page);
  expect(await waiting(page)).toBe(1);
  await letGo(page, holder);
  expect(await waiting(page)).toBe(1);
});

test('what the last man left is really gone once the delete can finish (this must go on passing)', async ({ page, context }) => {
  const holder = await twoMen(page, context);
  await open(page);
  await letGo(page, holder);
  await page.goto('/journal'); await expect(page.getByLabel('Write what you want')).toBeEnabled();
  await expect(page.locator('main')).not.toContainText('Words of the first man');
  // no store left has his words' tables under a place that is not the next man's
  const his = await page.evaluate(() => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1')!); return w.now ? 'mcsa-journal~' + w.now : 'mcsa-journal'; });
  expect((await stores(page)).filter((n) => n?.startsWith('mcsa-journal') && n !== his)).toEqual([]);
});

test('nothing owed: "I\'m not safe" is kept, and still there at the next open (the check the two above rest on)', async ({ page }) => {
  await join(page, name());
  await notSafeKept(page);
  await open(page);
  expect(await waiting(page)).toBe(1);
});
