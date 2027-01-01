import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { saysNoSignal } from './offline';
import { createHash } from 'node:crypto';
import { submitForm } from './targets';
import { NUMBERS } from './lines';
import { homeIsDone, leftOf } from './left';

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
/** never an empty list for a question that got no answer: asked while the page loads again, it is asked once more */
const stores = async (page: Page, more = 5): Promise<(string | undefined)[]> => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name)).catch(async (e: Error) => { if (!more || !/context was destroyed/i.test(e.message)) throw e; await page.waitForLoadState(); return stores(page, more - 1); });
const tag = (handle: string) => createHash('sha256').update('mcsa-whose|' + handle.toLowerCase()).digest('hex').slice(0, 16);
/** opens the app, and waits until it has asked who is here and written down whose records these are */
async function open(page: Page, screen = 'home', handle = '') {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=' + screen)]);
  await expect.poll(() => page.evaluate(() => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{"men":[]}'); return String(w.men[w.now] ?? ''); }), { timeout: 20_000 }).toMatch(handle ? tag(handle) : /./); // the man who has just come, not the one before him
}
async function join(page: Page, handle: string) {
  await page.goto('/help');
  expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, [handle, PASS])).toBe(200);
  await open(page, 'home', handle);
}
async function signIn(page: Page, handle: string) {
  await page.goto('/signin'); await page.locator('html[data-ready]').waitFor({ state: 'attached' }); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS);
  await submitForm(page, page.locator('form button'));
  await open(page, 'home', handle);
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
  const tried = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/api/crisis/tickets')); // kept first, sent just after: the test may not put signal back in between
  await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(NUMBERS).first()).toBeVisible();
  await expect.poll(() => waiting(page)).toBe(1);
  await tried;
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
  expect((await leftOf(page, /^mcsa-journal/)).filter((n) => !n.startsWith(his + ':'))).toEqual([]);
});

test('nothing owed: "I\'m not safe" is kept, and still there at the next open (the check the two above rest on)', async ({ page }) => {
  await join(page, name());
  await notSafeKept(page);
  await open(page);
  expect(await waiting(page)).toBe(1);
});

// ---- the fix (F244): each store that must go is written down by name and deleted once, before anybody opens it again ----

const quietJoin = async (page: Page, handle: string) => { await page.goto('/help'); expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, [handle, PASS])).toBe(200); };
/** through the real sign-in page; it ends on Home, and (unless a clearing is still owed) with Home's own store open (F324) */
const through = async (page: Page, handle: string) => { await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await submitForm(page, page.locator('form button')); await page.waitForURL(/screen=home/); if ((await owed(page)) === null) await homeIsDone(page); };
const settings = (page: Page) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
const keep = async (page: Page, words: string) => { if (new URL(page.url()).pathname !== '/journal') await page.goto('/journal'); await page.getByLabel('Write what you want').fill(words); await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.getByRole('status')).toHaveText('Saved on this phone.'); };
const main = (page: Page) => page.locator('main');
/** another tab keeps these stores open and does not let go, as a slow phone would. Each has the shape the app gives it. */
async function hold(context: BrowserContext, names: string[]) {
  const tab = await context.newPage(); await tab.goto('/works-offline.html');
  await tab.evaluate(async (all) => { const g = globalThis as { held?: IDBDatabase[] }; g.held = [];
    for (const n of all) g.held.push(await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(n); r.onupgradeneeded = () => { r.result.createObjectStore(n === 'mcsa-queue' ? 'items' : 'entries', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('keys'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); }, names);
  return () => tab.close();
}
/** `asked`: his request for a person waits. F338: it is tried once more, and he presses the second button */
const slowOut = async (page: Page, asked = false, when = async () => {}) => { await settings(page); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); if (asked) { const b = page.getByRole('button', { name: 'Log out: my request will not be sent' }); await expect(b).toBeVisible({ timeout: 25_000 }); await when(); await b.click(); } await page.waitForURL((u) => u.pathname === '/' && !u.search); };
const over = (page: Page) => expect.poll(() => owed(page), { timeout: 15_000 }).toBeNull();
const theme = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.theme.v1'));

test('A logs out and the delete is slow; B signs in, writes and sets the app: the next open takes nothing of his', async ({ page, context }) => {
  const a = name(), b = name(); await quietJoin(page, b); await context.clearCookies(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man'); await page.evaluate(() => localStorage.setItem('mcsa.old.scrap', 'his'));
  const go = await hold(context, ['mcsa-messages']); await slowOut(page); expect(await owed(page)).toBe('w');
  await through(page, b); await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet'); expect(new URL(page.url()).pathname, 'not bounced to the start').toBe('/journal');
  await keep(page, 'Words of the second man'); await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark'));
  await page.goto('/?screen=home'); await page.waitForTimeout(3500); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the second man'); expect(new URL(page.url()).pathname).toBe('/journal');
  await go(); await over(page); await page.goto('/?screen=home'); await page.waitForTimeout(500); await page.goto('/journal');
  await expect(main(page)).toContainText('Words of the second man'); await expect(main(page)).not.toContainText('Words of the first man'); expect(await theme(page)).toBe('dark'); expect(await page.evaluate(() => localStorage.getItem('mcsa.old.scrap'))).toBeNull();
});

test('one man: he logs out slowly, signs back in and writes; his new words stay and the old ones are gone', async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); await keep(page, 'Old words'); const go = await hold(context, ['mcsa-messages']); await slowOut(page); expect(await owed(page)).toBe('w');
  await through(page, a); await keep(page, 'New words'); await page.goto('/?screen=home'); await page.waitForTimeout(3500); await go(); await over(page);
  await page.goto('/journal'); await expect(main(page)).toContainText('New words'); await expect(main(page)).not.toContainText('Old words');
});

test('the journal itself is what is slow: the next man is told it can\'t open, never shown the other\'s; then it is his', async ({ page, context }) => {
  const a = name(), b = name(); await quietJoin(page, b); await context.clearCookies(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man');
  const go = await hold(context, ['mcsa-journal']); await slowOut(page); await through(page, b); await page.goto('/journal'); await page.waitForTimeout(4000); await expect(main(page)).not.toContainText('Words of the first man');
  await go(); await over(page); await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet'); await keep(page, 'Words of the second man'); await page.goto('/?screen=home'); await page.waitForTimeout(500); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the second man'); await expect(main(page)).not.toContainText('Words of the first man');
});

test('two men keep things here; one leaves slowly and a third takes his place: the other keeps his, and nobody sees the leaver\'s', async ({ page, context }) => {
  const a = name(), b = name(), c = name(); for (const h of [b, c]) { await quietJoin(page, h); await context.clearCookies(); } await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man'); await context.clearCookies();
  await through(page, b); await keep(page, 'Words of the second man'); const go = await hold(context, ['mcsa-messages', 'mcsa-goals~1']); await slowOut(page);
  await through(page, c); await page.goto('/journal'); await page.waitForTimeout(3500); await expect(main(page)).not.toContainText('Words of the'); await go(); await over(page); await page.goto('/?screen=home'); await page.goto('/journal'); await keep(page, 'Words of the third man'); await page.goto('/?screen=home'); await page.goto('/journal');
  await expect(main(page)).toContainText('Words of the third man'); await expect(main(page)).not.toContainText('Words of the second man'); await context.clearCookies();
  await through(page, a); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the first man');
});

test('what waits to be sent, and the inbox: the leaver\'s go before the next man\'s are kept, and the next man\'s stay', async ({ page, context }) => {
  const a = name(), b = name(); await quietJoin(page, b); await context.clearCookies(); await quietJoin(page, a); await through(page, a);
  const stop = async () => page.route('**/api/consent', (r) => (r.request().method() === 'POST' ? r.abort('internetdisconnected') : r.continue())), flip = async () => { await page.goto('/?screen=privacy'); await page.locator('[data-action="c.toggle"]').nth(2).click(); await expect(page.locator('[data-host-screen="queued"]')).toBeVisible(); };
  const items = () => page.evaluate(() => new Promise<number>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; }; }));
  await stop(); await flip(); expect(await items()).toBe(1); const go = await hold(context, ['mcsa-messages']); await slowOut(page); await through(page, b); await flip(); expect(await items(), 'his own, and only his').toBe(1);
  await page.goto('/?screen=home'); await page.waitForTimeout(3500); await go(); await over(page); await page.goto('/?screen=home'); await page.waitForTimeout(800); expect(await items(), 'still there after the clearing is over').toBe(1);
});

