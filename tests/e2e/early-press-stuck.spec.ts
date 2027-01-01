import pg from 'pg';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { submitForm } from './targets';
import { NUMBERS } from './lines';
import { homeIsDone } from './left';

/**
 * L826: "I'm not safe right now" pressed before the app's code is running (F63), while the last man's queue is still being deleted (L795).
 * The numbers open as always; the note goes beside that queue, and only the man who pressed is asked. The delete is held open on purpose
 * by another page, so nothing depends on timing.
 */
test.use({ serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(90_000); });
const PASS = 'correct horse battery', name = () => 'ep_' + Math.random().toString(36).slice(2, 10);
const settle = (page: Page, url: string) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto(url)]);
const make = async (page: Page, handle: string) => { await page.goto('/help'); expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, [handle, PASS])).toBe(200); };
/** the app has written down whose phone it is. The pages he signs in on say so at once, in a cookie; `make` goes round them, and an early press keeps nothing for nobody. */
const named = (page: Page) => expect.poll(() => page.evaluate(() => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{"men":[]}'); return !!w.men[w.now]; }), { timeout: 20_000 }).toBe(true);
async function signIn(page: Page, handle: string) {
  await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS);
  await submitForm(page, page.locator('form button')); await page.waitForURL(/screen=home/);
  await named(page);
}
const databases = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
const beside = async (page: Page) => (await databases(page)).includes('mcsa-queue~1');
/** a man logs out while another page keeps his queue open, so its delete is stuck. Gives the way to let go. */
async function stuck(page: Page, context: BrowserContext, handle: string) {
  await make(page, handle); await settle(page, '/?screen=home');
  await expect.poll(async () => (await databases(page)).includes('mcsa-queue')).toBe(true);
  const tab = await context.newPage(); await tab.goto('/works-offline.html');
  await tab.evaluate(() => new Promise<void>((ok, no) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { (globalThis as { held?: IDBDatabase }).held = r.result; ok(); }; r.onerror = () => no(r.error); }));
  await settle(page, '/?screen=settings');
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await page.evaluate(() => localStorage.getItem('mcsa.left.mcsa-queue')), 'the old queue is still to go').not.toBeNull();
  return () => tab.close();
}
/** the page as it is before the app's code runs (as in early-not-safe.spec.ts) */
const EARLY = /\/\?screen=crisis$/;
async function pressEarly(page: Page) {
  await page.route(EARLY, async (r) => {
    const res = await r.fetch(), html = await res.text(), without = html.replace(/<script\b[^>]*>(?:(?!<\/script>)[\s\S])*?import\((?:(?!<\/script>)[\s\S])*<\/script>/, '');
    expect(without.length, 'the start-up script was found').toBeLessThan(html.length);
    await r.fulfill({ response: res, body: without });
  });
  await page.goto('/?screen=crisis'); await page.getByRole('button', { name: "I'm not safe right now" }).click();
  await page.waitForURL((u) => u.pathname === '/help'); await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.unroute(EARLY);
}
const ask = (page: Page) => page.locator('[data-host="ask-now"]');
const watchTickets = (page: Page) => { const sent: string[] = []; page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets') && r.method() === 'POST') sent.push(r.postData() ?? ''); }); return sent; };

for (const still of [true, false]) test(`he is asked once, and only his Yes sends it (the old queue is ${still ? 'still stuck' : 'gone by then'})`, async ({ page, context }) => {
  const a = name(), sent = watchTickets(page), letGo = await stuck(page, context, a);
  await signIn(page, a); await pressEarly(page);
  expect(await beside(page)).toBe(true);
  if (!still) { await letGo(); await expect.poll(async () => { await page.goto('/signin'); await page.waitForTimeout(300); return page.evaluate(() => localStorage.getItem('mcsa.left.mcsa-queue')); }).toBeNull(); }
  await settle(page, '/');
  await expect(ask(page)).toContainText('That press has not been sent'); await expect(page.locator(NUMBERS).first()).toBeVisible();
  expect(sent, 'nothing goes before he answers').toEqual([]);
  await expect.poll(() => beside(page), 'nothing of it stays').toBe(false);
  await page.locator('[data-action="askNowYes"]').click();
  await expect(page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team', { timeout: 20_000 });
  expect(sent).toHaveLength(1);
  await settle(page, '/'); await page.waitForTimeout(1500); await expect(ask(page)).toHaveCount(0);
  await letGo();
});

test('nothing on the phone says what it is or whose', async ({ page, context }) => {
  const a = name(); await stuck(page, context, a); await signIn(page, a); await pressEarly(page);
  const kept = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open('mcsa-queue~1'); r.onsuccess = () => ok(r.result); });
    const all = <T,>(q: IDBRequest<T>) => new Promise<T>((ok) => { q.onsuccess = () => ok(q.result); });
    const k = await all<CryptoKey>(db.transaction('keys').objectStore('keys').get('k')), n = await all<Record<string, Uint8Array>>(db.transaction('keys').objectStore('keys').get('n')); db.close();
    return { out: k.extractable, fields: Object.keys(n).sort().join(), text: Object.values(n).map((v) => new TextDecoder('latin1').decode(v)).join(' ') };
  });
  expect(kept.out).toBe(false); expect(kept.fields).toBe('ct,iv'); expect(kept.text).not.toMatch(new RegExp(`${a}|safe|crisis|who|"at"|\\d{13}`, 'i'));
});

