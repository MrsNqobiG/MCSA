import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { saysNoSignal } from './offline';
import { leftOf } from './left';
import { createHash } from 'node:crypto';
import pg from 'pg';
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
/** F338 (operator: "One more try first"): his request is tried once more, he reads that it has not gone, and presses the second button */
const allTheSame = (page: Page) => page.getByRole('button', { name: 'Log out: my request will not be sent' }).click({ timeout: 25_000 });
const reopen = async (page: Page, context: BrowserContext) => { const next = await context.newPage(); await page.close(); await next.goto('/?screen=home'); await next.waitForTimeout(2500); return next; };

test.use({ actionTimeout: 8000 });
/** HELP during a log-out nothing answers, "I'm not safe" pressed there and kept */
async function askedDuring(page: Page, how: { keep?: boolean; answers?: boolean; handle?: string; writes?: boolean; first?: () => Promise<unknown> } = {}) {
  await join(page, how.handle ?? name()); await how.first?.();
  if (how.writes) {
    await page.goto('/journal'); await page.getByLabel('Write what you want').fill('Words of the man who leaves');
    await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
    expect(await leftOf(page, /^mcsa-journal/)).toEqual([expect.stringMatching(/entries 1,/)]);
  }
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  await open(page, 'settings'); await page.waitForLoadState('networkidle');
  await page.route('**/api/crisis/tickets', (r) => r.abort()); await page.route('**/api/auth/signout', (r) => r.abort());
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/auth/signout', async (r) => { await held; await (how.answers ? r.continue() : r.abort()).catch(() => {}); });
  await begin(page); await page.locator('.help-badge').click(); if (how.answers) await saysNoSignal(page); // so it is certain that nothing of it went
  await page.getByRole('button', { name: /not safe/i }).first().click();
  if (how.keep !== false) { await expect.poll(() => waiting(page)).toBe(1); if (!how.answers) go(); await page.waitForTimeout(800); }
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  return go;
}
const goHome = (page: Page) => page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click();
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
  await page.addInitScript(() => { const real = IDBObjectStore.prototype.add; IDBObjectStore.prototype.add = function (...a) { if (this.name === 'items') return { transaction: {} } as IDBRequest<IDBValidKey>; return real.apply(this, a as [unknown]); }; }); // the phone never gets round to keeping it
  await askedDuring(page, { keep: false });
  expect(await owed(page)).toBe('s'); expect(await waiting(page)).toBe(0);
  await context.route('**/api/**', (r) => r.abort());
  const next = await reopen(page, context);
  await stopped(next);
});

