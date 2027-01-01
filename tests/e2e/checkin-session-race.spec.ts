import { test, expect, type Page, type Route } from '@playwright/test';
import { NUMBERS } from './lines';

/**
 * L159 — found by the regression's intermittent failure in demo-rehearsal.spec.ts. A tap on a mood before the start-up
 * session check had answered counted him as signed out, so the check-in was silently never sent and the overlay closed
 * as if it had been. On the heaviest mood, no ticket was raised either. A slow line makes this likely. The worker is off
 * so that the delay below reaches the page's own request on every engine.
 */
test.use({ serviceWorkers: 'block' });

async function join(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'cr_' + Math.random().toString(36).slice(2, 10));
  expect(status).toBe(200);
}

const NOT_SENT = 'could not check it is you'; // NOT_SENT_LINE only, never the "could not save" line
/** Route /api/me with handler. `mounted` resolves once the page's own session check reaches it (so a tap lands). */
async function routeMe(page: Page, handler: (route: import('@playwright/test').Route) => Promise<void> | void) {
  let entered!: () => void;
  const mounted = new Promise<void>((r) => { entered = r; });
  await page.route('**/api/me', async (route) => { entered(); await handler(route); });
  return { mounted }; // wrapped: returning the bare promise would make `await routeMe()` wait for it before goto
}

for (const [mood, index] of [['the heaviest', 0], ['an ordinary', 2]] as const) {
  test(`${mood} mood, tapped before the session check answers, still reaches the server`, async ({ page }) => {
    await join(page);
    // A gate, not a timer: the check cannot answer until after the tap, however slow the laptop is
    let held = 0;
    let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    const { mounted } = await routeMe(page, async (route) => { held++; await gate; await route.continue(); });
    await page.goto('/?screen=home&overlay=checkin');
    await mounted;
    await page.locator('[data-action="m.pickAndClose"]').nth(index).click();
    expect(held, 'the session check was still waiting when he tapped').toBeGreaterThan(0);
    const saved = page.waitForRequest((r) => r.url().endsWith('/api/checkin'));
    release();
    expect((await saved).postDataJSON().moodId, 'the face he tapped, not another').toBe(mood === 'the heaviest' ? 'heavy' : 'okay');
    await expect.poll(async () => (await (await page.request.get('/api/me')).json()).checkedInToday, { timeout: 15_000 }).toBe(true);
  });
}

test('an early tap stays checked in once the session check answers: no second tap, so no second ticket', async ({ page }) => {
  await join(page);
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/checkin')) posts.push(r.url()); });
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const { mounted } = await routeMe(page, async (route) => { await gate; await route.continue(); });
  await page.goto('/?screen=home&overlay=checkin');
  await mounted;
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
  const answered = page.waitForResponse((r) => r.url().endsWith('/api/me'));
  release();
  await answered;
  await expect.poll(async () => (await (await page.request.get('/api/me')).json()).checkedInToday, { timeout: 15_000 }).toBe(true);
  await page.waitForTimeout(300);
  await expect(page.locator('body')).toContainText('Checked in. See you tomorrow.');
  expect(posts.length, 'the one tap is sent once').toBe(1);
});

test('signed in, the session check fails: the tap is not lost silently, he is told it was not sent', async ({ page }) => {
  await join(page);
  const { mounted } = await routeMe(page, (route) => route.abort());
  await page.goto('/?screen=home&overlay=checkin');
  await mounted;
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
  await expect(page.locator('body')).toContainText(NOT_SENT);
});

test('the session check answers with an error body: that is not "signed out", he is told it was not sent', async ({ page }) => {
  await join(page);
  const { mounted } = await routeMe(page, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"server"}' }));
  await page.goto('/?screen=home&overlay=checkin');
  await mounted;
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
  await expect(page.locator('body')).toContainText(NOT_SENT);
});

