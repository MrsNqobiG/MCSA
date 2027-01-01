import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';
import { submitForm } from './targets';
import { saysNoSignal } from './offline';

/**
 * F304: Help is open and he is logged out; he presses "I'm not safe" on a bad line. LOGGED OUT on this phone: no copy with his name stays on it.
 * His session merely ENDED (F300): the copy stays his until his request has gone. Either way it is one request, sent once.
 */
test.use({ serviceWorkers: 'block', actionTimeout: 8000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
const PASS = 'correct horse battery', TICKETS = '**/api/crisis/tickets', MARK = 'mcsa.journal.mark.v1';
const open = (page: Page, url: string) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto(url)]);
const owner = async (sql: string, args: unknown[]) => { const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect(); try { return (await c.query(sql, args)).rows; } finally { await c.end(); } };
async function join(page: Page) {
  const handle = 'lk_' + Math.random().toString(36).slice(2, 10); await page.goto('/help');
  expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, [handle, PASS])).toBe(200);
  return handle;
}
const waiting = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}));
const status = (page: Page) => page.locator('[data-host="ticket-status"]');
const press = (page: Page) => page.locator('[data-action="crisisNotSafe"]').click();
const signalBack = async (page: Page, context: BrowserContext) => { await context.unroute(TICKETS); await page.evaluate(() => window.dispatchEvent(new Event('online'))); };
function watch(page: Page) { const bodies: Record<string, unknown>[] = []; page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets')) bodies.push(r.postDataJSON()); }); return bodies; }
/** signed in again: nothing more is sent, and it was one request */
async function onceOnly(page: Page, bodies: Record<string, unknown>[], handle: string) {
  expect(new Set(bodies.map((b) => b.clientRef)).size, 'one reference').toBe(1); const n = bodies.length;
  await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await submitForm(page, page.locator('form button'));
  await open(page, '/?screen=home'); await page.waitForTimeout(2500); expect(bodies.length, 'signed in again: nothing more is sent').toBe(n);
  expect(await waiting(page)).toBe(0);
  expect(await owner('SELECT raised_by FROM clinical.crisis_tickets WHERE client_ref = $1', [bodies[0].clientRef])).toEqual([{ raised_by: null }]);
}

for (const [what, how] of [['this page hears it', 'heard'], ['this page does not hear it', 'deaf'], ['a phone that keeps no marker', 'no marker']] as const) {
  test(`logged out in another tab, ${what}, then "I'm not safe" on a bad line: nothing with his name stays on the phone, and one request goes`, async ({ page, context }) => {
    if (how === 'no marker') await context.addInitScript((k) => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if (key === k) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, key, v); }; }, MARK);
    if (how !== 'heard') await page.addInitScript(() => { addEventListener('storage', (e) => e.stopImmediatePropagation(), true); (window as unknown as { BroadcastChannel: unknown }).BroadcastChannel = undefined; });
    const handle = await join(page), other = await context.newPage(), bodies = watch(page);
    await open(page, '/?screen=crisis'); await page.waitForLoadState('networkidle');
    await open(other, '/?screen=settings'); await other.waitForLoadState('networkidle');
    await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click(); await other.waitForURL((u) => u.pathname === '/' && !u.search);
    await context.route(TICKETS, (r) => r.abort());
    await saysNoSignal(page); await press(page); await expect(status(page)).toContainText('ot sent'); await expect.poll(() => bodies.length).toBeGreaterThan(0);
    await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
    if (how !== 'no marker') { await page.waitForTimeout(1000); expect(await waiting(page), 'nothing kept after a log-out').toBe(0); }
    await signalBack(page, context);
    await expect(status(page)).toContainText('Sent to the on-call team', { timeout: 20_000 });
    await expect.poll(() => waiting(page), { message: 'nothing with his name stays' }).toBe(0);
    await onceOnly(page, bodies, handle);
  });
}

test('his session merely ended: the copy stays his until the live request has gone without his name; then it is taken away, and signing in sends nothing twice', async ({ page, context }) => {
  const handle = await join(page), bodies = watch(page);
  await open(page, '/?screen=crisis'); await page.waitForLoadState('networkidle');
  await context.route(TICKETS, (r) => r.abort());
  await saysNoSignal(page); await press(page); await expect(status(page)).toContainText('not sent yet'); expect(await waiting(page), 'kept: he has not logged out').toBe(1);
  await owner('DELETE FROM operational.sessions WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)', [handle]);
  await signalBack(page, context);
  await expect(status(page)).toContainText('Sent to the on-call team', { timeout: 20_000 });
  await expect.poll(() => waiting(page), { message: 'its copy goes with it' }).toBe(0);
  await onceOnly(page, bodies, handle);
});

