import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import pg from 'pg';
import { submitForm } from './targets';
import { NUMBERS } from './lines';

/**
 * F310: he has just joined, or just signed in, and the app is closed before the phone has written down "someone was signed in here" (L309).
 * Then there is no signal, and he presses "I'm not safe": the app did not know him, asked nothing and kept nothing. The server's sign-in answer
 * leaves a short hash of his handle on the phone in the same step, so the phone does know. The hash decides, never the last man's note.
 * `neverWritten` holds that writing back on purpose, so nothing here depends on timing; the first test is the plain case, for repeating.
 */
test.use({ serviceWorkers: 'block', actionTimeout: 20_000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(120_000); });
const PASS = 'correct horse battery', name = () => 'jj_' + Math.random().toString(36).slice(2, 10);

const neverWritten = (c: BrowserContext | Page) => c.addInitScript(() => {
  const real = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v: unknown, k?: IDBValidKey) { if (k === 'hint') { this.transaction.abort(); throw new Error('the app was closed'); } return k === undefined ? real.call(this, v) : real.call(this, v, k); };
});
/** the real form, up to the codes */
async function join(page: Page, handle: string): Promise<string[]> {
  await page.goto('/?screen=popia'); const ticks = page.locator('[data-action="pc.toggle"]'); await expect(ticks).toHaveCount(3); for (let i = 0; i < 3; i++) await ticks.nth(i).click();
  await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await page.locator('[data-host-screen="join"] button.primary').click();
  const codes = page.locator('[data-host-screen="codes"] .codes li'); await expect(codes).toHaveCount(5); return codes.allInnerTexts();
}
/** the sign-in form, and not a step further: the page that follows never gets to run */
async function signInOnly(page: Page, handle: string) {
  await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await submitForm(page, page.locator('form button'));
  await expect.poll(async () => (await page.context().cookies()).some((c) => c.name === 'mcsa_session')).toBe(true); await page.waitForURL(/screen=home/, { waitUntil: 'commit' });
}
/** the app is closed, the signal goes, and it is opened again at HELP */
async function againNoSignal(page: Page, context: BrowserContext): Promise<Page> {
  await context.route('**/api/**', (r) => r.abort()); const next = await context.newPage(); await page.close({ runBeforeUnload: false });
  await next.goto('/?screen=help'); await expect(next.locator(NUMBERS).first()).toBeVisible(); return next;
}
const press = (page: Page) => page.locator('[data-action="helpNotSafeTap"]').first().click();
const yes = (page: Page) => page.locator('[data-action="askNowYes"]');
const kept = (page: Page) => page.evaluate(async () => !(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); ok(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); ok(c.result); }; }; }));
async function askedAndKept(page: Page) { await press(page); await yes(page).click(); await expect.poll(() => kept(page)).toBe(1); await expect(page.locator(NUMBERS).first()).toBeVisible(); }
/** nobody is asked, and nothing is kept: the numbers are there */
async function notAsked(page: Page) {
  await page.waitForTimeout(2000); // longer than the app waits for the phone's own note (1.5 s)
  await expect(page.locator('[data-action="helpNotSafeTap"]')).toHaveCount(0); await expect(yes(page)).toHaveCount(0); expect(await kept(page)).toBe(0); await expect(page.locator(NUMBERS).first()).toBeVisible();
}
/** how many requests MCSA has under this man's name */
async function under(handle: string): Promise<number> {
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try { return (await db.query('SELECT 1 FROM clinical.crisis_tickets t JOIN operational.accounts a ON a.id = t.raised_by WHERE a.handle = $1', [handle])).rowCount ?? 0; } finally { await db.end(); }
}
const signal = (context: BrowserContext) => context.unroute('**/api/**');