test('the heaviest face with a failed session check: the numbers first, and he is still told', async ({ page }) => {
  await join(page);
  const { mounted } = await routeMe(page, (route) => route.abort());
  await page.goto('/?screen=home&overlay=checkin');
  await mounted;
  await page.locator('[data-action="m.pickAndClose"]').first().click();
  await expect(page.locator(NUMBERS).first()).toBeInViewport({ timeout: 1500 });
  await page.waitForTimeout(500);
  await page.locator(NUMBERS).first().click({ trial: true, timeout: 1500 }); // no notice sits on top of the numbers
  await page.locator('[data-action="back"]').first().click();
  await expect(page.locator('body')).toContainText(NOT_SENT);
  await expect(page.locator(TOLD).getByRole('button').first()).toHaveText('See the help numbers'); await expect(page.locator(TOLD).getByRole('button', { name: 'Sharp' })).toHaveCount(0);
});

test('signed out, a tap sends nothing: the wait never turns into a request under no name, and no false notice', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.url().endsWith('/api/checkin')) sent.push(r.method()); });
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const { mounted } = await routeMe(page, async (route) => { await gate; await route.continue(); });
  await page.goto('/?screen=home&overlay=checkin');
  await mounted;
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
  await expect(page.locator('[data-action="m.pickAndClose"]'), 'the tap landed: the check-in closed').toHaveCount(0);
  const answered = page.waitForResponse((r) => r.url().endsWith('/api/me'));
  release();
  await answered;
  await page.waitForTimeout(500);
  expect(sent).toEqual([]);
  await expect(page.locator('body')).not.toContainText(NOT_SENT);
});

test('signed in, the session check never answers: after its own timeout he is told it was not sent, and nothing goes', async ({ page }) => {
  test.setTimeout(45_000);
  await join(page);
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/checkin')) posts.push(r.url()); });
  const { mounted } = await routeMe(page, () => { /* held for the whole test */ });
  await page.goto('/?screen=home&overlay=checkin');
  await mounted;
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
  await expect(page.locator('body')).toContainText(NOT_SENT, { timeout: 20_000 }); // api()'s 12 s abort, then the waiter
  expect(posts).toEqual([]);
});

const MOOD = '[data-action="m.pickAndClose"]', STATUS = '[data-host="sync-status"]', TOLD = '[data-host-screen="queued"]';
/** What a server with no field key answers: a heavy one's request is on the list, a light one can't be kept */
const noKey = (r: import('@playwright/test').Route) => r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, reason: r.request().postDataJSON().moodId === 'heavy' ? 'request_kept' : 'not_kept' }) });
/** one try by itself: the clock goes on once, and its answer is here, and dealt with, before it may go on again */
const nextTry = async (page: Page, wait: number) => { const answer = page.waitForResponse((r) => r.url().endsWith('/api/checkin')); await page.clock.runFor(wait); await (await answer).finished(); await page.waitForTimeout(300); };
const openCheckin = async (page: Page) => { const me = page.waitForResponse((r) => r.url().endsWith('/api/me')); await page.goto('/?screen=home&overlay=checkin'); await me; };

test('L942: the heaviest mood could not be saved, but its request is with the team: he is told both, never "no connection", and it is taken back once it is saved', async ({ page }) => {
  await join(page);
  await page.clock.install();
  let broken = true; await page.route('**/api/checkin', (r) => (broken ? noKey(r) : r.continue()));
  await openCheckin(page);
  await page.locator(MOOD).first().click();
  await expect(page.locator('body'), 'on the help card itself').toContainText('Your request is in the list the on-call team works through. Nobody has been alerted, and it may not be read soon. If you need someone now, use a number above.');
  await expect(page.locator('body'), 'the check-in itself is not in any list').not.toContainText('Your check-in is in the list');
  await page.locator('[data-action="back"]').click(); // the notice never covers the numbers: it waits until he leaves them
  const told = page.locator(TOLD);
  await expect(told).toContainText('Your request is in the list the on-call team works through.');
  await expect(told).toContainText('It stays on this phone. We try again each time you open Home.');
  await expect(told.getByRole('heading')).toHaveText('Your check-in');
  await expect(page.locator(STATUS)).toContainText('The fault is on our side.');
  await expect(page.locator('body')).not.toContainText(/no connection|Not sent|when there is signal/);
  await told.getByRole('button', { name: 'OK', exact: true }).click();
  await expect(page.locator(STATUS)).toContainText('Your check-in is saved on this phone, not sent yet. The fault is on our side. We try again each time you open Home.');
  // tried again by itself: told once, not at every try
  let again = page.waitForResponse((r) => r.url().endsWith('/api/checkin')); await page.clock.runFor(11_000); await again;
  await expect(page.locator(STATUS)).toContainText('The fault is on our side.'); await expect(told).toHaveCount(0);
  broken = false; again = page.waitForResponse((r) => r.url().endsWith('/api/checkin')); await page.clock.runFor(61_000);
  expect((await again).status()).toBe(200);
  await expect(page.locator(STATUS)).not.toContainText('The fault is on our side.');
});

