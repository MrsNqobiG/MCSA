import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { submitForm } from './targets';

/**
 * F261: he logs out, nothing answers, he presses HELP and "I'm not safe" there. Closing the app on HELP used to let the next open finish the
 * log-out and delete his request, without a word (main f873c290, and with the first L795 fix).
 */
test.use({ serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(60_000); });
const PASS = 'correct horse battery', name = () => 'sl_' + Math.random().toString(36).slice(2, 10);
const owed = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.out.v1'));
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
/** how many things wait to be sent from this phone */
const waiting = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}));
const begin = async (page: Page) => { await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await expect(page.locator('[data-action="logOutNow"]')).toHaveText('One moment…'); };
const reopen = async (page: Page, context: BrowserContext) => { const next = await context.newPage(); await page.close(); await next.goto('/?screen=home'); await next.waitForTimeout(2500); return next; };

test.use({ actionTimeout: 8000 });
/** HELP during a log-out nothing answers, "I'm not safe" pressed there and kept */
async function askedDuring(page: Page, how: { keep?: boolean; answers?: boolean; handle?: string; first?: () => Promise<unknown> } = {}) {
  await join(page, how.handle ?? name()); await how.first?.();
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  await open(page, 'settings'); await page.waitForLoadState('networkidle');
  await page.route('**/api/crisis/tickets', (r) => r.abort()); await page.route('**/api/auth/signout', (r) => r.abort());
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/auth/signout', async (r) => { await held; await (how.answers ? r.continue() : r.abort()).catch(() => {}); });
  await begin(page); await page.locator('.help-badge').click();
  await page.getByRole('button', { name: /not safe/i }).first().click();
  if (how.keep !== false) { await expect.poll(() => waiting(page)).toBe(1); if (!how.answers) go(); await page.waitForTimeout(800); }
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  return go;
}
const goHome = (page: Page) => page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click();
const journals = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).filter((d) => d.name?.startsWith('mcsa-journal')).length);
const stopped = (page: Page) => expect(page.getByText('We stopped the log-out')).toBeVisible();
for (const how of ['the app is closed on HELP', 'he leaves HELP (the check: this one is handled)']) test('"I\'m not safe" kept during a log-out: ' + how, async ({ page, context }) => {
  await askedDuring(page);
  if (how.startsWith('he')) { await goHome(page); await expect(page.getByText('nothing was deleted')).toBeVisible(); }
  await context.route('**/api/**', (r) => r.abort()); // still no signal
  const next = await reopen(page, context);
  expect(await waiting(next), 'his request is still kept').toBe(1);
  if (!how.startsWith('he')) { await stopped(next); await expect(next.locator('main, body').first()).not.toContainText('request for a person'); await next.locator('.help-badge').click(); await expect(next.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(next.getByText('We stopped the log-out')).toHaveCount(0); }
  expect(await owed(next)).toBeNull();
});

test('the app is closed the moment he presses it, before it is kept: the log-out is off, and he is told', async ({ page, context }) => {
  await page.addInitScript(() => { const real = IDBObjectStore.prototype.add; IDBObjectStore.prototype.add = function (...a) { if (this.name === 'items') return {} as IDBRequest<IDBValidKey>; return real.apply(this, a as [unknown]); }; }); // the phone never gets round to keeping it
  await askedDuring(page, { keep: false });
  expect(await owed(page)).toBe('s'); expect(await waiting(page)).toBe(0);
  await context.route('**/api/**', (r) => r.abort());
  const next = await reopen(page, context);
  await stopped(next);
});

test('it can not be kept on this phone: the log-out goes on, as it did', async ({ page }) => {
  await page.addInitScript(() => { const real = IDBObjectStore.prototype.add; IDBObjectStore.prototype.add = function (...a) { if (this.name === 'items') throw new Error('full'); return real.apply(this, a as [unknown]); }; });
  const go = await askedDuring(page, { keep: false }); go();
  await expect.poll(() => owed(page)).toBe('ow');
});

test('the request goes while he is still on HELP: the log-out is owed again, and finishes', async ({ page }) => {
  await askedDuring(page);
  expect(await owed(page)).toBe('s');
  await page.unroute('**/api/crisis/tickets'); await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => owed(page), { timeout: 15_000 }).toBe('ow');
  await goHome(page); await expect(page.getByText('This phone is cleared').first()).toBeVisible();
  expect(await waiting(page)).toBe(0);
});