test('another man is next: he is not asked, sees nothing of it, and it is deleted unsent', async ({ page, context }) => {
  const a = name(), b = name(), sent = watchTickets(page); await make(page, b); await context.clearCookies();
  await stuck(page, context, a); await signIn(page, a); await pressEarly(page); expect(await beside(page)).toBe(true);
  await context.clearCookies(); await signIn(page, b);
  await expect.poll(() => beside(page)).toBe(false);
  await expect(ask(page)).toHaveCount(0); await expect(page.locator('body')).not.toContainText('That press has not been sent'); expect(sent).toEqual([]);
});

test('his session has ended: whoever holds the phone is asked, without a word of who pressed or what', async ({ page, context }) => {
  const a = name(); await stuck(page, context, a); await signIn(page, a); await pressEarly(page); await context.clearCookies();
  await settle(page, '/'); await page.waitForTimeout(1500);
  await expect(ask(page)).toContainText('Nobody is signed in on this phone now.'); await expect(page.locator('body')).not.toContainText(/not safe|You pressed|That press has not been sent/i);
});

test('after its few minutes it is deleted unasked', async ({ page, context }) => {
  const a = name(); await stuck(page, context, a); await signIn(page, a); await pressEarly(page); expect(await beside(page)).toBe(true);
  await page.addInitScript(() => { const real = Date.now; Date.now = () => real() + 11 * 60_000; });
  await settle(page, '/'); await expect.poll(() => beside(page)).toBe(false); await expect(ask(page)).toHaveCount(0);
});

test('a log-out takes it with everything else of his', async ({ page, context }) => {
  const a = name(); await stuck(page, context, a); await signIn(page, a); await settle(page, '/?screen=settings');
  await page.waitForTimeout(4000); // this page looks for an early press once, as it starts, and is slow while the old queue is stuck: one found then is asked about, which other tests cover
  const other = await context.newPage(); await pressEarly(other); expect(await beside(page)).toBe(true);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  // F338 (operator: "Ask him"): the last man's queue is still being deleted, so the phone can't say if a request of his waits
  await expect(page.getByRole('heading', { name: 'Did you ask for help in the last few minutes?' })).toBeVisible({ timeout: 20_000 }); await page.getByRole('button', { name: 'No, log out' }).click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  await expect.poll(() => beside(page)).toBe(false);
});