/** the phone's storage doesn't answer when his request is written: never, or after a while */
const slowKeeping = (page: Page, ms: number | null) => page.addInitScript((ms) => {
  const real = SubtleCrypto.prototype.encrypt; // the last step before it is written; HELP is up by then, so this is his request
  SubtleCrypto.prototype.encrypt = async function (...a) { if (location.search.includes('settings') || location.search.includes('help')) await new Promise((ok) => { if (ms !== null) setTimeout(ok, ms); }); return real.apply(this, a); };
}, ms);
for (const after of [0, 1000, 10_000]) test(`his phone's storage never answers, and the app is closed ${after ? after / 1000 + ' s' : 'the moment'} after he pressed it: the log-out is off, and he is told`, async ({ page, context }) => {
  await slowKeeping(page, null); const go = await askedDuring(page, { keep: false }); go(); await page.waitForTimeout(after);
  expect(await owed(page)).toBe('s'); if (after) { await expect(page.locator('.phone')).toContainText('Not sent yet'); await expect(page.locator('.phone')).not.toContainText(/could not keep it|saved on this phone/i); }
  await context.route('**/api/**', (r) => r.abort()); const next = await reopen(page, context); await stopped(next); expect(await owed(next)).toBeNull();
  await next.unroute('**/api/**').catch(() => {}); await context.unroute('**/api/**'); await open(next, 'settings'); await next.waitForLoadState('networkidle'); // he can always finish it with one more press
  await next.locator('[data-action="logOut"]').click(); await next.locator('[data-action="logOutNow"]').click(); await next.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 30_000 }); await expect.poll(() => owed(next), { timeout: 15_000 }).toBeNull(); expect((await next.request.get('/api/me')).ok() && (await (await next.request.get('/api/me')).json()).signedIn).toBeFalsy();
});
for (const then of ['the app is closed on HELP', 'he leaves HELP before it']) test(`his phone keeps his request two seconds late, when ${then}: it is there, it goes once, and no log-out clears it silently`, async ({ page, context }) => {
  await slowKeeping(page, 2000); const handle = name(), go = await askedDuring(page, { keep: false, handle }); go(); const ref = new Set<string>(); context.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets')) ref.add(r.postDataJSON().clientRef); });
  if (then.startsWith('he')) { await page.waitForTimeout(600); await goHome(page); await stopped(page); await expect.poll(() => waiting(page), { timeout: 8000 }).toBe(1); }
  else { await expect.poll(() => waiting(page), { timeout: 8000 }).toBe(1); expect(await owed(page)).toBe('s'); await expect(page.locator('.phone')).toContainText('not sent yet'); }
  await context.route('**/api/**', (r) => r.abort()); const next = await reopen(page, context); expect(await waiting(next)).toBe(1); if (!then.startsWith('he')) await stopped(next);
  await context.unroute('**/api/**'); const sent = next.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.ok(), { timeout: 20_000 }); await next.evaluate(() => window.dispatchEvent(new Event('online'))); await sent; await expect.poll(() => waiting(next)).toBe(0); await next.waitForTimeout(1500);
  expect(ref.size, 'one request').toBe(1); const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { expect((await db.query('SELECT 1 FROM clinical.crisis_tickets t JOIN operational.accounts a ON a.id = t.raised_by WHERE a.handle = $1', [handle])).rowCount).toBe(1); } finally { await db.end(); }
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
  const go = await askedDuring(page, { answers: true, writes: true });
  expect(await owed(page)).toBe('s'); go();
  await expect(page.locator('.phone')).toContainText(/signed out/i);
  await expect(page.locator('.phone')).not.toContainText(/when (there is|there's|you have) signal/i);
  await expect.poll(() => waiting(page)).toBe(0); expect(await owed(page)).toBe('w');
  await goHome(page); await page.waitForURL((u) => u.pathname === '/' && !u.search);
  await expect.poll(() => owed(page), { timeout: 15_000 }).toBeNull();
  expect(await leftOf(page, /^mcsa-journal/)).toEqual([]);
});

for (const keeps of [true, false]) test(`the sign-out answers while he is asked about his request (the phone ${keeps ? 'keeps' : 'cannot keep'} it): his Yes asks for a person without his name; he leaves before it went and is told once that leaving stops it, beside the numbers; the second time he goes`, async ({ page }) => {
  if (!keeps) await page.addInitScript(() => { const real = IDBObjectStore.prototype.add; IDBObjectStore.prototype.add = function (...a) { if (this.name === 'items') throw new Error('full'); return real.apply(this, a as [unknown]); }; });
  await join(page, name()); expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: false }) })).status)).toBe(200);
  await open(page, 'settings'); await page.waitForLoadState('networkidle'); const sent: { notHim?: boolean; queuedBy?: string }[] = [];
  await page.route('**/api/crisis/tickets', (r) => { sent.push(r.request().postDataJSON()); return r.abort(); });
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/api/auth/signout', async (r) => { await held; await r.continue().catch(() => {}); });
  await begin(page); await page.locator('.help-badge').click(); await page.locator('[data-host="help-not-safe"] button').click(); const ask = page.locator('[data-host="ask-now"]'); await expect(ask).toContainText('They will see that it came from you'); go();
  await expect(ask).toContainText('Nobody is signed in on this phone now.'); await expect(ask).toContainText('without your name'); expect(sent).toEqual([]);
  await page.locator('[data-action="askNowYes"]').click(); const says = page.locator('[data-host="ticket-status"]'); await expect(says, 'logged out: nothing is kept, and it is never said to be').toContainText(/not kept on this phone/); await expect(says).not.toContainText(/signed in|Saved on this phone/); expect(await waiting(page)).toBe(0); await goHome(page);
  await expect(page.locator('[data-host="older-request"]')).toHaveText('If you leave this page again, we stop trying to send your request. Please use a number above now.'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  expect(sent.length).toBeGreaterThan(0); expect(sent.every((b) => b.notHim === true && !b.queuedBy)).toBe(true); const n = sent.length; expect(await owed(page), 'closed here, the next open clears the phone').toBe('w');
  await goHome(page); await page.waitForURL((u) => u.pathname === '/' && !u.search); await expect.poll(() => owed(page), { timeout: 15_000 }).toBeNull(); expect(await waiting(page)).toBe(0); await page.waitForTimeout(6000); expect(sent).toHaveLength(n);
});