test('L942: saved by a later try while he is still at the numbers: the line that it could not be saved never shows', async ({ page }) => {
  await join(page);
  await page.clock.install();
  let tries = 0; await page.route('**/api/checkin', (r) => (tries++ ? r.continue() : noKey(r)));
  await openCheckin(page);
  await page.locator(MOOD).first().click();
  await expect(page.locator('body')).toContainText('Your request is in the list');
  const again = page.waitForResponse((r) => r.url().endsWith('/api/checkin') && r.status() === 200); await page.clock.runFor(11_000); await again;
  await page.waitForTimeout(300);
  await page.locator('[data-action="back"]').click();
  await expect(page.locator(TOLD)).toHaveCount(0);
});

test('L942: a light one the server can not keep: the fault is ours, his signal is not blamed', async ({ page }) => {
  await join(page);
  await page.route('**/api/checkin', noKey);
  await openCheckin(page);
  await page.locator(MOOD).nth(2).click();
  await expect(page.locator(TOLD)).toContainText('Your check-in is saved on this phone, not sent yet. The fault is on our side. We try again each time you open Home.');
  await expect(page.locator('body')).not.toContainText(/no connection|signal\./);
});

test('L942: one that can not be kept does not hold back what is behind it: a heavy one\'s request still goes, and he is told', async ({ page }) => {
  await join(page);
  await page.route('**/api/checkin', (r) => r.abort());
  for (const face of [2, 0]) { await openCheckin(page); await page.locator(MOOD).nth(face).click(); await expect(page.locator(STATUS)).toHaveCount(1); await page.waitForTimeout(500); }
  const asked: string[] = []; await page.unroute('**/api/checkin'); await page.route('**/api/checkin', (r) => { asked.push(r.request().postDataJSON().moodId); return noKey(r); });
  await page.goto('/?screen=home');
  await expect(page.locator(TOLD)).toContainText('Your request is in the list the on-call team works through.');
  expect(asked.slice(0, 2)).toEqual(['okay', 'heavy']);
  // both are still here, and land once the server can keep them
  await page.unroute('**/api/checkin'); const landed: number[] = []; page.on('response', (r) => { if (r.url().endsWith('/api/checkin')) landed.push(r.status()); });
  await page.goto('/?screen=home'); await expect.poll(() => landed).toEqual([200, 200]);
});

test('L942: a phone that can not keep it either says so, and still says that his request is with the team', async ({ page }) => {
  await join(page);
  await page.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { get() { throw new Error('refused'); } }); });
  await page.route('**/api/checkin', noKey);
  await openCheckin(page);
  await page.locator(MOOD).first().click();
  await expect(page.locator('body')).toContainText('Your request is in the list');
  await page.locator('[data-action="back"]').click();
  const told = page.locator(TOLD);
  await expect(told).toContainText('Your request is in the list the on-call team works through.');
  await expect(told).toContainText('This phone could not keep it either.');
  await expect(told).not.toContainText(/Not saved\. Try again later|It stays on this phone/);
  await openCheckin(page);
  await page.locator(MOOD).nth(2).click();
  await expect(told).toContainText('Not saved: the fault is on our side. Try again later.');
});

