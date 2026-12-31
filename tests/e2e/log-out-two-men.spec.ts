import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import pg from 'pg';
import { submitForm } from './targets';
import { leftOf } from './left';

/**
 * L795, third review: a log-out that got no answer, and what is done after it. Two men keep things on one phone: whatever he presses next, only
 * his go. And once the clearing has happened, nobody is told that nothing was deleted.
 */
test.use({ serviceWorkers: 'block', actionTimeout: 8000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000); });
const PASS = 'correct horse battery', name = () => 'tm_' + Math.random().toString(36).slice(2, 10);
const tag = (handle: string) => createHash('sha256').update('mcsa-whose|' + handle.toLowerCase()).digest('hex').slice(0, 16);
const owed = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.out.v1'));
const main = (page: Page) => page.locator('main');
async function open(page: Page, screen: string, handle: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=' + screen)]);
  await expect.poll(() => page.evaluate(() => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{"men":[]}'); return String(w.men[w.now] ?? ''); }), { timeout: 20_000 }).toBe(tag(handle));
}
/** @returns his recovery codes */
async function join(page: Page, handle: string) {
  await page.goto('/help');
  const r = await page.evaluate(async ([h, p]) => { const x = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) }); return { status: x.status, codes: (await x.json()).recoveryCodes as string[] }; }, [handle, PASS]);
  expect(r.status).toBe(200); await open(page, 'home', handle); return r.codes;
}
async function signIn(page: Page, handle: string) {
  await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS);
  await submitForm(page, page.locator('form button')); await open(page, 'home', handle);
}
async function write(page: Page, words: string) {
  await page.goto('/journal'); await page.getByLabel('Write what you want').fill(words);
  await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
}
/** a record in his goals store too, made the way the store makes it: what counts is that the store of that place is still there */
const goalsOf = (page: Page) => page.evaluate(async () => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{}'); return w.now ? `mcsa-goals~${w.now}` : 'mcsa-goals'; });
async function keepGoal(page: Page) {
  const store = await goalsOf(page);
  await page.evaluate((n) => new Promise<void>((ok, no) => { const r = indexedDB.open(n, 1); r.onupgradeneeded = () => { r.result.createObjectStore('entries', { keyPath: 'id', autoIncrement: true }); r.result.createObjectStore('keys'); }; r.onsuccess = () => { r.result.close(); ok(); }; r.onerror = no; }), store);
  return store;
}
const stores = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => String(d.name)));
/** how many things wait to be sent from this phone */
const waiting = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
  const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; };
}));
/** B kept things here first; his session ended by itself. A is the man here now, with things of his own. */
async function two(page: Page, context: BrowserContext) {
  const a = name(), b = name();
  const bCodes = await join(page, b); await write(page, 'Words of the other man'); const bGoals = await keepGoal(page); await context.clearCookies();
  const aCodes = await join(page, a); await write(page, 'Words of the man who leaves'); const aGoals = await keepGoal(page); expect(aGoals).not.toBe(bGoals);
  return { a, b, aGoals, bGoals, aCodes, bCodes };
}
/** B signs in: his journal and goals are his. A's are nowhere: not for B, and not for A when he is back. */
async function onlyHisWent(page: Page, context: BrowserContext, m: { a: string; b: string; aGoals: string; bGoals: string }) {
  const here = await stores(page); expect(here).toContain(m.bGoals); expect(await leftOf(page, new RegExp(`^${m.aGoals}$`))).toEqual([]);
  await context.clearCookies(); await signIn(page, m.b); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the other man'); await expect(main(page)).not.toContainText('Words of the man who leaves');
  await context.clearCookies(); await signIn(page, m.a); await page.goto('/journal'); await expect(page.getByLabel('Write what you want')).toBeEnabled(); await expect(main(page)).not.toContainText('Words of');
}
const lost = (context: BrowserContext) => context.route('**/api/auth/signout', async (r) => { await r.fetch().catch(() => {}); await r.abort().catch(() => {}); }); // MCSA ended his sign-in; the reply never came
const none = (context: BrowserContext) => context.route('**/api/auth/signout', (r) => r.abort());
const logOut = async (page: Page) => { await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); };
const cleared = (page: Page) => expect(page.getByRole('heading', { name: 'This phone is cleared' })).toBeVisible();
/** how many requests MCSA holds under this reference */
const tickets = async (ref: string) => { const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { return (await db.query('SELECT count(*)::int AS n FROM clinical.crisis_tickets WHERE client_ref = $1', [ref])).rows[0].n; } finally { await db.end(); } };
const goHome = (page: Page) => page.locator('.phone [data-action="back"], .phone [data-action="goHome"]').first().click();
const consent = async (page: Page) => expect(await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) })).status)).toBe(200);