test('nobody has signed in since the log-out: the numbers, and nothing is made', async ({ page, context }) => {
  await stuck(page, context, name()); await pressEarly(page); expect(await beside(page)).toBe(false);
});

const logOutIn = async (tab: Page) => { await tab.locator('[data-action="logOut"]').click(); await tab.locator('[data-action="logOutNow"]').click(); };
/** he pressed early, has come back, and the question stands on HELP; his settings are open in another tab */
async function asked(page: Page, context: BrowserContext) {
  const a = name(); await make(page, a); await settle(page, '/?screen=home'); await named(page);
  const other = await context.newPage(); await settle(other, '/?screen=settings');
  await pressEarly(page); await settle(page, '/'); await expect(ask(page)).toBeVisible();
  return other;
}
for (const next of ['nobody', 'another man']) test(`the question is up when he is logged out in another tab, and ${next} has signed in since: his Yes goes once, under nobody's name, and he is told so`, async ({ page, context }) => {
  const b = name(); await make(page, b); await context.clearCookies();
  const other = await asked(page, context), theirs = watchTickets(other);
  await logOutIn(other); await other.waitForURL((u) => u.pathname === '/' && !u.search);
  if (next !== 'nobody') await signIn(other, b);
  await page.waitForTimeout(1000); await expect(page.locator(NUMBERS).first(), 'the numbers stay').toBeVisible();
  const refs = watchTickets(page), answers: { ok?: boolean; ticketId?: string }[] = []; page.on('response', async (r) => { if (r.url().endsWith('/api/crisis/tickets')) answers.push(await r.json().catch(() => ({}))); });
  await page.locator('[data-action="askNowYes"]').click();
  await expect(page.locator('[data-host="ticket-status"]')).toContainText(next === 'nobody' ? 'without your name' : 'without your name, because someone else is signed in on this phone', { timeout: 20_000 });
  await page.waitForTimeout(2500); expect(answers.filter((x) => x.ok), 'once').toHaveLength(1); expect(answers[0].ticketId, 'no id is given back, by design').toBeUndefined();
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { expect((await db.query('SELECT raised_by FROM clinical.crisis_tickets WHERE client_ref::text = $1', [JSON.parse(refs[0]).clientRef])).rows, 'one request, under nobody\'s name, never the man who is here now').toEqual([{ raised_by: null }]); } finally { await db.end(); }
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await settle(other, '/'); await other.waitForTimeout(1500); await expect(ask(other)).toHaveCount(0); expect(theirs).toEqual([]);
});

test('he presses while his own log-out in another tab is still going: the numbers, and nobody after him is asked or sends it', async ({ page, context }) => {
  const a = name(), b = name(); await make(page, b); await context.clearCookies(); await make(page, a); await settle(page, '/?screen=settings');
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await page.route('**/api/auth/signout', async (r) => { await held; await r.continue().catch(() => {}); });
  await logOutIn(page); await expect(page.locator('[data-action="logOutNow"]')).toHaveText('One moment…');
  const other = await context.newPage(), sent = watchTickets(other); await pressEarly(other); // the numbers are checked there
  go(); await page.waitForURL((u) => u.pathname === '/' && !u.search);
  await signIn(other, b); await settle(other, '/'); await other.waitForTimeout(1500);
  await expect(ask(other)).toHaveCount(0); await expect(other.locator('body')).not.toContainText('That press has not been sent'); expect(sent).toEqual([]);
  expect(await beside(other)).toBe(false);
});

