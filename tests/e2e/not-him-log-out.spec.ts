import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { saysNoSignal } from './offline';
import pg from 'pg';
import { submitForm } from './targets';

/**
 * L827: "I'm not <handle>" (F82) and a log-out in another tab (F261), on the real queue: it is one request, marked, the page never
 * goes on saying "Saved on this phone" once the copy is gone, and the next man on this phone neither sends it nor has it.
 */
test.use({ serviceWorkers: 'block', actionTimeout: 8000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(60_000); });
const PASS = 'correct horse battery', name = () => 'nl_' + Math.random().toString(36).slice(2, 10), TICKETS = '**/api/crisis/tickets';
const open = (page: Page, url: string) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto(url)]);
async function join(page: Page, handle: string) {
  await page.goto('/help');
  expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, [handle, PASS])).toBe(200);
}
/** how many things wait to be sent from this phone */
const waiting = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}));
const status = (page: Page) => page.locator('[data-host="ticket-status"]');
/** `next` exists already; he asks as himself on `page`, `other` is ready to log out */
async function asked(page: Page, context: BrowserContext, signal: boolean) {
  const next = name(); await join(page, next); await context.clearCookies(); await join(page, name());
  const other = await context.newPage(); await open(other, '/?screen=settings'); await other.waitForLoadState('networkidle');
  const bodies: Record<string, unknown>[] = []; page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets')) bodies.push(r.postDataJSON()); });
  if (!signal) await context.route(TICKETS, (r) => r.abort());
  await open(page, '/?screen=crisis'); if (!signal) await saysNoSignal(page); await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(status(page)).toContainText(signal ? 'Sent to the on-call team' : 'not sent yet');
  return { next, other, bodies };
}
async function logOut(other: Page) {
  await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click();
  await other.waitForURL((u) => u.pathname === '/' && !u.search);
}
const oneMarked = (bodies: Record<string, unknown>[]) => { expect(new Set(bodies.map((b) => b.clientRef)).size).toBe(1); expect(bodies.at(-1)).toMatchObject({ notHim: true }); };

test('logged out in another tab, then "I\'m not him" with no signal: one request, marked; the next man never sends it and it is gone from the phone', async ({ page, context }) => {
  const { next, other, bodies } = await asked(page, context, true);
  await logOut(other);
  await context.route(TICKETS, (r) => r.abort()); await saysNoSignal(page);
  await page.locator('[data-action="notHim"]').click();
  await expect(status(page), 'the team has it, with that name still on it').toContainText('The on-call team has your request. The name of the person signed in here may still be on it');
  await expect.poll(() => bodies.length).toBeGreaterThan(1); oneMarked(bodies);
  expect(await waiting(page), 'nothing is kept again on a phone another tab has cleared').toBe(0);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  const his = await context.newPage(); const sent: string[] = []; his.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets')) sent.push(r.url()); });
  await other.close(); await page.close(); await context.unroute(TICKETS);
  await his.goto('/signin'); await his.fill('input[name="handle"]', next); await his.fill('input[name="passphrase"]', PASS); await submitForm(his, his.locator('form button'));
  await open(his, '/?screen=home');
  await expect.poll(() => waiting(his)).toBe(0); await his.waitForTimeout(1000); expect(sent).toEqual([]);
});

/** he pressed "I'm not him" with no signal, and the marked copy is one step from being written when another tab logs him out */
async function heldWrite(page: Page, context: BrowserContext) {
  const all = await asked(page, context, false);
  await page.evaluate(() => { // the last step before the marked copy is written waits
    const real = SubtleCrypto.prototype.encrypt, w = window as unknown as { go: () => void; waits: boolean }; const held = new Promise<void>((ok) => { w.go = ok; });
    SubtleCrypto.prototype.encrypt = async function (...a) { const r = await real.apply(this, a); w.waits = true; await held; return r; };
  });
  /** this page's own marked try has failed: there is still no signal */
  const markedFails = () => page.waitForEvent('requestfailed', { predicate: (r) => r.url().endsWith('/api/crisis/tickets') && r.postDataJSON().notHim === true, timeout: 15_000 }), scheduled = markedFails();
  scheduled.catch(() => {}); // a test that closes the page never waits for it
  await page.locator('[data-action="notHim"]').click();
  await page.waitForFunction(() => (window as unknown as { waits?: boolean }).waits);
  await logOut(all.other);
  return { ...all, scheduled, markedFails, go: () => page.evaluate(() => (window as unknown as { go: () => void }).go()) };
}
/** The write may land for a moment: the log-out's delete waits for the page that is writing. It must go by itself, and stay gone. */
async function goneForGood(page: Page) {
  await expect.poll(() => waiting(page), { timeout: 10_000 }).toBe(0);
  await page.waitForTimeout(1000); expect(await waiting(page), 'still nothing a second later').toBe(0);
}

