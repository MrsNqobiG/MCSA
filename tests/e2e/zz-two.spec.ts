import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { submitForm } from './targets';
import { NUMBERS } from './lines';
import { leftOf } from './left';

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
  await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS);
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






// ---- the fix (F244): each store that must go is written down by name and deleted once, before anybody opens it again ----

const quietJoin = async (page: Page, handle: string) => { await page.goto('/help'); expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, [handle, PASS])).toBe(200); };
/** through the real sign-in page; it ends on Home */
const through = async (page: Page, handle: string) => { await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await submitForm(page, page.locator('form button')); await page.waitForURL(/screen=home/); };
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
const slowOut = async (page: Page) => { await settings(page); await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.waitForURL((u) => u.pathname === '/' && !u.search); };
const over = (page: Page) => expect.poll(() => owed(page), { timeout: 15_000 }).toBeNull();
const theme = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.theme.v1'));









/** the app is closed and opened again: a new page, nothing left in memory */
const reopen = async (page: Page, context: BrowserContext) => { const next = await context.newPage(); await page.close(); await next.goto('/?screen=home'); await next.waitForTimeout(700); return next; };








const LEFT_OPEN = 'mcsa.leftopen.v1', leftOpen = async (page: Page, ...names: string[]) => { await page.goto('/works-offline.html'); await page.evaluate(([k, v]) => sessionStorage.setItem(k, v), [LEFT_OPEN, JSON.stringify(names)]); }; // from a page with none of the app's code: that would write its own over it

/** this page never hears that another tab changed the phone's lists */
const deaf = (p: Page) => p.addInitScript(() => { const real = window.addEventListener.bind(window) as (...x: unknown[]) => void; window.addEventListener = ((...x: unknown[]) => { if (x[0] !== 'storage') real(...x); }) as typeof window.addEventListener; });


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
  const add = IDBObjectStore.prototype.add;
  IDBObjectStore.prototype.add = function (this: IDBObjectStore, ...x: Parameters<typeof add>) { if (g.at && this.transaction.db.name === store && this.name === 'entries') this.transaction.addEventListener('complete', () => { console.log('F279 kept in ' + store); }); return add.apply(this, x); };
}, store); return wrote; };
/** the page may leave for the first page as it hears the answer: that is right */
const answer = (p: Page) => p.evaluate(() => { (globalThis as unknown as Slow).go!(); }).catch((e: Error) => { if (!/context was destroyed/i.test(e.message)) throw e; });

const WHO = 'Words of the first man', POST = 'Waiting words of the first man';
const seen = async (p: Page) => (await p.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 260);
for (const same of [true, false]) test(`TWO TABS: he left Home early in ${same ? 'this very tab' : 'another tab'}, then logs out: a waiting post goes within 5 s`, async ({ page, context }) => {
  test.setTimeout(180_000); const a = name(), b = name(), log = (s: string) => console.log(`TAB ${same ? 'same' : 'other'} ${s}`);
  await quietJoin(page, a); await through(page, a); await keep(page, WHO);
  await page.route('**/api/posts', (r) => r.request().method() === 'POST' ? r.abort() : r.continue());
  await open(page); await page.waitForLoadState('networkidle');
  await page.locator('[data-screen-label="A4 Home feed"] [data-action="goComposer"]').click(); const c = page.locator('[data-screen-label="A5 Composer + routing"]');
  await c.getByRole('textbox').fill(POST); await c.locator('[data-action="r.pick"]').first().click(); await c.locator('[data-action="v.pick"]', { hasText: 'Trusted' }).click(); await c.locator('[data-action="share"]').click();
  await expect(page.locator('[data-host-screen="queued"]')).toContainText('Saved on this phone, not sent yet'); await expect.poll(() => waiting(page)).toBe(1);
  await page.goto('/works-offline.html');
  // the app itself writes the note: the phone never answers this page's open of the queue, and he goes on
  const early = same ? page : await context.newPage();
  await early.addInitScript(() => { if (location.pathname !== '/' || sessionStorage.getItem('early')) return; sessionStorage.setItem('early', '1'); IDBFactory.prototype.open = () => new EventTarget() as IDBOpenDBRequest; });
  await early.goto('/?screen=home'); await early.waitForTimeout(1500); await early.goto('/works-offline.html');
  log('note where he left early: ' + await early.evaluate(() => sessionStorage.getItem('mcsa.leftopen.v1')) + ', where he logs out: ' + await page.evaluate(() => sessionStorage.getItem('mcsa.leftopen.v1')));
  // what Firefox does for such a page: the connection stays, and hears nothing
  const holder = await context.newPage(); await holder.goto('/works-offline.html');
  await holder.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { (globalThis as unknown as { h: IDBDatabase }).h = r.result; ok(); }; }));
  const inHeld = () => holder.evaluate(() => new Promise<string>((ok) => { const q = (globalThis as unknown as { h: IDBDatabase }).h.transaction('items').objectStore('items').count(); q.onsuccess = () => ok(String(q.result)); q.onerror = () => ok('error'); }));
  log('waiting before the log-out: ' + await inHeld());
  const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1);
  await settings(page); await page.locator('[data-action="logOut"]').click(); log('asked: ' + await seen(page)); const from = Date.now(); await page.locator('[data-action="logOutNow"]').click();
  for (const ms of [500, 2000, 5000]) { await page.waitForTimeout(ms); log(`+${((Date.now() - from) / 1000).toFixed(1)} s ${new URL(page.url()).pathname}${new URL(page.url()).search} owed=${await owed(page).catch(() => 'nav')} still in the queue=${await inHeld()} sees: ${await seen(page).catch(() => 'nav')}`); }
  const done = (await owed(page)) === null; log('finished within 8 s: ' + done);
  // the next man, during the wait
  await quietJoin(page, b); await through(page, b); await page.waitForTimeout(3000); log('next man on Home, the first man\'s words there: ' + (await page.locator('body').innerText()).includes(POST) + ', owed=' + await owed(page));
  await page.goto('/journal'); await page.waitForTimeout(3500); log('next man in the journal: ' + await seen(page)); await expect(page.locator('body')).not.toContainText(WHO); await expect(page.locator('body')).not.toContainText(POST);
  await page.goto('/works-offline.html'); log('still in the queue with the next man here: ' + await inHeld());
  await holder.close(); await page.goto('/?screen=home'); await expect.poll(() => owed(page), { timeout: 20_000 }).toBeNull(); log('after that page is gone: finished, waiting=' + await waiting(page));
  expect(done, 'nothing is owed 8 s after his log-out').toBe(true);
});