test('told that leaving stops his request, he stays, and it goes: the warning is gone, and only "sent" is left', async ({ page }) => {
  await join(page, name()); expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: false }) })).status)).toBe(200);
  await open(page, 'settings'); await page.waitForLoadState('networkidle'); let cut = true; await page.route('**/api/crisis/tickets', (r) => (cut ? r.abort() : r.continue()));
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/api/auth/signout', async (r) => { await held; await r.continue().catch(() => {}); });
  await begin(page); await page.locator('.help-badge').click(); await page.locator('[data-host="help-not-safe"] button').click(); await expect(page.locator('[data-host="ask-now"]')).toBeVisible(); go(); await expect(page.locator('[data-host="ask-now"]')).toContainText('without your name');
  await page.locator('[data-action="askNowYes"]').click(); await goHome(page); const line = page.locator('[data-host="older-request"]'); await expect(line).toContainText('we stop trying to send your request'); cut = false;
  await expect(page.locator('[data-host="ticket-status"]')).toContainText('without your name', { timeout: 20_000 }); await expect(line).not.toContainText('stop trying');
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
  await next.addLocatorHandler(waits, () => waits.getByRole('button', { name: 'Close' }).click()); // it is said again each time the app asks who is here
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
  const waits = next.locator('[data-host-screen="queued"]'); await expect(waits).toContainText('Something saved on this phone'); await waits.getByRole('button', { name: 'Close' }).click();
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
  return { next, answer: async () => { go(); await expect.poll(() => next.evaluate(() => localStorage.getItem('mcsa.out.v1')).catch(() => 's')).not.toBe('s'); /* it may be moving */ } };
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

const WORDS = 'Words of the man who left';
const write = async (page: Page) => { await page.goto('/journal'); await page.getByLabel('Write what you want').fill(WORDS); await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.locator('main')).toContainText(WORDS); };
// not covered: an iPhone and a next page that takes longer than two seconds to come (the entry's limits)
for (const [iphone, wait] of [[false, 0], [false, 4000], [false, 9000], [true, 0]] as const) test(`F316: he goes to another page before MCSA answers (${wait} ms to come${iphone ? ', no word that this page will be left' : ''}): his log-out is still finished`, async ({ page, context }) => {
  // an iPhone has no beforeunload
  if (iphone) await context.addInitScript(() => addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), true));
  const { next, answer } = await beforeTheAnswer(page, context, () => write(page), '/');
  await context.route((u) => u.searchParams.get('screen') === 'home', async (r) => { await new Promise((f) => setTimeout(f, wait)); await r.fallback(); });
  await next.goto('/?screen=home'); await next.waitForTimeout(1500); // Safari and Firefox cut the first page's question off here
  await answer();
  await expect.poll(() => kept(next, 'mcsa-journal')).toBe(0);
  await next.goto('/journal'); await next.waitForTimeout(1500); await expect(next.locator('body')).not.toContainText(WORDS);
  expect(await waiting(next), 'his request still waits for him alone').toBe(1);
});

