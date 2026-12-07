import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';

/**
 * L93 — F-009 A+B, Step-up item 3 (operator approved A+B 17 Oct, ledger L88; brief docs/proposals/crisis-ticket-retry.md;
 * pre-mortem A9; EMT-T5/T6). Written BEFORE the change. "I'm not safe" must survive a bad link:
 *   A — bounded retries while the app is open (schedule in config/crisis-retry.v0.json, a proposal), one ref for all;
 *   B — with no signal at all, the request is kept ENCRYPTED on the phone and sent first when signal returns.
 * Always: the numbers show first and never wait; "Sent to the on-call team" only after the server confirms
 * (canonical 7 Nov); consent off or sign-out stops it. Time is moved with Playwright's clock — the app has no
 * test switch. The worker is off: these are the page's own requests (and WebKit's routing needs it, L77).
 */
test.use({ serviceWorkers: 'block' });
const TICKET = '/api/crisis/tickets';
const STATUS = '[data-host="ticket-status"]';

async function joinWithCrisisConsent(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const ok = await page.evaluate(async () => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: 'fr_' + Math.random().toString(36).slice(2, 9), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status);
  expect(ok).toBe(200);
}
async function openCrisis(page: Page) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  await page.waitForTimeout(300);
}
/**
 * Move the page's clock forward in 1 s steps with a short real pause between them, so a real request in flight
 * finishes in a second or two of page time — as it would — instead of a single jump carrying it past its own 12 s
 * timeout (found by a diagnostic run: a 10 s jump made the phone abort an attempt the server was answering).
 */
async function advance(page: Page, seconds: number, until?: () => boolean) {
  for (let i = 0; i < seconds; i++) {
    if (until?.()) return;
    await page.clock.runFor(1_000);
    await page.waitForTimeout(25);
  }
}
const ticketPosts = (page: Page) => {
  const bodies: { clientRef?: string }[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === TICKET) bodies.push(JSON.parse(r.postData() ?? '{}')); });
  return bodies;
};

test('two lost attempts, the third lands: numbers first, one ref throughout, "sent" only after the server says so', async ({ page }) => {
  await page.clock.install();
  await joinWithCrisisConsent(page);
  await openCrisis(page);
  let aborted = 0;
  await page.route('**' + TICKET, (route) => (aborted++ < 2 ? route.abort('internetdisconnected') : route.continue()));
  const bodies = ticketPosts(page);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible(); // at once, before any attempt resolves
  await expect(page.locator(STATUS).filter({ hasText: 'Sent to the on-call team' })).toHaveCount(0);
  const answers: number[] = [];
  page.on('response', (r) => { if (new URL(r.url()).pathname === TICKET) answers.push(r.status()); });
  await advance(page, 90, () => answers.length > 0);
  await expect.poll(() => answers.length, { message: 'the third attempt is answered' }).toBeGreaterThanOrEqual(1);
  expect(answers[0]).toBe(200);
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team');
  expect(bodies.length).toBe(3);
  expect(new Set(bodies.map((b) => b.clientRef)).size).toBe(1); // one request, three attempts
  expect(bodies[0].clientRef).toMatch(/^[0-9a-f-]{36}$/);
  await advance(page, 400); // nothing more goes once it is confirmed (past the whole schedule)
  expect(bodies.length).toBe(3);
  await expect(page.locator(NUMBERS).first()).toBeVisible();
});

test('every attempt fails: the numbers stay, he is told plainly, and nothing ever says "sent"', async ({ page }) => {
  await page.clock.install();
  await joinWithCrisisConsent(page);
  await openCrisis(page);
  await page.route('**' + TICKET, (route) => route.fulfill({ status: 503, body: '{"ok":false,"helpUrl":"/help"}', contentType: 'application/json' }));
  const bodies = ticketPosts(page);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await advance(page, 420); // well past the whole schedule
  const n = bodies.length;
  expect(n).toBeGreaterThan(1);
  expect(n).toBeLessThanOrEqual(10); // bounded: never a loop (CLAUDE.md §9)
  await expect(page.locator(STATUS).filter({ hasText: 'Sent to the on-call team' })).toHaveCount(0);
  await expect(page.locator(STATUS)).toContainText(/use a number/i);
  await expect(page.locator(NUMBERS).first()).toBeVisible();
});