test('the app is closed before anything is cleared, and the next man signs in: only what was there goes', async ({ page, context }) => {
  const a = name(), b = name(); await quietJoin(page, b); await context.clearCookies(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man'); await page.evaluate(() => localStorage.setItem('mcsa.old.scrap', 'his')); await settings(page);
  await page.route('**/api/auth/signout', () => {}); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await expect.poll(() => owed(page)).toBe('ow'); await page.goto('about:blank'); await page.unroute('**/api/auth/signout');
  await through(page, b); await keep(page, 'Words of the second man'); await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await over(page); await page.goto('/?screen=home'); await page.waitForTimeout(500); await page.goto('/journal');
  await expect(main(page)).toContainText('Words of the second man'); await expect(main(page)).not.toContainText('Words of the first man'); expect([await theme(page), await page.evaluate(() => localStorage.getItem('mcsa.old.scrap'))]).toEqual(['dark', null]);
});

test('it can\'t be told whose clearing is owed: the man who is here keeps his words and his settings', async ({ page }) => {
  const b = name(); await quietJoin(page, b); await through(page, b); await keep(page, 'Words of the second man'); await page.evaluate(() => { localStorage.setItem('mcsa.theme.v1', 'dark'); localStorage.setItem('mcsa.out.v1', 'w'); });
  await page.goto('/?screen=home'); await page.waitForTimeout(500); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the second man'); expect(await theme(page)).toBe('dark'); await over(page);
});

test('HELP and the app open while a clearing is stuck', async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); const go = await hold(context, ['mcsa-messages', 'mcsa-queue', 'mcsa-journal']); await slowOut(page);
  const t = Date.now(); await page.goto('/?screen=help'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible({ timeout: 2500 }); expect(Date.now() - t).toBeLessThan(5000); await page.goto('/help'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible({ timeout: 2500 }); await go();
});

/** the app is closed and opened again: a new page, nothing left in memory */
const reopen = async (page: Page, context: BrowserContext) => { const next = await context.newPage(); await page.close(); await next.goto('/?screen=home'); await next.waitForTimeout(700); return next; };
for (const same of [false, true]) test(`still owed across two more opens, the app closed in between: ${same ? 'the same man, back again,' : 'the next man'} loses nothing`, async ({ page, context }) => {
  const a = name(), b = same ? a : name(); if (!same) { await quietJoin(page, b); await context.clearCookies(); } await quietJoin(page, a); await through(page, a); await keep(page, 'Old words'); const go = await hold(context, ['mcsa-messages']); await slowOut(page);
  await through(page, b); await keep(page, 'New words'); await page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark'));
  let now = page; for (let i = 0; i < 2; i++) { now = await reopen(now, context); expect(await owed(now)).toBe('w'); await now.goto('/journal'); await expect(main(now)).toContainText('New words'); expect(await theme(now)).toBe('dark'); }
  await go(); await over(now); now = await reopen(now, context); await now.goto('/journal'); await expect(main(now)).toContainText('New words'); await expect(main(now)).not.toContainText('Old words'); expect(await theme(now)).toBe('dark');
});

for (const same of [false, true]) test(`signal is back at the next open, the old clearing still owed: ${same ? 'the same man, back again:' : 'the next man\'s'} request for a person arrives once, as him`, async ({ page, context }) => {
  const a = name(), b = same ? a : name(); await join(page, a); await keep(page, 'Old words'); if (!same) { await context.clearCookies(); await join(page, b); await context.clearCookies(); await signIn(page, a); } const holder = await slowLogOut(page, context);
  await signIn(page, b); await notSafeKept(page); const sent: string[] = []; let answered = false, goNow = () => {}; const held = new Promise<void>((ok) => { goNow = ok; });
  await page.unroute('**/api/crisis/tickets'); page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/crisis/tickets') sent.push(String(JSON.parse(r.postData() ?? '{}').clientRef)); });
  await page.route('**/api/crisis/tickets', async (r) => { await held; await r.continue(); }); page.on('response', (r) => { if (new URL(r.url()).pathname === '/api/crisis/tickets') answered = r.status() === 200; });
  await page.goto('/?screen=home'); await expect.poll(() => sent.length).toBe(1); expect(await owed(page)).toBe('w'); await page.waitForTimeout(500);
  await expect(page.locator('.phone')).not.toContainText(/has reached the on-call team|Sent to the on-call team/); expect(answered).toBe(false); goNow();
  await expect(page.locator('.phone')).toContainText('has reached the on-call team'); await expect(page.locator('.phone')).not.toContainText('without your name'); await expect.poll(() => waiting(page)).toBe(0);
  await page.goto('/?screen=home'); await page.waitForTimeout(800); expect(new Set(sent).size).toBe(1); expect(sent.length, 'sent once').toBe(1);
  const { default: pg } = await import('pg'), db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { const id = (await db.query('SELECT id::text FROM operational.accounts WHERE handle = $1', [b])).rows[0].id; expect((await db.query('SELECT raised_by::text AS who FROM clinical.crisis_tickets WHERE client_ref::text = $1', [sent[0]])).rows).toEqual([{ who: id }]); } finally { await db.end(); }
  await letGo(page, holder);
});

test('the last man\'s own kept "I\'m not safe" is never sent by the next man', async ({ page, context }) => {
  const a = name(), b = name(); await join(page, b); await context.clearCookies(); await join(page, a); await homeIsDone(page); await notSafeKept(page); const go = await hold(context, ['mcsa-messages']); await slowOut(page, true);
  await page.unroute('**/api/crisis/tickets'); let posts = 0; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) posts++; });
  await signIn(page, b); await page.goto('/?screen=home'); await page.waitForTimeout(1000); expect([posts, await waiting(page)]).toEqual([0, 0]); await go(); await over(page);
});

test('a man who has just joined in the app is named at once: his journal never shows the last man\'s words, even when the rest of the app did not load', async ({ page, context }) => {
  await join(page, name()); await write(page, 'Words of the first man'); await context.clearCookies();
  let lost = 0; // the part of the app that sorts out whose things are here never arrives (a weak link)
  await page.route(/\.js(\?|$)/, async (r) => { const got = await r.fetch(); if ((await got.text()).includes('another man')) { lost++; await r.abort().catch(() => {}); } else await r.fulfill({ response: got }).catch(() => {}); }); // the page may have moved on: nothing is left to answer
  await page.goto('/');
  for (const a of ['goRole', 'goPopiaMember', 'on28.skip']) await page.locator(`[data-action="${a}"]`).click();
  await expect(page.locator('[data-action="pc.toggle"]').first()).toBeVisible();
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  for (const a of ['popiaContinue', 'goAvatar']) await page.locator(`[data-action="${a}"]`).click();
  await page.fill('input[name="handle"]', name()); await page.fill('input[name="passphrase"]', PASS);
  await page.locator('[data-host-screen="join"] button.primary').click(); await expect(page.locator('[data-host-screen="codes"]')).toBeVisible();
  expect(lost).toBeGreaterThan(0); await page.unrouteAll({ behavior: 'wait' }); // one may still be on its way
  await page.goto('/journal'); await expect(page.getByLabel('Write what you want')).toBeEnabled(); await expect(page.locator('main')).toContainText('Nothing written yet');
  await expect(page.locator('main')).not.toContainText('Words of the first man');
});

