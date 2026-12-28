import { test, expect, type Page } from '@playwright/test';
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

test('L942: the heaviest mood could not be saved, but its request is with the team: he is told both, never "no connection"', async ({ page }) => {
  await join(page);
  await page.route('**/api/checkin', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, reason: 'request_kept' }) }));
  const me = page.waitForResponse((r) => r.url().endsWith('/api/me'));
  await page.goto('/?screen=home&overlay=checkin'); await me;
  await page.locator('[data-action="m.pickAndClose"]').first().click();
  await expect(page.locator('body'), 'on the help card itself').toContainText('Your check-in is in the list the on-call team works through.');
  await page.locator('[data-action="back"]').click(); // the notice never covers the numbers: it waits until he leaves them
  const told = page.locator('[data-host-screen="queued"]');
  await expect(told).toContainText('Your request is in the list the on-call team works through.');
  await expect(told).toContainText('It stays on this phone and is sent again by itself.');
  await expect(told.getByRole('heading')).toHaveText('Your check-in');
  await expect(page.locator('body')).not.toContainText(/no connection|Not sent/);
});