test('no signal at all: kept encrypted on the phone, never shown as sent, and sent first when signal returns', async ({ page, context }) => {
  await joinWithCrisisConsent(page);
  await openCrisis(page);
  await context.setOffline(true);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  const held = await page.evaluate(async () => new Promise<string>((resolve) => {
    const r = indexedDB.open('mcsa-queue');
    r.onsuccess = () => { const g = r.result.transaction('items').objectStore('items').getAll(); g.onsuccess = () => { resolve((g.result as { ct: Uint8Array }[]).map((i) => Array.from(i.ct, (c) => String.fromCharCode(c)).join('')).join('|')); r.result.close(); }; };
  }));
  expect(held.length).toBeGreaterThan(0);
  expect(held).not.toMatch(/crisis|not_safe|tickets|help/); // ciphertext only
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && /\/api\/(crisis\/tickets|consent|checkin)$/.test(new URL(r.url()).pathname)) sent.push(new URL(r.url()).pathname); });
  await context.setOffline(false);
  await expect.poll(() => sent.includes(TICKET), { timeout: 20_000 }).toBe(true);
  expect(sent[0]).toBe(TICKET); // crisis first (L92 order)
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team');
});

test('consent withdrawn mid-retry: the server refuses the next attempt, and the phone sends no more', async ({ page }) => {
  await page.clock.install();
  await joinWithCrisisConsent(page);
  await openCrisis(page);
  let block = true;
  await page.route('**' + TICKET, (route) => (block ? route.abort('internetdisconnected') : route.continue()));
  const bodies = ticketPosts(page);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect.poll(() => bodies.length).toBeGreaterThanOrEqual(1);
  // he withdraws Crisis features (the call S2's switch makes); consent is read by the server at each attempt
  const off = await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: false }) })).status);
  expect(off).toBe(200);
  block = false;
  const refused = page.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.status() === 403, { timeout: 60_000 });
  await advance(page, 90, () => bodies.length > 1);
  await refused;
  const after = bodies.length;
  await advance(page, 420);
  expect(bodies.length).toBe(after); // refused = stop: never retried, never queued
  await expect(page.locator(STATUS).filter({ hasText: 'Sent to the on-call team' })).toHaveCount(0);
  await expect(page.locator(NUMBERS).first()).toBeVisible();
});

test('L655 (operator 29–30 Nov: "Let it complete", "One more try first"): a kept, unsent request holds the log-out; only his "Try once more, then log out" ends it, and then nothing more goes and nothing is left', async ({ page }) => {
  await page.clock.install();
  await joinWithCrisisConsent(page);
  await openCrisis(page);
  await page.route('**' + TICKET, (route) => route.abort('internetdisconnected'));
  const bodies = ticketPosts(page);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect.poll(() => bodies.length).toBeGreaterThanOrEqual(1);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await page.locator('[data-action="logOut"]').click();
  // not logged out: his request is kept and has not gone (before L652 this log-out cancelled it and emptied the queue)
  const hold = page.locator('[data-host-screen="logout-help-first"]');
  await expect(hold).toHaveAttribute('data-help-first', 'held', { timeout: 30_000 });
  expect(await page.evaluate(async () => ((await indexedDB.databases?.()) ?? []).some((d) => d.name === 'mcsa-queue'))).toBe(true);
  await hold.locator('[data-action="logOutAnyway"]').click();
  const notes = page.locator('[data-host-screen="signed-out-notes"]');
  await expect(notes).toContainText('Your help request was not sent', { timeout: 60_000 }); // told, never dropped in silence (gate 6)
  await notes.getByRole('button', { name: 'Go to the start' }).click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  const before = bodies.length;
  await advance(page, 420);
  expect(bodies.length).toBe(before);
  expect(await page.evaluate(async () => ((await indexedDB.databases?.()) ?? []).some((d) => d.name === 'mcsa-queue'))).toBe(false);
});