test('the app is killed half-way through the first step, two men on the phone: it is done again, and the other man\'s journal is still his', async ({ page, context }) => {
  const a = name(), b = name(); await join(page, b); await write(page, 'Words of the second man'); await context.clearCookies(); await join(page, a); await write(page, 'Words of the first man'); await open(page, 'settings');
  // the phone's storage as it was right after the marker went, which is where a kill hurts most
  await page.evaluate(() => { const real = Storage.prototype.removeItem; Storage.prototype.removeItem = function (k) { real.call(this, k); if (k === 'mcsa.journal.mark.v1') { Storage.prototype.removeItem = real; sessionStorage.clear(); (window as unknown as { half: string }).half = JSON.stringify({ ...localStorage }); void (window as unknown as { tell: (s: string) => void }).tell(JSON.stringify({ ...localStorage })); } }; });
  const half = new Promise<string>((ok) => { void page.exposeFunction('tell', ok); }); await page.waitForTimeout(200);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); const was = JSON.parse(await half) as Record<string, string>; await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(was['mcsa.journal.mark.v1']).toBeUndefined(); expect(was['mcsa.begun.v1'], 'the first step is not over').toBeUndefined();
  await page.goto('/works-offline.html'); await page.evaluate((all) => { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v); }, was);
  await page.goto('/?screen=home'); await expect.poll(() => owed(page), { timeout: 15_000 }).toBeNull(); await signIn(page, b);
  await page.goto('/journal'); await expect(page.locator('main')).toContainText('Words of the second man'); await expect(page.locator('main')).not.toContainText('Words of the first man');
});

test('he logs out before a slow phone has written down whose records these are: his words still go', async ({ page, context }) => {
  await join(page, name()); await write(page, 'Words of the first man'); await page.goto('/works-offline.html'); await page.evaluate(() => localStorage.removeItem('mcsa.whose.v1'));
  const busy = await context.newPage(); await busy.goto('/works-offline.html'); await busy.evaluate(() => { void navigator.locks.request('mcsa.whose.v1', () => new Promise(() => {})); }); // the writing down waits, as on a slow phone
  await settings(page); let answer = () => {}; const held = new Promise<void>((ok) => { answer = ok; }); await page.route('**/api/auth/signout', async (r) => { await held; await r.continue(); });
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await expect(page.locator('[data-action="logOutNow"]')).toHaveText('One moment…'); await page.locator('.help-badge').click();
  await busy.close(); await page.waitForTimeout(700); expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{"men":[]}').men), 'F281: its turn came after he asked to leave, so he is not one of the men here any more').toEqual([]);
  const said = page.waitForResponse((r) => r.url().endsWith('/api/auth/signout')); answer(); await said; await page.waitForTimeout(500);
  await page.goto('/journal', { waitUntil: 'commit' }); await page.waitForURL((u) => u.pathname === '/'); await over(page); // that page clears the phone and leaves for the first page itself
  expect(await page.evaluate(() => localStorage.getItem('mcsa.whose.v1')), 'nor is anything else that names him left').toBeNull(); expect(await leftOf(page)).toEqual([]);
  await page.goto('/journal'); await expect(page.getByLabel('Write what you want')).toBeEnabled(); await expect(main(page)).not.toContainText('Words of the first man');
});

test('he logs out before the server has said who is here, and nothing on the phone names him yet: the whole phone is cleared, as he is told', async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await page.goto('/works-offline.html'); await page.evaluate(() => { localStorage.clear(); localStorage.setItem('mcsa.theme.v1', 'dark'); });
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-journal', 1); r.onupgradeneeded = () => { r.result.createObjectStore('entries', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('keys'); }; r.onsuccess = () => { r.result.close(); ok(); }; }));
  let ask = () => {}; const asked = new Promise<void>((ok) => { ask = ok; }); await context.addInitScript((t) => { if (!sessionStorage.getItem('named')) { sessionStorage.setItem('named', '1'); document.cookie = `mcsa_named=${t}; path=/; secure; samesite=strict`; } }, tag(a));
  await page.route('**/api/me', () => { ask(); }); await page.goto('/?screen=settings'); await asked; expect(await page.evaluate(() => [localStorage.getItem('mcsa.whose.v1'), document.cookie.includes('mcsa_named=')])).toEqual([null, true]); // all three together
  const out = page.waitForResponse((r) => r.url().endsWith('/api/auth/signout')); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); expect((await out).ok()).toBe(true);
  await expect.poll(async () => { await page.waitForTimeout(300); return owed(page); }).toBeNull(); expect(await theme(page)).toBeNull(); expect(await leftOf(page)).toEqual([]);
});

test('Firefox: a page that went away still has his stores open, so a delete would wait for ever: they are emptied, and the next man can write at once', async ({ page, context, browserName }) => {
  const a = name(), b = name(); await quietJoin(page, b); await context.clearCookies(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man');
  const go = await hold(context, ['mcsa-journal', 'mcsa-queue']); await page.evaluate(() => sessionStorage.setItem('mcsa.leftopen.v1', '["mcsa-journal","mcsa-queue"]')); await slowOut(page);
  if (browserName === 'firefox') await over(page); else { expect(await owed(page), 'the others delete, and wait').toBe('w'); await go(); await over(page); } // Firefox: still held open here
  await through(page, b); await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet'); await keep(page, 'Words of the second man'); await page.goto('/?screen=home'); await page.waitForTimeout(500); await page.goto('/journal');
  await expect(main(page)).toContainText('Words of the second man'); await expect(main(page)).not.toContainText('Words of the first man'); if (browserName === 'firefox') await go();
});

const LEFT_OPEN = 'mcsa.leftopen.v1', leftOpen = async (page: Page, ...names: string[]) => { await page.goto('/works-offline.html'); await page.evaluate(([k, more]) => sessionStorage.setItem(k as string, JSON.stringify([...new Set([...JSON.parse(sessionStorage.getItem(k as string) ?? '[]'), ...more])])), [LEFT_OPEN, names]); }; // from a page with none of the app's code: that would write its own over it. L1091: added to what the app itself wrote down, never in its place, as the app does
test('a page that goes away while a store is still being opened writes that store down, in Firefox only; one that had its answer writes nothing', async ({ page, browserName }) => {
  const note = () => page.evaluate((k) => sessionStorage.getItem(k), LEFT_OPEN); await quietJoin(page, name()); await keep(page, 'Words'); await page.goto('/works-offline.html'); expect(await note()).toBeNull();
  await page.addInitScript(() => { const real = IDBFactory.prototype.open; IDBFactory.prototype.open = function (...a: Parameters<typeof real>) { return a[0] === 'mcsa-journal' && location.pathname === '/journal' ? (new EventTarget() as IDBOpenDBRequest) : real.apply(this, a); }; });
  await page.goto('/journal'); await page.waitForTimeout(700); await page.goto('/works-offline.html'); expect(await note()).toBe(browserName === 'firefox' ? '["mcsa-journal"]' : null);
});

/** what each store on this phone still holds: how many things in each table, and the names of what stands beside them (keys, the mark) */
const inside = (page: Page) => page.evaluate(async () => Object.fromEntries(await Promise.all((await indexedDB.databases()).map((d) => new Promise<[string, Record<string, unknown>]>((ok, no) => {
  const r = indexedDB.open(d.name!), has: Record<string, unknown> = {}; r.onupgradeneeded = () => r.transaction!.abort(); r.onerror = () => ok([d.name!, { gone: true }]);
  r.onsuccess = () => { const db = r.result, all = [...db.objectStoreNames]; if (!all.length) { db.close(); ok([d.name!, has]); return; } const tx = db.transaction(all); for (const n of all) { const k = tx.objectStore(n).getAllKeys(); k.onsuccess = () => { has[n] = n === 'keys' ? k.result : k.result.length; }; } tx.oncomplete = () => { db.close(); ok([d.name!, has]); }; tx.onabort = () => no(tx.error); };
}))))) as Promise<Record<string, Record<string, unknown>>>;

test('a queue that was emptied stays as it is when a signed-out page looks into it: no key is made for it', async ({ page }) => {
  await page.goto('/works-offline.html'); await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onupgradeneeded = () => { r.result.createObjectStore('items', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('keys').put('made-up mark', 'emptied'); }; r.onsuccess = () => { r.result.close(); ok(); }; }));
  await page.goto('/'); await expect(page.locator('.phone[data-screen="landing"]')).toBeVisible(); await page.waitForLoadState('networkidle'); await page.waitForTimeout(700); expect(await inside(page)).toEqual({ 'mcsa-queue': { items: 0, keys: ['emptied'] } });
});

