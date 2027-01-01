import { test, expect, type Page } from '@playwright/test';
import { connect, createServer, type Socket } from 'node:net';
import pg from 'pg';
import { BASE } from './base';
import { NUMBERS } from './lines';
import { submitForm } from './targets';
import { saysNoSignal } from './offline';
/* `hold`: WebKit forgets a stand-in put on `indexedDB` unless something keeps hold of it, and the test would check nothing (L1418) */

/**
 * F43 (operator, 23 Dec, "Yes, send it"): his session has ended and he presses "I'm not safe". A person is told at once,
 * without his name; he reads that under the numbers. And a request left on the phone from before: never announced for what
 * it is while nobody is signed in (someone else may be holding the phone), said plainly once he has signed in.
 * The no-signal start is in offline-session-hint.spec.ts.
 */
test.use({ serviceWorkers: 'block' });
const TICKET = '/api/crisis/tickets';
const BUTTON = '[data-host="help-not-safe"] button';
const STATUS = '[data-host="ticket-status"]';
const NOTICE = '[data-host-screen="queued"]';
const DONE = 'Sent to the on-call team, without your name. They cannot reply to you in the app';
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);
const kept = (page: Page) => page.evaluate(async () => {
  if (!((await indexedDB.databases?.()) ?? []).some((d) => d.name === 'mcsa-queue')) return 0;
  return new Promise<number>((resolve) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const g = r.result.transaction('items').objectStore('items').count(); g.onsuccess = () => { r.result.close(); resolve(g.result); }; }; });
});

async function atHelp(page: Page) {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const handle = 'sh_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBe(200);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  await expect(page.locator(BUTTON)).toBeVisible();
  return handle;
}
/** The phone has kept that someone was signed in here (a tag, no name): written just after the check answers. */
const hintKept = (page: Page) => expect.poll(() => page.evaluate(() => new Promise<boolean>((resolve) => {
  const r = indexedDB.open('mcsa-queue');
  r.onupgradeneeded = () => r.transaction?.abort();
  r.onerror = () => resolve(false);
  r.onsuccess = () => { try { const g = r.result.transaction('keys').objectStore('keys').get('hint'); g.onsuccess = () => { r.result.close(); resolve(Boolean(g.result)); }; } catch { r.result.close(); resolve(false); } };
})), { timeout: 10_000 }).toBe(true);
const endSession = (page: Page) => post(page, '/api/auth/signout', {});
async function signIn(page: Page, handle: string) {
  await page.goto('/signin');
  await page.fill('input[name="handle"]', handle);
  await page.fill('input[name="passphrase"]', 'correct horse battery');
  await submitForm(page, page.locator('form:has(input[name="handle"]) button').first());
  await expect.poll(async () => (await (await page.request.get('/api/me')).json()).handle).toBe(handle);
}

test('his session ended with the page open: sent at once without his name, the numbers first, nothing kept, no thread', async ({ page }) => {
  const handle = await atHelp(page);
  await endSession(page);
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText(DONE);
  await expect(page.locator(STATUS)).not.toContainText('someone else');
  await expect(page.locator('a[href="/care"]')).toHaveCount(0);
  expect((await page.locator(NUMBERS).first().boundingBox())!.y).toBeLessThan((await page.locator(STATUS).boundingBox())!.y);
  await expect.poll(() => kept(page)).toBe(0);
  // signing in again sends nothing more, and says nothing more
  const again: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith(TICKET)) again.push(r.url()); });
  await signIn(page, handle);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.waitForTimeout(1000);
  expect(again).toEqual([]);
  await expect(page.locator(NOTICE)).toHaveCount(0);
});

test('the reply is lost: it is sent again under the same one-time reference, and he reads one true line', async ({ page }) => {
  await atHelp(page);
  await endSession(page);
  const refs: string[] = [];
  await page.route('**' + TICKET, async (r) => {
    const body = r.request().postDataJSON() as { clientRef: string; queuedBy?: string };
    if (body.queuedBy) { await r.continue(); return; } // the kept copy, not taken while nobody is signed in
    refs.push(body.clientRef);
    if (refs.length > 1) { await r.continue(); return; }
    await r.fetch(); // it reached us
    await r.abort(); // and the answer never came back
  });
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText("We can't tell yet if it was sent");
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.locator(STATUS)).toContainText(DONE, { timeout: 15_000 });
  expect(refs.length).toBe(2);
  expect(new Set(refs).size).toBe(1);
});