test('the sign-out answers after he has asked: he is told it did not go, nothing of it stays, and the phone is cleared', async ({ page }) => {
  const go = await askedDuring(page, { answers: true });
  expect(await owed(page)).toBe('s'); go();
  await expect(page.locator('.phone')).toContainText(/signed out/i);
  await expect(page.locator('.phone')).not.toContainText(/when (there is|there's|you have) signal/i);
  await expect.poll(() => waiting(page)).toBe(0); expect(await owed(page)).toBe('w');
  await goHome(page); await page.waitForURL((u) => u.pathname === '/' && !u.search);
  await expect.poll(() => owed(page), { timeout: 15_000 }).toBeNull();
  expect(await journals(page)).toBe(0);
});

test('the sign-out reached MCSA and the app was closed: at the next open he is told it was not sent, never that it will go', async ({ page, context }) => {
  await askedDuring(page); await context.clearCookies({ name: /^(?!mcsa_named)/ }); // his sign-in is over, and this phone never heard so
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  const next = await reopen(page, context);
  await expect(next.getByText("Something saved on this phone hasn't been sent. Sign in to send it.")).toBeVisible();
  expect(await owed(next)).toBeNull(); expect(await waiting(next)).toBe(1);
});

test('somebody who has just joined in the app is next: he is not told of it, and it is gone unsent', async ({ page, context }) => {
  await askedDuring(page); await context.clearCookies(); await page.unrouteAll({ behavior: 'ignoreErrors' });
  const next = await context.newPage(); await page.close();
  await next.goto('/');
  const waits = next.locator('[data-host-screen="queued"]'); await expect(waits).toContainText('Something saved on this phone'); // it never says what
  await next.addLocatorHandler(waits, () => waits.locator('button.primary').click()); // it is said again each time the app asks who is here
  for (const a of ['goRole', 'goPopiaMember', 'on28.skip']) await next.locator(`[data-action="${a}"]`).click();
  await expect(next.locator('[data-action="pc.toggle"]').first()).toBeVisible();
  for (const c of await next.locator('[data-action="pc.toggle"]').all()) await c.click();
  for (const a of ['popiaContinue', 'goAvatar']) await next.locator(`[data-action="${a}"]`).click();
  await next.fill('input[name="handle"]', name()); await next.fill('input[name="passphrase"]', PASS);
  await next.locator('[data-host-screen="join"] button.primary').click(); await expect(next.locator('[data-host-screen="codes"]')).toBeVisible();
  await expect.poll(() => waiting(next)).toBe(0); expect(await owed(next)).not.toBe('s');
  await expect(next.locator('body')).not.toContainText(/request for a person|stopped the log-out/i);
});

// F315: the phone's stores answer late, when he is on the story already: he was taken for the man who left, and put back on the first screen
for (const late of [700, 2500]) test(`a slow phone (${late} ms): somebody who is joining is not sent back to the start by the log-out before him`, async ({ page, context }) => {
  await askedDuring(page); await context.clearCookies(); await page.unrouteAll({ behavior: 'ignoreErrors' });
  const next = await context.newPage(); await page.close();
  await next.addInitScript((ms) => { const l = navigator.locks, real = l.request.bind(l) as (...a: unknown[]) => Promise<unknown>; Object.assign(l, { request: async (...a: unknown[]) => { await new Promise((ok) => setTimeout(ok, ms)); return real(...a); } }); }, late);
  await next.goto('/');
  const waits = next.locator('[data-host-screen="queued"]'); await expect(waits).toContainText('Something saved on this phone'); await waits.locator('button.primary').click();
  for (const a of ['goRole', 'goPopiaMember']) await next.locator(`[data-action="${a}"]`).click();
  await expect(next.locator('[data-action="on28.skip"]')).toBeVisible();
  await next.waitForTimeout(late + 1500); // longer than the late answer takes
  expect(new URL(next.url()).pathname).toBe('/welcome/story'); await expect(next.locator('[data-action="on28.skip"]')).toBeVisible();
});

/** the first page is open, MCSA has not yet said that his sign-in is over, and go() lets it say so. The clearing has begun once this phone's list of men is gone */
async function beforeTheAnswer(page: Page, context: BrowserContext, first: () => Promise<unknown>, at: string) {
  await askedDuring(page, { first }); await context.clearCookies(); await page.unrouteAll({ behavior: 'ignoreErrors' });
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await context.route('**/api/me', async (r) => { await held; await r.continue().catch(() => {}); });
  const next = await context.newPage(); await page.close();
  await next.goto(at); await next.waitForTimeout(1500);
  return { next, answer: async () => { go(); await expect.poll(() => next.evaluate(() => localStorage.getItem('mcsa.out.v1'))).not.toBe('s'); } };
}
const kept = (page: Page, store: string) => page.evaluate(async (name) => {
  let n = 0;
  for (const d of (await indexedDB.databases()).filter((x) => x.name?.startsWith(name))) n += await new Promise<number>((ok) => {
    const r = indexedDB.open(d.name!); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('entries')) { db.close(); ok(0); return; } const c = db.transaction('entries').objectStore('entries').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
  });
  return n;
}, store);

test('F315: what is written before the answer is never kept, so nothing of it can be left for the next man', async ({ page, context }) => {
  const week = async () => { await page.goto('/majita/week/check-ins'); await page.locator('[data-action="mj24.on"]').click(); await expect(page.locator('main[data-screen-code="MJ-24"]')).toHaveAttribute('data-state', 'on'); };
  const { next, answer } = await beforeTheAnswer(page, context, week, '/?screen=composer');
  const had = await kept(next, 'mcsa-messages');
  await next.locator('textarea').first().fill('Written before MCSA said that nobody is signed in'); await next.waitForTimeout(1200); // a draft is kept half a second after the last letter
  expect(await kept(next, 'mcsa-messages')).toBe(had);
  await next.goto('/?screen=home'); await next.waitForTimeout(1500); expect(await kept(next, 'mcsa-week'), 'he had turned it on').toBe(1);
  await next.locator('[data-action="openCheckin"]').first().click(); await next.locator('[data-action="m.pickAndClose"]', { hasText: 'Okay' }).click(); await next.waitForTimeout(800);
  expect(await kept(next, 'mcsa-week')).toBe(1);
  await answer(); await next.waitForTimeout(2000);
  expect([await kept(next, 'mcsa-week'), await kept(next, 'mcsa-messages')]).toEqual([0, 0]);
});

test('F315: his journal, opened from the first page before the answer, is still taken away from whoever is at the phone', async ({ page, context }) => {
  const words = 'Words of the man who left';
  const { next, answer } = await beforeTheAnswer(page, context, async () => { await page.goto('/journal'); await page.getByLabel('Write what you want').fill(words); await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.locator('main')).toContainText(words); }, '/');
  await next.evaluate(() => { const a = document.createElement('a'); a.href = '/journal'; a.id = 'to-journal'; a.textContent = 'journal'; a.style.cssText = 'position:fixed;top:0;left:0;z-index:99999'; document.querySelector('main')!.append(a); });
  await next.locator('#to-journal').click(); await expect(next.locator('main')).toContainText(words); // no reload: it is still the page that asked
  await answer();
  await expect(next).toHaveURL(/\/$/); await expect(next.locator('body')).not.toContainText(words);
});

