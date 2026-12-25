import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { NUMBERS } from './lines';
import { goTrulyOffline, appSaved } from './offline';

/**
 * L309 — the offline session hint (operator, 10 Nov: "Yes, build it"; OPERATOR_ANSWERS_2026-11-08.md). Written BEFORE
 * the change. With no signal when the app opens, /api/me fails and the app counted him as signed out, so "I'm not safe"
 * kept nothing: only the numbers showed. Now a signed-in man is still known on his phone, and his request is kept
 * (encrypted, offline-queue.js) and sent when signal returns. Always:
 *  - the numbers show first and never wait;
 *  - the hint holds no secret and no handle (never the session token); the server still decides on arrival;
 *  - log-out clears it; another man's sign-in deletes what was kept (L94).
 * Offline, the phone cannot know his Crisis-features switch, so he is asked in the moment (L133's question) before
 * anything is kept as his.
 * Not run on WebKit (playwright.config.ts WORKER_REQUESTS_SEEN): Playwright sees no request of a worker-controlled page
 * there. Firefox's offline mode is the abort only (offline.ts), which fires no `online` event, so there the return of
 * signal is announced with a synthetic `online` event — the event the app listens for, said plainly.
 */
test.use({ serviceWorkers: 'allow' });
const TICKET = '/api/crisis/tickets';
const STATUS = '[data-host="ticket-status"]';
const ASK = '[data-host="ask-now"]';
const SETTLE_MS = 1700; // past the app's 1.5 s bound on reading the hint, so an absence is not checked too early

async function join(page: Page, consents: boolean[]): Promise<string> {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  const handle = 'oh_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const status = await page.evaluate(async ([h, c]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: c }) })).status, [handle, consents] as const);
  expect(status).toBe(200);
  return handle;
}

/** He opens the app once with signal (the worker installs and controls the page; the start-up check answers). */
async function openOnceWithSignal(page: Page) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  const ready = await page.evaluate(async () => {
    try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(rej, 8000))]); return true; } catch { return false; }
  });
  test.skip(!ready, 'NO SERVICE WORKER (dev server?) — this test DID NOT RUN; run against npm run preview');
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.reload()]);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await appSaved(page); // G63
  await page.waitForTimeout(500); // the start-up check's own writes on the phone are done
}

/** Later, with NO signal, he opens the app again from scratch (a NEW document from the worker's cache). */
async function openWithNoSignal(context: BrowserContext, page: Page, browserName: string, screen = 'crisis') {
  await goTrulyOffline(context, page, browserName);
  await page.evaluate((s) => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = '/?screen=' + s; }, 0); }, screen);
  await expect.poll(() => page.evaluate(() => !(window as unknown as { __old?: boolean }).__old).catch(() => false), { timeout: 15_000 }).toBe(true);
}

async function backOnline(context: BrowserContext, page: Page | null, browserName: string) {
  await context.unroute('**/*');
  if (browserName !== 'firefox') await context.setOffline(false); // fires the browser's own `online` event
  else if (page) await page.evaluate(() => window.dispatchEvent(new Event('online'))); // synthetic: see the header
}

/** Tap "I'm not safe" at once (no settle): the numbers must be up within a second, before anything else is checked. */
async function tapNotSafe(page: Page) {
  const button = page.locator('[data-action="crisisNotSafe"]');
  await expect(button).toBeVisible();
  await button.click();
  await expect(page.locator(NUMBERS).first()).toBeVisible({ timeout: 1000 });
}

/** Count kept items WITHOUT creating the database (an open with no version would make an empty one). */
const keptCount = (page: Page) => page.evaluate(async () => {
  if (!((await indexedDB.databases?.()) ?? []).some((d) => d.name === 'mcsa-queue')) return 0;
  return new Promise<number>((resolve) => {
    const r = indexedDB.open('mcsa-queue');
    r.onsuccess = () => { try { const g = r.result.transaction('items').objectStore('items').count(); g.onsuccess = () => { resolve(g.result); r.result.close(); }; } catch { resolve(0); } };
    r.onerror = () => resolve(0);
  });
});
const queueExists = (page: Page) => page.evaluate(async () => ((await indexedDB.databases?.()) ?? []).some((d) => d.name === 'mcsa-queue'));