test('L942: nobody could keep it: every tap is its own check-in, so a second heavy one that day raises its own request, whoever took the first', async ({ page }) => {
  await join(page);
  await page.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { get() { throw new Error('refused'); } }); });
  const sent: { moodId: string; clientRef: string }[] = []; await page.route('**/api/checkin', (r) => { sent.push(r.request().postDataJSON()); return noKey(r); });
  await openCheckin(page);
  const tap = async (face: number, n: number) => { await page.locator(MOOD).nth(face).click(); await expect.poll(() => sent.length).toBe(n); if (face === 0) await page.locator('[data-action="back"]').click(); await page.locator(TOLD).getByRole('button', { name: face === 0 ? 'OK' : 'Sharp' }).click(); await page.locator('[data-action="openCheckin"]').first().click(); };
  await tap(0, 1); await tap(0, 2); await tap(2, 3); await tap(0, 4);
  expect(sent.map((x) => x.moodId)).toEqual(['heavy', 'heavy', 'okay', 'heavy']);
  expect(new Set(sent.map((x) => x.clientRef)).size).toBe(4);
});

test('L942: sent while he is at the numbers: the line about his request waits for him, also until the next time he opens the app, and is said once', async ({ page }) => {
  await join(page);
  await page.route('**/api/checkin', (r) => r.abort());
  await openCheckin(page); await page.locator(MOOD).first().click(); await expect(page.locator(STATUS)).toHaveCount(1); await page.waitForTimeout(500);
  await page.unroute('**/api/checkin'); await page.route('**/api/checkin', noKey);
  const asked = () => page.waitForResponse((r) => r.url().endsWith('/api/checkin'));
  let one = asked(); await page.goto('/?screen=help'); await one; await page.waitForTimeout(500);
  await expect(page.locator(TOLD), 'never over the numbers').toHaveCount(0);
  one = asked(); await page.goto('/?screen=home'); await one;
  await expect(page.locator(TOLD)).toContainText('Your request is in the list the on-call team works through.');
  await page.locator(TOLD).getByRole('button', { name: 'OK', exact: true }).click(); await page.waitForTimeout(500);
  one = asked(); await page.goto('/?screen=home'); await one; await page.waitForTimeout(500);
  await expect(page.locator(TOLD), 'he has read it').toHaveCount(0);
});

test('L942: it goes when Home is open, as the line says: not from another page', async ({ page }) => {
  await join(page);
  let broken = true; const asked: string[] = []; await page.route('**/api/checkin', (r) => { asked.push(new URL(page.url()).pathname); return broken ? noKey(r) : r.continue(); });
  await openCheckin(page); await page.locator(MOOD).nth(2).click(); await expect(page.locator(TOLD)).toContainText('each time you open Home.'); await page.waitForTimeout(500);
  broken = false; const before = asked.length; await page.goto('/better-man'); await page.waitForLoadState('networkidle'); expect(asked.length).toBe(before);
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/checkin') && r.status() === 200); await page.goto('/?screen=home'); await saved;
});

for (const later of ['has no answer', 'is stored'] as const) test(`L942: one check-in is kept for a fault on our side and a later one ${later}: opening Home still sends the first`, async ({ page }) => {
  await join(page); await page.clock.install(); let mode: 'fault' | 'later' | 'ok' = 'fault'; const stored: string[] = [], asked: string[] = [];
  await page.route('**/api/checkin', async (r) => { const ref = r.request().postDataJSON().clientRef as string; asked.push(ref); if (mode === 'ok' || (mode === 'later' && ref !== asked[0] && later === 'is stored')) { stored.push(ref); return r.continue(); } return mode === 'later' && ref !== asked[0] ? r.abort() : noKey(r); });
  const close = page.locator(TOLD).getByRole('button', { name: 'Sharp' }), first = () => asked.filter((x) => x === asked[0]).length;
  await openCheckin(page); await page.locator(MOOD).nth(2).click(); await close.click(); await page.clock.runFor(700_000); await page.waitForTimeout(300); // past the ten minutes in which a second tap is the same check-in
  await openCheckin(page); // the page is new here, with timed tries of its own: they run out one by one BEFORE the second tap, so that only opening Home can send the first
  for (const wait of [11_000, 61_000, 301_000]) { await page.waitForTimeout(300); const n = first(); await expect.poll(async () => { await page.clock.runFor(wait); return first(); }).toBe(n + 1); } // the next wait begins only once the last answer is in, which can be after this clock was moved
  await page.waitForTimeout(300); const over = first(); await page.clock.runFor(900_000); await page.waitForTimeout(300); expect(first(), 'no try of its own is left').toBe(over);
  mode = 'later'; await page.locator(MOOD).nth(3).click(); await expect.poll(() => new Set(asked).size, 'the second tap is a check-in of its own').toBe(2); await page.waitForTimeout(500); if (await close.isVisible()) await close.click();
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); const before = first(); mode = 'ok'; await page.waitForTimeout(1500);
  expect([first(), stored.includes(asked[0])], 'nothing goes by itself').toEqual([before, false]);
  await page.locator('[data-action="back"]:visible').first().click(); await expect.poll(() => stored, { timeout: 5_000 }).toContain(asked[0]);
});