for (const how of ['MCSA is not reached', 'the reply is lost']) test(`Try again, ${how}: only his things go, however often he presses it`, async ({ page, context }) => {
  const m = await two(page, context); await open(page, 'settings', m.a); await (how.startsWith('MCSA') ? none : lost)(context);
  await logOut(page); await cleared(page); expect(await owed(page)).toBe('o');
  const again = page.getByRole('button', { name: 'Try again' });
  for (let i = 0; i < 2; i++) { const tried = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/api/auth/signout')); await again.click(); await tried; await expect(again).toBeVisible(); await cleared(page); expect(await stores(page)).toContain(m.bGoals); expect(await owed(page)).toBe('o'); }
  await context.unroute('**/api/auth/signout'); await again.click(); await page.waitForURL((u) => u.pathname === '/' && !u.search);
  await expect.poll(() => owed(page)).toBeNull(); expect(await page.evaluate(async () => (await (await fetch('/api/me')).json()).signedIn)).toBe(false);
  await onlyHisWent(page, context, m);
});

test('Try again after another man has signed in here: his sign-in stays, and so does everything he keeps', async ({ page, context }) => {
  const m = await two(page, context); await open(page, 'settings', m.a); await none(context); await logOut(page); await cleared(page);
  await context.unroute('**/api/auth/signout'); const other = await context.newPage(); await context.clearCookies(); await signIn(other, m.b);
  await page.getByRole('button', { name: 'Try again' }).click(); await page.waitForURL((u) => u.pathname === '/');
  expect(await other.evaluate(async () => (await (await fetch('/api/me')).json()).handle)).toBe(m.b);
  await onlyHisWent(other, context, m);
});

for (const then of ['Try again', 'the other man opens the app again']) test(`F332: another man signs in while the first man's log-out is still going: it runs to its end, the goodbye page stays, and the other man stays signed in (${then})`, async ({ page, context }) => {
  const m = await two(page, context); await open(page, 'settings', m.a);
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/api/auth/signout', async (r) => { await held; await r.abort().catch(() => {}); });
  await logOut(page); const other = await context.newPage(); await context.clearCookies(); await signIn(other, m.b); await page.bringToFront(); await page.waitForTimeout(500); go();
  await cleared(page); await expect(page.locator('[data-host-screen="next-man"]')).toHaveCount(0); await page.unroute('**/api/auth/signout');
  if (then === 'Try again') { await page.getByRole('button', { name: 'Try again' }).click(); await page.waitForURL((u) => u.pathname === '/' && !u.search); } else { await other.bringToFront(); await other.goto('/?screen=home'); await other.waitForTimeout(1500); }
  expect(await other.evaluate(async () => (await (await fetch('/api/me')).json()).handle)).toBe(m.b); await onlyHisWent(other, context, m);
});

test('the app was opened with no signal, so it does not know his name: a log-out still takes only his', async ({ page, context }) => {
  const m = await two(page, context); await open(page, 'home', m.a); await page.waitForLoadState('networkidle');
  await context.route('**/api/**', (r) => r.abort()); await page.goto('/?screen=settings'); await expect(page.locator('[data-action="logOut"]')).toBeVisible();
  await logOut(page); await cleared(page); await context.unroute('**/api/**');
  await onlyHisWent(page, context, m);
});

for (const asks of [false, true]) test(`another tab finishes the clearing while he is on HELP${asks ? ', and he asks for a person there after it' : ''}: he is never told that nothing was deleted, and his sign-in is still to be ended`, async ({ page, context }) => {
  const a = name(); await join(page, a); await write(page, 'Words of the man who leaves'); await consent(page); await open(page, 'settings', a); await page.waitForLoadState('networkidle');
  await none(context); await context.route('**/api/crisis/tickets', (r) => r.abort());
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/api/auth/signout', async (r) => { await held; await r.abort().catch(() => {}); });
  await logOut(page); await page.locator('.help-badge').click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); go();
  const other = await context.newPage(); await other.goto('/'); await expect.poll(() => owed(other), { timeout: 15_000 }).toBe('o'); expect(await leftOf(other, /^mcsa-journal/)).toEqual([]);
  await page.waitForTimeout(500);
  if (asks) { await page.getByRole('button', { name: /not safe/i }).first().click(); await expect(page.locator('.phone')).toContainText(/not sent|sending/i); }
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await goHome(page);
  await expect(page.locator('body')).toContainText('This phone is cleared'); await expect(page.locator('body')).not.toContainText('nothing was deleted');
  if (asks) await expect(page.locator('body')).toContainText('Your request for a person has not gone yet');
  expect(await owed(page)).toBe('o');
});