/** Everything this origin keeps in JS-readable storage, as text (CryptoKeys shown only as their type). */
const everythingStored = (page: Page) => page.evaluate(async () => {
  const out: string[] = [JSON.stringify({ ...localStorage }), JSON.stringify({ ...sessionStorage }), document.cookie];
  for (const d of (await indexedDB.databases?.()) ?? []) {
    if (!d.name) continue;
    out.push(await new Promise<string>((resolve) => {
      const r = indexedDB.open(d.name!);
      r.onerror = () => resolve('');
      r.onsuccess = async () => {
        const db = r.result; const parts: string[] = [];
        for (const s of Array.from(db.objectStoreNames)) {
          const keys = await new Promise<unknown[]>((res) => { const g = db.transaction(s).objectStore(s).getAllKeys(); g.onsuccess = () => res(g.result); g.onerror = () => res([]); });
          const vals = await new Promise<unknown[]>((res) => { const g = db.transaction(s).objectStore(s).getAll(); g.onsuccess = () => res(g.result); g.onerror = () => res([]); });
          const text = (v: unknown): string => v instanceof CryptoKey ? 'CryptoKey' : v instanceof Uint8Array ? Array.from(v, (c) => String.fromCharCode(c)).join('') : typeof v === 'object' && v ? Object.values(v).map(text).join('|') : String(v);
          parts.push(JSON.stringify(keys), vals.map(text).join('|'));
        }
        db.close(); resolve(parts.join('|'));
      };
    }));
  }
  return out.join('\n');
});

/** Hinted and offline at A7: tap, he is asked, he says Yes, and the request is kept (never "sent"). */
async function keepRequestOffline(page: Page) {
  await tapNotSafe(page);
  await expect(page.locator(ASK), 'offline, his switch is unknown: he is asked in the moment').toBeVisible();
  await page.locator('[data-action="askNowYes"]').click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await expect(page.locator(STATUS).filter({ hasText: 'Sent to the on-call team' })).toHaveCount(0);
  expect(await keptCount(page), 'kept on the phone').toBeGreaterThan(0);
}

test('signed in, no signal at start-up: numbers first, he is asked, his request is kept encrypted, and it reaches the team when signal returns', async ({ page, context, browserName }) => {
  const handle = await join(page, [true, true, false, false]);
  await openOnceWithSignal(page);
  await openWithNoSignal(context, page, browserName);
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === TICKET) posts.push(r.postData() ?? ''); });
  await keepRequestOffline(page);
  const stored = await everythingStored(page);
  expect(stored).not.toContain(handle); // not his handle, in clear, anywhere
  expect(stored).not.toMatch(/crisis|not_safe|tickets/); // the request is ciphertext only
  for (const c of await context.cookies()) expect(stored, `cookie ${c.name} is not in JS-readable storage`).not.toContain(c.value);
  // signal returns: the request goes (the server checks his session and consent), and only then "sent"
  const landed = page.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && r.status() === 200, { timeout: 30_000 });
  await backOnline(context, page, browserName);
  await landed;
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team');
  await expect.poll(() => keptCount(page), { timeout: 10_000 }).toBe(0);
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  expect(new Set(posts.map((p) => JSON.parse(p).clientRef)).size, 'one request, one ref').toBe(1);
});

test('the kept copy itself is sent as his: the app is closed offline, and he opens it again with signal (handle typed in another case)', async ({ page, context, browserName }) => {
  const handle = await join(page, [true, true, false, false]);
  await openOnceWithSignal(page);
  await openWithNoSignal(context, page, browserName);
  await keepRequestOffline(page);
  await page.close(); // the in-app attempts die with the page: only the kept copy is left
  await backOnline(context, null, browserName);
  const p2 = await context.newPage();
  // his session cookie is still there; he also signs in again through the sign-in page, typing his handle in capitals
  // (the sign-in lookup ignores case; the tag is made from the server's own spelling, case-folded)
  const landed = p2.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && r.status() === 200, { timeout: 30_000 });
  await p2.goto('/signin');
  await p2.locator('input[name="handle"]').fill(handle.toUpperCase());
  await p2.locator('input[name="passphrase"]').fill('correct horse battery');
  await p2.locator('form button').click();
  await p2.waitForURL((u) => !u.pathname.startsWith('/signin'));
  await p2.goto('/?screen=home');
  const res = await landed;
  expect(String(res.request().postDataJSON()?.queuedBy).toLowerCase(), 'the queue\'s own send, as his').toBe(handle.toLowerCase());
  await expect.poll(() => keptCount(p2), { timeout: 10_000 }).toBe(0);
});

