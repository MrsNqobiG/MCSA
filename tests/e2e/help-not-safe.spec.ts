import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { NUMBERS } from './lines';

/**
 * L305 (operator, 10 Nov: "I'm not safe" under HELP on Home): HELP went straight to the numbers with no way to tell the
 * on-call team, so a man who reached help from Home could not ask for a person. Now, under the numbers (they stay first
 * and unchanged), a signed-in man has the same "I'm not safe right now" as A7: the same ticket, the same consent rules,
 * "Sent to the on-call team" only after the server confirms. Signed out it is not shown (it could tell nobody).
 */
test.use({ serviceWorkers: 'block' });
const BUTTON = '[data-host="help-not-safe"] button';
const STATUS = '[data-host="ticket-status"]';

async function join(page: Page, consents: boolean[]) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const status = await page.evaluate(async ([h, c]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: c }) })).status, ['hn_' + Math.random().toString(36).slice(2, 10), consents] as const);
  expect(status).toBe(200);
}
async function openHelpFromHome(page: Page) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); // Home's own HELP tab
  await expect(page.locator(NUMBERS).first()).toBeVisible();
}

test('from Home, HELP: the numbers first, then "I\'m not safe right now", which reaches the on-call team', async ({ page }) => {
  await join(page, [true, true, false, false]); // Crisis features on
  await openHelpFromHome(page);
  const numberBox = await page.locator(NUMBERS).first().boundingBox();
  const btnBox = await page.locator(BUTTON).boundingBox();
  expect(numberBox && btnBox && btnBox.y > numberBox.y, 'the numbers stay first, the button is below them').toBe(true);
  const sent = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/api/crisis/tickets'));
  await page.locator(BUTTON).click();
  expect((await sent).status()).toBe(200);
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team');
  await expect(page.locator(NUMBERS).first()).toBeVisible(); // the numbers never leave
  // while a request is sending or kept the button is hidden (a second tap cannot start a second request); once it is
  // sent he may ask again, as on A7
  await page.locator('[data-action="back"]').first().click();
  await expect(page.locator(NUMBERS)).toHaveCount(0); // one Back leaves help: no second "help" was pushed
});

test('Crisis features off: the same question as A7, asked in the moment', async ({ page }) => {
  await join(page, [true, false, false, false]);
  await openHelpFromHome(page);
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) posts.push(r.url()); });
  await page.locator(BUTTON).click();
  await expect(page.locator('[data-host="ask-now"]')).toBeVisible();
  await expect(page.locator(BUTTON), 'hidden while the question is asked').toHaveCount(0);
  await page.waitForTimeout(500);
  expect(posts, 'nothing sent before he answers').toEqual([]);
});

test('signed out: HELP shows the numbers and no button that could tell nobody', async ({ page }) => {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); // Home's own HELP tab
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.locator(BUTTON)).toHaveCount(0);
});

test('while a request is still going (no answer yet), the button is hidden: one tap, one request', async ({ page }) => {
  await join(page, [true, true, false, false]);
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) posts.push(r.url()); });
  await page.route('**/api/crisis/tickets', async (route) => { await gate; await route.continue(); });
  await openHelpFromHome(page);
  await page.locator(BUTTON).click();
  await expect(page.locator(BUTTON), 'hidden while it is sending').toHaveCount(0);
  release();
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team');
  expect(posts).toHaveLength(1);
});

// L652–L654 (operator, 29 Nov, relayed: a help request in flight at log-out — "Let it complete"; deletion — "Let it
// complete too"; the shared-phone trap — "Add 'log out anyway'"). Before L652 a log-out cancelled the request and deleted
// its kept copy. L654 is the rework after gate 4.
const TICKETS = '**/api/crisis/tickets';
const FIRST = '[data-host-screen="logout-help-first"]';
async function inApp(page: Page, action: 'goSettings' | 'goPrivacy', screen: string) {
  await page.locator('[data-action="back"]').first().click(); // leave help in the app (no reload: the request lives in this page)
  await page.locator('[data-action="tb.go"]', { hasText: 'You' }).click();
  await page.locator(`[data-action="${action}"]`).first().click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', screen);
}
const toSettingsInApp = (page: Page) => inApp(page, 'goSettings', 'settings');
const toPrivacyInApp = (page: Page) => inApp(page, 'goPrivacy', 'privacy');
const count = (page: Page, path: string) => { const n = { v: 0 }; page.on('request', (r) => { if (r.url().endsWith(path)) n.v++; }); return n; };
const ticketAnswers = (page: Page) => { const got: number[] = []; page.on('response', (r) => { if (r.request().method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) got.push(r.status()); }); return got; };
/** the tickets the server raised: when signal returns the in-app retry and the kept copy may both go, with ONE clientRef,
 *  and the server keeps one ticket for it (L91 DG1). Counting tickets, not requests, is what "it reached the team once" means. */