/** this page never hears that another tab changed the phone's lists */
const deaf = (p: Page) => p.addInitScript(() => { const real = window.addEventListener.bind(window) as (...x: unknown[]) => void; window.addEventListener = ((...x: unknown[]) => { if (x[0] !== 'storage') real(...x); }) as typeof window.addEventListener; });
test('he is still saving in another tab as his stores go: it is not kept, he is told, and the next man never sees it', async ({ page, context }) => {
  const a = name(), b = name(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man');
  const other = await context.newPage(); await deaf(other); await other.goto('/journal'); await expect(main(other)).toContainText('Words of the first man');
  await other.evaluate(() => { const g = globalThis as { go?: () => void }, real = crypto.subtle.encrypt.bind(crypto.subtle), wait = new Promise<void>((ok) => { g.go = ok; }); crypto.subtle.encrypt = async (...x: Parameters<typeof real>) => { (globalThis as { at?: boolean }).at = true; await wait; return real(...x); }; });
  await other.getByLabel('Write what you want').fill('Late words of the first man'); await other.getByRole('button', { name: 'Save to this phone' }).click(); await other.waitForFunction(() => (globalThis as { at?: boolean }).at);
  await leftOpen(page, 'mcsa-journal'); await slowOut(page); await over(page); await other.evaluate(() => (globalThis as { go?: () => void }).go!()); await expect(main(other)).toContainText("Couldn't save on this phone");
  const rows = await other.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-journal') ? 0 : new Promise<number>((ok, no) => { const r = indexedDB.open('mcsa-journal'); r.onerror = () => no(r.error); r.onsuccess = () => { const c = r.result.transaction('entries').objectStore('entries').count(); c.onsuccess = () => { r.result.close(); ok(c.result); }; }; })); expect(rows).toBe(0);
  await other.close(); await quietJoin(page, b); await through(page, b); await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet'); await expect(main(page)).not.toContainText('Late words');
});

test('his journal, goals, messages and home are open in other tabs when the only man on this phone logs out: none shows or keeps anything of his after it', async ({ page, context }) => {
  const a = name(), b = name(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man');
  const goal = 'Walk with my son', tabs = await Promise.all([1, 2, 3, 4].map(() => context.newPage())), [journal, goals, messages, home] = tabs;
  await goals.goto('/goals'); await goals.getByRole('button', { name: 'Set a goal' }).click(); await goals.getByLabel('Body & fitness').check(); await goals.getByLabel('Your goal, in your own words').fill(goal); await goals.getByLabel('When (a time or a place)').fill('after supper'); await goals.getByLabel('I will (one tiny step)').fill('put on my shoes'); await goals.getByRole('button', { name: 'Save my goal' }).click(); await expect(main(goals)).toContainText(goal);
  await journal.goto('/journal'); await expect(main(journal)).toContainText('Words of the first man'); await messages.goto('/messages'); await expect(main(messages)).toBeVisible(); await messages.waitForLoadState('networkidle'); await home.goto('/?screen=home'); await home.waitForLoadState('networkidle');
  await journal.getByLabel('Write what you want').fill('Half a thought'); await slowOut(page); await over(page);
  for (const [t, what] of [[journal, 'journal'], [goals, 'goals'], [messages, 'messages']] as [Page, string][]) await t.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 10_000 }).catch(() => { throw new Error(`${what} stayed open`); });
  await expect(home.locator('body')).not.toContainText(goal); for (const t of tabs) await expect(t.locator('body')).not.toContainText(/Words of the first man|Half a thought|Walk with my son/); expect(await leftOf(page)).toEqual([]);
  await quietJoin(page, b); await through(page, b); await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet'); await expect(page.getByLabel('Write what you want')).toHaveValue(''); await page.goto('/goals'); await expect(main(page)).not.toContainText(goal);
});

/** from now on, every time this page opens a store to WRITE in it, his draft too (it does not first ask the browser for its list), the phone is slow to answer: `at` says it is
 *  waiting, `go()` lets the answer through. Gives back what was really
 *  kept in the store after that; told through the console, for the page may leave. */