for (const first of ['the start-up answer', 'the request'] as const) {
  test(`no signal at start, then signal, ${first} landing first: one request and one true line`, async ({ page }) => {
    await atHelp(page);
    await hintKept(page); // F67: leaving before the phone has kept it is the other way the button never comes
    // he opens the app with no answer from us; his phone still knows someone was signed in here
    let up = false;
    await page.route('**/api/me', async (r) => { if (!up) { await r.abort(); return; } if (first === 'the request') await new Promise((x) => setTimeout(x, 1500)); await r.continue(); });
    const refs: string[] = [];
    await page.route('**' + TICKET, async (r) => {
      if (!up) { await r.abort(); return; }
      refs.push((r.request().postDataJSON() as { clientRef: string }).clientRef);
      if (first === 'the start-up answer') await new Promise((x) => setTimeout(x, 1500));
      await r.continue();
    });
    await page.goto('/?screen=help');
    await saysNoSignal(page); await page.locator(BUTTON).click();
    await page.locator('[data-action="askNowYes"]').click();
    await expect(page.locator(STATUS)).toContainText('not sent yet');
    await endSession(page);
    up = true;
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    if (first === 'the start-up answer') { await page.waitForTimeout(800); await expect(page.locator(STATUS)).not.toContainText(/not sent:|sent to the on-call/i); }
    await expect(page.locator(STATUS)).toContainText(DONE, { timeout: 15_000 });
    await page.waitForTimeout(2000); // the other answer lands too, and changes nothing
    await expect(page.locator(STATUS)).toContainText(DONE);
    expect(refs.length).toBe(1);
    expect(await kept(page)).toBe(0);
  });
}

test('left on the phone from before: nothing says what it is until he has signed in; then he is told plainly, with its age', async ({ page }) => {
  const handle = await atHelp(page);
  await page.route('**' + TICKET, (r) => r.abort());
  await saysNoSignal(page); await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText("It goes to the on-call team when there's signal, while the app is open");
  await endSession(page);
  await page.unroute('**' + TICKET);
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith(TICKET)) sent.push((r.postDataJSON() as { clientRef: string }).clientRef); });

  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); // closed, opened again
  await expect(page.locator(NOTICE)).toContainText("Something saved on this phone hasn't been sent. Sign in to send it.");
  await expect(page.locator(NOTICE).getByRole('button', { name: 'Sign in' })).toBeVisible();
  await expect(page.locator(NOTICE).getByRole('button', { name: 'See the help numbers' })).toBeVisible();
  const said = /on-call|not safe|request for help|asked for help|your request/i;
  expect(await page.locator(NOTICE).innerHTML()).not.toMatch(said);
  expect(await page.locator(STATUS).allInnerTexts()).toEqual([]);
  expect(await page.title()).not.toMatch(said);
  expect(await page.evaluate(() => document.documentElement.outerHTML.replace(/<script[\s\S]*?<\/script>/g, ''))).not.toMatch(/request for help|has reached the on-call|not sent yet/i);
  expect(await page.evaluate(async () => (await (await navigator.serviceWorker?.getRegistration?.())?.getNotifications?.())?.length ?? 0)).toBe(0);
  expect(sent, 'never sent without a name hours later').toEqual([]);

  // it goes from the page he lands on; that page is cut off after the request reached us and before the answer came back
  let cut = () => {};
  const reached = new Promise<void>((x) => { cut = x; });
  await page.route('**' + TICKET, async (r) => { await r.fetch(); cut(); }, { times: 1 });
  await signIn(page, handle);
  await reached;
  await page.goto('/?screen=home');
  await expect(page.locator(NOTICE)).toContainText(/Your request for help from \d+ minutes? ago has reached the on-call team\./, { timeout: 15_000 });
  await expect(page.locator(NOTICE).getByRole('heading')).toHaveText('Sent');
  expect(sent.length, 'sent again, because the first answer was lost').toBe(2);
  expect(new Set(sent).size, 'under the same one-time reference: one request (signed-out-help.test.ts)').toBe(1);
  await expect.poll(() => kept(page)).toBe(0);
});