test('L942: sent by another tab: this one no longer says that a check-in waits', async ({ page, context }) => {
  await join(page);
  let broken = true; await context.route('**/api/checkin', (r) => (broken ? noKey(r) : r.continue()));
  await openCheckin(page); await page.locator(MOOD).nth(2).click(); await page.locator(TOLD).getByRole('button', { name: 'Sharp' }).click(); await expect(page.locator(STATUS)).toContainText('Your check-in is saved on this phone');
  broken = false; const other = await context.newPage(), saved = other.waitForResponse((r) => r.url().endsWith('/api/checkin') && r.status() === 200); await other.goto('/?screen=home'); await saved; await other.waitForTimeout(500);
  // a switch moved there, with no signal, is all that waits now
  await context.route('**/api/consent', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await other.goto('/?screen=privacy'); await other.getByRole('switch').first().click(); await expect(other.locator(STATUS)).toHaveCount(1); await other.waitForTimeout(500);
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.locator(STATUS)).not.toContainText('Your check-in is saved on this phone');
});
for (const [what, answer] of [['our server can not take it', noKey], ['no signal', (r: Route) => r.abort()]] as const) test(`L942: he takes his yes back in another tab (${what}): this one says no more about the check-in, and never "Sent"`, async ({ page, context }) => {
  await join(page); await context.route('**/api/checkin', answer);
  await openCheckin(page); await page.locator(MOOD).nth(2).click(); await page.locator(TOLD).getByRole('button', { name: 'Sharp' }).click(); await expect(page.locator(STATUS)).toContainText(/saved on this phone/i);
  await page.evaluate((s) => { const w = window as unknown as { said: string }; w.said = ''; new MutationObserver(() => { w.said += document.querySelector(s)?.textContent ?? ''; }).observe(document.querySelector(s)!, { childList: true, characterData: true, subtree: true }); }, STATUS);
  const other = await context.newPage(); await other.goto('/?screen=privacy'); await other.waitForTimeout(500); await other.locator('[data-host-screen="queued"] button').last().click({ timeout: 2000 }).catch(() => {});
  await other.locator('[data-action="feelings.withdraw"]').click(); await other.locator('[data-action="confirmWithdrawFeelings"]').click(); await expect(other.locator('.feelings .state')).toContainText('Withdrawn');
  await page.bringToFront(); await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('online')); });
  await expect(page.locator(STATUS)).toHaveText(''); await page.waitForTimeout(500); expect(await page.evaluate(() => (window as unknown as { said: string }).said)).not.toMatch(/Sent/);
});