type Slow = { at?: boolean; go?: () => void };
const slowToOpen = async (p: Page, store: string) => { const wrote: string[] = []; p.on('console', (m) => { if (m.text().startsWith('F279 ')) wrote.push(m.text()); }); await p.evaluate((store) => {
  const g = globalThis as unknown as Slow, wait = new Promise<void>((ok) => { g.go = ok; }); let looked = false;
  const list = indexedDB.databases.bind(indexedDB), real = indexedDB.open.bind(indexedDB), set = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!.set!;
  IDBFactory.prototype.databases = () => { looked = true; return list(); };
  const later = setTimeout; globalThis.setTimeout = ((f: () => void, ms?: number, ...x: unknown[]) => later(f, ms === 2500 ? 60_000 : ms, ...x)) as typeof setTimeout; // the app asks again after 2.5 s (OPEN_MS): here the log-out always comes first
  IDBFactory.prototype.open = (n: string, v?: number) => {
    const r = real(n, v), toWrite = n === store && !looked; looked = false;
    if (toWrite) Object.defineProperty(r, 'onsuccess', { set(f: (e: Event) => void) { set.call(r, (e: Event) => { g.at = true; void wait.then(() => f.call(r, e)); }); } });
    return r;
  };
  const seal = crypto.subtle.encrypt.bind(crypto.subtle), drafts = new WeakSet<object>(); // told apart before it is encrypted, by the number it is sealed with
  SubtleCrypto.prototype.encrypt = ((how: AesGcmParams, k: CryptoKey, what: Uint8Array<ArrayBuffer>) => { if (new TextDecoder().decode(what).startsWith('{"draft":true')) drafts.add(how.iv); return seal(how, k, what); }) as typeof seal;
  const add = IDBObjectStore.prototype.add;
  IDBObjectStore.prototype.add = function (this: IDBObjectStore, ...x: Parameters<typeof add>) { if (g.at && this.transaction.db.name === store && this.name === 'entries') this.transaction.addEventListener('complete', () => { console.log((drafts.has((x[0] as { iv: object }).iv) ? 'F279 a draft kept in ' : 'F279 kept in ') + store); }); return add.apply(this, x); };
}, store); return wrote; };
/** the page may leave for the first page as it hears the answer: that is right */
const answer = (p: Page) => p.evaluate(() => { (globalThis as unknown as Slow).go!(); }).catch((e: Error) => { if (!/context was destroyed/i.test(e.message)) throw e; });
test('F279: he saves in one tab and the phone is slow to open his journal; he logs out in another meanwhile: nothing is kept', async ({ page, context }) => {
  const a = name(), b = name(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man'); const other = await context.newPage(); await deaf(other);
  await other.goto('/journal'); await expect(main(other)).toContainText('Words of the first man'); const wrote = await slowToOpen(other, 'mcsa-journal');
  await other.getByLabel('Write what you want').fill('Late words of the first man'); await other.getByRole('button', { name: 'Save to this phone' }).click(); await other.waitForFunction(() => (globalThis as unknown as Slow).at);
  await leftOpen(page, 'mcsa-journal'); await slowOut(page); await answer(other); await over(page);
  await other.waitForTimeout(1000); expect(wrote, 'nothing is written after the log-out').toEqual([]); expect(await leftOf(page)).toEqual([]);
  await quietJoin(page, b); await through(page, b); await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet');
});
const MARKER = 'mcsa.journal.mark.v1', marker = (p: Page) => p.evaluate((k) => localStorage.getItem(k), MARKER);
/** no room for anything more in localStorage; IndexedDB still has room */
const fillUp = async (p: Page) => { await p.evaluate(() => { for (let n = 1 << 22; n >= 1; n = Math.floor(n / 2)) for (let i = 0; i < 12; i++) try { localStorage.setItem(`fill.${n}.${i}`, 'x'.repeat(n)); } catch { break; } }); expect(await p.evaluate(() => { try { localStorage.setItem('one.more.key', 'x'); return true; } catch { return false; } }), 'it is really full').toBe(false); };
/** his journal is open and nothing was ever kept in it: the phone has no marker yet, and looking made none */
async function firstLook(page: Page, context: BrowserContext, { named = true } = {}) {
  const a = name(); await quietJoin(page, a); if (named) await through(page, a); else await context.clearCookies({ name: 'mcsa_named' }); // F283: every way in names him now
  await page.goto('/works-offline.html'); // Home makes the marker, in any tab: from here on only his journal is open
  const other = await context.newPage(); await deaf(other); await other.goto('/journal'); await expect(main(other)).toContainText('Nothing written yet');
  await other.evaluate((k) => localStorage.removeItem(k), MARKER); await other.reload(); await expect(main(other)).toContainText('Nothing written yet');
  expect(await marker(other), 'a look makes no marker').toBeNull(); expect(await stores(other)).not.toContain('mcsa-journal'); expect(await other.evaluate(() => localStorage.getItem('mcsa.whose.v1') !== null), 'he is written down').toBe(named);
  return other;
}
const press = async (p: Page, words: string) => { await p.getByLabel('Write what you want').fill(words); await p.getByRole('button', { name: 'Save to this phone' }).click(); };
const held = (p: Page) => p.waitForFunction(() => (globalThis as unknown as Slow).at);
for (const how of ['he is written down here', 'nobody is written down here yet', 'the phone is too full to make one']) test(`F279: the first thing he ever keeps, so there is no marker yet (${how}); he logs out in another tab meanwhile: nothing is kept`, async ({ page, context }) => {
  const b = name(), other = await firstLook(page, context, { named: !how.startsWith('nobody') }), wrote = await slowToOpen(other, 'mcsa-journal');
  if (how.includes('full')) await fillUp(other);
  await press(other, 'Late words of the first man'); await held(other); if (how.includes('full')) expect(await marker(other)).toBeNull();
  await leftOpen(page, 'mcsa-journal'); await slowOut(page); await answer(other); await over(page);
  await other.waitForTimeout(1000); expect(wrote, 'nothing is written after the log-out').toEqual([]); expect(await leftOf(page)).toEqual([]);
  await quietJoin(page, b); await through(page, b); await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet');
});
test('F279: nobody logs out. Two tabs of one man, both keeping their first thing: both are kept', async ({ page, context }) => {
  const one = await firstLook(page, context), two = await context.newPage(); await two.goto('/journal'); await expect(main(two)).toContainText('Nothing written yet');
  await slowToOpen(one, 'mcsa-journal'); await slowToOpen(two, 'mcsa-journal'); expect(await marker(two)).toBeNull();
  await press(one, 'Words from the first tab'); await held(one); await press(two, 'Words from the second tab'); await held(two); await answer(one); await answer(two);
  for (const t of [one, two]) await expect(t.getByRole('status')).toHaveText('Saved on this phone.');
  await one.reload(); await expect(main(one)).toContainText('Words from the first tab'); await expect(main(one)).toContainText('Words from the second tab');
});
test('F279: nobody logs out, but a full phone gets room while he saves: he is told it is not saved, his words stay in the box, and the next try keeps them', async ({ page, context }) => {
  const other = await firstLook(page, context), wrote = await slowToOpen(other, 'mcsa-journal'); await fillUp(other); await press(other, 'My first words'); await held(other);
  await other.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('fill.')) localStorage.removeItem(k); }); await answer(other);
  await expect(other.getByRole('status')).toHaveText("Couldn't save on this phone. Your words are still in the box."); await expect(other.getByLabel('Write what you want')).toHaveValue('My first words');
  await other.waitForTimeout(1500); expect(wrote.filter((w) => !w.includes('a draft')), 'the page keeps his unsaved words as a draft (F13), never as an entry').toEqual([]);
  await other.getByRole('button', { name: 'Save to this phone' }).click(); await expect(other.getByRole('status')).toHaveText('Saved on this phone.'); await other.reload(); await expect(main(other)).toContainText('My first words');
});
for (const why of ['stays full', 'blocks this kind of storage']) test(`F279: a phone that ${why} makes no marker, and still keeps his journal`, async ({ page, context }) => {
  const other = await firstLook(page, context);
  if (why === 'stays full') await fillUp(other);
  else { await other.addInitScript(() => { for (const f of ['getItem', 'setItem', 'removeItem'] as const) Storage.prototype[f] = () => { throw new DOMException('blocked', 'SecurityError'); }; }); await other.reload(); await expect(main(other)).toContainText('Nothing written yet'); }
  await press(other, 'Words on such a phone'); await expect(other.getByRole('status')).toHaveText('Saved on this phone.'); await expect(main(other)).toContainText('Words on such a phone');
});
test('F279: his inbox is being kept on the phone, which is slow to open the store; he logs out in another tab meanwhile: nothing is kept', async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); const other = await context.newPage(); await deaf(other);
  await other.goto('/messages'); await expect.poll(() => stores(other)).toContain('mcsa-messages'); await other.waitForTimeout(500); const wrote = await slowToOpen(other, 'mcsa-messages');
  await other.evaluate(() => { dispatchEvent(new Event('online')); }); await other.waitForFunction(() => (globalThis as unknown as Slow).at); // it asks again, and keeps the answer
  await leftOpen(page, 'mcsa-messages'); await slowOut(page); await answer(other); await over(page);
  await other.waitForTimeout(1000); expect(wrote, 'nothing is written after the log-out, not even for a moment').toEqual([]); expect(await leftOf(page)).toEqual([]);
});

test('a journal page that heard nothing of the log-out keeps nothing, and leaves when he presses Save', async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man'); const other = await context.newPage();
  await deaf(other);
  await other.goto('/journal'); await expect(main(other)).toContainText('Words of the first man'); await slowOut(page); await over(page); await expect(main(other)).toContainText('Words of the first man');
  await other.getByLabel('Write what you want').fill('Late words'); await other.getByRole('button', { name: 'Save to this phone' }).click(); await other.waitForURL((u) => u.pathname === '/'); expect(await leftOf(page)).toEqual([]);
});

test('a journal page brought back by the Back button after a log-out leaves', async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man'); const other = await context.newPage();
  await deaf(other);
  await other.goto('/journal'); await expect(main(other)).toContainText('Words of the first man'); await slowOut(page); await over(page);
  await other.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }); await other.waitForURL((u) => u.pathname === '/'); expect(await leftOf(page)).toEqual([]); // the browser's own event, sent by hand: Playwright turns the kept pages off
});