test('F305: the same, and every try is spent before he goes back from HELP: he is still told it has not gone, the page stays, and it goes when signal is back', async ({ page, context }) => {
  const a = name(); await join(page, a); await write(page, 'Words of the man who leaves'); await consent(page); await open(page, 'settings', a); await page.waitForLoadState('networkidle');
  await context.route('**/api/crisis/tickets', (r) => r.abort()); await none(context);
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/api/auth/signout', async (r) => { await held; await r.abort().catch(() => {}); });
  await logOut(page); await page.locator('.help-badge').click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); go();
  const other = await context.newPage(); await other.goto('/'); await expect.poll(() => owed(other), { timeout: 15_000 }).toBe('o'); await expect.poll(() => leftOf(other, /^mcsa-journal/)).toEqual([]); await page.waitForTimeout(500);
  await page.clock.install();
  // counted where they are made: Firefox does not report a try that the page itself gave up on, as it does when its clock runs ahead of the refusal
  await page.evaluate(() => { const w = window as unknown as { tries: number }, real = window.fetch; w.tries = 0; window.fetch = (...a) => { if (String(a[0]).endsWith('/api/crisis/tickets')) w.tries++; return real(...a); }; });
  const tries = () => page.evaluate(() => (window as unknown as { tries: number }).tries);
  await page.getByRole('button', { name: /not safe/i }).first().click(); await expect(page.locator('.phone')).toContainText('Not sent: no connection');
  // the page's clock is in the test's hands, the refusal of each try is not: the next one is set only once the last has really failed
  for (let i = 0; i < 80 && (await tries()) < 6; i++) { await page.clock.runFor(15_000); await page.waitForTimeout(100); }
  for (let i = 0; i < 40; i++) await page.clock.runFor(15_000);
  expect(await tries(), 'every try in config/crisis-retry.v0.json').toBe(6);
  await goHome(page); const notice = page.getByText('This phone is cleared. Your request for a person has not gone yet. Please use a number now.');
  await expect(notice).toBeVisible(); await page.waitForTimeout(1500); await expect(notice, 'the page does not leave under it').toBeVisible();
  await context.unroute('**/api/crisis/tickets');
  const [answer] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.ok()), page.evaluate(() => window.dispatchEvent(new Event('online')))]);
  expect((await answer.json()).ok).toBe(true);
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); await expect(page.locator('.phone')).toContainText(/Sent to the on-call team/); await expect(notice).toHaveCount(0);
});