for (const wait of [0, 4000, 9000]) test(`F323: an iPhone, and he taps a link to a page that takes ${wait} ms to come: his log-out is still finished`, async ({ page, context }) => {
  await context.addInitScript(() => addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), true)); // an iPhone has no beforeunload
  const { next, answer } = await beforeTheAnswer(page, context, () => write(page), '/');
  await context.route((u) => u.searchParams.get('screen') === 'home', async (r) => { await new Promise((f) => setTimeout(f, wait)); await r.fallback(); });
  const come = next.waitForURL(/screen=home/, { timeout: 30_000 });
  await next.evaluate(() => { const a = document.createElement('a'); a.href = '/?screen=home'; a.setAttribute('data-sveltekit-reload', ''); document.querySelector('main')!.append(a); a.click(); });
  await come; await next.waitForTimeout(1500); await answer();
  await expect.poll(() => kept(next, 'mcsa-journal')).toBe(0);
});

test('F323: he taps a link that does not leave the page, and there is no signal: he is still told', async ({ page, context }) => {
  await context.addInitScript(() => addEventListener('beforeunload', (e) => e.stopImmediatePropagation(), true));
  const { next } = await beforeTheAnswer(page, context, () => write(page), '/');
  let fail = () => {}; const held = new Promise<void>((ok) => { fail = ok; }); await context.route('**/api/me', async (r) => { await held; await r.abort().catch(() => {}); });
  await next.goto('/?screen=home', { waitUntil: 'commit' }); await next.locator('.phone[data-screen="home"]').waitFor(); await next.waitForTimeout(700);
  await next.evaluate(() => { const a = document.createElement('a'); a.href = '/?screen=home'; a.addEventListener('click', (e) => e.preventDefault()); document.querySelector('main')!.append(a); a.click(); }); fail(); // the app moves by itself: the page stays
  await expect(next.getByText('nothing was deleted from this phone')).toBeVisible({ timeout: 10_000 });
  expect(await kept(next, 'mcsa-journal')).toBe(1);
});

test('F316: he taps a link that opens the phone or a message, and stays: no signal after that is still told', async ({ page, context }) => {
  const { next } = await beforeTheAnswer(page, context, () => write(page), '/');
  await context.route('**/api/me', async (r) => { await new Promise((f) => setTimeout(f, 2500)); await r.abort().catch(() => {}); }); await next.goto('/?screen=home');
  await next.evaluate(() => { const a = document.body.appendChild(document.createElement('a')); a.href = 'tel:000'; a.click(); }); // Chromium and Firefox say the page will be left; Safari cuts the question off
  await expect(next.getByText('nothing was deleted from this phone')).toBeVisible({ timeout: 10_000 });
  expect(await kept(next, 'mcsa-journal')).toBe(1);
});

test('F316: the same, and the answer fails straight after the tap: he is still told', async ({ page, context }) => {
  const { next } = await beforeTheAnswer(page, context, () => write(page), '/');
  let fail = () => {}; const held = new Promise<void>((ok) => { fail = ok; }); await context.route('**/api/me', async (r) => { await held; await r.abort().catch(() => {}); });
  await next.goto('/?screen=home', { waitUntil: 'commit' }); await next.locator('.phone[data-screen="home"]').waitFor(); await next.waitForTimeout(700);
  await next.evaluate(() => { const a = document.body.appendChild(document.createElement('a')); a.href = 'tel:000'; a.click(); dispatchEvent(new Event('beforeunload', { cancelable: true })); }); fail(); // the event is what a tap on a number sends in Chromium and Firefox
  await expect(next.getByText('nothing was deleted from this phone')).toBeVisible({ timeout: 10_000 });
  expect(await kept(next, 'mcsa-journal')).toBe(1);
});

test('F316: with no signal he reads that the log-out was stopped, and leaves: that stays true', async ({ page, context }) => {
  const { next } = await beforeTheAnswer(page, context, () => write(page), '/');
  await context.route('**/api/**', (r) => r.abort()); await next.goto('/?screen=home');
  await expect(next.getByText('nothing was deleted from this phone')).toBeVisible(); await next.waitForTimeout(2500); // he reads it, and doesn't press
  await context.unroute('**/api/**'); await context.unroute('**/api/me'); await Promise.all([next.waitForResponse((r) => r.url().endsWith('/api/me')), next.goto('/?screen=home')]); await next.waitForTimeout(2500); // MCSA answers now
  expect(await kept(next, 'mcsa-journal'), 'never deleted after that message').toBe(1);
});