const homeOf = (page: Page) => page.locator('.phone[data-screen="home"]'), outAt = async (p: Page) => { await p.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 15_000 }); await expect(p.locator('.phone[data-screen="landing"]')).toBeVisible(); };
test('his recovery codes are up when he is logged out in another tab: they stay until he has kept them, then this page leaves', async ({ page, context }) => {
  await page.goto('/?screen=popia'); const ticks = page.locator('[data-action="pc.toggle"]'); await expect(ticks).toHaveCount(3); for (let i = 0; i < 3; i++) await ticks.nth(i).click(); await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  await page.fill('input[name="handle"]', name()); await page.fill('input[name="passphrase"]', PASS); await page.locator('[data-host-screen="join"] button.primary').click(); const codes = page.locator('[data-host-screen="codes"] .codes li'); await expect(codes).toHaveCount(5);
  const other = await context.newPage(); await slowOut(other); await over(other); await page.waitForTimeout(700); await expect(codes).toHaveCount(5);
  await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check(); await page.locator('[data-host-screen="codes"] button.primary').click(); await outAt(page);
});

test('his request had not gone and was between two tries when he was logged out in another tab: this page tells him, at the numbers, before it leaves', async ({ page, context }) => {
  await quietJoin(page, name()); await through(page, (await page.evaluate(async () => (await (await fetch('/api/me')).json()).handle)) as string);
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await context.route('**/api/crisis/tickets', (r) => r.abort());
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await page.getByRole('button', { name: /not safe/i }).first().click(); await expect.poll(() => waiting(page)).toBe(1);
  await page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click(); await expect(homeOf(page)).toBeVisible();
  const other = await context.newPage(); await slowOut(other, true); await over(other);
  await expect(page.locator('.phone[data-screen="help"]')).toBeVisible(); await expect(page.locator('.phone')).toContainText('Not sent: no connection, and it is not kept on this phone.'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await page.waitForTimeout(1000); await expect(page.locator('.phone[data-screen="help"]')).toBeVisible();
  await page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click(); await outAt(page);
});

for (const how of ['goes', 'can not go']) test(`his request for a person is on its way when he is logged out in another tab, and it ${how}: he sees what became of it before this page leaves`, async ({ page, context }) => {
  await quietJoin(page, name()); await through(page, (await page.evaluate(async () => (await (await fetch('/api/me')).json()).handle)) as string);
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); if (how !== 'goes') { await page.clock.install(); await saysNoSignal(page); }
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); let tries = 0; page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets')) tries++; }); await context.route('**/api/crisis/tickets', async (r) => { await held; await (how === 'goes' ? r.continue() : r.abort()).catch(() => {}); });
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await page.getByRole('button', { name: /not safe/i }).first().click(); await expect(page.locator('.phone')).toContainText(/Sending/i); await page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click(); await expect(homeOf(page)).toBeVisible();
  const other = await context.newPage(); await slowOut(other, true, () => expect.poll(() => tries, { timeout: 40_000, message: 'its next try is on its way' }).toBe(2)); await over(other); await page.waitForTimeout(700); expect(new URL(page.url()).search, 'it waits while the request is on its way').toContain('screen=home'); go();
  if (how !== 'goes') for (let i = 0; i < 90; i++) { await page.waitForTimeout(25); await page.clock.runFor(5000); /* shorter than a try's own limit: the line fails here, it does not run out of time */ if (await page.locator('.phone[data-screen="help"]').count()) break; }
  await expect(page.locator('.phone[data-screen="help"]')).toBeVisible(); await expect(page.locator('.phone')).toContainText(how === 'goes' ? /sent/i : 'Not sent: no connection, and it is not kept on this phone.'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click(); await outAt(page);
});

test('his request is on its way when he is logged out in another tab: HELP and the numbers are one press away all that time', async ({ page, context }) => {
  await quietJoin(page, name()); await through(page, (await page.evaluate(async () => (await (await fetch('/api/me')).json()).handle)) as string);
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await context.route('**/api/crisis/tickets', () => undefined); // no answer comes
  let tries = 0; page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets')) tries++; });
  const helpButton = page.locator('[data-action="tb.go"]', { hasText: /help/i }).first(), back = page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first();
  /** one press from Home to the numbers, within 5 seconds, and he reads that it is still being sent */
  const oneTap = async () => { await expect(homeOf(page)).toBeVisible(); await expect(helpButton).toBeInViewport(); await helpButton.click(); await expect(page.locator('.phone[data-screen="help"]')).toBeVisible({ timeout: 5000 }); await expect(page.locator('a[href^="tel:"]').first()).toBeInViewport(); };
  await helpButton.click(); await page.getByRole('button', { name: /not safe/i }).first().click(); await expect(page.locator('.phone')).toContainText(/Sending/i); await back.click();
  const other = await context.newPage(); await settings(other); await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click();
  await expect(other.locator('a[href^="tel:"]').first()).toBeInViewport({ timeout: 5000 }); await page.bringToFront(); await oneTap(); await back.click(); // the other tab is trying once more
  const second = other.getByRole('button', { name: 'Log out: my request will not be sent' }); await expect(second).toBeVisible({ timeout: 25_000 }); await expect(other.locator('a[href^="tel:"]').first()).toBeInViewport(); await oneTap(); await back.click();
  await expect.poll(() => tries, { timeout: 40_000, message: 'its next try is on its way; between two tries it takes him to HELP itself (the test above)' }).toBe(2);
  await second.click(); await other.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 5000 }); await oneTap(); // logged out: his second press is not kept waiting, and this page is still trying
  await expect(page.locator('.phone')).toContainText(/Sending/i);
});

test('signing in for the first time does not move a man off what he is writing: it is his', async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await context.clearCookies(); await page.goto('/works-offline.html'); await page.evaluate(() => localStorage.clear()); await page.goto('/journal'); await keep(page, 'Written before I signed in'); await page.getByLabel('Write what you want').fill('Still writing');
  const other = await context.newPage(); await through(other, a); await other.goto('/journal'); await expect(main(other)).toContainText('Written before I signed in'); await page.waitForTimeout(500);
  expect(new URL(page.url()).pathname).toBe('/journal'); await expect(page.getByLabel('Write what you want')).toHaveValue('Still writing'); await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(main(page)).toContainText('Still writing');
});

test('a store with no tables that was left open once: it is made whole, and he can write', async ({ page }) => {
  await quietJoin(page, name()); await page.goto('/works-offline.html'); await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-journal'); r.onsuccess = () => { r.result.close(); ok(); }; })); await leftOpen(page, 'mcsa-journal');
  await keep(page, 'Words that must stay'); await page.reload(); await expect(main(page)).toContainText('Words that must stay');
});

test('a store that can\'t be emptied: the log-out still ends, no lock is left held, and it is still written down', async ({ page, browserName }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man'); await leftOpen(page, 'mcsa-journal', 'mcsa-week');
  await page.addInitScript(() => { const real = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (...x: Parameters<typeof real>) { if (this.name === 'mcsa-journal' && Array.isArray(x[0]) && x[1] === 'readwrite') throw new Error('refused'); return real.apply(this, x); }; });
  await slowOut(page); await page.waitForTimeout(1500); // that store stays owed, so a later look takes its lock again for a moment: wait until none is held. One that is never let go fails here
  await expect.poll(() => page.evaluate(async () => (await navigator.locks.query()).held!.filter((l) => l.name!.startsWith('mcsa-left:')).map((l) => l.name)), { timeout: 10_000 }).toEqual([]); expect(await owed(page)).toBe(browserName === 'firefox' ? 'w' : null); expect(await stores(page), 'nothing is made by emptying what was not there').not.toContain('mcsa-week');
});