/** he confirmed the log-out, MCSA ended his sign-in but the reply was lost, he pressed "I'm not safe" on HELP, and he closed the app there */
async function closedOnHelp(page: Page, context: BrowserContext, a: string) {
  await consent(page); await open(page, 'settings', a); await page.waitForLoadState('networkidle');
  await context.route('**/api/crisis/tickets', (r) => r.abort());
  let go = () => {}; const onHelp = new Promise<void>((ok) => { go = ok; }); await context.route('**/api/auth/signout', async (r) => { await onHelp; await r.fetch().catch(() => {}); await r.abort().catch(() => {}); }); // the reply is lost, once he is on HELP
  const over = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/api/auth/signout')); await logOut(page); await page.locator('.help-badge').click();
  await page.getByRole('button', { name: /not safe/i }).first().click(); await expect.poll(() => waiting(page)).toBe(1); go(); await over; await page.waitForTimeout(500);
  expect(await owed(page)).toBe('s');
  const next = await context.newPage(); await page.close(); await context.unroute('**/api/auth/signout'); await context.unroute('**/api/crisis/tickets');
  // one request may be sent again when a page goes away under it: it is the same one, by its reference, and MCSA keeps it once
  const sent: string[] = []; context.on('request', (r) => { if (!r.url().endsWith('/api/crisis/tickets') || r.method() !== 'POST') return; const ref = String(r.postDataJSON()?.clientRef); if (!sent.includes(ref)) sent.push(ref); });
  return { next, sent };
}
for (const first of ['/', '/journal']) test(`the reply to his log-out was lost and he asked for a person before he closed the app; next it is opened at ${first}: his things are gone, the other man's stay, his request waits for him`, async ({ page, context }) => {
  const m = await two(page, context), { next, sent } = await closedOnHelp(page, context, m.a);
  await next.goto(first, { waitUntil: 'commit' }); await expect.poll(() => leftOf(next, new RegExp(`^${m.aGoals}$`)).catch(() => ['the page was leaving']), { timeout: 20_000 }).toEqual([]);
  await next.waitForURL((u) => u.pathname === '/'); await expect.poll(() => owed(next)).toBeNull();
  await expect(next.getByText("Something saved on this phone hasn't been sent. Sign in to send it.")).toBeVisible();
  await expect(next.locator('body')).not.toContainText(new RegExp(`${m.a}|${m.b}|request for a person|nothing was deleted`));
  expect(await waiting(next)).toBe(1); expect(sent).toEqual([]); expect(await stores(next)).toContain(m.bGoals);
  await signIn(next, m.a); await expect.poll(() => waiting(next), { timeout: 15_000 }).toBe(0); await next.waitForTimeout(1000); expect(sent).toHaveLength(1); expect(await tickets(sent[0])).toBe(1);
  await next.goto('/journal'); await expect(next.getByLabel('Write what you want')).toBeEnabled(); await expect(main(next)).not.toContainText('Words of');
  await context.clearCookies(); await signIn(next, m.b); await next.goto('/journal'); await expect(main(next)).toContainText('Words of the other man');
});

for (const opened of [true, false]) test(`the same, and the other man is next${opened ? ', after somebody has opened the app' : ', straight at the sign-in page'}: the request is deleted, never sent by him, and he finds only his own`, async ({ page, context }) => {
  const m = await two(page, context), { next, sent } = await closedOnHelp(page, context, m.a);
  if (opened) { await next.goto('/'); await expect.poll(() => owed(next)).toBeNull(); }
  await signIn(next, m.b); await expect.poll(() => waiting(next), { timeout: 15_000 }).toBe(0); expect(sent).toEqual([]);
  await expect(next.locator('body')).not.toContainText(/request for a person|stopped the log-out/i); await expect.poll(() => owed(next)).toBeNull();
  await onlyHisWent(next, context, m); expect(sent).toEqual([]);
});