test('his session ended before signal returned: it goes at once without his name, one request, and he is told plainly (F43)', async ({ page, context, browserName }) => {
  await join(page, [true, true, false, false]);
  await openOnceWithSignal(page);
  await openWithNoSignal(context, page, browserName);
  await keepRequestOffline(page);
  await context.clearCookies(); // his session is gone (expired, or signed out elsewhere) before the signal returns
  const answers: Promise<{ named?: boolean; ticketId?: string }>[] = [];
  page.on('response', (r) => { if (new URL(r.url()).pathname === TICKET) answers.push(r.json()); });
  await backOnline(context, page, browserName);
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team, without your name. They cannot reply', { timeout: 30_000 });
  await expect.poll(() => keptCount(page), { timeout: 10_000 }).toBe(0); // so it cannot go again under his name later
  await page.waitForTimeout(1000);
  for (const a of await Promise.all(answers)) expect(a, 'never raised as his').toEqual({ ok: true, tier: 1, named: false, line: 'sentNoReply', helpUrl: '/help' });
  await expect(page.locator(STATUS).filter({ hasText: 'Saved on this phone' })).toHaveCount(0);
  await expect(page.locator(NUMBERS).first()).toBeVisible();
});

test('another man signs in on this phone before the request is sent: it is deleted, never sent (L94)', async ({ page, context, browserName }) => {
  await join(page, [true, true, false, false]);
  await openOnceWithSignal(page);
  await openWithNoSignal(context, page, browserName);
  await keepRequestOffline(page);
  await page.close(); // the app is closed with the request kept
  await context.clearCookies(); // the first man's session is gone
  await backOnline(context, null, browserName);
  const p2 = await context.newPage();
  const tickets: number[] = [];
  p2.on('response', (r) => { if (new URL(r.url()).pathname === TICKET) tickets.push(r.status()); });
  await p2.goto('/help');
  const second = await p2.evaluate(async () => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: 'oh2_' + Math.random().toString(36).slice(2, 9), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status);
  expect(second).toBe(200);
  await Promise.all([p2.waitForResponse((r) => r.url().endsWith('/api/me')), p2.goto('/?screen=home')]); // he opens the app
  await expect.poll(() => keptCount(p2), { timeout: 10_000 }).toBe(0);
  await p2.waitForTimeout(1000);
  expect(tickets, 'the first man\'s request was never sent under the second man\'s session').toEqual([]);
});

test('he answers No: nothing is kept and nothing is sent', async ({ page, context, browserName }) => {
  await join(page, [true, true, false, false]);
  await openOnceWithSignal(page);
  await openWithNoSignal(context, page, browserName);
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === TICKET) posts.push(r.url()); });
  await tapNotSafe(page);
  await expect(page.locator(ASK)).toBeVisible();
  await page.locator('[data-action="askNowNo"]').click();
  await backOnline(context, page, browserName);
  await page.waitForTimeout(SETTLE_MS);
  expect(await keptCount(page)).toBe(0);
  expect(posts).toEqual([]);
  await expect(page.locator(NUMBERS).first()).toBeVisible();
});

test('opened at HELP with no signal: the numbers, then "I\'m not safe right now", which asks him', async ({ page, context, browserName }) => {
  await join(page, [true, true, false, false]);
  await openOnceWithSignal(page);
  await openWithNoSignal(context, page, browserName, 'help');
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  const button = page.locator('[data-host="help-not-safe"] button');
  await expect(button).toBeVisible({ timeout: 5000 });
  await button.click();
  await expect(page.locator(ASK)).toBeVisible();
});

test('the start-up check answers with an error, not "signed out": he is still known by the hint', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openOnceWithSignal(page);
  await page.route('**/api/me', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false}' }));
  await page.goto('/?screen=crisis');
  await tapNotSafe(page);
  await expect(page.locator(ASK)).toBeVisible();
});

test('after log-out, no signal at start-up: the hint went with the log-out; numbers only, nothing asked, nothing kept', async ({ page, context, browserName }) => {
  await join(page, [true, true, false, false]);
  await openOnceWithSignal(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await queueExists(page), 'log-out removed the queue database, and the hint in it').toBe(false);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await openWithNoSignal(context, page, browserName);
  await tapNotSafe(page);
  await page.waitForTimeout(SETTLE_MS);
  await expect(page.locator(ASK)).toHaveCount(0);
  expect(await keptCount(page)).toBe(0);
});

test('never signed in on this phone, no signal: numbers only, as before', async ({ page, context, browserName }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await openOnceWithSignal(page);
  await openWithNoSignal(context, page, browserName);
  await tapNotSafe(page);
  await page.waitForTimeout(SETTLE_MS);
  await expect(page.locator(ASK)).toHaveCount(0);
  expect(await keptCount(page)).toBe(0);
});