test('the phone\'s storage is full, so nothing can be written down: his log-out still clears the phone there and then', async ({ page }) => {
  await join(page, name()); await write(page, 'Words of the first man');
  await open(page, 'settings');
  await page.locator('[data-action="logOut"]').click();
  await page.evaluate(() => { for (let n = 1 << 22; n >= 1; n = Math.floor(n / 2)) for (let i = 0; i < 12; i++) try { localStorage.setItem(`fill.${n}.${i}`, 'x'.repeat(n)); } catch { break; } });
  expect(await page.evaluate(() => { try { localStorage.setItem('one.more.key', 'x'); return true; } catch { return false; } }), 'it is really full').toBe(false);
  await page.locator('[data-action="logOutNow"]').click(); await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await leftOf(page, /^mcsa-journal/)).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('fill.') || k === 'mcsa.whose.v1'))).toEqual([]);
});

for (const others of [false, true]) test(`F281: ${others ? 'another man keeps things here too, and ' : ''}the phone is still writing down whose it is when he logs out in another tab: his name is not written back`, async ({ page, context }) => {
  const a = name(), b = name(); if (others) { await quietJoin(page, b); await through(page, b); await keep(page, 'Words of another man'); await context.clearCookies(); }
  await quietJoin(page, a); await context.addCookies([{ name: 'mcsa_named', value: tag(a), url: page.url(), sameSite: 'Strict', secure: true }]); // no store opened yet since he signed in
  const holder = await context.newPage(); await holder.goto('/works-offline.html'); // the list of whose is whose is busy, as on a slow phone
  await holder.evaluate(() => new Promise<void>((held) => { void navigator.locks.request('mcsa.whose.v1', () => { held(); return new Promise<void>((go) => { (window as unknown as { go: () => void }).go = go; }); }); }));
  const slow = await context.newPage(); await deaf(slow); await slow.goto('/journal'); await expect.poll(() => holder.evaluate(async () => (await navigator.locks.query()).pending?.filter((l) => l.name === 'mcsa.whose.v1').length), { message: 'the journal waits its turn' }).toBeGreaterThan(0);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.waitForURL((u) => u.pathname === '/' && !u.search);
  await expect.poll(() => context.cookies().then((c) => c.some((x) => x.name === 'mcsa_named'))).toBe(false);
  await holder.evaluate(() => (window as unknown as { go: () => void }).go()); await holder.waitForTimeout(1500);
  const list = await holder.evaluate(() => localStorage.getItem('mcsa.whose.v1') ?? ''); expect(list, 'his name is off this phone').not.toContain(tag(a)); if (others) expect(list, 'the other man keeps his place').toContain(tag(b));
});

test('F282: another tab has read this phone\'s number and has not written it yet when he logs out: it does not land in the emptied store, and when he was last here goes too', async ({ page, context, browserName }) => {
  const a = name(), b = name(); await quietJoin(page, b); await through(page, b); await keep(page, 'Words of another man'); await context.clearCookies(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the man who leaves');
  const place = await page.evaluate(() => JSON.parse(localStorage.getItem('mcsa.whose.v1')!).now as number), store = place ? 'mcsa-journal~' + place : 'mcsa-journal'; expect(place).toBeGreaterThan(0);
  const other = await context.newPage(); await deaf(other); await other.addInitScript((store) => {
    const real = IDBObjectStore.prototype.get, g = globalThis as unknown as { at?: boolean; go?: () => void };
    IDBObjectStore.prototype.get = function (this: IDBObjectStore, ...x: Parameters<typeof real>) {
      const r = real.apply(this, x); if (g.at || x[0] !== 'mark' || this.transaction.db.name !== store) return r;
      const late: { result?: unknown; onsuccess?: () => void } = {}; r.onsuccess = () => { late.result = undefined; g.at = true; g.go = () => late.onsuccess?.(); }; return late as unknown as IDBRequest; // as if the store had none yet
    };
  }, store);
  await other.goto('/journal'); await other.waitForFunction(() => (globalThis as unknown as { at?: boolean }).at);
  await leftOpen(page, store); await slowOut(page); await over(page);
  await other.evaluate(() => (globalThis as unknown as { go: () => void }).go()); await other.waitForTimeout(800);
  const now = await inside(page); if (browserName === 'firefox') expect(now[store].keys, 'emptied, and nothing written since').toEqual(['emptied']); else expect(now[store]).toBeUndefined();
  expect(await page.evaluate((i) => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1')!); return [w.men[i], w.used[i]]; }, place)).toEqual(['', 0]);
});

const isNamed = (page: Page, handle: string) => page.evaluate((t) => (localStorage.getItem('mcsa.whose.v1') ?? '').includes(t), tag(handle));
for (const [url, api] of [['/messages', '**/api/dm'], ['/settings/contact', '**/api/contact']]) test(`F281: ${url} asked who is here before he logged out in another tab, and the answer comes after it: his name is not written back`, async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); await expect.poll(() => isNamed(page, a)).toBe(true); await page.goto('/works-offline.html');
  const other = await context.newPage(); await deaf(other);
  let come = () => {}; const late = new Promise<void>((ok) => { come = ok; }); let asked = 0; await other.route(api, async (r) => { const res = await r.fetch(); asked++; await late; await r.fulfill({ response: res }).catch(() => {}); });
  await other.goto(url); await expect.poll(() => asked).toBeGreaterThan(0);
  await slowOut(page); await over(page); expect(await isNamed(page, a)).toBe(false);
  come(); await page.waitForTimeout(1500); expect(await isNamed(page, a), 'his name stays off this phone').toBe(false);
});
test('F281: the phone is cleared but MCSA has not ended his sign-in yet, and a page asks who is here: his name is not written back', async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); await expect.poll(() => isNamed(page, a)).toBe(true);
  await context.route('**/api/auth/signout', (r) => r.abort()); await settings(page); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await expect.poll(() => owed(page)).toBe('o'); expect(await isNamed(page, a)).toBe(false);
  const got = page.waitForResponse((r) => r.url().endsWith('/api/dm')); await page.goto('/messages'); expect((await (await got).json()).me, 'MCSA still says it is him').toBe(a);
  await page.waitForTimeout(1500); expect(await isNamed(page, a)).toBe(false);
});
for (const last of ['nobody', 'another man']) test(`F281: a man whose sign-in named him nowhere on the phone, where ${last} was before, is named by the first answer from MCSA`, async ({ page, context }) => {
  const a = name(), b = name(); if (last !== 'nobody') { await quietJoin(page, a); await through(page, a); await keep(page, 'Words of another man'); await context.clearCookies(); }
  await quietJoin(page, b); await context.clearCookies({ name: 'mcsa_named' }); await page.goto('/messages'); await expect.poll(() => isNamed(page, b).catch(() => false), { message: 'it may load again as his' }).toBe(true);
  const next = await context.newPage(); await page.close(); // Messages may still be loading again as his, and would stop a page opened over it
  await next.goto('/journal'); await expect(main(next)).toContainText('Nothing written yet');
});

const INBOX = 'Made up words of a brother', ROW = { id: '11111111-1111-4111-8111-111111111111', handle: 'made_up_brother', state: 'open', last: INBOX, lastAt: new Date().toISOString(), unread: 0, mine: false };
/** MCSA's own answer, with one made-up conversation in it while it says somebody is signed in */
const withWords = (context: BrowserContext) => context.route('**/api/dm', async (r) => { const res = await r.fetch(), body = await res.json(); if (body.me) body.threads = [ROW]; await r.fulfill({ response: res, json: body }); });
/** the phone has no signal now, and somebody opens Messages */
const noSignal = async (page: Page, context: BrowserContext) => { await page.goto('/works-offline.html'); await context.unroute('**/api/dm'); await context.route('**/api/**', (r) => r.abort()); await page.goto('/messages'); };
const outWithNoSignal = async (page: Page, context: BrowserContext) => { await context.route('**/api/auth/signout', (r) => r.abort()); await settings(page); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await expect.poll(() => owed(page)).toBe('o'); };