/** The page he left stays in the browser's memory. Brought back with Back, it takes away only a note it wrote itself, never that of a log-out begun since */
for (const left of ['long after its message', 'within two seconds of it']) test(`F316: left ${left}, a page that said the log-out was stopped comes back while another tab is logging him out: that log-out is still finished`, async ({ page, context }) => {
  const h = name(); await askedDuring(page, { handle: h, writes: true }); await page.unrouteAll({ behavior: 'ignoreErrors' });
  const old = await context.newPage(); await page.close(); await context.route('**/api/**', (r) => r.abort());
  await old.goto('/?screen=home'); await expect(old.getByText('nothing was deleted from this phone')).toBeVisible(); expect(await owed(old)).toBeNull();
  await context.unroute('**/api/**'); const out = await context.newPage();
  await open(out, 'settings', h); await out.waitForLoadState('networkidle'); await expect.poll(() => waiting(out), 'F338: the first request has gone, or the log-out would wait for it').toBe(0); await out.getByRole('button', { name: 'Sharp' }).click(); // he has read that it reached the team
  await context.route('**/api/crisis/tickets', (r) => r.abort());
  if (left.startsWith('within')) { await context.route('**/api/me', (r) => r.abort()); await old.evaluate(() => { localStorage.setItem('mcsa.out.v1', 's'); }); await old.reload(); await expect(old.getByText('nothing was deleted from this phone')).toBeVisible(); await old.evaluate(() => { dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); }); expect(await owed(old), 'it wrote its own').toBe('s'); await context.unroute('**/api/me'); }
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await context.route('**/api/auth/signout', async (r) => { await held; await r.continue().catch(() => {}); });
  await begin(out); await out.locator('.help-badge').click(); await saysNoSignal(out); /* so it is certain that nothing of it went */ await out.getByRole('button', { name: /not safe/i }).first().click(); await expect.poll(() => owed(out)).toBe('s');
  await old.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }); // what Back sends
  expect(await owed(out), 'the note of the log-out under way').toBe('s');
  go(); await expect(out.locator('.phone')).toContainText(/signed out/i); await goHome(out); await out.waitForURL((u) => u.pathname === '/' && !u.search);
  await expect.poll(() => leftOf(out, /^mcsa-journal/), { timeout: 15_000 }).toEqual([]);
});
for (const phone of ['', ' (an old phone, without crypto.randomUUID)']) test(`F316: he leaves at once and comes straight back: the page takes its own note away again, and what he reads stays true${phone}`, async ({ page, context }) => {
  await askedDuring(page, { writes: true }); await page.unrouteAll({ behavior: 'ignoreErrors' });
  const next = await context.newPage(); await page.close(); await context.route('**/api/**', (r) => r.abort());
  if (phone) await next.addInitScript(() => { delete (Crypto.prototype as { randomUUID?: unknown }).randomUUID; });
  await next.goto('/?screen=home'); await expect(next.getByText('nothing was deleted from this phone')).toBeVisible();
  const notes = await next.evaluate(() => { const note = () => localStorage.getItem('mcsa.out.v1'); dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); const left = note(); dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); return [left, note()]; });
  expect(notes).toEqual(['s', null]); if (phone) expect(await next.evaluate(() => 'randomUUID' in crypto)).toBe(false); await expect(next.getByText('nothing was deleted from this phone')).toBeVisible();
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
  await context.route('**/api/crisis/tickets', (r) => r.abort()); await open(page, 'help'); await page.waitForLoadState('networkidle'); await saysNoSignal(page);
  await page.getByRole('button', { name: /not safe/i }).first().click(); await expect.poll(() => waiting(page)).toBe(1);
  const other = await context.newPage(); await other.goto('/help'); await other.evaluate(() => localStorage.clear()); // private-wipe.js, clearRest(null)
  await expect(page.locator('.phone')).toContainText('Not sent: no connection, and it is not kept on this phone.');
});
for (const when of ['before', 'while']) test(`another tab logs him out ${when} his request is being kept: he is told it is not saved, the numbers stay, and nobody after him has it`, async ({ page, context }) => {
  const b = name(); await join(page, b); await context.clearCookies(); await join(page, name());
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  const other = await context.newPage(); await open(other, 'settings'); await other.waitForLoadState('networkidle');
  await open(page, 'help'); await page.waitForLoadState('networkidle'); await saysNoSignal(page);
  await context.route('**/api/crisis/tickets', (r) => r.abort());
  if (when === 'while') await page.evaluate(() => { // the last step before it is written waits
    const real = SubtleCrypto.prototype.encrypt, w = window as unknown as { go: () => void; waits: boolean }; const held = new Promise<void>((ok) => { w.go = ok; });
    SubtleCrypto.prototype.encrypt = async function (...a) { const r = await real.apply(this, a); w.waits = true; await held; return r; };
  });
  await page.getByRole('button', { name: /not safe/i }).first().click();
  if (when === 'while') await page.waitForFunction(() => (window as unknown as { waits?: boolean }).waits); else await expect.poll(() => waiting(page)).toBe(1);
  await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click();
  if (when === 'before') await allTheSame(other);
  await other.waitForURL((u) => u.pathname === '/' && !u.search); // the phone is cleared, or he has waited long enough for it
  if (when === 'while') await page.evaluate(() => (window as unknown as { go: () => void }).go());
  await expect(page.locator('.phone')).toContainText('Not sent: no connection, and it is not kept on this phone.', { timeout: 15_000 });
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
  if (!onItsWay) await saysNoSignal(page);
  let tries = 0; page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets')) tries++; });
  await context.route('**/api/crisis/tickets', (r) => (onItsWay ? undefined : r.abort())); // on its way: no answer comes
  await page.getByRole('button', { name: /not safe/i }).first().click(); await expect.poll(() => waiting(page)).toBe(1);
  await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click();
  if (onItsWay) await expect.poll(() => tries, { timeout: 40_000, message: 'its next try is on its way' }).toBe(2);
  await allTheSame(other);
  await other.waitForURL((u) => u.pathname === '/' && !u.search);
  if (onItsWay) { await page.waitForTimeout(700); await expect(page.locator('.phone')).toContainText(/Sending/); await page.clock.runFor(20_000); }
  await expect(page.locator('.phone')).toContainText(onItsWay ? "We can't tell if it was sent, and it is not kept on this phone." : 'Not sent: no connection, and it is not kept on this phone.', { timeout: 15_000 }); // L946: no answer in time is not "not sent"
}
// the line fails at once in these tests; a longer step would also run the try's own 12-second limit out before the browser could say so
const step = async (page: Page) => { await page.clock.runFor(5000); await page.waitForTimeout(25); };
const pastTheLastTry = async (page: Page) => { for (let i = 0; i < 120; i++) await step(page); };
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
  const sent = page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.ok()); // before the line is freed: what was held goes out within milliseconds
  await context.unroute('**/api/crisis/tickets');
  const [answer] = await Promise.all([sent, page.evaluate(() => window.dispatchEvent(new Event('online')))]);
  expect((await answer.json()).ok).toBe(true); await expect(page.locator('.phone')).toContainText('Sent to the on-call team, without your name.'); await onHelp(page);
});