test.describe('Firefox keeps a store open to a page that has gone (L795)', () => {
  test.use({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0' }); // the note is made for Firefox only; this checks the note, not Firefox itself
  const left = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('mcsa.leftopen.v1') ?? '[]') as string[]);
  for (const beside of [false, true]) test(`an early press that leaves ${beside ? 'the note beside the queue' : 'the queue'} still opening writes it down, and the app reads it`, async ({ page }) => {
    const a = name(); await make(page, a); await settle(page, '/?screen=home'); await named(page); await homeIsDone(page);
    const store = beside ? 'mcsa-queue~1' : 'mcsa-queue';
    await page.evaluate((owed) => { sessionStorage.clear(); if (owed) localStorage.setItem('mcsa.left.mcsa-queue', 'x'); }, beside);
    await pressEarly(page); expect(await left(page), 'answered: crossed off').toEqual([]);
    if (beside) await page.evaluate(() => localStorage.setItem('mcsa.left.mcsa-queue', 'x'));
    await page.addInitScript((n) => { const real = indexedDB.open.bind(indexedDB); if (location.search === '?screen=crisis') IDBFactory.prototype.open = ((d: string, v?: number) => (d === n ? new EventTarget() : real(d, v))) as typeof indexedDB.open; }, store);
    await pressEarly(page); expect(await left(page), 'never answered: it stays').toEqual([store]);
  });
});

test('he pressed before the app was running, and his sign-in has ended: whoever is here is asked, not told what was pressed, and only a Yes sends it, without a name', async ({ page, context }) => {
  await make(page, name()); await settle(page, '/?screen=home'); await named(page); const sent = watchTickets(page); await pressEarly(page); await context.clearCookies();
  await settle(page, '/'); await expect(ask(page)).toContainText('without your name'); await expect(page.locator(NUMBERS).first()).toBeVisible(); expect(sent).toEqual([]);
  await page.locator('[data-action="askNowYes"]').click(); await expect(page.locator('[data-host="ticket-status"]')).toContainText('without your name', { timeout: 20_000 }); expect(sent).toHaveLength(1); expect(JSON.parse(sent[0])).toMatchObject({ notHim: true });
  await settle(page, '/'); await page.waitForTimeout(1200); await expect(ask(page)).toHaveCount(0);
});

for (const order of ['the question is up before MCSA says who is here', 'MCSA says it while the phone is still looking for the note']) test(`he pressed early with no answer from MCSA, his sign-in ended, and another man has signed in: that man reads nothing of it and is not asked (${order})`, async ({ page, context }) => {
  const a = name(), b = name(); await make(page, b); await context.clearCookies(); await make(page, a); await settle(page, '/?screen=home'); await named(page); await pressEarly(page); const sent = watchTickets(page);
  let down = true; await page.route('**/api/me', (r) => (down ? r.fulfill({ status: 503, json: { ok: false } }) : r.fallback())); const late = order.startsWith('MCSA');
  if (late) await page.addInitScript(() => { const real = IDBObjectStore.prototype.get; IDBObjectStore.prototype.get = function (this: IDBObjectStore, k: IDBValidKey) { const q = real.call(this, k); if (k === 'n') { let h: ((e: Event) => void) | null = null; Object.defineProperty(q, 'onsuccess', { configurable: true, set: (f) => { h = f; }, get: () => h }); const t0 = this; const alive = () => { if (!(window as unknown as { go?: boolean }).go) real.call(t0, 'k').onsuccess = alive; else h?.call(q, new Event('success')); }; q.addEventListener('success', alive); (window as unknown as { asked?: boolean }).asked = true; } return q; } as never; });
  await page.goto('/'); if (late) await page.waitForFunction(() => (window as unknown as { asked?: boolean }).asked); else await expect(ask(page)).toContainText('That press has not been sent');
  const tab = await context.newPage(); await context.clearCookies({ name: 'mcsa_session' }); await signIn(tab, b); down = false; await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.evaluate(() => dispatchEvent(new Event('online')))]);
  await page.evaluate(() => { (window as unknown as { go: boolean }).go = true; }); await page.waitForTimeout(2000); await expect(ask(page)).toHaveCount(0); await expect(page.locator('body')).not.toContainText(/You pressed|That press has not been sent/); expect(sent).toEqual([]);
});
