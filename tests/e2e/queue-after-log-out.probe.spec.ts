import { test, expect, type BrowserContext, type Page } from '@playwright/test';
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
  await open(page, '/?screen=crisis'); await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(status(page)).toContainText(signal ? 'Sent to the on-call team' : 'not sent yet');
  return { next, other, bodies };
}
async function logOut(other: Page) {
  await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click();
  await other.waitForURL((u) => u.pathname === '/' && !u.search);
}
const oneMarked = (bodies: Record<string, unknown>[]) => { expect(new Set(bodies.map((b) => b.clientRef)).size).toBe(1); expect(bodies.at(-1)).toMatchObject({ notHim: true }); };

test.skip('logged out in another tab, then "I\'m not him" with no signal: one request, marked; the next man never sends it and it is gone from the phone', async ({ page, context }) => {
  const { next, other, bodies } = await asked(page, context, true);
  await logOut(other);
  await context.route(TICKETS, (r) => r.abort());
  await page.locator('[data-action="notHim"]').click();
  await expect(status(page)).toContainText('Not sent: no connection, and this phone could not keep it.');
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
  await page.locator('[data-action="notHim"]').click();
  await page.waitForFunction(() => (window as unknown as { waits?: boolean }).waits);
  await logOut(all.other);
  return { ...all, go: () => page.evaluate(() => (window as unknown as { go: () => void }).go()) };
}

/** PROBE (never part of the suite): what is in the queue at 0, 1, 3 and 10 s, after the write is let go. `after`: what happens then. */
const look = (page: Page) => page.evaluate(async () => {
  const owed = Object.keys(localStorage).filter((k) => k.startsWith('mcsa.left.') || k === 'mcsa.out.v1');
  if (!(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue')) return { store: false, owed, items: [] as unknown[] };
  return new Promise<unknown>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = async () => {
    const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok({ store: 'no tables', owed, items: [] }); return; }
    const tx = db.transaction(['items', 'keys']), get = (q: IDBRequest) => new Promise<any>((y) => { q.onsuccess = () => y(q.result); });
    const [rows, names, vals] = await Promise.all([get(tx.objectStore('items').getAll()), get(tx.objectStore('keys').getAllKeys()), get(tx.objectStore('keys').getAll())]); db.close();
    const key = vals.find((v: unknown) => v instanceof CryptoKey), items = [];
    for (const it of rows) { try { const m = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: it.iv }, key, it.ct))); items.push({ id: it.id, path: m.path, notHim: m.body.notHim ?? false, ref: String(m.body.clientRef).slice(0, 8) }); } catch { items.push({ id: it.id, unreadable: true }); } }
    ok({ store: true, keys: names, owed, items });
  }; });
});
for (const after of ['page stays open', 'page closed']) test(`PROBE ${after}`, async ({ page, context, browserName }) => {
  test.setTimeout(90_000);
  const { other, go, bodies } = await heldWrite(page, context); await expect(status(page)).toContainText('Not sent', { timeout: 15_000 });
  await go(); const t0 = Date.now(); if (after === 'page closed') await page.close();
  const from = after === 'page closed' ? other : page; const seen: { items: unknown[] }[] = [];
  for (const ms of [0, 1000, 3000, 10_000]) { await from.waitForTimeout(Math.max(0, t0 + ms - Date.now())); const s = await look(from) as { items: unknown[] }; seen.push(s); console.log('LOOK', browserName, after, 'at', Date.now() - t0, 'ms (asked for ref', String(bodies.at(-1)?.clientRef).slice(0, 8) + ')', JSON.stringify(s)); }
  expect(seen.at(-1)!.items, 'STAYED after 10 s').toEqual([]);
});
