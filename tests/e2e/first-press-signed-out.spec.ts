import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';

/**
 * Operator, 23 Dec ("Yes, send it."): "When nobody is signed in and a man presses "I'm not safe", the request goes at once: top tier, without his name,
 * never refused, and one request however often the phone sends it again." And: "A failed session check is still "try again", never "signed out"."
 */
test.use({ serviceWorkers: 'block' });
const TICKET = '/api/crisis/tickets', STATUS = '[data-host="ticket-status"]', NOT_SAFE = '[data-action="crisisNotSafe"]', DONE = 'Sent to the on-call team, without your name.';
type Sent = Record<string, unknown>;
const sends = (page: Page) => { const all: Sent[] = []; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith(TICKET)) all.push(r.postDataJSON()); }); return all; };
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);
const signUp = async (page: Page) => expect(await post(page, '/api/auth/signup', { handle: 'fp_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBe(200);
const kept = (page: Page) => page.evaluate(() => new Promise<number>((ok, no) => { const o = indexedDB.open('mcsa-queue'); o.onerror = () => no(o.error); o.onsuccess = () => { const s = [...o.result.objectStoreNames].filter((x) => x !== 'keys'); if (!s.length) { o.result.close(); return ok(0); } const c = o.result.transaction(s[0]).objectStore(s[0]).count(); c.onsuccess = () => { o.result.close(); ok(c.result); }; c.onerror = () => no(c.error); }; }));
const open = async (page: Page) => { await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]); await expect(page.locator('html[data-ready]')).toBeAttached(); };
const again = async (page: Page) => { await page.locator('[data-action="back"]:visible').first().click(); await page.getByRole('button', { name: "I'm not safe right now" }).click(); };
test.beforeEach(async ({ page }) => { test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN'); });

for (const who of ['a visitor whom nobody knows', 'a man whose sign-in has ended'] as const) test(`${who}: his first press sends one request, without a name, and he is not asked`, async ({ page }) => {
  if (who !== 'a visitor whom nobody knows') { await page.goto('/help'); await signUp(page); await open(page); expect(await post(page, '/api/auth/signout', {})).toBe(200); }
  const all = sends(page); await open(page); await page.locator(NOT_SAFE).click();
  await expect(page.locator(NUMBERS).first()).toBeVisible(); await expect(page.locator(STATUS)).toContainText(DONE); await expect(page.locator('[data-host="ask-now"]')).toHaveCount(0);
  await page.waitForTimeout(700); expect(all).toHaveLength(1); expect(all[0]).toMatchObject({ notHim: true }); expect(all[0]).not.toHaveProperty('askedNow');
});
test('MCSA does not answer his first press: his second press sends that same request, so the team sees one', async ({ page }) => {
  const all = sends(page); let down = true; await page.route('**' + TICKET, (r) => (down ? r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } }) : r.fallback()));
  await open(page); await page.locator(NOT_SAFE).click(); await expect.poll(() => all.length).toBe(1); await page.waitForTimeout(300); down = false; await again(page);
  await expect(page.locator(STATUS)).toContainText(DONE, { timeout: 4000 }); expect(new Set(all.map((b) => b.clientRef)).size).toBe(1); expect(all.every((b) => b.notHim === true)).toBe(true);
});
test('MCSA has said that nobody is signed in, and a later check fails: his press still goes', async ({ page }) => {
  await page.clock.install(); const all = sends(page); let checks = 0, down = true; await page.route('**' + TICKET, (r) => (down ? r.fulfill({ status: 503, json: { ok: false, reason: 'store_unavailable' } }) : r.fallback()));
  // a request he made while signed in is still on the phone when his sign-in ends; its tries, as it grows older, ask MCSA first who is here
  await page.goto('/help'); await signUp(page); await open(page); await page.locator(NOT_SAFE).click(); await expect.poll(() => all.length).toBeGreaterThan(0); await expect.poll(() => kept(page)).toBe(1); expect(await post(page, '/api/auth/signout', {})).toBe(200);
  await open(page); await page.waitForTimeout(300); await page.route('**/api/me', (r) => { checks++; return r.fulfill({ status: 503, json: { ok: false } }); });
  await expect.poll(async () => { await page.clock.runFor(30_000); return checks; }, { timeout: 20_000 }).toBeGreaterThan(0); await page.waitForTimeout(300); down = false; const n = all.length;
  await page.locator(NOT_SAFE).click(); await expect(page.locator(STATUS)).toContainText(DONE, { timeout: 4000 }); expect(all.length).toBeGreaterThan(n); expect(all.slice(n).every((b) => b.notHim === true)).toBe(true);
});
for (const late of [false, true]) test(`MCSA has not said who is here: nothing goes, he reads that, and his press asks again at once; it answers that nobody is, ${late ? 'much later: he is asked first' : 'at once: his request goes, once, without a name'}`, async ({ page }) => {
  await page.clock.install(); const all = sends(page), held = Promise.withResolvers<void>(); let checks = 0, down = true; await page.route('**/api/me', async (r) => { checks++; if (down) return r.fulfill({ status: 503, json: { ok: false } }); if (late) await held.promise; return r.fallback().catch(() => {}); });
  await open(page); const was = checks; down = false; await page.locator(NOT_SAFE).click(); await expect.poll(() => checks, { message: 'by his press, with no clock run' }).toBe(was + 1);
  if (!late) { await expect(page.locator(STATUS)).toContainText(DONE); await expect(page.locator('[data-host="ask-now"]')).toHaveCount(0); await page.waitForTimeout(700); expect(all).toHaveLength(1); expect(all[0]).toMatchObject({ notHim: true }); return; }
  await expect(page.locator(STATUS)).toContainText('Not sent'); await page.clock.runFor(40_000); held.resolve(); await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect(page.locator('[data-host="ask-now"]')).toContainText('without your name'); expect(all, 'never by itself').toEqual([]); await again(page); await expect(page.locator(STATUS)).toContainText(DONE); expect(all).toHaveLength(1);
});
test('this page heard that nobody is signed in, then he signs in in another tab: his press here is his, and a man with Crisis features off is asked', async ({ page, context }) => {
  for (const on of [true, false]) {
    await context.clearCookies(); const p = await context.newPage(), all = sends(p); await open(p); await p.waitForTimeout(400); const tab = await context.newPage(); await tab.goto('/help');
    expect(await post(tab, '/api/auth/signup', { handle: 'fp_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, on, false, false] })).toBe(200); await open(tab); await tab.waitForTimeout(500); await tab.close();
    await p.locator(NOT_SAFE).click(); await expect(p.locator(NUMBERS).first()).toBeVisible();
    if (on) { await expect(p.locator(STATUS)).toContainText('Sent to the on-call team'); expect(all).toHaveLength(1); expect(all[0]).not.toHaveProperty('notHim'); } else { await expect(p.locator('[data-host="ask-now"]')).toBeVisible(); await p.waitForTimeout(700); expect(all).toEqual([]); }
    await p.close();
  }
});
test('he logs out, and the next check fails: "I\'m not safe" still goes at once, without his name', async ({ page }) => {
  await page.goto('/help'); await signUp(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]); const all = sends(page);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.waitForURL((u) => u.pathname === '/' && !u.search); await open(page); await page.waitForTimeout(300);
  await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } })); await page.locator(NOT_SAFE).click(); await expect(page.locator(STATUS)).toContainText(DONE); expect(all).toHaveLength(1); expect(all[0]).toMatchObject({ notHim: true });
});
