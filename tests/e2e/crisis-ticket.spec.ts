import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';
/* `hold`: WebKit forgets a stand-in put on `indexedDB` unless something keeps hold of it, and the test would check nothing (L1418) */

/**
 * A7 "I'm not safe right now" (operator decision 23 Sep): the numbers show at once for everyone; a
 * signed-in man whose Crisis-features consent is on ALSO raises a Tier-1 ticket to the on-call
 * experts. Consent off: he is asked first. Nobody signed in: his request goes at once, without a name (operator, 23 Dec;
 * first-press-signed-out.spec.ts). Needs the database for the ticket itself.
 */
const signup = (page: Page, consents: boolean[]) => page.evaluate(async ([c]) => {
  const handle = 'a7_' + Math.random().toString(36).slice(2, 8);
  const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: c }) });
  return r.status;
}, [consents] as const);

/** The app is running. A tap before that is F63's, and has its own tests (early-not-safe.spec.ts). */
const ready = (page: Page) => expect(page.locator('html[data-ready]')).toBeAttached();

async function pressNotSafe(page: Page) {
  await page.goto('/?screen=crisis');
  await ready(page);
  const sent: Promise<number | null> = page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.request().method() === 'POST', { timeout: 4000 }).then((r) => r.status()).catch(() => null);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  return sent;
}

test('signed in with Crisis features on: numbers at once AND a Tier-1 ticket', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  expect(await signup(page, [true, true, false, false])).toBe(200);
  await page.goto('/?screen=home');
  await page.reload(); // the host reads his switches from the server on load
  expect(await pressNotSafe(page)).toBe(200);
});

// L66 (found 30 Sep): G1's first ordering marked him signed in, then flushed the offline queue, and
// only THEN loaded his real switches. The design's default has Crisis features ON, so for as long as
// the phone's storage took, a man who had switched it OFF could raise a ticket about himself — a
// ticket without his consent. Here the storage is made slow on purpose (IndexedDB answers after 3 s)
// and he presses "I'm not safe" inside that window: numbers, and NO request.
test('consent OFF + slow phone storage: never a ticket in the start-up window (L66)', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.addInitScript(() => {
    const open = indexedDB.open.bind(indexedDB);
    (globalThis as unknown as { hold: unknown }).hold = indexedDB; indexedDB.open = ((...a: Parameters<typeof indexedDB.open>) => {
      const req = open(...a);
      // the app assigns req.onsuccess; hold that handler and call it 3 s after the real success
      let handler: ((e: Event) => void) | null = null;
      Object.defineProperty(req, 'onsuccess', { configurable: true, set: (h) => { handler = h; }, get: () => handler });
      req.addEventListener('success', (e) => { setTimeout(() => handler?.call(req, e), 3000); });
      return req;
    }) as typeof indexedDB.open;
  });
  await page.goto('/');
  expect(await signup(page, [true, false, false, false])).toBe(200); // Crisis features OFF
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  await ready(page);
  await page.waitForTimeout(200); // /api/me has answered; the (slow) queue has not
  const sent = page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.request().method() === 'POST', { timeout: 2500 }).then((r) => r.status()).catch(() => null);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  expect(await sent).toBeNull();
});

// L67: the ticket decision needs to know whether he is signed in, and that takes one request. A man
// who presses "I'm not safe" before it has answered used to get the numbers and NO ticket, silently.
// Now the numbers still show at once, and the ticket decision waits for the answer. The answer is
// held back here until he has pressed, so the press always lands inside that window.
test('pressed before the sign-in check answers: numbers at once, and the ticket still goes (L67)', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  expect(await signup(page, [true, true, false, false])).toBe(200);
  let answer = () => {};
  const pressed = new Promise<void>((r) => { answer = r; });
  await page.route('**/api/me', async (route) => { await pressed; await route.continue(); });
  await page.goto('/?screen=crisis');
  await ready(page);
  const sent = page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.request().method() === 'POST', { timeout: 6000 }).then((r) => r.status()).catch(() => null);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible(); // at once — not after the check
  answer();
  expect(await sent).toBe(200);
});

test('signed in with Crisis features OFF: numbers only, no request', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  expect(await signup(page, [true, false, false, false])).toBe(200);
  await page.goto('/?screen=home');
  await page.reload();
  expect(await pressNotSafe(page)).toBeNull();
});

test('nobody signed in: the numbers at once, and a request without a name', async ({ page }) => {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  expect(await pressNotSafe(page)).toBe(200);
});