test('F318: he taps a number while his request is on its way: MCSA has it at once, he reads the truth, and it is one request', async ({ browser }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  // a slow line outside the browser: what the phone sends takes 1.5 seconds, and is lost if the phone hangs up meanwhile. (Holding the request
  // back with page.route loses it in WebKit at such a tap, whatever the app does: measured.)
  let slow = false; const open = new Set<Socket>();
  const line = createServer((phone) => {
    const mcsa = connect(Number(new URL(BASE).port), 'localhost'); let up = true;
    for (const s of [phone, mcsa]) { open.add(s); s.on('error', () => {}); }
    phone.on('close', () => { up = false; mcsa.destroy(); }); mcsa.on('close', () => phone.destroy());
    phone.on('data', (d) => { if (slow) setTimeout(() => { if (up) mcsa.write(d); }, 1500); else mcsa.write(d); }); mcsa.on('data', (d) => phone.write(d));
  });
  await new Promise<void>((ok) => { line.listen(0, 'localhost', () => ok()); });
  const context = await browser.newContext({ baseURL: `https://localhost:${(line.address() as { port: number }).port}`, ignoreHTTPSErrors: true, serviceWorkers: 'block' });
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect();
  try {
    const page = await context.newPage(), handle = await atHelp(page);
    const has = async () => (await db.query('SELECT count(*)::int AS n FROM clinical.crisis_tickets t JOIN operational.accounts a ON a.id = t.raised_by WHERE a.handle = $1', [handle])).rows[0].n;
    await page.waitForLoadState('networkidle'); slow = true;
    await page.locator(BUTTON).click(); await page.waitForTimeout(400);
    expect(await has(), 'still on its way').toBe(0);
    await page.locator('main a[href^="tel:"]').first().evaluate((a: HTMLAnchorElement) => a.click()); // never held back for this
    await expect.poll(has, { timeout: 3000, message: 'MCSA has it before the next try, 4 seconds or more after the first' }).toBe(1);
    slow = false;
    await expect(page.locator(STATUS)).toContainText('Sent to the on-call team', { timeout: 12_000 });
    await expect.poll(() => kept(page)).toBe(0);
    expect(await has(), 'one request, however often it was tried').toBe(1);
  } finally { await context.close(); await db.end(); for (const s of open) s.destroy(); line.close(); }
});

test('F317: signal comes back while an earlier try is still failing: his kept request is tried again at once, and goes once', async ({ page }) => {
  await atHelp(page);
  await page.route('**' + TICKET, (r) => r.abort());
  await saysNoSignal(page); await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText("It goes to the on-call team when there's signal, while the app is open");
  await page.unroute('**' + TICKET);
  let tries = 0, fail = () => {}; const held = new Promise<void>((ok) => { fail = ok; });
  await page.route('**' + TICKET, async (r) => { if (r.request().method() !== 'POST') return r.fallback(); tries += 1; if (tries > 1) return r.continue(); await held; await r.abort(); });
  await page.goto('/?screen=home');
  await expect.poll(() => tries).toBe(1); // the try the app makes as it opens, still without an answer
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.waitForTimeout(300); fail();
  await expect.poll(() => kept(page)).toBe(0);
  expect(tries, 'one more try, not two').toBe(2);
});

