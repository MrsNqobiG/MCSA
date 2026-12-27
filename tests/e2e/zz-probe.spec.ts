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
// ---- LOCAL PROBE, never pushed ----
import type { BrowserContext as Ctx } from '@playwright/test';
const HOW = process.env.PROBE_HOW ?? 'natural';
const lines0: string[] = []; let t0 = 0;
const say = (s: string) => { lines0.push(`${((Date.now() - t0) / 1000).toFixed(2)} ${s}`); };
async function watch(context: Ctx) {
  t0 = Date.now(); lines0.length = 0;
  context.on('console', (m) => { if (m.text().startsWith('IDB ')) say(m.text()); });
  await context.addInitScript(() => {
    if (location.hostname !== 'localhost') return;
    const id = Math.random().toString(36).slice(2, 5) + location.pathname + location.search, P = IDBFactory.prototype, open = P.open, del = P.deleteDatabase, close = IDBDatabase.prototype.close, un = new Map<number, string>(); let n = 0;
    const log = (s: string) => console.log('IDB ' + id + ' ' + s);
    P.open = function (...a: Parameters<typeof open>) { const r = open.apply(this, a), k = ++n; un.set(k, a[0]); log('open#' + k + ' ' + a[0]); if (a[0] === 'mcsa-queue' && sessionStorage.getItem('leave.now')) { sessionStorage.removeItem('leave.now'); location.href = '/works-offline.html?gone'; const e = performance.now() + 500; while (performance.now() < e); } r.addEventListener('success', () => { un.delete(k); (r.result as unknown as { k: number }).k = k; log('got#' + k + ' ' + a[0]); }); r.addEventListener('error', () => { un.delete(k); log('err#' + k + ' ' + a[0]); }); return r; };
    P.deleteDatabase = function (x: string) { const r = del.call(this, x); log('delete ' + x); r.addEventListener('success', () => log('deleted ' + x)); r.addEventListener('blocked', () => log('BLOCKED ' + x)); r.addEventListener('error', () => log('delete-error ' + x)); return r; };
    IDBDatabase.prototype.close = function () { log('close#' + (this as unknown as { k: number }).k + ' ' + this.name); return close.call(this); };
    addEventListener('pagehide', () => { log('LEAVES unanswered=' + JSON.stringify([...un.values()]) + ' note=' + sessionStorage.getItem('mcsa.leftopen.v1')); });
  });
}
const state = (p: Page) => p.evaluate(async () => JSON.stringify({ at: location.pathname + location.search, owed: Object.fromEntries(Object.keys(localStorage).filter((k) => /^mcsa\.(left\.|out|begun)/.test(k)).map((k) => [k, k.startsWith('mcsa.left.') ? 1 : localStorage.getItem(k)])), note: sessionStorage.getItem('mcsa.leftopen.v1'), dbs: (await indexedDB.databases()).map((d) => d.name) })).catch((e: Error) => 'state? ' + e.message.split('\n')[0]);
/** what each store holds, without waiting more than 1.5 s for one */
const inside = (p: Page) => p.evaluate(async () => { const out: Record<string, unknown> = {};
  for (const { name } of await indexedDB.databases()) out[name!] = await Promise.race([new Promise((ok) => { const r = indexedDB.open(name!); r.onupgradeneeded = () => r.transaction!.abort(); r.onerror = () => ok('gone'); r.onsuccess = () => { const db = r.result, ts = [...db.objectStoreNames], c: Record<string, unknown> = {}; if (!ts.length) { db.close(); ok({}); return; } const tx = db.transaction(ts); for (const t of ts) { const q = tx.objectStore(t).getAllKeys(); q.onsuccess = () => { c[t] = q.result.map(String); }; } tx.oncomplete = () => { db.close(); ok(c); }; }; }), new Promise((ok) => setTimeout(ok, 1500, 'waits (behind a delete)'))]);
  return JSON.stringify(out); });