const ticketIds = (page: Page) => { const ids = new Set<string>(); page.on('response', async (r) => { if (r.request().method() === 'POST' && r.url().endsWith('/api/crisis/tickets') && r.status() === 200) { const b = await r.json().catch(() => null); if (b?.ticketId) ids.add(b.ticketId); } }); return ids; };
const signedIn = async (page: Page) => (await (await page.request.get('/api/me')).json()).signedIn;
/** signal "returns": the kept request is tried again now */
const signalBack = async (page: Page) => { await page.unroute(TICKETS); await page.evaluate(() => window.dispatchEvent(new Event('online'))); };

test('L654: an ordinary log-out (no help request) never shows the "sending your help request" panel', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await page.addInitScript(() => {
    new MutationObserver(() => { if (document.querySelector('[data-host-screen="logout-help-first"]')) (window as unknown as { __sawHelpFirst: boolean }).__sawHelpFirst = true; }).observe(document, { subtree: true, childList: true });
  });
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  let saw: unknown = false;
  page.on('framenavigated', () => {}); // the page reloads at the end: read the flag just before
  await page.route('**/api/auth/signout', async (r) => { saw = await page.evaluate(() => (window as unknown as { __sawHelpFirst?: boolean }).__sawHelpFirst === true); await r.continue(); });
  await page.locator('[data-action="logOut"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(saw).toBe(false);
});

test('L652/L654: log-out waits for a help request still being sent; it reaches the team, the log-out then happens, and he is told it was sent', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  let release: () => void = () => {};
  const held = new Promise<void>((r) => { release = r; });
  const signouts = count(page, '/api/auth/signout');
  const answers = ticketAnswers(page);
  await page.route(TICKETS, async (r) => { await held; await r.continue(); });
  await page.locator(BUTTON).click();
  await toSettingsInApp(page);
  await page.locator('[data-action="logOut"]').click();
  await expect(page.locator(FIRST)).toHaveAttribute('data-help-first', 'waiting');
  await expect(page.locator(FIRST).locator('a[href="/help"]')).toBeVisible();
  await page.waitForTimeout(1500);
  expect(signouts.v, 'no sign-out while his request is still going').toBe(0);
  release();
  const out = page.locator('[data-host-screen="signed-out-notes"]');
  await expect(out).toContainText('was sent to the on-call team', { timeout: 15_000 }); // no second tap: the log-out he asked for happened
  expect(answers).toEqual([200]); // one request, accepted, while the session was still his
  expect(signouts.v).toBe(1);
  expect(await signedIn(page)).toBe(false);
  await out.getByRole('button', { name: 'Go to the start' }).click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
});

test('L652/L654: the request cannot be sent: log-out does not cancel it; he stays logged in, told only what the phone knows; when it goes, the panel says so', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  const signouts = count(page, '/api/auth/signout');
  const ids = ticketIds(page);
  await page.route(TICKETS, (r) => r.abort('internetdisconnected'));
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await toSettingsInApp(page);
  await page.locator('[data-action="logOut"]').click();
  const hold = page.locator(FIRST);
  await expect(hold).toHaveAttribute('data-help-first', 'held', { timeout: 30_000 });
  await expect(hold).toContainText('has not been sent yet');
  await expect(hold).not.toContainText(/no signal/i); // the phone cannot tell no signal from a busy server
  // gate 4: the new panels get the same checks as every screen: axe, 320 px with no sideways scroll, a long label wraps
  await page.setViewportSize({ width: 320, height: 640 });
  const axe = await new AxeBuilder({ page }).include('[data-host-screen="logout-help-first"]').analyze();
  expect(axe.violations.map((x) => x.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  const btn = await hold.locator('[data-action="logOutAnyway"]').evaluate((b) => ({ fits: b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1, h: b.getBoundingClientRect().height }));
  expect(btn.fits, 'the label is never clipped').toBe(true);
  expect(btn.h).toBeGreaterThanOrEqual(48);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(hold.locator('a[href="/help"]')).toBeVisible();
  expect(signouts.v).toBe(0);
  expect(await signedIn(page)).toBe(true);
  // the request is alive behind the panel: when it is sent, the panel is not left saying it has not gone
  await signalBack(page);
  await expect(hold).toHaveAttribute('data-help-first', 'late', { timeout: 20_000 });
  await expect(hold).toContainText('has now been sent');
  await expect.poll(() => ids.size, { timeout: 10_000 }).toBe(1); // one ticket, however many sends
  await hold.locator('[data-action="logOutNow"]').click();
  await expect(page.locator('[data-host-screen="signed-out-notes"]')).toContainText('was sent to the on-call team first'); // told, then he goes on
  await page.locator('[data-host-screen="signed-out-notes"]').getByRole('button', { name: 'Go to the start' }).click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await signedIn(page)).toBe(false);
});