test('the same, and he signs in again himself without opening the app first: his request goes once', async ({ page, context }) => {
  const a = name(); await join(page, a); await write(page, 'Words of the man who leaves');
  const { next, sent } = await closedOnHelp(page, context, a);
  await signIn(next, a); await expect.poll(() => waiting(next), { timeout: 15_000 }).toBe(0); await next.waitForTimeout(1000); expect(sent).toHaveLength(1); expect(await tickets(sent[0])).toBe(1); expect(await owed(next)).toBeNull();
});

for (const how of ['full before he asks', 'full only once he has asked']) test(`the phone's storage is ${how}, so little can be written down: his log-out still takes only his`, async ({ page, context }) => {
  const m = await two(page, context); await open(page, 'settings', m.a); await page.waitForLoadState('networkidle');
  const fill = () => page.evaluate(() => { for (let n = 1 << 22; n >= 1; n = Math.floor(n / 2)) for (let i = 0; i < 12; i++) try { localStorage.setItem(`fill.${n}.${i}`, 'x'.repeat(n)); } catch { break; } try { localStorage.setItem('one.more.key', 'x'); return 'room'; } catch { return 'full'; } });
  await page.locator('[data-action="logOut"]').click();
  if (how.endsWith('asked')) { let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/api/auth/signout', async (r) => { await held; await r.continue(); }); const asked = page.waitForRequest('**/api/auth/signout'); await page.locator('[data-action="logOutNow"]').click(); await asked; expect(await fill()).toBe('full'); go(); }
  else { expect(await fill()).toBe('full'); await page.locator('[data-action="logOutNow"]').click(); }
  await page.waitForURL((u) => u.pathname === '/' && !u.search); await expect.poll(() => owed(page)).toBeNull(); expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('fill.')))).toEqual([]);
  await onlyHisWent(page, context, m);
});