/** F305: he was logged out in another tab while HELP was up here, and only then asks for a person, with no signal. Nothing is kept on the phone by then
 *  (F290), so this open page is all his request has: it stays for it, also when he goes back from HELP. */
async function outThenAsks(page: Page, context: BrowserContext) {
  await join(page, name());
  expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);
  const other = await context.newPage(); await open(other, 'settings'); await other.waitForLoadState('networkidle');
  await open(page, 'home'); await page.waitForLoadState('networkidle'); await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await page.clock.install(); await saysNoSignal(page);
  await context.route('**/api/crisis/tickets', (r) => r.abort());
  await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click(); await other.waitForURL((u) => u.pathname === '/' && !u.search); await page.waitForTimeout(700);
  await page.getByRole('button', { name: /not safe/i }).first().click();
  await expect(page.locator('.phone')).toContainText('Not sent: no connection, and it is not kept on this phone.', { timeout: 15_000 }); expect(await waiting(page)).toBe(0);
  await goHome(page); await page.waitForTimeout(1500); await expect(page.locator('.phone[data-screen="home"]'), 'the page waits for his request').toBeVisible();
}
test('F305: logged out in another tab, then he asks for a person and goes back from HELP: the page stays, the request goes when signal is back, and he sees that it did', async ({ page, context }) => {
  await outThenAsks(page, context); await context.unroute('**/api/crisis/tickets');
  const [answer] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.ok()), page.evaluate(() => window.dispatchEvent(new Event('online')))]);
  expect((await answer.json()).ok).toBe(true);
  await expect(page.locator('.phone[data-screen="help"]')).toBeVisible(); await expect(page.locator('.phone')).toContainText('Sent to the on-call team, without your name.');
  await goHome(page); await page.waitForURL((u) => u.pathname === '/' && !u.search);
});
test('F305: the same, and signal never comes: after the last try he is taken to the numbers and told it did not go, and the page leaves when he does', async ({ page, context }) => {
  await outThenAsks(page, context);
  for (let i = 0; i < 120 && !(await page.locator('.phone[data-screen="help"]').count()); i++) await step(page);
  await expect(page.locator('.phone[data-screen="help"]')).toBeVisible(); await expect(page.locator('.phone')).toContainText('Not sent: no connection, and it is not kept on this phone.'); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await goHome(page); await page.waitForURL((u) => u.pathname === '/' && !u.search);
});