test('L654: the server refuses the request while log-out waits: he is told it was not sent and is not logged out', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  let release: () => void = () => {};
  const held = new Promise<void>((r) => { release = r; });
  const signouts = count(page, '/api/auth/signout');
  await page.route(TICKETS, async (r) => { await held; await r.fulfill({ status: 400, contentType: 'application/json', body: '{"ok":false,"helpUrl":"/help"}' }); });
  await page.locator(BUTTON).click();
  await toSettingsInApp(page);
  await page.locator('[data-action="logOut"]').click();
  await expect(page.locator(FIRST)).toHaveAttribute('data-help-first', 'waiting');
  release();
  await expect(page.locator(FIRST)).toHaveAttribute('data-help-first', 'stopped', { timeout: 15_000 });
  await expect(page.locator(FIRST)).toContainText('was not sent');
  await expect(page.locator(FIRST).locator('a[href="/help"]')).toBeVisible();
  expect(signouts.v).toBe(0);
  expect(await signedIn(page)).toBe(true);
});

test('L655: "Try once more, then log out" with the server reachable but the request still failing: one more try, then he is signed out, and no ticket was raised', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  const ids = ticketIds(page);
  const tries = count(page, '/api/crisis/tickets');
  await page.route(TICKETS, (r) => r.abort('internetdisconnected'));
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await toSettingsInApp(page);
  await page.locator('[data-action="logOut"]').click();
  const hold = page.locator(FIRST);
  await expect(hold).toHaveAttribute('data-help-first', 'held', { timeout: 30_000 });
  const anyway = hold.locator('[data-action="logOutAnyway"]');
  await expect(anyway).toContainText('Try once more'); // what it does is on the button itself (operator 30 Nov)
  await expect(anyway).toContainText('if it still cannot be sent, it will not be');
  const triesBefore = tries.v;
  await anyway.click();
  await expect(hold).toHaveAttribute('data-help-first', 'trying');
  // gate 6: he is told it did not go, and pointed to the numbers, before the page moves on
  const notes = page.locator('[data-host-screen="signed-out-notes"]');
  await expect(notes).toContainText('Your help request was not sent', { timeout: 60_000 });
  await notes.getByRole('button', { name: 'Go to the start' }).click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(tries.v, 'it really was tried once more').toBeGreaterThan(triesBefore);
  expect(await signedIn(page)).toBe(false);
  expect(ids.size, 'no ticket was raised').toBe(0); // counts tickets the server made, so it can fail (gate 5)
});

test('L655: "Try once more, then log out" when the server can be reached again: the request goes first, then he is signed out and told', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  const ids = ticketIds(page);
  await page.route(TICKETS, (r) => r.abort('internetdisconnected'));
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await toSettingsInApp(page);
  await page.locator('[data-action="logOut"]').click();
  const hold = page.locator(FIRST);
  await expect(hold).toHaveAttribute('data-help-first', 'held', { timeout: 30_000 });
  await page.unroute(TICKETS);
  await hold.locator('[data-action="logOutAnyway"]').click();
  await expect(page.locator('[data-host-screen="signed-out-notes"]')).toContainText('was sent to the on-call team first', { timeout: 40_000 });
  expect(ids.size).toBe(1);
  expect(await signedIn(page)).toBe(false);
});