test('the log-out in another tab lands while his copy is being swapped: "Not sent", nothing left on the phone, and it goes without the name when signal is back', async ({ page, context }) => {
  const { bodies, go, scheduled, markedFails } = await heldWrite(page, context);
  // "Not sent" shows before the swap is over, and the swap's end sends the marked request at once: signal may only come back after that
  // try has failed. The try the page makes by itself after 5 s goes first.
  await scheduled; const tried = markedFails(); await go(); await tried;
  await expect(status(page)).toContainText('Not sent: no connection, and it is not kept on this phone.', { timeout: 15_000 });
  await expect(page.locator('.phone')).not.toContainText('Saved on this phone'); await goneForGood(page);
  const answers: number[] = []; page.on('response', (r) => { if (r.url().endsWith('/api/crisis/tickets')) answers.push(r.status()); });
  await context.unroute(TICKETS);
  const [answer] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.ok()), page.evaluate(() => window.dispatchEvent(new Event('online')))]);
  expect((await answer.json()).ok).toBe(true); oneMarked(bodies);
  await expect(status(page)).toContainText('without your name');
  await page.waitForTimeout(1000); expect(answers).toEqual([200]);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { expect((await db.query('SELECT raised_by FROM clinical.crisis_tickets WHERE client_ref = $1', [bodies.at(-1)!.clientRef])).rows).toEqual([{ raised_by: null }]); } finally { await db.end(); }
});

for (const when of ['before the write lands', 'as the write lands'] as const) {
  test(`he closes the page the moment it says "Not sent", ${when}: nothing stays on the phone`, async ({ page, context }) => {
    const { other, go } = await heldWrite(page, context);
    await expect(status(page)).toContainText('Not sent', { timeout: 15_000 });
    if (when === 'as the write lands') await go();
    await page.close(); await goneForGood(other);
  });
}

test('every page is closed as the write lands: the next page opened clears it before anything is read, and nothing is sent', async ({ page, context }) => {
  const { other, go } = await heldWrite(page, context);
  await expect(status(page)).toContainText('Not sent', { timeout: 15_000 });
  const later = await context.newPage(); // about:blank: none of the app's code, it only keeps the browser open
  await go(); await Promise.all([page.close(), other.close()]);
  await context.unroute(TICKETS); const sent: string[] = []; later.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets')) sent.push(r.url()); });
  await later.goto('/?screen=home'); await goneForGood(later); expect(sent).toEqual([]);
});

test('F289: the queue is sending the first copy when he says "I\'m not him": its answer does not end the marked one, nor is it the last word', async ({ page, context }) => {
  await join(page, name()); let signal = false, let_go = () => {}, taken = () => {}; const go = new Promise<void>((ok) => { let_go = ok; }), sending = new Promise<void>((ok) => { taken = ok; }), marked: unknown[] = [];
  // the queue's own copy (queuedBy) gets through to MCSA and its answer is late; this page's own tries (pageHandle) have no signal yet
  await context.route(TICKETS, async (r) => {
    const b = r.request().postDataJSON();
    if (b.queuedBy && !b.notHim) { const answer = await r.fetch(); expect((await answer.json()).ok).toBe(true); taken(); await go; return r.fulfill({ response: answer }); }
    if (!signal) return r.abort(); if (b.notHim) marked.push(b); return r.fallback();
  });
  await open(page, '/?screen=crisis'); await saysNoSignal(page); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(status(page)).toContainText('not sent yet');
  await page.evaluate(() => window.dispatchEvent(new Event('online'))); await sending; await saysNoSignal(page);
  await page.locator('[data-action="notHim"]').click(); await expect(status(page)).toContainText('Saved on this phone'); await page.waitForTimeout(500);
  let_go(); await page.waitForTimeout(1000); await expect(status(page), 'the first copy\'s answer is not about him').toContainText('The on-call team has your request. The name of the person signed in here may still be on it');
  signal = true; await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(status(page)).toContainText('without your name'); expect(marked.length).toBeGreaterThan(0); await expect.poll(() => waiting(page)).toBe(0);
});