test('F321: a full phone never wrote down that he is here, and he logs out with no signal: the other man keeps his journal and goals', async ({ page, context }) => {
  const b = name(), a = name(); await join(page, b); await write(page, 'Words of the other man'); const bGoals = await keepGoal(page); await context.clearCookies(); await page.goto('/works-offline.html');
  const handle = await page.evaluate(async ([h, p]) => { // full first, then he joins: only the server's cookies know him
    for (let n = 1 << 22; n >= 1; n = Math.floor(n / 2)) for (let i = 0; i < 12; i++) try { localStorage.setItem(`fill.${n}.${i}`, 'x'.repeat(n)); } catch { break; }
    return (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status;
  }, [a, PASS]); expect(handle).toBe(200); expect((await context.cookies()).find((c) => c.name === 'mcsa_named')?.value).toBe(tag(a));
  await context.route('**/api/**', (r) => r.abort()); await page.goto('/?screen=settings'); await page.locator('[data-action="logOut"]').click({ timeout: 15_000 });
  expect(await page.evaluate(() => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{}'); return w.men[w.now]; }), 'the phone still names the other man').toBe(tag(b));
  await page.locator('[data-action="logOutNow"]').click(); await expect(page.locator('body')).toContainText('This phone is cleared'); await page.waitForTimeout(500);
  expect(await stores(page)).toEqual(expect.arrayContaining(['mcsa-journal', bGoals]));
  expect((await context.cookies()).filter((c) => c.name === 'mcsa_named' && c.value)).toEqual([]);
  await context.unroute('**/api/**'); await context.clearCookies(); await signIn(page, b); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the other man');
});

for (const then of ['leaves HELP', 'closes the app']) test(`another tab has cleared the phone but one delete is still waiting when he asks for a person, and he ${then}: his sign-in is still ended, and nobody says nothing was deleted`, async ({ page, context }) => {
  const a = name(); await join(page, a); await write(page, 'Words of the man who leaves'); await consent(page);
  const holder = await context.newPage(); await holder.goto('/works-offline.html'); await holder.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-journal'); r.onsuccess = () => { (window as unknown as { held: IDBDatabase }).held = r.result; ok(); }; }));
  await open(page, 'settings', a); await page.waitForLoadState('networkidle'); await context.route('**/api/crisis/tickets', (r) => r.abort());
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await context.route('**/api/auth/signout', async (r) => { await held; await r.abort().catch(() => {}); });
  await logOut(page); await page.locator('.help-badge').click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  const other = await context.newPage(); await other.goto('/'); await expect.poll(() => other.evaluate(() => localStorage.getItem('mcsa.begun.v1'))).toBe('1'); expect(await owed(other), 'one delete is still waiting').toContain('w');
  await page.getByRole('button', { name: /not safe/i }).first().click(); await expect(page.locator('.phone')).toContainText(/not sent|sending/i); await page.waitForTimeout(500);
  expect(await owed(page), 'his sign-in is still to be ended').toContain('o');
  if (then === 'leaves HELP') { go(); await goHome(page); await expect(page.locator('body')).toContainText('This phone is cleared'); await expect(page.locator('body')).not.toContainText('nothing was deleted'); expect(await owed(page)).toContain('o'); return; }
  await page.close(); go(); await context.unroute('**/api/auth/signout'); await context.unroute('**/api/crisis/tickets'); await other.close(); await holder.close();
  const next = await context.newPage(); await next.goto('/'); await expect.poll(() => owed(next), { timeout: 20_000 }).toBeNull();
  expect(await next.evaluate(async () => (await (await fetch('/api/me')).json()).signedIn)).toBe(false); await expect(next.locator('body')).not.toContainText(/nothing was deleted|stopped the log-out/i); expect(await stores(next)).not.toContain('mcsa-journal');
});

for (const who of ['the other man', 'he himself']) test(`his log-out was stopped, and ${who} gets back in with a recovery code: ${who === 'he himself' ? 'it stays stopped and his request goes once' : 'the first man\'s things still go, and his request is never sent'}`, async ({ page, context }) => {
  const m = await two(page, context), { next, sent } = await closedOnHelp(page, context, m.a), back = who === 'he himself' ? m.a : m.b, code = (who === 'he himself' ? m.aCodes : m.bCodes)[0]!;
  await next.goto('/recover'); await next.waitForTimeout(500); await next.getByLabel('Handle').fill(back); await next.locator('input[name="code"]').fill(code); await next.locator('input[name="passphrase"]').fill(PASS); await next.locator('form[action="?/recover"] button').click(); await expect(next.locator('[data-remaining]')).toBeVisible();
  await expect.poll(() => owed(next)).not.toBe('s'); await open(next, 'home', back); await expect.poll(() => waiting(next), { timeout: 15_000 }).toBe(0); await expect.poll(() => owed(next)).toBeNull();
  if (who === 'he himself') { await next.waitForTimeout(1000); expect(sent).toHaveLength(1); await next.goto('/journal'); await expect(main(next)).toContainText('Words of the man who leaves'); return; }
  expect(sent).toEqual([]); await expect(next.locator('body')).not.toContainText(/stopped the log-out/i); await onlyHisWent(next, context, m); expect(sent).toEqual([]);
});

test('the phone is too full to write down whose log-out it is, and he asks for a person: the log-out still stops, and his request goes at the next open', async ({ page, context }) => {
  const a = name(); await join(page, a); await consent(page); await open(page, 'settings', a); await page.waitForLoadState('networkidle');
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await context.route('**/api/auth/signout', async (r) => { await held; await r.abort().catch(() => {}); }); await context.route('**/api/crisis/tickets', (r) => r.abort());
  await page.locator('[data-action="logOut"]').click(); await expect(page.locator('[data-action="logOutNow"]')).toBeVisible();
  // 15 characters are left: "ow" and its name fit, his short hash does not
  await page.evaluate(() => { const at = (n: number, i: number) => `fill.${n}.${i}`; for (let n = 1 << 22; n >= 1; n = Math.floor(n / 2)) for (let i = 0; i < 12; i++) try { localStorage.setItem(at(n, i), 'x'.repeat(n)); } catch { break; } const big = Object.keys(localStorage).find((k) => k.startsWith('fill.1024.'))!; localStorage.setItem(big, 'x'.repeat(1024 - 15)); });
  await page.locator('[data-action="logOutNow"]').click(); await expect.poll(() => owed(page)).toBe('ow'); expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mcsa.whose.v1')!).out), 'who is leaving did not fit').toBeUndefined();
  await page.locator('.help-badge').click(); await page.getByRole('button', { name: /not safe/i }).first().click(); await expect.poll(() => waiting(page)).toBe(1); await expect.poll(() => owed(page)).toBe('s');
  const over = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/api/auth/signout')); go(); await over; await page.waitForTimeout(500); expect(await owed(page)).toBe('s');
  const next = await context.newPage(), sent: string[] = []; await page.close(); await context.unroute('**/api/auth/signout'); await context.unroute('**/api/crisis/tickets'); next.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets') && r.method() === 'POST') sent.push(r.postData() ?? ''); });
  await next.goto('/?screen=home'); await expect.poll(() => waiting(next), { timeout: 15_000 }).toBe(0); expect(sent).toHaveLength(1); expect(await next.evaluate(async () => (await (await fetch('/api/me')).json()).signedIn)).toBe(true);
});

/** F280: a recovery code signs a man in, so it names him on the phone as signing in does, before he opens any page */
for (const [first, how] of [['/journal', 'the page'], ['/goals', 'the page'], ['/journal', 'the API']]) test(`a man's sign-in has run out and another gets back in with a recovery code (${how}), then goes straight to ${first}: he sees nothing of the first man's, who finds his own again`, async ({ page, context }) => {
  const a = name(), b = name(), goal = 'A plan of the first man'; await page.goto('/help'); const bCodes = await join(page, b); await context.clearCookies(); await page.evaluate(() => localStorage.clear()); // b has an account; this phone has never had anything of his
  await join(page, a); await write(page, 'Words of the first man'); await page.goto('/better-man/plans/new'); await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeEnabled(); await page.getByLabel('Body & fitness').check(); await page.locator('#pn-title').fill(goal); await page.locator('#pn-when').fill('after supper'); await page.locator('#pn-will').fill('walk');
  await page.getByRole('button', { name: 'Start', exact: true }).click(); await page.waitForURL(/plans\/\d+/); await context.clearCookies();
  if (how === 'the API') { await page.goto('/works-offline.html'); expect(await page.evaluate(async ([handle, code, newPassphrase]) => (await fetch('/api/auth/recover', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, code, newPassphrase }) })).status, [b, bCodes[0]!, PASS])).toBe(200); }
  else { await page.goto('/recover'); await page.waitForTimeout(500); await page.getByLabel('Handle').fill(b); await page.locator('input[name="code"]').fill(bCodes[0]!); await page.locator('input[name="passphrase"]').fill(PASS); await page.locator('form[action="?/recover"] button').click(); await expect(page.locator('[data-remaining]')).toBeVisible(); }
  for (const url of [first, first === '/goals' ? '/journal' : '/goals']) { await page.goto(url); if (url === '/journal') await expect(main(page)).toContainText('Nothing written yet'); else { await expect(main(page)).toBeVisible(); await page.waitForTimeout(700); } await expect(page.locator('body')).not.toContainText('Words of the first man'); await expect(page.locator('body')).not.toContainText(goal); }
  await context.clearCookies(); await signIn(page, a); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the first man'); await page.goto('/goals'); await expect(main(page)).toContainText(goal);
});