test('L942: kept by an earlier page: tried again for a few minutes here too, and when he comes back to the app; told about his request once', async ({ page }) => {
  await join(page);
  let broken = true, asked = 0; await page.route('**/api/checkin', (r) => { asked++; return broken ? noKey(r) : r.continue(); });
  await openCheckin(page);
  await page.locator(MOOD).first().click();
  await expect(page.locator('body')).toContainText('Your request is in the list');
  await page.waitForTimeout(500);
  await page.clock.install();
  asked = 0; await page.goto('/?screen=home');
  await expect(page.locator(STATUS)).toContainText('The fault is on our side. We try again');
  await expect.poll(() => asked).toBe(1); await expect(page.locator(TOLD), 'it waited behind the numbers, and he left from there').toContainText('Your check-in could not be saved'); await page.locator(TOLD).getByRole('button', { name: 'OK', exact: true }).click();
  await page.waitForTimeout(300); for (const [wait, n] of [[11_000, 2], [61_000, 3], [301_000, 4]]) { await nextTry(page, wait); expect(asked, 'no tap, no reload').toBe(n); }
  const after = asked; await page.clock.runFor(900_000); await page.waitForTimeout(300); expect(asked, 'the tries end').toBe(after);
  broken = false;
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/checkin') && r.status() === 200);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await saved;
  await expect(page.locator(STATUS)).not.toContainText('The fault is on our side.');
});

test('L942: the line about his request does not count as read while the phone shows something else; it does once he is back', async ({ page }) => {
  await join(page); await page.route('**/api/checkin', noKey); await openCheckin(page); await page.locator(MOOD).first().click(); await expect(page.locator('body')).toContainText('Your request is in the list'); await page.waitForTimeout(500);
  await page.addInitScript(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => sessionStorage.getItem('synth-away') ?? 'visible' }); }); await page.evaluate(() => sessionStorage.setItem('synth-away', 'hidden'));
  for (const _ of [1, 2]) { await page.goto('/?screen=home'); await expect(page.locator(TOLD)).toContainText('Your request is in the list'); await page.waitForTimeout(500); }
  await page.evaluate(() => { sessionStorage.setItem('synth-away', 'visible'); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(500);
  const tried = page.waitForResponse((r) => r.url().endsWith('/api/checkin')); await page.goto('/?screen=home'); await tried; await expect(page.locator(STATUS)).toContainText('The fault is on our side.'); await expect(page.locator('body')).not.toContainText('Your request is in the list');
});

test('L942: "the fault is on our side" is said of a check-in only, and only while it is so', async ({ page }) => {
  await join(page);
  await page.clock.install();
  let mode: 'ours' | 'gone' = 'ours'; await page.route('**/api/checkin', (r) => (mode === 'ours' ? noKey(r) : r.abort()));
  await openCheckin(page);
  await page.locator(MOOD).nth(2).click();
  await expect(page.locator(TOLD)).toContainText('The fault is on our side.');
  await page.locator(TOLD).getByRole('button', { name: 'Sharp' }).click();
  await expect(page.locator(STATUS)).toContainText('The fault is on our side.');
  mode = 'gone'; await page.locator('[data-action="openCheckin"]').first().click(); await page.locator(MOOD).nth(2).click();
  await expect(page.locator(TOLD), 'the last one failed for no signal').toContainText(/no connection/);
  await page.locator(TOLD).getByRole('button', { name: 'Sharp' }).click();
  await expect(page.locator(STATUS)).toContainText('It goes when there is signal.');
});

test('L942: the page that lists what waits promises no signal for a fault of ours', async ({ page }) => {
  await join(page);
  await page.route('**/api/checkin', noKey);
  await openCheckin(page);
  await page.locator(MOOD).nth(2).click();
  await expect(page.locator(TOLD)).toContainText('saved on this phone');
  await page.goto('/settings/waiting');
  await expect(page.locator('main li')).toHaveCount(1); await expect(page.locator('main')).toContainText('What is here goes when there is signal and MCSA can take it.');
  await expect(page.locator('main')).not.toContainText(/needs signal|only needs/);
});