test('he joins through the form, the signal goes, the app is opened again at HELP, and he presses "I\'m not safe": he is asked, and it is kept', async ({ page, context }) => {
  await join(page, name()); await askedAndKept(await againNoSignal(page, context));
});
for (const way of ['joined', 'signed in', 'came back with a recovery code']) test(`he ${way} a moment ago and the phone wrote nothing down: he is asked, it is kept, and it goes once, as his, when signal is back`, async ({ page, context }) => {
  const him = name(); if (way === 'joined') await neverWritten(context);
  const codes = await join(page, him);
  if (way !== 'joined') {
    const first = await context.newPage(); await page.close(); page = first; await page.goto('/works-offline.html'); await context.clearCookies();
    await page.evaluate(async () => { localStorage.clear(); await Promise.all((await indexedDB.databases()).map((d) => new Promise((ok) => { const r = indexedDB.deleteDatabase(d.name!); r.onsuccess = r.onerror = r.onblocked = ok; }))); });
  }
  if (way !== 'joined') await neverWritten(context);
  if (way === 'signed in') await signInOnly(page, him);
  if (way.includes('code')) { await page.goto('/recover'); await page.fill('input[name="handle"]', him); await page.fill('input[name="code"]', codes[0].trim()); for (const p of await page.locator('input[type="password"]').all()) await p.fill(PASS + ' two'); await submitForm(page, page.locator('form button').last()); await expect.poll(async () => (await context.cookies()).some((c) => c.name === 'mcsa_session')).toBe(true); }
  const next = await againNoSignal(page, context); await askedAndKept(next); expect(await under(him)).toBe(0);
  await signal(context); await next.goto('/?screen=home'); await expect.poll(() => under(him), { timeout: 20_000 }).toBe(1); await expect.poll(() => kept(next)).toBe(0);
});
test('the last man\'s note is still on the phone, his sign-in has ended, and another man has just signed in: the request is the second man\'s, never the first\'s', async ({ page, context }) => {
  const a = name(), b = name(), p = await (await context.browser()!.newContext()).newPage(); await join(p, b); await p.context().close();
  await join(page, a); await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await context.clearCookies(); await page.goto('/works-offline.html');
  await neverWritten(context); await signInOnly(page, b);
  const next = await againNoSignal(page, context); await askedAndKept(next); await signal(context);
  await next.goto('/?screen=home'); await expect.poll(() => under(b), { timeout: 20_000 }).toBe(1); expect(await under(a)).toBe(0);
});
test('kept for a man who has just joined, and then somebody else signs in: it is not sent as his', async ({ page, context }) => {
  const a = name(), b = name(), p = await (await context.browser()!.newContext()).newPage(); await join(p, b); await p.context().close();
  await neverWritten(context); await join(page, a); const next = await againNoSignal(page, context); await askedAndKept(next); await signal(context); await context.clearCookies();
  const third = await context.newPage(); await next.close(); await signInOnly(third, b); await third.goto('/?screen=home'); await expect.poll(() => kept(third), { timeout: 20_000 }).toBe(0); expect(await under(b)).toBe(0);
});
for (const how of ['the log-out went through', 'the log-out could not reach MCSA and is still owed']) test(`he has logged out, and ${how}: nobody is asked, and nothing is kept`, async ({ page, context }) => {
  await neverWritten(context); await join(page, name()); await page.goto('/?screen=settings'); await page.waitForLoadState('networkidle');
  if (how.includes('owed')) await context.route('**/api/auth/signout', (r) => r.abort());
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.waitForTimeout(1500);
  await notAsked(await againNoSignal(page, context));
});
test('MCSA has said that nobody is signed in here: with no signal after that, nobody is asked', async ({ page, context }) => {
  await neverWritten(context); await join(page, name()); await context.clearCookies({ name: 'mcsa_session' });
  const p = await context.newPage(); await page.close({ runBeforeUnload: false }); await Promise.all([p.waitForResponse((r) => r.url().endsWith('/api/me')), p.goto('/?screen=help')]); await p.waitForTimeout(500);
  await notAsked(await againNoSignal(p, context));
});