test('somebody else is next on this phone: the request is never sent by him or shown to him', async ({ page, context }) => {
  const b = name(); await join(page, b); await context.clearCookies(); // he has an account already
  await askedDuring(page); await context.clearCookies(); await page.unrouteAll({ behavior: 'ignoreErrors' });
  const next = await context.newPage(); await page.close();
  const sent: string[] = []; next.on('request', (r) => { if (r.url().includes('/api/crisis/')) sent.push(r.postData() ?? ''); });
  await next.goto('/signin'); await next.fill('input[name="handle"]', b); await next.fill('input[name="passphrase"]', PASS); await submitForm(next, next.locator('form button')); await open(next, 'home', b); await next.waitForTimeout(1500);
  await expect(next.locator('body')).not.toContainText(/request for a person|stopped the log-out/i);
  await expect.poll(() => waiting(next)).toBe(0);
  await next.goto('/?screen=help'); await next.waitForTimeout(500);
  await expect(next.locator('body')).not.toContainText(/not sent yet|Sending|Asking/);
  expect(sent).toEqual([]);
  expect(await owed(next)).not.toBe('s');
});

test('a full phone is cleared whole by another tab, which names nothing: he is told all the same', async ({ page, context }) => {
  await join(page, name());
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  await context.route('**/api/crisis/tickets', (r) => r.abort()); await open(page, 'help'); await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: /not safe/i }).first().click(); await expect.poll(() => waiting(page)).toBe(1);
  const other = await context.newPage(); await other.goto('/help'); await other.evaluate(() => localStorage.clear()); // private-wipe.js, clearRest(null)
  await expect(page.locator('.phone')).toContainText('Not sent: no connection, and this phone could not keep it.');
});
for (const when of ['before', 'while']) test(`another tab logs him out ${when} his request is being kept: he is told it is not saved, the numbers stay, and nobody after him has it`, async ({ page, context }) => {
  const b = name(); await join(page, b); await context.clearCookies(); await join(page, name());
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  const other = await context.newPage(); await open(other, 'settings'); await other.waitForLoadState('networkidle');
  await open(page, 'help'); await page.waitForLoadState('networkidle');
  await context.route('**/api/crisis/tickets', (r) => r.abort());
  if (when === 'while') await page.evaluate(() => { // the last step before it is written waits
    const real = SubtleCrypto.prototype.encrypt, w = window as unknown as { go: () => void; waits: boolean }; const held = new Promise<void>((ok) => { w.go = ok; });
    SubtleCrypto.prototype.encrypt = async function (...a) { const r = await real.apply(this, a); w.waits = true; await held; return r; };
  });
  await page.getByRole('button', { name: /not safe/i }).first().click();
  if (when === 'while') await page.waitForFunction(() => (window as unknown as { waits?: boolean }).waits); else await expect.poll(() => waiting(page)).toBe(1);
  await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click();
  await other.waitForURL((u) => u.pathname === '/' && !u.search); // the phone is cleared, or he has waited long enough for it
  if (when === 'while') await page.evaluate(() => (window as unknown as { go: () => void }).go());
  await expect(page.locator('.phone')).toContainText('Not sent: no connection, and this phone could not keep it.', { timeout: 15_000 });
  await expect(page.locator('.phone')).not.toContainText('Saved on this phone'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  const next = await context.newPage(); const sent: string[] = []; next.on('request', (r) => { if (r.url().includes('/api/crisis/')) sent.push(r.url()); });
  await other.close(); await page.close();
  await next.goto('/signin'); await next.fill('input[name="handle"]', b); await next.fill('input[name="passphrase"]', PASS); await submitForm(next, next.locator('form button')); await open(next, 'home', b); await next.waitForTimeout(1500);
  expect(await waiting(next)).toBe(0); expect(sent).toEqual([]);
});

/** F261 and L795 together: he asks on HELP with no signal, then he is logged out in another tab. The page's own clock is in the test's hands. */
async function askedThenOut(page: Page, context: BrowserContext, onItsWay = false) {
  await join(page, name());
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  const other = await context.newPage(); await open(other, 'settings'); await other.waitForLoadState('networkidle');
  await open(page, 'help'); await page.waitForLoadState('networkidle'); await page.clock.install();
  await context.route('**/api/crisis/tickets', (r) => (onItsWay ? undefined : r.abort())); // on its way: no answer comes
  await page.getByRole('button', { name: /not safe/i }).first().click(); await expect.poll(() => waiting(page)).toBe(1);
  await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click();
  await other.waitForURL((u) => u.pathname === '/' && !u.search);
  if (onItsWay) { await page.waitForTimeout(700); await expect(page.locator('.phone')).toContainText(/Sending/); await page.clock.runFor(20_000); }
  await expect(page.locator('.phone')).toContainText('Not sent: no connection, and this phone could not keep it.', { timeout: 15_000 });
}
const pastTheLastTry = async (page: Page) => { for (let i = 0; i < 40; i++) await page.clock.runFor(15_000); };
const onHelp = async (page: Page) => { expect(new URL(page.url()).search).toContain('screen=help'); await expect(page.locator('.phone[data-screen="help"]')).toBeVisible(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); };
test('logged out in another tab with his request waiting on HELP: "Not sent" and the numbers stay past the last try, it goes when signal is back, and he leaves only when he leaves HELP', async ({ page, context }) => {
  await askedThenOut(page, context); await pastTheLastTry(page);
  await expect(page.locator('.phone')).toContainText('Not sent: no connection'); await expect(page.locator('.phone')).not.toContainText(/signed out/i); await onHelp(page);
  await context.unroute('**/api/crisis/tickets');
  const [answer] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.ok()), page.evaluate(() => window.dispatchEvent(new Event('online')))]);
  expect((await answer.json()).ok).toBe(true);
  await expect(page.locator('.phone')).not.toContainText('Not sent'); await expect(page.locator('.phone')).toContainText(/sent/i); await page.clock.runFor(5000); await onHelp(page);
  await goHome(page); await page.waitForURL((u) => u.pathname === '/' && !u.search);
});
test('he asks again on HELP long after he was logged out in another tab: that request gets its own time, it is not called off at once', async ({ page, context }) => {
  await askedThenOut(page, context, true); await pastTheLastTry(page);
  await page.getByRole('button', { name: /not safe/i }).first().click(); await page.clock.runFor(3000);
  await expect(page.locator('.phone')).not.toContainText(/signed out/i); await onHelp(page);
  await context.unroute('**/api/crisis/tickets');
  const [answer] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.ok()), page.evaluate(() => window.dispatchEvent(new Event('online')))]);
  expect((await answer.json()).ok).toBe(true); await expect(page.locator('.phone')).toContainText('Sent to the on-call team, without your name.'); await onHelp(page);
});