const HELP = '/api/crisis/tickets';
test('L942: his request for a person and his heavy check-in both waited, and the server has no key: he reads that the request has arrived, and only then about the check-in', async ({ page }) => {
  await join(page); await page.evaluate(async () => { await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: true }) }); });
  await page.route('**/api/checkin', (r) => r.abort()); await page.route('**' + HELP, (r) => r.abort());
  await openCheckin(page); await page.locator(MOOD).first().click(); await page.locator('[data-host="help-not-safe"] button').click(); await expect(page.locator('[data-host="ticket-status"]')).toContainText('Saved on this phone'); await page.waitForTimeout(500);
  await page.unroute('**' + HELP); await page.unroute('**/api/checkin'); await page.route('**/api/checkin', noKey); await page.clock.install();
  const kept = page.waitForResponse((r) => r.url().endsWith('/api/checkin')); await page.goto('/?screen=home'); await kept; await page.waitForTimeout(300);
  await expect(page.locator(TOLD)).toContainText('has reached the on-call team'); await expect(page.locator(TOLD)).not.toContainText('Nobody has been alerted');
  await page.locator(TOLD).getByRole('button').first().click(); await page.goto('/?screen=home'); await expect(page.locator(TOLD), 'at the next try').toContainText('Your check-in could not be saved');
});
test('L942: a professional has taken his request while he was at the numbers: "nobody has been alerted" is not said any more, on the card nor after it', async ({ page }) => {
  await join(page); await page.clock.install(); let taken = false; await page.route('**/api/checkin', (r) => (taken ? r.fulfill({ status: 503, json: { ok: false, reason: 'not_kept' } }) : noKey(r)));
  await openCheckin(page); await page.locator(MOOD).first().click(); await expect(page.locator('body')).toContainText('Nobody has been alerted'); await page.waitForTimeout(500);
  taken = true; const again = page.waitForResponse((r) => r.url().endsWith('/api/checkin')); await page.clock.runFor(11_000); await again;
  await expect(page.locator('body')).not.toContainText('Nobody has been alerted'); await page.locator('[data-action="back"]').click(); await expect(page.locator(TOLD)).toContainText('Your check-in is saved on this phone, not sent yet. The fault is on our side.'); await expect(page.locator(TOLD)).not.toContainText('Nobody has been alerted'); await expect(page.locator(TOLD).getByRole('button')).toHaveText(['See the help numbers', 'OK']);
});
test('L942: a light one that can not be kept takes nothing from what is true of the heavy one', async ({ page }) => {
  await join(page); await page.clock.install(); await page.route('**/api/checkin', noKey);
  await openCheckin(page); await page.locator(MOOD).nth(2).click(); await page.locator(TOLD).getByRole('button', { name: 'Sharp' }).click(); await page.locator('[data-action="openCheckin"]').first().click(); await page.locator(MOOD).first().click(); await expect(page.locator('body')).toContainText('Nobody has been alerted'); await page.waitForTimeout(500);
  const again = page.waitForResponse((r) => r.url().endsWith('/api/checkin') && r.request().postDataJSON().moodId === 'okay'); await page.clock.runFor(11_000); await again; await page.waitForTimeout(500);
  await expect(page.locator('body')).toContainText('Nobody has been alerted'); await page.locator('[data-action="back"]').click(); await expect(page.locator(TOLD)).toContainText('Your request is in the list');
});
test('L942: the timed tries are over: opening Home from inside the app tries again, as the line says', async ({ page }) => {
  await join(page); await page.clock.install(); let broken = true, asked = 0; await page.route('**/api/checkin', (r) => { asked++; return broken ? noKey(r) : r.continue(); });
  await openCheckin(page); await page.locator(MOOD).nth(2).click(); await page.locator(TOLD).getByRole('button', { name: 'Sharp' }).click(); await page.waitForTimeout(300);
  for (const wait of [11_000, 61_000, 301_000]) { const n = asked; await nextTry(page, wait); expect(asked).toBe(n + 1); }
  const away = page.locator('[data-action="tb.go"]', { hasText: /help/i }).first(), back = page.locator('[data-action="back"]:visible').first(), n = asked;
  await away.click(); await back.click(); await expect.poll(() => asked).toBe(n + 1); await expect(page.locator(STATUS)).toContainText('The fault is on our side. We try again each time you open Home.'); await page.waitForTimeout(300);
  broken = false; const saved = page.waitForResponse((r) => r.url().endsWith('/api/checkin') && r.status() === 200); await away.click(); await back.click(); await saved; await expect(page.locator(STATUS)).not.toContainText('The fault is on our side.');
});
for (const [what, status, json] of [['an error', 500, { ok: false, reason: 'error' }], ['"busy"', 503, { ok: false, reason: 'busy' }]] as const) test(`L942: our server answers with ${what}: his signal is not blamed, also after the next try, and it is tried again by itself`, async ({ page }) => {
  await join(page); await page.clock.install(); let asked = 0; await page.route('**/api/checkin', (r) => { asked++; return r.fulfill({ status, json }); });
  await openCheckin(page); await page.locator(MOOD).nth(2).click(); await expect(page.locator(TOLD)).toContainText('The fault is on our side.'); await expect(page.locator('body')).not.toContainText(/no connection|there is signal/); await page.locator(TOLD).getByRole('button', { name: 'Sharp' }).click();
  await page.waitForTimeout(300); await page.clock.runFor(11_000); await expect.poll(() => asked).toBe(2); await page.waitForTimeout(300); await expect(page.locator(STATUS)).toContainText('The fault is on our side.');
});
const HEAVY_BUTTONS = ['See the help numbers', 'OK'], buttons = (page: Page) => page.locator(TOLD).getByRole('button').allInnerTexts();
for (const [what, answer, said, buttonsThen] of [
  ['an error of ours', (r: Route) => r.fulfill({ status: 500, json: { ok: false, reason: 'error' } }), 'The fault is on our side.', HEAVY_BUTTONS],
  ['no signal', (r: Route) => r.abort(), 'no connection', HEAVY_BUTTONS],
  ['a session that has ended', (r: Route) => r.fulfill({ status: 401, json: { ok: false, reason: 'signed_out', helpUrl: '/help' } }), "you're signed out", ['See the help numbers', 'Sign in', 'OK']],
  ['his yes is not there', (r: Route) => r.fulfill({ status: 403, json: { ok: false, reason: 'consent_required' } }), 'Not saved. Check what you said yes to', HEAVY_BUTTONS],
  ['another man signed in now', (r: Route) => r.fulfill({ status: 409, json: { ok: false, reason: 'queued_by_someone_else' } }), 'someone else is signed in', HEAVY_BUTTONS]
] as const) test(`L942: the heaviest face, and ${what}: the numbers first, and no button with the name of the good face`, async ({ page }) => {
  await join(page); await page.route('**/api/checkin', answer); await openCheckin(page); await page.locator(MOOD).first().click(); await page.waitForTimeout(500);
  await page.locator('[data-action="back"]').click(); await expect(page.locator(TOLD)).toContainText(said); expect(await buttons(page)).toEqual(buttonsThen);
  // a lighter one after it has its own buttons again
  await page.locator(TOLD).getByRole('button', { name: 'OK' }).click(); await page.locator('[data-action="openCheckin"]').first().click(); await page.locator(MOOD).nth(2).click(); await expect(page.locator(TOLD)).toContainText(said); expect((await buttons(page))[0]).toBe('Sharp');
});
test('L942: the heaviest face, an error of ours, and a phone that keeps nothing: the same plain buttons', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { get() { throw new Error('refused'); } }); });
  await join(page); await page.route('**/api/checkin', (r) => r.fulfill({ status: 500, json: { ok: false, reason: 'error' } })); await openCheckin(page); await page.locator(MOOD).first().click(); await page.waitForTimeout(500);
  await page.locator('[data-action="back"]').click(); await expect(page.locator(TOLD)).toContainText('Not saved: the fault is on our side.'); expect(await buttons(page)).toEqual(HEAVY_BUTTONS);
});
test('L942: kept with no signal, and then our server can not take it: the notice no longer speaks of his connection', async ({ page }) => {
  await join(page); let cut = true; await page.route('**/api/checkin', (r) => (cut ? r.abort() : noKey(r)));
  await openCheckin(page); await page.locator(MOOD).nth(2).click(); await expect(page.locator(TOLD)).toContainText('no connection'); await page.waitForTimeout(300);
  cut = false; await page.evaluate(() => dispatchEvent(new Event('online'))); await expect(page.locator(TOLD)).toContainText('The fault is on our side.'); await expect(page.locator(TOLD)).not.toContainText('no connection');
});