const overLong = async (page: Page, context: Ctx) => {
  const from = Date.now(), secs = () => (Date.now() - from) / 1000; let next = 16, looked = false;
  while (secs() < 62) {
    const v = await owed(page).catch(() => 'nav');
    if (v === null) { console.log(`PROBE ${HOW} over after ${secs().toFixed(1)} s`); if (secs() > 15) { say('done ' + await state(page)); console.log('PROBELOG ' + JSON.stringify(lines0)); } return; }
    if (secs() > next) { for (const p of context.pages()) say(`STILL at ${secs().toFixed(0)} s ${await state(p)}`); next += 15;
      if (!looked) { looked = true; const eye = await context.newPage(); await eye.goto('/works-offline.html'); say('INSIDE ' + await inside(eye)); await eye.close(); } }
    await page.waitForTimeout(200);
  }
  await page.goto('/?screen=home'); const again = Date.now(); while (Date.now() - again < 20_000 && (await owed(page).catch(() => 'nav')) !== null) await page.waitForTimeout(200);
  say(`REOPENED: owed=${await owed(page)} after ${((Date.now() - again) / 1000).toFixed(1)} s ${await state(page)}`); console.log(`PROBE ${HOW} not over in 62 s`); console.log('PROBELOG ' + JSON.stringify(lines0));
};
test('PROBE: he saves in one tab and the phone is slow to open his journal; he logs out in another meanwhile: nothing is kept', async ({ page, context }) => {
  test.setTimeout(240_000); await watch(context); const a = name(), b = name(); await quietJoin(page, a); await through(page, a); await keep(page, 'Words of the first man'); if (HOW === 'goals') { await page.goto('/goals'); await page.getByRole('button', { name: 'Set a goal' }).click(); await page.getByLabel('Body & fitness').check(); await page.getByLabel('Your goal, in your own words').fill('Walk with my son'); await page.getByLabel('When (a time or a place)').fill('after supper'); await page.getByLabel('I will (one tiny step)').fill('put on my shoes'); await page.getByRole('button', { name: 'Save my goal' }).click(); await expect(main(page)).toContainText('Walk with my son'); }
  const other = await context.newPage(); await deaf(other);
  await other.goto('/journal'); await expect(main(other)).toContainText('Words of the first man'); const wrote = await slowToOpen(other, 'mcsa-journal');
  await other.getByLabel('Write what you want').fill('Late words of the first man'); await other.getByRole('button', { name: 'Save to this phone' }).click(); await other.waitForFunction(() => (globalThis as unknown as Slow).at);
  
  // Home is left the moment it starts opening the queue, as a quick tap away would do
  const gone = HOW === 'q-tab' ? await context.newPage() : page;
  await gone.goto('/works-offline.html'); await gone.evaluate(() => sessionStorage.setItem('leave.now', '1'));
  await gone.goto('/?screen=home').catch(() => {}); await gone.waitForURL(/gone/);
  const own = await page.evaluate(() => sessionStorage.getItem('mcsa.leftopen.v1')), goneNote = await gone.evaluate(() => sessionStorage.getItem('mcsa.leftopen.v1'));
  console.log(`PROBE ${HOW} note in the tab that logs out ${own}, in the tab left early ${goneNote}`);
  await leftOpen(page, ...new Set(['mcsa-journal', ...(HOW === 'q-merge' ? JSON.parse(own ?? '[]') as string[] : [])])); await slowOut(page); await answer(other); await overLong(page, context); if ((await owed(page)) !== null) { if (HOW === 'q-tab') await gone.close(); const c = Date.now(); while (Date.now() - c < 10_000 && (await owed(page)) !== null) await page.waitForTimeout(200); console.log(`PROBE ${HOW} ${HOW === 'q-tab' ? 'that tab closed' : 'waited on'}: owed=${await owed(page)}`); return; }
  await other.waitForTimeout(1000); expect(wrote, 'nothing is written after the log-out').toEqual([]); expect(await leftOf(page)).toEqual([]);
  await quietJoin(page, b); await through(page, b); await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet');
});