for (const how of ['the page is closed before MCSA answers the log-out', 'MCSA does not answer the log-out again either']) test(`F284: he logged out with no signal, and Messages is opened with signal; ${how}: his inbox is not kept again, and the next person reads nothing of it`, async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); await expect.poll(() => isNamed(page, a)).toBe(true);
  await withWords(context); await outWithNoSignal(page, context); await expect.poll(() => leftOf(page)).toEqual([]);
  if (how.startsWith('the page')) { await context.unroute('**/api/auth/signout'); await context.route('**/api/auth/signout', () => { /* on its way */ }); }
  await page.goto('/messages'); await expect(main(page), 'MCSA still says it is him').toContainText(INBOX); await page.waitForTimeout(700);
  if (!how.startsWith('the page')) { await page.goto('/messages'); await expect(main(page)).toContainText(INBOX); await page.waitForTimeout(700); }
  await page.goto('/works-offline.html'); expect.soft(await isNamed(page, a), 'his mark').toBe(false); expect.soft(await leftOf(page), 'nothing of his is on this phone').toEqual([]);
  await noSignal(page, context); await expect(main(page)).toContainText("Couldn't get your messages"); await expect(main(page)).not.toContainText(INBOX);
});

test('F284: a man who is signed in, with no log-out owed, still has his inbox when the signal goes', async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); await withWords(context); await page.goto('/messages'); await expect(main(page)).toContainText(INBOX); await page.waitForTimeout(700);
  await noSignal(page, context); await expect(main(page)).toContainText(INBOX);
});
test('F284: the last man\'s log-out is still owed when another man signs in: he stays signed in and has his own inbox when the signal goes', async ({ page, context }) => {
  const a = name(), b = name(); await quietJoin(page, b); await context.clearCookies(); await quietJoin(page, a); await through(page, a); await outWithNoSignal(page, context);
  await context.unroute('**/api/auth/signout'); let ended = 0; page.on('request', (r) => { if (r.url().endsWith('/api/auth/signout')) ended++; });
  await context.clearCookies({ name: 'mcsa_session' }); await through(page, b); ended = 0; await withWords(context); await page.goto('/messages'); await expect(main(page)).toContainText(INBOX); await page.waitForTimeout(700);
  expect([ended, await owed(page)], 'the last man\'s log-out is not his').toEqual([0, null]); await noSignal(page, context); await expect(main(page)).toContainText(INBOX);
});
test('F284: records of the last man are still here while his log-out is owed, and MCSA says nobody is signed in: with no signal nothing of his is shown', async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); await withWords(context); await page.goto('/messages'); await expect(main(page)).toContainText(INBOX); await page.waitForTimeout(700);
  await context.route('**/api/auth/signout', (r) => r.abort()); await page.goto('/works-offline.html'); await page.evaluate(() => localStorage.setItem('mcsa.out.v1', 'o')); await context.clearCookies(); // as an earlier version could leave a phone
  await page.goto('/messages'); await expect(main(page)).toContainText('Sign in'); await page.waitForTimeout(700); expect(await owed(page), 'still owed').toBe('o');
  await noSignal(page, context); await expect(main(page)).toContainText("Couldn't get your messages"); await expect(main(page)).not.toContainText(INBOX);
});

/** MCSA answers the inbox as him, then ends his sign-in; the log-out's answer reaches the page first, and the inbox just after it, also on a page that asks to load again (that never comes) */
async function outFirst(page: Page, context: BrowserContext) {
  let got = () => {}, out = () => {}, landed = () => {}, asked = 0; const watch = await context.newPage(); await watch.goto('/works-offline.html'); // a page that waits to load again answers no questions: this one is asked
  const late = new Promise<void>((ok) => { landed = ok; }), read = new Promise<void>((ok) => { got = ok; }), ended = new Promise<void>((ok) => { out = ok; });
  await context.unroute('**/api/auth/signout'); await context.route('**/api/auth/signout', async (r) => { await read; const res = await r.fetch(); await r.fulfill({ response: res }); out(); });
  await context.unroute('**/api/dm'); await context.route('**/api/dm', async (r) => { if (asked++) return r.fallback(); const res = await r.fetch(), body = await res.json(); expect(body.me, 'MCSA still says it is him').toBeTruthy(); got(); await ended;
    await expect.poll(() => owed(watch)).toBeNull(); await r.fulfill({ response: res, json: { ...body, threads: [ROW] } }).catch(() => {}); landed(); });
  await page.goto('/works-offline.html'); let opened = 0; await page.route((u) => u.pathname === '/messages', (r) => (opened++ ? undefined : r.continue()));
  return { watch, late, again: () => opened > 1 };
}
for (const how of ['the page is about to load again', 'he has typed, so the page does not load again']) test(`F284: he logged out with no signal, and Messages is opened with signal; the log-out is answered first and the inbox lands after it, and ${how}: it is not kept`, async ({ page, context }) => {
  const a = name(); await quietJoin(page, a); await through(page, a); await outWithNoSignal(page, context); const { watch, late, again } = await outFirst(page, context);
  if (how.startsWith('he')) await page.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const t = setInterval(() => { if (document.querySelector('main')) dispatchEvent(new Event('input')); }, 20); setTimeout(() => clearInterval(t), 5000); }); }); // what a key in any box tells the page
  await page.goto('/messages', { waitUntil: 'commit' }); await late; if (how.startsWith('he')) await expect(main(page)).toContainText(INBOX); await watch.waitForTimeout(1500); expect(again(), 'it asked to load again').toBe(!how.startsWith('he'));
  expect.soft(await leftOf(watch), 'nothing of his is in this phone\'s stores, before the page is closed').toEqual([]); await page.close(); const next = watch; expect.soft(await leftOf(next), 'nor after it').toEqual([]); expect.soft(await isNamed(next, a), 'his mark').toBe(false);
  await noSignal(next, context); await expect(main(next)).toContainText("Couldn't get your messages"); await expect(main(next)).not.toContainText(INBOX);
});
for (const who of ['another man', 'the same man']) test(`F284: Messages was opened while a log-out was owed, and stays open; ${who} signs in in another tab: the open page keeps his inbox and a message he can't send yet`, async ({ page, context }) => {
  const a = name(), b = name(); await quietJoin(page, b); await context.clearCookies(); await quietJoin(page, a); await through(page, a); await outWithNoSignal(page, context);
  await page.goto('/messages'); await expect(main(page)).toContainText(/Inbox/); await page.waitForTimeout(500); expect(await owed(page)).toBe('o'); await context.unroute('**/api/auth/signout');
  await context.clearCookies({ name: 'mcsa_session' }); const other = await context.newPage(); await through(other, who === 'another man' ? b : a); await withWords(context);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mcsa.journal.mark.v1')), { message: 'his sign-in in the other tab is done, and this tab sees it' }).not.toBeNull(); // both asking in the same instant is a limit in F284's entry
  await page.evaluate(() => { dispatchEvent(new Event('online')); }); await expect(main(page)).toContainText(INBOX); await page.waitForTimeout(700);
  await context.unroute('**/api/dm'); await context.route('**/api/**', (r) => r.abort()); await page.getByRole('link', { name: /made_up_brother/ }).click();
  await page.getByLabel('Message made_up_brother').fill('Goes when there is signal'); await page.getByRole('button', { name: 'Send', exact: true }).click(); await expect(page.getByRole('listitem').filter({ hasText: 'Goes when there is signal' })).toContainText('Not sent yet');
  await other.goto('/messages'); await expect(main(other)).toContainText(INBOX); await expect(main(other).getByRole('link', { name: /made_up_brother/ })).toContainText('Not sent yet');
});