test('L654/L655: "Try once more, then log out" when the sign-out cannot reach the server either: NOT signed out; the help request is still on the phone, and goes when signal returns', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  const ids = ticketIds(page);
  await page.route(TICKETS, (r) => r.abort('internetdisconnected'));
  await page.route('**/api/auth/signout', (r) => r.abort('internetdisconnected'));
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await toSettingsInApp(page);
  await page.locator('[data-action="logOut"]').click();
  await expect(page.locator(FIRST)).toHaveAttribute('data-help-first', 'held', { timeout: 30_000 });
  await page.locator(FIRST).locator('[data-action="logOutAnyway"]').click();
  const failed = page.locator('[data-host-screen="signout-failed"]');
  await expect(failed).toBeVisible({ timeout: 40_000 });
  await expect(failed).not.toContainText('Signed out');
  await expect(failed.locator('[data-help-kept]')).toContainText('still kept');
  await expect(failed).toContainText('no answer from our server');
  expect(await signedIn(page)).toBe(true);
  // gate 5: prove the queue itself still holds it (the in-page requester alone would also send it, so the send below cannot)
  const queued = await page.evaluate(() => new Promise<number>((res) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => { const db = r.result; if (!db.objectStoreNames.contains('items')) { db.close(); res(0); return; } const c = db.transaction('items').objectStore('items').count(); c.onsuccess = () => { db.close(); res(c.result); }; }; r.onerror = () => res(-1); }));
  expect(queued, 'the kept copy is still in the queue').toBeGreaterThan(0);
  // signal returns: the kept request goes, as his
  await signalBack(page);
  await expect.poll(() => ids.size, { timeout: 20_000 }).toBe(1); // one ticket, as his
});

test('L653/L654: deletion waits for a help request still being sent; it reaches the team first, and he is told', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  let release: () => void = () => {};
  const held = new Promise<void>((r) => { release = r; });
  const deletes = count(page, '/api/me/delete');
  const answers = ticketAnswers(page);
  await page.route(TICKETS, async (r) => { await held; await r.continue(); });
  await page.locator(BUTTON).click();
  await toPrivacyInApp(page);
  await page.locator('[data-action="deleteData"]').click();
  const confirm = page.locator('[data-host-screen="delete-confirm"]');
  await confirm.locator('button.primary').click();
  await page.waitForTimeout(1500);
  expect(deletes.v, 'no deletion while his request is still going').toBe(0);
  // gate 4: "Keep my account" cannot be tapped into a deletion that then goes ahead behind his back
  await expect(confirm.getByRole('button', { name: 'Keep my account' })).toBeDisabled();
  release();
  const done = page.locator('[data-host-screen="delete-done"]');
  await expect(done).toBeVisible({ timeout: 20_000 });
  await expect(done).toContainText('help request was sent to the on-call team');
  await expect(done).toContainText('the team keeps it'); // true today; no removal timing promised until Crisis's purge change lands (L655)
  expect(answers).toEqual([200]);
  expect(deletes.v).toBe(1);
});

test('L655 (operator 30 Nov: "No, deletion waits"): deletion with an unsent request: nothing is deleted, there is no "delete anyway"; once the request goes, he can delete', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  const deletes = count(page, '/api/me/delete');
  await page.route(TICKETS, (r) => r.abort('internetdisconnected'));
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await toPrivacyInApp(page);
  await page.locator('[data-action="deleteData"]').click();
  const confirm = page.locator('[data-host-screen="delete-confirm"]');
  await confirm.locator('button.primary').click();
  await expect(confirm.getByRole('alert')).toContainText('has not been sent yet', { timeout: 30_000 });
  await expect(confirm.getByRole('alert')).not.toContainText(/no signal/i);
  await expect(confirm.locator('[data-action="deleteAnyway"]')).toHaveCount(0);
  await expect(confirm.getByRole('button', { name: 'Delete my data' })).toHaveCount(0);
  await expect(confirm.locator('a[href="/help"]')).toBeVisible();
  expect(deletes.v).toBe(0);
  // he goes to help and comes back: no stale notice
  await page.locator('.help-badge').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.locator('[data-action="back"]').first().click();
  await page.locator('[data-action="deleteData"]').click();
  await expect(confirm.getByRole('alert')).toHaveCount(0);
  await confirm.getByRole('button', { name: 'Delete my data' }).click();
  await expect(confirm.getByRole('alert')).toContainText('has not been sent yet', { timeout: 30_000 });
  // signal returns while the confirmation is open: the request goes, the panel says so, and now he may delete
  await signalBack(page);
  await expect(confirm.getByRole('alert')).toContainText('has now been sent', { timeout: 20_000 });
  await confirm.getByRole('button', { name: 'Delete my data' }).click();
  await expect(page.locator('[data-host-screen="delete-done"]')).toContainText('help request was sent to the on-call team first', { timeout: 40_000 });
  expect(deletes.v).toBe(1);
});