test('a phone that keeps no marker: his session merely ended and the live request never gets through: his copy stays, and goes when he signs in', async ({ page, context }) => {
  await context.addInitScript((k) => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if (key === k) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, key, v); }; }, MARK);
  const handle = await join(page), bodies = watch(page);
  await open(page, '/?screen=crisis'); await page.waitForLoadState('networkidle');
  await context.route(TICKETS, (r) => r.abort()); await saysNoSignal(page); await press(page); await expect(status(page)).toContainText('not sent yet'); expect(await waiting(page)).toBe(1);
  await owner('DELETE FROM operational.sessions WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)', [handle]);
  await context.unroute(TICKETS); await context.route(TICKETS, (r) => (r.request().postDataJSON().queuedBy ? r.fallback() : r.abort()));
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => bodies.filter((b) => b.queuedBy).length, { message: 'the queue has asked' }).toBeGreaterThan(0);
  await page.waitForTimeout(1500); expect(await waiting(page), 'he has not logged out: it stays his').toBe(1);
  await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await submitForm(page, page.locator('form button'));
  await open(page, '/?screen=home'); await expect.poll(() => waiting(page), { timeout: 15_000 }).toBe(0);
  expect(await owner('SELECT raised_by IS NOT NULL AS his FROM clinical.crisis_tickets WHERE client_ref = $1', [bodies[0].clientRef])).toEqual([{ his: true }]);
});

test('a phone that keeps no marker: he is logged out in another tab with his request kept and its tries spent, and only the queue still asks: the copy with his name goes', async ({ page, context }) => {
  await context.addInitScript((k) => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if (key === k) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, key, v); }; }, MARK);
  await page.addInitScript(() => { addEventListener('storage', (e) => e.stopImmediatePropagation(), true); (window as unknown as { BroadcastChannel: unknown }).BroadcastChannel = undefined; });
  const handle = await join(page), other = await context.newPage(), bodies = watch(page);
  await open(page, '/?screen=crisis'); await page.waitForLoadState('networkidle'); await open(other, '/?screen=settings'); await other.waitForLoadState('networkidle');
  await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click(); await other.waitForURL((u) => u.pathname === '/' && !u.search);
  // the live request never gets through: only a kept copy (it carries whose it is) reaches MCSA
  await context.route(TICKETS, (r) => (r.request().postDataJSON().queuedBy ? r.fallback() : r.abort()));
  await saysNoSignal(page); await press(page); await expect(status(page)).toContainText('ot sent');
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => bodies.filter((b) => b.queuedBy).length, { message: 'the queue has asked', timeout: 10_000 }).toBeGreaterThan(0);
  await expect.poll(() => waiting(page)).toBe(0);
  // the copy is gone: he is never told, not even for a moment, that it is saved
  await expect(status(page), 'the phone has signal again: a later try of this page may have arrived').toContainText(/Not sent|can't tell if it was sent, and it is not kept on this phone/, { timeout: 1000 }); await expect(page.locator('.phone')).not.toContainText('Saved on this phone', { timeout: 1000 });
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await page.waitForTimeout(3000); await expect(page.locator('.phone')).not.toContainText('Saved on this phone');  expect(await waiting(page), `nothing of ${handle.slice(0, 3)}… is left after a log-out`).toBe(0);
});