test('F283: a man signs in and the signal drops before the next page: straight to /journal by its address he does not see the last man\'s', async ({ page, context }) => {
  const a = name(), b = name(); await join(page, b); await context.clearCookies(); await page.goto('/help'); await page.evaluate(() => localStorage.clear()); await join(page, a); await write(page, 'Words of the last man'); await context.clearCookies(); // his sign-in ran out
  await page.goto('/works-offline.html');
  await page.evaluate(async ([handle, passphrase]) => { await fetch('/signin', { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ handle, passphrase }) }); }, [b, PASS]); // the answer came; the page it leads to (/signin/next) never did
  expect((await context.cookies()).map((c) => c.name), 'he is signed in').toContain('mcsa_session');
  await page.goto('/journal'); await expect(main(page)).toContainText('Nothing written yet'); await expect(page.locator('body')).not.toContainText('Words of the last man');
  await context.clearCookies(); await signIn(page, a); await page.goto('/journal'); await expect(main(page)).toContainText('Words of the last man');
});

/** the last man's sign-in ran out and his journal and a Plan are still here; the phone names people slowly */
const slowNaming = (page: Page) => page.addInitScript(() => { const s = SubtleCrypto.prototype, real = s.digest; s.digest = async function (this: SubtleCrypto, ...x: Parameters<typeof real>) { await new Promise((ok) => setTimeout(ok, 6000)); return real.apply(this, x); }; });
for (const from of ['a reload', 'a second tab']) test(`F283: a man joins through the real screens on the last man's phone, and before the phone has named him ${from} opens the journal and the goals: nothing of the last man's, and what he writes is his own`, async ({ page, context }) => {
  const a = name(), b = name(), plan = 'A plan of the last man'; await join(page, a); await write(page, 'Words of the last man');
  await page.goto('/better-man/plans/new'); await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeEnabled(); await page.getByLabel('Body & fitness').check(); await page.locator('#pn-title').fill(plan); await page.locator('#pn-when').fill('after supper'); await page.locator('#pn-will').fill('walk for ten minutes'); await page.getByRole('button', { name: 'Start', exact: true }).click(); await page.waitForURL(/plans\/\d+/);
  await page.goto('/works-offline.html'); await context.clearCookies();
  const seen: string[] = []; context.on('console', (m) => { if (m.text().startsWith('SEEN')) seen.push(m.text()); }); // also for a moment: a page that shows it and then loads again
  await context.addInitScript(([w, g]) => { const look = () => { const t = document.body?.innerText ?? ''; for (const x of [w, g]) if (t.includes(x!)) console.log('SEEN ' + x); }; new MutationObserver(look).observe(document, { subtree: true, childList: true, characterData: true }); }, ['Words of the last man', plan]);
  await slowNaming(page); await page.goto('/?screen=popia'); const ticks = page.locator('[data-action="pc.toggle"]'); await expect(ticks).toHaveCount(3); for (let i = 0; i < 3; i++) await ticks.nth(i).click(); await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  await page.fill('input[name="handle"]', b); await page.fill('input[name="passphrase"]', PASS);
  const joined = page.waitForResponse((r) => r.url().endsWith('/api/auth/signup')); await page.locator('[data-host-screen="join"] button.primary').click(); expect((await joined).status()).toBe(200);
  const at = from === 'a reload' ? page : await context.newPage(); if (at !== page) await slowNaming(at);
  await at.goto('/journal'); await expect(main(at)).toContainText('Nothing written yet', { timeout: 30_000 }); await expect(at.locator('body')).not.toContainText('Words of the last man');
  await at.getByLabel('Write what you want').fill('Words of the new man'); await at.getByRole('button', { name: 'Save to this phone' }).click(); await expect(at.getByRole('status')).toHaveText('Saved on this phone.', { timeout: 20_000 });
  await at.goto('/goals'); await expect(main(at)).toBeVisible(); await at.waitForTimeout(1500); await expect(at.locator('body')).not.toContainText(plan);
  expect(seen, 'nothing of the last man, not even for a moment').toEqual([]);
  await page.close(); const back = await context.newPage(); await back.goto('/works-offline.html'); await context.clearCookies(); await signIn(back, a);
  await back.goto('/journal'); await expect(main(back)).toContainText('Words of the last man'); await expect(main(back)).not.toContainText('Words of the new man'); await back.goto('/goals'); await expect(main(back)).toContainText(plan);
});
