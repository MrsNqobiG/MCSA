import { expect, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';
import { test, type Gate } from './gate';
import { submitForm } from './targets';

/** F902 beside F306 and F318: his request could not be kept on this phone, so this open page is all it has. Somebody else signs in, the page shows HELP, and he leaves HELP
 *  while a try is still on its way: the page goes, and the try must arrive all the same. The gate holds the try back before MCSA has it, and drops it if the browser lets go. */
test.use({ serviceWorkers: 'block', actionTimeout: 8000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
const PASS = 'correct horse battery', TICKET = '/api/crisis/tickets', name = () => 'lw_' + Math.random().toString(36).slice(2, 12);
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body]);
async function join(page: Page, handle: string) { await page.goto('/help'); expect(await post(page, '/api/auth/signup', { handle, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBe(200); }
const raisedBy = async (ref: string) => { const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { return (await db.query('SELECT raised_by FROM clinical.crisis_tickets WHERE client_ref = $1', [ref])).rows; } finally { await db.end(); } };
const waiting = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}));

/** the page stands on HELP, his request unanswered and not kept, and another man is signed in on this phone */
async function shownHelp(page: Page, context: BrowserContext, gate: Gate) {
  const me = name(), him = name(), refs: string[] = [], seen: string[] = [];
  page.on('request', (r) => { if (r.url().endsWith(TICKET) && r.method() === 'POST') refs.push(r.postDataJSON().clientRef); });
  page.on('console', (m) => { if (m.text().startsWith('SEEN ')) seen.push(m.text().slice(5)); });
  // the phone can't keep it, as when it is full
  await page.addInitScript(() => { const real = IDBObjectStore.prototype.add; IDBObjectStore.prototype.add = function (...a) { if (this.name === 'items') throw new Error('full'); return real.apply(this, a as [unknown]); }; });
  const first = await context.newPage(); await join(first, him); await context.clearCookies(); await first.close();
  await join(page, me); expect(await post(page, '/api/consent', { purpose: 'crisis_features', granted: true })).toBe(200);
  const two = await context.newPage(); await two.goto('/?screen=settings'); await two.waitForLoadState('networkidle');
  await page.goto('/?screen=help'); await page.waitForLoadState('networkidle'); await page.bringToFront();
  gate.on(TICKET, 'cut'); await page.getByRole('button', { name: /not safe/i }).first().click();
  await expect(page.locator('.phone')).toContainText('Not sent: no connection, and this phone could not keep it.', { timeout: 15_000 }); expect(await waiting(page), 'nothing is kept').toBe(0);
  await page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click(); await expect(page.locator('.phone[data-screen="home"]')).toBeVisible();
  await two.locator('[data-action="logOut"]').click(); await two.locator('[data-action="logOutNow"]').click(); await two.waitForURL((u) => u.pathname === '/' && !u.search);
  await two.goto('/signin'); await two.fill('input[name="handle"]', him); await two.fill('input[name="passphrase"]', PASS); await submitForm(two, two.locator('form button')); await two.waitForURL(/screen=home/); await two.waitForLoadState('networkidle');
  await page.bringToFront(); await expect(page.locator('.phone[data-screen="help"]'), 'the page shows the numbers by itself').toBeVisible({ timeout: 15_000 }); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  // what can be read on this page from here on, until the next one
  await page.evaluate(() => { const look = () => { const b = document.body, p = document.querySelector('.phone'); if (getComputedStyle(b).visibility !== 'hidden') console.log('SEEN ' + JSON.stringify([p && getComputedStyle(p).visibility !== 'hidden' ? p.getAttribute('data-screen') : p ? 'hidden' : document.getElementById('on-the-way') ? 'numbers' : 'none', b.innerText])); }; look(); new MutationObserver(look).observe(b(), { subtree: true, childList: true, attributes: true }); setInterval(look, 50); function b() { return document.documentElement; } });
  return { me, refs, seen, leaves: () => page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click({ noWaitAfter: true }) };
}
const signal = (page: Page) => page.evaluate(() => { dispatchEvent(new Event('online')); });
async function onceAndNothingLeft(page: Page, refs: string[], seen: string[], me: string) {
  const ref = refs[0]; expect(new Set(refs).size, 'one reference').toBe(1);
  await expect.poll(() => raisedBy(ref), { timeout: 15_000, message: 'his request reached MCSA, once and without his name' }).toEqual([{ raised_by: null }]);
  await page.waitForTimeout(1500); expect(await raisedBy(ref)).toEqual([{ raised_by: null }]); expect(await waiting(page)).toBe(0);
  expect(seen.length).toBeGreaterThan(0); expect(seen.map((s) => JSON.parse(s)[0]).filter((s) => !['help', 'numbers', 'hidden'].includes(s)), 'no screen of his').toEqual([]); expect(seen.filter((s) => s.includes(me)), 'not his name').toEqual([]); await expect(page.locator('body')).not.toContainText(me);
}
const next = (page: Page) => expect.poll(() => page.evaluate(() => location.pathname === '/' && !location.search.includes('screen=help') && !!document.querySelector('.phone') && document.body.style.visibility !== 'hidden').catch(() => false), { timeout: 15_000 }).toBe(true);

test('signal throughout, a try is on its way when he leaves HELP: it arrives once, without his name, and the next page is asked for once', async ({ page, context, gate }) => {
  const { me, refs, seen, leaves } = await shownHelp(page, context, gate), before = gate.hits('/');
  const tries = gate.hits(TICKET); gate.on(TICKET, { delay: 4000 }); await signal(page); await expect.poll(() => gate.hits(TICKET)).toBeGreaterThan(tries);
  expect(await raisedBy(refs[0]), 'MCSA does not have it yet').toEqual([]);
  await leaves(); await next(page); expect(await raisedBy(refs[0]), 'nor when the next page is there').toEqual([]);
  await onceAndNothingLeft(page, refs, seen, me); expect(gate.hits('/') - before, 'asked once').toBe(1);
});

test('signal is gone when he leaves HELP, and comes back: the page and the request go at the same moment; it arrives once, without his name, and the page is asked for once more', async ({ page, context, gate }) => {
  const { me, refs, seen, leaves } = await shownHelp(page, context, gate), before = gate.hits('/');
  gate.on('/', { delay: 60_000 });
  // the tool can't speak to a page while the next one hangs, so the page tells itself: signal is back 8 s from now, past AGAIN_MS, so that the page is asked for at once.
  // The way opens only just before that: his request's own next try, 15 s after the press, must not go through earlier
  await page.evaluate(() => { setTimeout(() => { console.log('SIGNAL'); setTimeout(() => dispatchEvent(new Event('online')), 700); }, 7300); }); const back = page.waitForEvent('console', { predicate: (m) => m.text() === 'SIGNAL', timeout: 15_000 }); await leaves(); await expect.poll(() => JSON.parse(seen.at(-1)!), { message: 'help and the numbers stand there' }).toEqual(['numbers', expect.stringContaining('I need help now')]); expect(gate.hits('/') - before).toBe(1);
  await back; const tries = gate.hits(TICKET); gate.on('/', 'pass'); gate.on(TICKET, { delay: 4000 }); expect(gate.hits('/') - before, 'not yet').toBe(1);
  await expect.poll(() => gate.hits('/') - before, { timeout: 12_000 }).toBe(2); await next(page); expect(gate.hits(TICKET), 'a try went at the same moment').toBeGreaterThan(tries); expect(await raisedBy(refs[0]), 'the next page is there first').toEqual([]);
  await onceAndNothingLeft(page, refs, seen, me); expect(gate.hits('/') - before, 'once more, and no more').toBe(2);
});