test('L655 (operator 30 Nov: "Ask him"): the phone cannot read its storage: he is asked; "No" logs him out at once, "Yes" waits and never claims it was sent', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await page.evaluate(() => { (indexedDB as unknown as { databases: () => Promise<never> }).databases = () => Promise.reject(new Error('storage refused')); });
  await page.locator('[data-action="logOut"]').click();
  const panel = page.locator(FIRST);
  await expect(panel).toHaveAttribute('data-help-first', 'ask');
  await expect(panel).toContainText('Did you ask for help in the last few minutes?');
  await expect(panel).not.toContainText('Sending your help request'); // never claimed for a man who may not have asked
  await panel.locator('[data-action="askedYes"]').click();
  await expect(panel).toHaveAttribute('data-help-first', 'unsure', { timeout: 30_000 });
  await expect(panel).toContainText('cannot tell whether your help request was sent');
  expect(await signedIn(page)).toBe(true);
  await panel.getByRole('button', { name: 'Stay logged in' }).click();
  await page.locator('[data-action="logOut"]').click();
  await expect(panel).toHaveAttribute('data-help-first', 'ask');
  await panel.locator('[data-action="askedNo"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 30_000 });
  expect(await signedIn(page)).toBe(false);
});

test('L654: a server fault at the start-up session check (with signal) heals by itself: he is shown as signed in without a reload', async ({ page }) => {
  await join(page, [true, true, false, false]);
  let n = 0;
  await page.route('**/api/me', async (r) => { if (n++ === 0) await r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false,"reason":"unavailable"}' }); else await r.continue(); });
  // wait for the refused check itself (the app is up by then), as openHelpFromHome does; a click before it was lost
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me') && r.status() === 503), page.goto('/?screen=home')]);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  await expect(page.locator(NUMBERS).first()).toBeVisible(); // the numbers never wait for any of this
  await expect(page.locator(BUTTON), 'signed in again once the check is retried (about 10 s), no reload').toBeVisible({ timeout: 20_000 });
});

// L656 (operator 30 Nov – 1 Dec, after gate 6)
test('L656 ("option 1 + or try again"): the server refuses his request: a plain line under the numbers, and he can ask again', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  await page.route(TICKETS, (r) => r.fulfill({ status: 400, contentType: 'application/json', body: '{"ok":false,"helpUrl":"/help"}' }));
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('did not reach the on-call team');
  await expect(page.locator(STATUS)).toContainText('or try again');
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await expect(page.locator(BUTTON), 'he can try again').toBeVisible();
});

test('L656 ("Hold the log-out for it"): a request he starts while the log-out is ending his session still reaches the team, without his name, and he is told', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  const ids = ticketIds(page);
  const bodies: { consented?: boolean }[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) bodies.push(JSON.parse(r.postData() ?? '{}')); });
  let release: () => void = () => {};
  const held = new Promise<void>((r) => { release = r; });
  // his identified request is held at the server's door until the sign-out has happened, so it can only fail as his
  await page.route(TICKETS, async (r) => { const b = JSON.parse(r.request().postData() ?? '{}'); if (b.consented) { await held; await r.fulfill({ status: 401, contentType: 'application/json', body: '{"ok":false,"reason":"signed_out","helpUrl":"/help"}' }); } else await r.continue(); });
  await page.route('**/api/auth/signout', async (r) => { await held; await r.continue(); });
  await page.locator('[data-action="logOut"]').click();
  await page.locator('[data-action="goHelp"]').first().click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.locator(BUTTON).click(); // during the log-out
  release();
  await expect(page.locator(STATUS)).toContainText('without your name', { timeout: 30_000 });
  expect(bodies.some((b) => b.consented !== true), 'an anonymous copy went').toBe(true);
  await expect.poll(() => ids.size, { timeout: 10_000 }).toBe(1);
  expect(await signedIn(page)).toBe(false);
});