const marks = async (c: BrowserContext) => { const all = await c.cookies(), of = (n: string) => all.find((x) => x.name === n); return { here: of('mcsa_here')?.value, named: of('mcsa_named')?.value, hours: ((of('mcsa_here')?.expires ?? 0) * 1000 - Date.now()) / 3_600_000, session: ((of('mcsa_session')?.expires ?? 0) * 1000 - Date.now()) / 3_600_000 }; };
const journal = async (page: Page, words: string) => { await page.goto('/journal'); await page.getByLabel('Write what you want').fill(words); await page.getByRole('button', { name: 'Save to this phone' }).click(); await expect(page.getByRole('status')).toHaveText('Saved on this phone.'); };
/** he shares a post with no signal: it waits on this phone, and shows on his Home */
async function post(page: Page, words: string) {
  const home = page.locator('[data-screen-label="A4 Home feed"]'), box = page.locator('[data-screen-label="A5 Composer + routing"]');
  await home.locator('[data-action="goComposer"]').click(); await box.getByRole('textbox').fill(words); await box.locator('[data-action="r.pick"]').first().click(); await box.locator('[data-action="v.pick"]', { hasText: 'Trusted' }).click();
  await box.locator('[data-action="share"]').click(); await expect(page.locator('[data-host-screen="queued"]')).toContainText('Saved on this phone, not sent yet'); await page.getByRole('button', { name: 'Sharp', exact: true }).click(); await expect(home).toContainText(words);
}
test('the first man left a journal entry and a post that waits, and the second has only just signed in: with no signal every place takes the phone for the second man\'s, and he neither sees the first man\'s things nor adds to them', async ({ page, context }) => {
  const a = name(), b = name(), p = await (await context.browser()!.newContext()).newPage(); await join(p, b); await p.context().close();
  await join(page, a); await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await journal(page, 'journal of the first man');
  await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await context.route('**/api/**', (r) => r.abort()); await post(page, 'post of the first man'); await context.unroute('**/api/**');
  await page.goto('/works-offline.html'); await context.clearCookies(); // his sign-in ended by itself
  await neverWritten(context); await signInOnly(page, b); const m = await marks(context);
  expect(m.here).toMatch(/^[0-9a-f]{16}$/); expect(m.named, 'one answer in both').toBe(m.here); expect(m.hours, 'never longer than the sign-in').toBeLessThanOrEqual(m.session + 0.01);
  const next = await againNoSignal(page, context); await askedAndKept(next);
  for (const at of ['/?screen=home', '/messages', '/journal']) { await next.goto(at); await next.waitForTimeout(2500); await expect(next.locator('body')).not.toContainText('of the first man'); }
  await journal(next, 'journal of the second man'); const now = await marks(context); if (now.named) expect(now.named).toBe(m.here); expect(now.here).toBe(m.here);
  await context.clearCookies(); await signal(context); await signInOnly(next, a); await next.goto('/journal'); await expect(next.locator('main')).toContainText('journal of the first man'); await expect(next.locator('main')).not.toContainText('of the second man');
  expect(await under(a), 'the second man\'s request is never sent as the first man\'s').toBe(0);
});
for (const mark of ['the new mark', 'only the note this phone had before (as it was without the new mark)']) test(`staff ended his sign-in while the app was closed, and the next man opens it with no signal, with ${mark}: he is asked, and what he keeps is never sent as his own`, async ({ page, context }) => {
  const a = name(), b = name(), p = await (await context.browser()!.newContext()).newPage(); await join(p, b); await p.context().close();
  if (mark === 'the new mark') await neverWritten(context);
  await join(page, a); await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); expect(Boolean((await marks(context)).here)).toBe(mark === 'the new mark');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { await db.query('DELETE FROM operational.sessions WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)', [a]); } finally { await db.end(); }
  const next = await againNoSignal(page, context); await askedAndKept(next); await signal(context);
  // the first page with signal says nobody is signed in: the mark is gone, nothing has gone to MCSA under any name, and with no signal nobody is asked any more
  await Promise.all([next.waitForResponse((r) => r.url().endsWith('/api/me')), next.goto('/?screen=help')]); await expect.poll(async () => (await marks(context)).here).toBeUndefined(); expect(await under(a)).toBe(0);
  const after = await againNoSignal(next, context); await after.waitForTimeout(2000); await expect(after.locator('[data-action="helpNotSafeTap"]')).toHaveCount(0); await signal(context);
  await signInOnly(after, b); await after.goto('/?screen=home'); await expect.poll(() => kept(after), { timeout: 20_000 }).toBe(0); expect([await under(a), await under(b)]).toEqual([0, 0]);
});
test('he has just joined and stays on this page: a request that waits here after the last try goes when signal comes back, without opening the app again', async ({ page }) => {
  await page.clock.install(); const him = name(); await join(page, him); await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check(); await page.locator('[data-host-screen="codes"] button.primary').click();
  // each try fails before the clock goes on past its 12 seconds: one that the page gave up on first is let go by the browser once there is signal (keepalive), and arrives
  let open = 0; const ask = (r: { url(): string }) => r.url().includes('/api/crisis/tickets'); page.on('request', (r) => { if (ask(r)) open++; }); page.on('requestfailed', (r) => { if (ask(r)) open--; });
  await page.route('**/api/**', (r) => r.abort()); await page.locator('.help-badge').click(); await press(page); if (await yes(page).isVisible()) await yes(page).click(); await expect.poll(() => kept(page)).toBe(1); for (let i = 0; i < 48; i++) { await page.clock.runFor(10_000); await page.waitForTimeout(25); await expect.poll(() => open).toBe(0); }
  await page.unroute('**/api/**'); await page.waitForTimeout(500); expect(await under(him), 'its own tries are over').toBe(0); await page.evaluate(() => dispatchEvent(new Event('online'))); await expect.poll(() => under(him), { timeout: 8_000 }).toBe(1); await expect.poll(() => kept(page)).toBe(0);
});
test('the last man was being asked about his request when it turned out that he is signed out, and another man joins on this same page: nothing of that is asked or said to him', async ({ page, context }) => {
  await join(page, name()); await context.route('**/api/me', (r) => r.abort('internetdisconnected')); const next = await context.newPage(); await page.close({ runBeforeUnload: false }); await next.clock.install(); await next.goto('/?screen=popia'); await next.waitForTimeout(2000);
  await next.getByRole('button', { name: 'just show me the help numbers' }).click(); await press(next); await expect(yes(next)).toBeVisible(); await next.clock.runFor(35_000); // longer ago than "a moment": then he is asked, and it does not go by itself
  await context.clearCookies({ name: 'mcsa_session' }); await context.unroute('**/api/me');
  await next.evaluate(() => { dispatchEvent(new Event('online')); }); await expect(next.locator('[data-host="ask-now"]')).toContainText('without your name', { timeout: 15_000 }); await next.locator('[data-action="back"]:visible').first().click();
  const ticks = next.locator('[data-action="pc.toggle"]'); await expect(ticks).toHaveCount(3); for (let i = 0; i < 3; i++) await ticks.nth(i).click(); await next.locator('[data-action="popiaContinue"]').click(); await next.locator('[data-action="goAvatar"]').click();
  await next.fill('input[name="handle"]', name()); await next.fill('input[name="passphrase"]', PASS); await next.locator('[data-host-screen="join"] button.primary').click(); await next.locator('[data-host-screen="codes"] input[type="checkbox"]').check(); await next.locator('[data-host-screen="codes"] button.primary').click();
  await next.locator('.help-badge').click(); await expect(next.locator('[data-action="helpNotSafeTap"]')).toBeVisible(); await expect(next.locator('[data-host="ask-now"]')).toHaveCount(0); await expect(next.locator('[data-host="older-request"]')).toBeEmpty();
});
/** the sign-up form on the page that is open, from the consent screen on, to HELP */
async function joinsHere(page: Page, handle: string) {
  await page.locator('[data-action="back"]:visible').first().click(); const ticks = page.locator('[data-action="pc.toggle"]'); await expect(ticks).toHaveCount(3); for (let i = 0; i < 3; i++) await ticks.nth(i).click(); await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await page.locator('[data-host-screen="join"] button.primary').click(); await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check(); await page.locator('[data-host-screen="codes"] button.primary').click(); await page.locator('.help-badge').click();
}
test('he pressed, read that nothing was sent because we could not check who is here, and a man joins on this same page: that line goes, he is asked, and only his Yes sends it', async ({ page, context }) => {
  const him = name(), status = page.locator('[data-host="ticket-status"]'), ask = page.locator('[data-host="ask-now"]'); await join(page, name()); await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(800); await page.goto('/works-offline.html'); await page.evaluate(() => localStorage.removeItem('mcsa.whose.v1')); await context.clearCookies();
  await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } })); const sent: string[] = []; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) sent.push(r.postData() ?? ''); });
  await page.goto('/?screen=popia'); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.getByRole('button', { name: 'just show me the help numbers' }).click(); await expect(page.locator('[data-host="help-not-safe"] button')).toBeVisible();
  // the phone loses its note of a sign-in while HELP is open: the button is still there, and his press can only wait
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const t = r.result.transaction('keys', 'readwrite'); t.objectStore('keys').delete('hint'); t.oncomplete = () => { r.result.close(); ok(); }; }; }));
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.evaluate(() => dispatchEvent(new Event('online')))]); await page.waitForTimeout(300); await press(page); await expect(status).toContainText("Not sent: we can't check who is signed in"); await expect(ask).toHaveCount(0);
  await joinsHere(page, him); await expect(ask).toContainText('They will see that it came from you'); await expect(ask).not.toContainText('You pressed'); await expect(status).toHaveText(''); expect(sent).toEqual([]); await page.unroute('**/api/me');
  await yes(page).click(); await expect(status).toContainText('Sent to the on-call team'); expect(sent).toHaveLength(1); expect(await under(him)).toBe(1);
});
for (const when of ['before any check has answered', 'after the check said that nobody is signed in, much later']) test(`this phone remembers a sign-in but not whose, he presses, and a man joins on this same page ${when}: he is asked about it, and only his Yes sends it`, async ({ page, context }) => {
  const him = name(); await join(page, name()); await page.goto('/?screen=home'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(800); await page.goto('/works-offline.html'); await page.evaluate(() => localStorage.removeItem('mcsa.whose.v1')); await context.clearCookies();
  await page.route('**/api/me', (r) => r.abort('internetdisconnected')); await page.clock.install(); const sent: string[] = []; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) sent.push(r.postData() ?? ''); });
  await page.goto('/?screen=popia'); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.clock.runFor(2000); await page.getByRole('button', { name: 'just show me the help numbers' }).click(); await press(page); await expect(yes(page)).toBeVisible(); await page.clock.runFor(35_000); await page.unroute('**/api/me');
  if (when.startsWith('after')) { await page.evaluate(() => dispatchEvent(new Event('online'))); await expect(page.locator('[data-host="ask-now"]')).toContainText('without your name'); }
  await joinsHere(page, him); await expect(page.locator('[data-host="ask-now"]')).toContainText('They will see that it came from you'); await expect(page.locator('[data-host="ask-now"]')).not.toContainText('You pressed'); expect(sent).toEqual([]);
  await yes(page).click(); await expect(page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team'); expect(sent).toHaveLength(1); expect(await under(him)).toBe(1);
});