for (const reached of [false, true]) test(`a phone that keeps neither marker, list nor name cookie: a request left from an earlier visit${reached ? ', which had reached the team though the answer was lost,' : ''} goes when his session is over, and he is told only what the phone knows`, async ({ page, context }) => {
  await context.addInitScript((keys) => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if (keys.includes(key)) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, key, v); }; }, [MARK, 'mcsa.whose.v1']);
  const handle = await join(page), bodies = watch(page); await context.route(TICKETS, async (r) => { if (reached) expect((await r.fetch()).ok()).toBe(true); await r.abort(); });
  await open(page, '/?screen=crisis'); await page.waitForLoadState('networkidle'); await saysNoSignal(page); await press(page); await expect(status(page)).toContainText('not sent yet'); expect(await waiting(page)).toBe(1);
  expect(await owner('SELECT 1 FROM clinical.crisis_tickets WHERE client_ref = $1', [bodies[0].clientRef]), 'is it with the team?').toHaveLength(reached ? 1 : 0);
  await open(page, '/?screen=home'); await page.waitForLoadState('networkidle'); expect(await waiting(page), 'an earlier visit').toBe(1);
  await owner('DELETE FROM operational.sessions WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)', [handle]);
  await context.clearCookies({ name: 'mcsa_named' }); // since batch 2 every sign-in leaves this too; with it the phone does know (the tests below)
  await signalBack(page, context);
  await expect.poll(() => waiting(page), { timeout: 10_000 }).toBe(0);
  const phone = page.locator('.phone');
  await expect(phone).toContainText("Something saved on this phone was removed, because nobody is signed in. We can't tell if it was sent before. If you need help, call a number now.");
  for (const no of ['Saved on this phone', 'Not saved', 'Not sent', 'nothing was kept']) await expect(phone).not.toContainText(no);
  await expect(page.getByRole('heading', { name: 'Removed from this phone' })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  for (const size of ['1', '2']) {
    await page.evaluate((s) => document.documentElement.style.setProperty('--access-text', s), size);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `320 px, text x${size}`).toBe(true);
    for (const b of ['See the help numbers', 'Sign in']) { const el = page.getByRole('button', { name: b, exact: true }); await el.scrollIntoViewIfNeeded(); await expect(el).toBeInViewport({ ratio: 0.99 }); }
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/removed-${size}.png` });
  }
});

const keepsNothing = (context: BrowserContext, all: boolean) => context.addInitScript(([keys, every]) => { const real = Storage.prototype.setItem; Storage.prototype.setItem = function (key, v) { if ((every && this === localStorage) || keys.includes(key)) throw new DOMException('full', 'QuotaExceededError'); return real.call(this, key, v); }; }, [[MARK, 'mcsa.whose.v1'], all] as [string[], boolean]);
const kept = async (page: Page, context: BrowserContext, all = false) => {
  await keepsNothing(context, all); const handle = await join(page);
  await context.route(TICKETS, (r) => r.abort());
  await open(page, '/?screen=crisis'); await page.waitForLoadState('networkidle'); await saysNoSignal(page); await press(page); await expect(status(page)).toContainText('not sent yet'); expect(await waiting(page)).toBe(1);
  return handle;
};
test('a full phone, but his name cookie is there: his sign-in merely ended, so his request stays, and goes once when he signs in', async ({ page, context }) => {
  const handle = await kept(page, context); await open(page, '/?screen=home'); await page.waitForLoadState('networkidle');
  await owner('DELETE FROM operational.sessions WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)', [handle]);
  const bodies = watch(page); await signalBack(page, context);
  await expect.poll(() => bodies.length, { message: 'the queue has asked' }).toBeGreaterThan(0); await page.waitForTimeout(1500); expect(await waiting(page)).toBe(1);
  await expect(page.locator('.phone')).not.toContainText('was removed');
  await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await submitForm(page, page.locator('form button'));
  await open(page, '/?screen=home'); await expect.poll(() => waiting(page), { timeout: 15_000 }).toBe(0);
  expect(await owner('SELECT 1 FROM clinical.crisis_tickets WHERE client_ref = $1', [bodies[0].clientRef]), 'one request').toHaveLength(1);
});
for (const all of [false, true]) test(`a full phone${all ? ' that can write down nothing at all' : ''}, and he logged out in another tab: the name cookie goes, and his request with it`, async ({ page, context }) => {
  await page.addInitScript(() => { addEventListener('storage', (e) => e.stopImmediatePropagation(), true); (window as unknown as { BroadcastChannel: unknown }).BroadcastChannel = undefined; });
  await kept(page, context, all); const other = await context.newPage(); await open(other, '/?screen=settings'); await other.waitForLoadState('networkidle');
  await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click(); await other.getByRole('button', { name: 'Log out: my request will not be sent' }).click({ timeout: 25_000 }); /* F338 */ await other.waitForURL((u) => u.pathname === '/' && !u.search);
  expect((await context.cookies()).filter((c) => c.name === 'mcsa_named' && c.value)).toEqual([]);
  await signalBack(page, context); await expect.poll(() => waiting(page), { timeout: 15_000 }).toBe(0);
});