test('L656 (gate 6): the request is refused while the held panel is up: the panel says it was not sent, never "still kept"', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  await page.route(TICKETS, (r) => r.abort('internetdisconnected'));
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await toSettingsInApp(page);
  await page.locator('[data-action="logOut"]').click();
  const hold = page.locator(FIRST);
  await expect(hold).toHaveAttribute('data-help-first', 'held', { timeout: 40_000 });
  await expect(hold).toContainText(/from today at \d\d:\d\d/); // "wait and date them"
  await page.unroute(TICKETS);
  await page.route(TICKETS, (r) => r.fulfill({ status: 400, contentType: 'application/json', body: '{"ok":false,"helpUrl":"/help"}' }));
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(hold).toHaveAttribute('data-help-first', 'stopped-later', { timeout: 30_000 });
  await expect(hold).toContainText('was not sent after all');
  await hold.locator('[data-action="logOutAnyway"]').click();
  await expect(page.locator('[data-host-screen="signed-out-notes"]')).toContainText('was not sent', { timeout: 40_000 });
});

test('L402 gate 8 (#0/#11; operator 1 Dec "Hold the log-out for it", deletion named): a request he starts while the deletion is talking to the server still reaches the team, without his name, and he is told', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]);
  const ids = ticketIds(page);
  const bodies: { consented?: boolean }[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) bodies.push(JSON.parse(r.postData() ?? '{}')); });
  let release: () => void = () => {};
  const held = new Promise<void>((r) => { release = r; });
  // his identified request is held at the server's door until the deletion has ended his sessions, so it fails as his
  await page.route(TICKETS, async (r) => { const b = JSON.parse(r.request().postData() ?? '{}'); if (b.consented) { await held; await r.fulfill({ status: 401, contentType: 'application/json', body: '{"ok":false,"reason":"signed_out","helpUrl":"/help"}' }); } else await r.continue(); });
  await page.route('**/api/me/delete', async (r) => { await held; await r.continue(); });
  await page.locator('[data-action="deleteData"]').click();
  await page.locator('[data-host-screen="delete-confirm"] button.primary').click();
  await page.locator('.help-badge').click(); // the HELP badge stays up while the deletion talks to the server
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.locator(BUTTON).click(); // during the deletion
  release();
  await expect(page.locator(STATUS)).toContainText('without your name', { timeout: 30_000 });
  expect(bodies.some((b) => b.consented !== true), 'an anonymous copy went').toBe(true);
  await expect.poll(() => ids.size, { timeout: 10_000 }).toBe(1);
  expect(await signedIn(page)).toBe(false);
  // leaving help, the deletion's result says the same, never "not sent"
  await page.locator('[data-action="back"]').first().click();
  await expect(page.getByTestId('delete-anon')).toContainText('sent to the on-call team without your name');
  await expect(page.locator('[data-host-screen^="delete-done"]')).not.toContainText('was not sent');
});

test('L402 gate 8 (#1; operator 30 Nov "Ask him"): deleting when the phone cannot read its storage: he is asked; "No, delete my data" deletes at once, "Yes" waits and never claims it was sent', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=privacy')]);
  await page.evaluate(() => { (indexedDB as unknown as { databases: () => Promise<never> }).databases = () => Promise.reject(new Error('storage refused')); });
  const deletes = count(page, '/api/me/delete');
  await page.locator('[data-action="deleteData"]').click();
  const panel = page.locator('[data-host-screen="delete-confirm"]');
  await panel.locator('button.primary').click();
  await expect(panel.locator('[data-action="askedNo"]')).toBeVisible();
  await expect(panel).not.toContainText('Sending your help request'); // never claimed for a man who may not have asked
  await panel.locator('[data-action="askedYes"]').click();
  await expect(panel).toContainText('cannot tell whether your help request was sent', { timeout: 30_000 });
  expect(deletes.v, '"Yes" holds the deletion').toBe(0);
  expect(await signedIn(page)).toBe(true);
  await panel.getByRole('button', { name: 'Keep my account' }).click();
  await page.locator('[data-action="deleteData"]').click();
  await panel.locator('button.primary').click();
  await panel.locator('[data-action="askedNo"]').click();
  await expect(page.locator('[data-host-screen="delete-done"], [data-host-screen="delete-done-private-left"]')).toBeVisible({ timeout: 15_000 });
  expect(deletes.v).toBe(1);
  expect(await signedIn(page)).toBe(false);
});