test('F300: left on the phone from before, and his session ends with the page open: it stays on the phone, he is told the truth, and it goes once he signs in', async ({ page }) => {
  const handle = await atHelp(page);
  await page.route('**' + TICKET, (r) => r.abort());
  await saysNoSignal(page); await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText("It goes to the on-call team when there's signal, while the app is open");
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); // opened again, still signed in, still no answer
  await expect.poll(() => kept(page)).toBe(1);
  await endSession(page);
  await page.unroute('**' + TICKET);
  const answers: number[] = [];
  page.on('response', (r) => { if (r.request().method() === 'POST' && r.url().endsWith(TICKET)) answers.push(r.status()); });
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => answers.length).toBeGreaterThan(0);
  await expect(page.locator(NOTICE)).toContainText("You're signed out. Something is saved on this phone and goes only if you sign in here before anyone else does. Don't wait for it: call now.");
  await expect(page.locator(NOTICE)).toContainText('This is a demo: nothing here reaches a professional.');
  expect(await page.locator(NOTICE).innerText(), 'somebody else may be holding the phone').not.toMatch(/on-call|not safe|request|a person/i);
  await expect(page.locator(NOTICE).getByRole('button', { name: 'See the help numbers' })).toBeVisible();
  await expect(page.locator(NOTICE).getByRole('button', { name: 'Sign in' })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  for (const size of ['1', '2']) { // the app's own text size: 100% and 200% (access-prefs.js)
    await page.evaluate((s) => { document.documentElement.style.setProperty('--access-text', s); }, size);
    expect(await page.locator(`${NOTICE} .head p`).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), 'the line grows with it').toBe(16 * Number(size));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `320 px, text x${size}: no sideways scroll`).toBe(true);
    for (const name of ['See the help numbers', 'Sign in']) { const b = page.locator(NOTICE).getByRole('button', { name }); await b.scrollIntoViewIfNeeded(); await expect(b, `${name}, text ${size}`).toBeInViewport({ ratio: 0.99 }); }
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/kept-${size}.png` });
  }
  await page.evaluate(() => { document.documentElement.style.removeProperty('--access-text'); });
  await page.waitForTimeout(4000);
  expect(answers, 'asked once, not over and over').toEqual([401]);
  expect(await kept(page), 'still on the phone').toBe(1);
  await page.locator(NOTICE).getByRole('button', { name: 'See the help numbers' }).click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await signIn(page, handle);
  await page.goto('/?screen=home');
  await expect.poll(() => kept(page), { timeout: 15_000 }).toBe(0);
  expect(answers.at(-1)).toBe(200);
});

test('left on the phone from before, and a different man signs in: he sees nothing about it, and it is never sent', async ({ page }) => {
  await atHelp(page);
  await page.route('**' + TICKET, (r) => r.abort());
  await saysNoSignal(page); await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('not sent yet');
  await endSession(page);
  await page.unroute('**' + TICKET);
  await page.goto('/help');
  const second = 'sh2_' + Math.random().toString(36).slice(2, 9);
  expect(await post(page, '/api/auth/signup', { handle: second, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBe(200);
  await endSession(page);
  expect(await kept(page), 'still on the phone when he arrives').toBeGreaterThan(0);
  const answered: number[] = [];
  page.on('response', (r) => { if (r.request().method() === 'POST' && r.url().endsWith(TICKET)) answered.push(r.status()); });

  await signIn(page, second);
  for (const screen of ['home', 'help', 'home']) {
    await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=' + screen)]);
    await page.waitForTimeout(700);
    await expect(page.locator(NOTICE)).toHaveCount(0);
    expect((await page.locator(STATUS).allInnerTexts()).filter((t) => t.trim())).toEqual([]);
    await expect(page.locator('body')).not.toContainText(/request for help from|hasn't been sent|has reached the on-call/i);
  }
  await expect.poll(() => kept(page)).toBe(0);
  expect(answered, 'never accepted under his session').not.toContain(200);
  const mine = await (await page.request.get('/api/me')).json();
  expect(mine.handle).toBe(second);
});

/** F67: the phone's own storage takes 3 seconds to answer each time it is opened, from the next page on. */
const slowStorage = (page: Page) => page.addInitScript(() => {
  const open = indexedDB.open.bind(indexedDB);
  (globalThis as unknown as { hold: unknown }).hold = indexedDB; indexedDB.open = ((...a: Parameters<typeof indexedDB.open>) => {
    const req = open(...a);
    let handler: ((e: Event) => void) | null = null;
    Object.defineProperty(req, 'onsuccess', { configurable: true, set: (h) => { handler = h; }, get: () => handler });
    req.addEventListener('success', (e) => { setTimeout(() => handler?.call(req, e), 3000); });
    return req;
  }) as typeof indexedDB.open;
});
// F67 (PR 57's CI run: with no signal the button never came, in 2 minutes). The app gave the phone 1.5 s to say whether someone
// was signed in here, then dropped the answer for good. The numbers never wait for it; the button comes when it answers.
for (const at of ['help', 'home'] as const) {
  test(`no signal and slow phone storage, opened at ${at}: "I'm not safe" still comes, and is kept (F67)`, async ({ page }) => {
    await atHelp(page);
    await hintKept(page);
    await slowStorage(page);
    await page.route('**/api/**', (r) => r.abort());
    await page.goto(`/?screen=${at}`);
    await expect(page.locator('html[data-ready]')).toBeAttached();
    if (at === 'home') await page.locator('button.tab.help').click();
    await expect(page.locator(NUMBERS).first()).toBeVisible({ timeout: 2000 });
    await saysNoSignal(page); await page.locator(BUTTON).click({ timeout: 10_000 });
    await page.locator('[data-action="askNowYes"]').click();
    await expect(page.locator(STATUS)).toContainText('not sent yet', { timeout: 15_000 });
    await expect.poll(() => kept(page), { timeout: 15_000 }).toBe(1);
  });
}
test('no signal at start, then signal and a real "signed out", then the late answer: the button does not come back (F67)', async ({ page }) => {
  await atHelp(page);
  await hintKept(page);
  await endSession(page);
  await slowStorage(page);
  let up = false;
  await page.route('**/api/me', (r) => up ? r.continue() : r.abort());
  await page.goto('/?screen=help');
  await expect(page.locator('html[data-ready]')).toBeAttached();
  await page.waitForTimeout(1700); // past the app's own wait, before the phone answers
  up = true;
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.evaluate(() => window.dispatchEvent(new Event('online')))]);
  await page.waitForTimeout(4000);
  await expect(page.locator(BUTTON)).toHaveCount(0);
});

test('he is being asked when MCSA says his session has ended: the question stays, and his Yes sends it without a name', async ({ page }) => {
  await page.clock.install(); await atHelp(page); await hintKept(page); await endSession(page);
  await page.route('**/api/me', (r) => r.abort('internetdisconnected')); await page.goto('/?screen=help'); await saysNoSignal(page);
  await page.locator(BUTTON).click(); await expect(page.locator('[data-action="askNowYes"]')).toBeVisible();
  await page.clock.runFor(31_000); // sooner, that press goes by itself (press-while-checking.spec.ts)
  await page.unroute('**/api/me'); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.evaluate(() => window.dispatchEvent(new Event('online')))]);
  await expect(page.locator('[data-host="ask-now"]')).toContainText('It goes without your name'); await expect(page.locator('[data-action="askNowNotHim"]')).toHaveCount(0); await expect(page.locator(STATUS)).toHaveText('');
  const sent = page.waitForResponse((r) => r.url().endsWith(TICKET)); await page.locator('[data-action="askNowYes"]').click(); expect((await sent).status()).toBe(200);
  await expect(page.locator(STATUS)).toContainText(DONE);
});

/** He presses while MCSA can't say who is here. The press makes a check of its own, and that one has failed too: the next comes 30 seconds later, and by then the
 *  press is older than stillThatPressSeconds, so he is asked */
const pressUnchecked = async (page: Page) => {
  const failed = () => page.waitForResponse((r) => r.url().endsWith('/api/me')); await Promise.all([failed(), page.goto('/?screen=crisis')]); await expect(page.locator('html[data-ready]')).toBeAttached();
  await Promise.all([failed(), page.locator('[data-action="crisisNotSafe"]').click()]); await expect(page.locator(STATUS)).toContainText("we can't check who is signed in");
};
for (const here of [true, false]) test(`"we can't check who is signed in" is taken back once we can: ${here ? 'signed in, he is asked' : 'signed out, he is asked without his name'}`, async ({ page }) => {
  await page.clock.install(); await atHelp(page); if (!here) await endSession(page);
  await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } }));
  await page.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase('mcsa-queue'); r.onsuccess = r.onerror = r.onblocked = ok; })); // nobody is remembered here
  await pressUnchecked(page);
  const posts: string[] = []; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith(TICKET)) posts.push(r.url()); });
  await page.unroute('**/api/me'); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.clock.runFor(31_000)]);
  await expect(page.locator('body')).not.toContainText("we can't check who is signed in");
  if (here) { await expect(page.locator('[data-host="ask-now"]')).toContainText('Now we can.'); expect(posts, 'never by itself').toEqual([]); await page.locator('[data-action="askNowYes"]').click(); await expect(page.locator(STATUS)).toContainText('Sent to the on-call team.'); }
  else { await expect(page.locator('[data-host="ask-now"]')).toContainText('without your name'); await expect(page.locator(STATUS)).toHaveText(''); expect(posts, 'never by itself').toEqual([]); await page.locator('[data-action="askNowYes"]').click(); await expect(page.locator(STATUS)).toContainText(DONE); }
});
for (const pressed of [true, false]) test(`"we can't check who is signed in", he leaves the numbers, and he turns out to be signed out: nobody asks him elsewhere; ${pressed ? 'he presses again, and that press goes at once' : 'back there he is asked, and only his Yes sends it'}`, async ({ page }) => {
  await page.clock.install(); await atHelp(page); await endSession(page); await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } }));
  await page.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase('mcsa-queue'); r.onsuccess = r.onerror = r.onblocked = ok; }));
  await pressUnchecked(page); await page.locator('[data-action="back"]:visible').first().click();
  await page.unroute('**/api/me'); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.clock.runFor(31_000)]); await expect(page.locator('[data-host="ask-now"]')).toHaveCount(0);
  const posts: string[] = []; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith(TICKET)) posts.push(r.url()); });
  await page.getByRole('button', { name: pressed ? "I'm not safe right now" : 'Talk to a human now' }).click();
  if (pressed) { await expect(page.locator(STATUS)).toContainText(DONE); await expect(page.locator('[data-host="ask-now"]')).toHaveCount(0); expect(posts).toHaveLength(1); return; }
  await expect(page.locator('[data-host="ask-now"]')).toContainText('without your name'); await expect(page.locator(STATUS), 'no old "not sent" beside the question').toHaveText(''); expect(posts, 'never by itself').toEqual([]);
  await page.locator('[data-action="askNowYes"]').click(); await expect(page.locator(STATUS)).toContainText(DONE); expect(posts).toHaveLength(1);
});
test('a check-in that could not go as his left "not sent" under the numbers: his press goes at once, without his name', async ({ page }) => {
  await atHelp(page); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home&overlay=checkin')]); await endSession(page);
  await page.locator('[data-action="m.pickAndClose"]').nth(0).click(); await expect(page.locator(STATUS)).toContainText("Not sent: you're signed out on this phone.", { timeout: 20_000 });
  const bodies: Record<string, unknown>[] = []; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith(TICKET)) bodies.push(r.postDataJSON()); });
  await page.locator(BUTTON).click(); await expect(page.locator(STATUS)).toContainText(DONE, { timeout: 20_000 }); await expect(page.locator('[data-host="ask-now"]')).toHaveCount(0); expect(new Set(bodies.map((b) => b.clientRef)).size).toBe(1);
});
/** nobody is signed in here any more, and he came to HELP from the page with "I'm not safe right now": what each press of "I'm not safe right now" sends */
const pressesSignedOut = async (page: Page) => { const bodies: Record<string, unknown>[] = []; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith(TICKET)) bodies.push(r.postDataJSON()); }); return { bodies, press: async () => { await page.locator('[data-action="back"]:visible').first().click(); await page.getByRole('button', { name: "I'm not safe right now" }).click(); } }; };
/** the check failed while he pressed, and answers now: nobody is signed in. He is asked, and has not answered */
const knownOut = async (page: Page) => {
  await page.clock.install(); await atHelp(page); await endSession(page); await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } })); await page.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase('mcsa-queue'); r.onsuccess = r.onerror = r.onblocked = ok; }));
  await pressUnchecked(page); await page.unroute('**/api/me'); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.clock.runFor(31_000)]);
  await expect(page.locator('[data-host="ask-now"]')).toBeVisible(); return pressesSignedOut(page); // the page has read the answer, not only got it
};
test('signed out, his request has gone without a name, and he presses again: a new one goes at once', async ({ page }) => {
  const { bodies, press } = await knownOut(page);
  for (const n of [1, 2]) { await press(); await expect.poll(() => bodies.length).toBe(n); await expect(page.locator(STATUS)).toContainText(DONE); await expect(page.locator('[data-host="ask-now"]')).toHaveCount(0); expect(bodies[n - 1].notHim).toBe(true); }
  expect(bodies[1].clientRef).not.toBe(bodies[0].clientRef);
});
test('signed out, he was asked and chose the numbers only; then he presses again: it goes at once', async ({ page }) => {
  const { bodies, press } = await knownOut(page); await page.locator('[data-action="askNowNo"]').click(); await page.waitForTimeout(300); expect(bodies, 'he said no').toEqual([]); await press(); await expect(page.locator(STATUS)).toContainText(DONE); expect(bodies).toHaveLength(1);
});
test('signed out, MCSA did not answer, and he presses again: the same request is tried at once, so the team sees one', async ({ page }) => {
  const { bodies, press } = await knownOut(page); let down = true; await page.route('**' + TICKET, (r) => (down ? r.fulfill({ status: 500, json: { ok: false } }) : r.fallback()));
  await press(); await expect.poll(() => bodies.length).toBeGreaterThan(0); await page.waitForTimeout(300); down = false; await press(); await expect(page.locator(STATUS)).toContainText(DONE, { timeout: 4000 }); expect(new Set(bodies.map((b) => b.clientRef)).size).toBe(1);
});
test('signed in, but we could not check it when he pressed, and he left the numbers: back there he is asked, and only his Yes sends it', async ({ page }) => {
  await page.clock.install(); await atHelp(page); await page.route('**/api/me', (r) => r.fulfill({ status: 503, json: { ok: false } })); await page.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase('mcsa-queue'); r.onsuccess = r.onerror = r.onblocked = ok; }));
  await pressUnchecked(page); await page.locator('[data-action="back"]:visible').first().click();
  const { bodies } = await pressesSignedOut(page); await page.unroute('**/api/me'); await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.clock.runFor(31_000)]); await expect(page.locator('[data-host="ask-now"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Talk to a human now' }).click(); await expect(page.locator('[data-host="ask-now"]')).toContainText('Now we can.'); expect(bodies, 'never by itself').toEqual([]); await page.locator('[data-action="askNowYes"]').click(); await expect(page.locator(STATUS)).toContainText('Sent to the on-call team.'); expect(bodies).toHaveLength(1);
});
test('signal comes back after the timed checks are spent: three new ones follow', async ({ page }) => {
  await page.clock.install(); let asked = 0; await page.route('**/api/me', (r) => { asked++; return r.fulfill({ status: 503, json: { ok: false } }); });
  await page.goto('/?screen=help'); await expect.poll(() => asked).toBe(1); const wait = async (ms: number, n: number) => { await page.clock.runFor(ms); await expect.poll(() => asked).toBe(n); await page.waitForTimeout(100); };
  await wait(11_000, 2); await wait(31_000, 3); await wait(91_000, 4); await wait(600_000, 4);
  await page.evaluate(() => dispatchEvent(new Event('online'))); await expect.poll(() => asked).toBe(5); await page.waitForTimeout(100); await wait(11_000, 6); await wait(31_000, 7); await wait(91_000, 8); await wait(600_000, 8);
});