/** F307: the page was opened with no signal, so it never learnt whose it is; the phone passes to another man before the request goes. */
const refs = (page: Page) => { const seen: { clientRef: string }[] = []; page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets') && r.method() === 'POST') seen.push(r.postDataJSON()); }); return seen; };
const owner = async (text: string, values: unknown[]) => { const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { return (await db.query(text, values)).rows; } finally { await db.end(); } };
const raisedBy = (ref: string) => owner('SELECT raised_by FROM clinical.crisis_tickets WHERE client_ref = $1', [ref]);
/** exactly one request at MCSA, under the reference he pressed with, and nobody's name on it; nothing of it on the phone */
async function onceWithoutName(page: Page, bodies: { clientRef: string }[]) {
  expect(new Set(bodies.map((b) => b.clientRef)).size, 'one reference').toBe(1); expect(await raisedBy(bodies[0].clientRef)).toEqual([{ raised_by: null }]); expect(await waiting(page)).toBe(0);
}
for (const how of ['he is logged out in another tab', 'his sign-in just ends']) test(`F307: his page was opened with no signal, so it never knew his name; ${how} and another man signs in: his request goes once, under nobody's name`, async ({ page, context, browser }) => {
  const b = name(), elsewhere = await browser.newContext(); const p = await elsewhere.newPage(); await join(p, b); await elsewhere.close();
  await join(page, name()); await page.waitForLoadState('networkidle'); const other = await context.newPage(); await open(other, 'settings'); await other.waitForLoadState('networkidle');
  await page.route('**/api/**', (r) => r.abort()); await page.goto('/?screen=help'); const bodies = refs(page);
  await page.getByRole('button', { name: /not safe/i }).first().click(); await page.locator('[data-action="askNowYes"]').click(); await expect.poll(() => waiting(page)).toBe(1);
  if (how.startsWith('he')) { // F338: with signal in this tab the one more try would send it as his; here it doesn't get through
    await other.route('**/api/crisis/tickets', (r) => r.abort()); await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click(); await allTheSame(other); await other.waitForURL((u) => u.pathname === '/' && !u.search); await other.unroute('**/api/crisis/tickets');
  } else await context.clearCookies();
  await other.goto('/signin'); await other.fill('input[name="handle"]', b); await other.fill('input[name="passphrase"]', PASS); await submitForm(other, other.locator('form button')); await other.waitForURL(/screen=home/);
  await page.waitForTimeout(800); if (how.startsWith('he')) expect(await waiting(page), 'nothing of his is written back').toBe(0); await page.unroute('**/api/**');
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.ok()), page.evaluate(() => window.dispatchEvent(new Event('online')))]);
  await page.waitForTimeout(1000); await onceWithoutName(page, bodies);
});
/** F338 with F307: the tab he logs out in does have signal, so the one more try sends it as his before the log-out. The open page still has it, and asks again later */
test('F307: his page was opened with no signal and he is logged out in another tab that has it: his request goes first, once, as his, the log-out finishes, and the next man adds nothing', async ({ page, context, browser }) => {
  const a = name(), b = name(), elsewhere = await browser.newContext(); const p = await elsewhere.newPage(); await join(p, b); await elsewhere.close();
  await join(page, a); await page.waitForLoadState('networkidle'); const other = await context.newPage(); await open(other, 'settings'); await other.waitForLoadState('networkidle');
  await page.route('**/api/**', (r) => r.abort()); await page.goto('/?screen=help'); const bodies = refs(page), queued = refs(other);
  await page.getByRole('button', { name: /not safe/i }).first().click(); await page.locator('[data-action="askNowYes"]').click(); await expect.poll(() => waiting(page)).toBe(1);
  await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click(); await expect(other.locator('.phone')).toContainText('Your request reached the on-call team', { timeout: 20_000 }); await other.locator('[data-action="logOutNow"]').click(); await other.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(queued.length).toBeGreaterThan(0); const [{ id }] = await owner('SELECT id FROM operational.accounts WHERE handle = $1', [a]);
  const once = async () => { expect(new Set([...bodies, ...queued].map((x) => x.clientRef)).size, 'one reference').toBe(1); expect(await raisedBy(queued[0].clientRef)).toEqual([{ raised_by: id }]); expect(await waiting(page)).toBe(0); };
  await once(); await other.goto('/signin'); await other.fill('input[name="handle"]', b); await other.fill('input[name="passphrase"]', PASS); await submitForm(other, other.locator('form button')); await other.waitForURL(/screen=home/);
  await page.unroute('**/api/**'); await page.evaluate(() => window.dispatchEvent(new Event('online'))); await page.waitForTimeout(2000); await once();
});
/** F307, the other way round: it is his own request on his own phone, so it keeps his name; the open page and the queue's copy make one request, not two */
for (const first of ['the open page', 'the queue']) test(`F307: the same page, his sign-in ends and he himself signs in again: his request goes once, under his own name (${first} sends it first)`, async ({ page, context }) => {
  const a = name(); await join(page, a); await page.waitForLoadState('networkidle');
  await page.route('**/api/**', (r) => r.abort()); await page.goto('/?screen=help'); const bodies = refs(page);
  await page.getByRole('button', { name: /not safe/i }).first().click(); await page.locator('[data-action="askNowYes"]').click(); await expect.poll(() => waiting(page)).toBe(1);
  await context.clearCookies(); const again = await context.newPage(), queued = refs(again);
  if (first === 'the open page') await again.route('**/api/crisis/tickets', (r) => r.abort());
  await again.goto('/signin'); await again.fill('input[name="handle"]', a); await again.fill('input[name="passphrase"]', PASS); await submitForm(again, again.locator('form button')); await again.waitForURL(/screen=home/);
  if (first === 'the queue') await expect.poll(() => waiting(page)).toBe(0);
  await page.unroute('**/api/**');
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.ok()), page.evaluate(() => window.dispatchEvent(new Event('online')))]);
  await expect.poll(() => waiting(page)).toBe(0); expect(new Set([...bodies, ...queued].map((b) => b.clientRef)).size, 'one reference').toBe(1);
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { const { id } = (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [a])).rows[0]; expect(await raisedBy(bodies[0].clientRef)).toEqual([{ raised_by: id }]); expect((await db.query('SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1', [id])).rowCount, 'once').toBe(1); } finally { await db.end(); }
});
