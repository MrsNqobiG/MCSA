import { test, expect, type Page } from '@playwright/test';

/**
 * G1 (gap report, 30 Sep; the approved device-storage policy, Gate 0.5) — the phone half of the
 * offline queue, driven through the mock-up's own controls:
 *  - a consent switch or a check-in with no signal is KEPT, encrypted, and he is told it was not
 *    sent (never shown as sent);
 *  - the next app open with signal sends it, and the server then holds it;
 *  - what sits on the phone is ciphertext (the purpose / mood never readable in storage);
 *  - log-out wipes the queue and its key.
 * The server half is tests/tier1/offline-queue.test.ts. Needs a database: skips loudly elsewhere.
 */
const call = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: res.status, json: await res.json().catch(() => null) };
  }, [path, body] as const);

async function join(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = 'oq_' + Math.random().toString(36).slice(2, 10);
  const su = await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  expect(su.status).toBe(200);
}

/** the server's view, asked from outside the (possibly offline) browser, with his session cookie */
// L77: a fresh connection each time — reusing a kept-alive socket the server had just closed gave ECONNRESET
// on Firefox (the test's own out-of-band request, not the browser's)
const server = async (page: Page, path: string) => (await page.request.get(path, { headers: { connection: 'close' } })).json();

async function open(page: Page, query: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/' + query)]);
  await page.waitForTimeout(300);
}

/** what the queue holds, read without creating the database if it is absent */
const queue = (page: Page) =>
  page.evaluate(async () => {
    const dbs = (await indexedDB.databases?.()) ?? [];
    if (!dbs.some((d) => d.name === 'mcsa-queue')) return { exists: false, n: 0, bytes: '' };
    return await new Promise<{ exists: boolean; n: number; bytes: string }>((resolve) => {
      const r = indexedDB.open('mcsa-queue');
      r.onsuccess = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('items')) { db.close(); resolve({ exists: true, n: 0, bytes: '' }); return; }
        const g = db.transaction('items').objectStore('items').getAll();
        g.onsuccess = () => {
          const items = g.result as { ct: Uint8Array }[];
          resolve({ exists: true, n: items.length, bytes: items.map((i) => Array.from(i.ct, (c) => String.fromCharCode(c)).join('')).join('|') });
          db.close();
        };
      };
    });
  });

test('consent switch with no signal: kept encrypted on the phone, he is told, and it lands on the next open', async ({ page, context }) => {
  await join(page);
  await open(page, '?screen=privacy');
  const switches = page.locator('[data-action="c.toggle"]');
  await expect(switches).toHaveCount(4);

  await context.setOffline(true);
  await switches.nth(2).click(); // Research: off → on, with no connection
  const panel = page.locator('[data-host-screen="queued"]');
  await expect(panel).toContainText('Saved on this phone, not sent yet');
  const q = await queue(page);
  expect(q.n).toBe(1);
  expect(q.bytes).not.toMatch(/research|consent|purpose|granted/); // ciphertext only

  expect((await server(page, '/api/consent')).consents.research).toBe(false); // not sent — and not pretended
  await context.setOffline(false);
  await open(page, '?screen=privacy'); // the next open with signal (the online event may beat it; either path sends it)
  await expect.poll(async () => (await call(page, '/api/consent')).json.consents.research).toBe(true);
  await expect.poll(async () => (await queue(page)).n).toBe(0); // L744: the phone clears its copy only once the server's answer reaches it, a moment after the server has it
  await expect(page.locator('[data-host-screen="queued"]')).toHaveCount(0);
});

test('check-in with no signal: kept, never shown as sent, and sent when signal returns (the online event, no reload)', async ({ page, context }) => {
  await join(page);
  await open(page, '?screen=home&overlay=checkin');
  await expect(page.locator('[data-screen-label="A9 Daily check-in"]')).toBeVisible();
  await context.setOffline(true);
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click(); // "Okay"
  await expect(page.locator('[data-host-screen="queued"]')).toContainText('not sent yet');
  const q = await queue(page);
  expect(q.n).toBe(1);
  expect(q.bytes).not.toMatch(/okay|moodId|checkin/);

  expect((await server(page, '/api/me')).checkedInToday).toBe(false); // not sent — and not pretended
  await context.setOffline(false); // no reload: the browser's own 'online' event sends it
  await expect.poll(async () => (await call(page, '/api/me')).json.checkedInToday).toBe(true);
  await expect.poll(async () => (await queue(page)).n).toBe(0); // L744: the phone clears its copy only once the server's answer reaches it, a moment after the server has it
});

test.describe('flush order (L92, Step-up item 2: crisis → consent → check-in)', () => {
// the request log is the page's own; the worker is off so every engine reports the page's requests the same way
test.use({ serviceWorkers: 'block' });
test('queued in the order check-in, consent: sent in the order consent, check-in', async ({ page, context }) => {
  await join(page);
  await open(page, '?screen=privacy&overlay=checkin'); // both controls on one screen: the check-in over the privacy centre
  await expect(page.locator('[data-screen-label="A9 Daily check-in"]')).toBeVisible();
  await context.setOffline(true);
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click(); // first: a check-in ("Okay")
  await expect(page.locator('[data-host-screen="queued"]')).toContainText('not sent yet');
  await page.locator('[data-host-screen="queued"] button').click(); // he dismisses the notice ("Sharp"), as he would
  await page.locator('[data-action="c.toggle"]').nth(2).click(); // then: a consent change (Research: on)
  await expect.poll(async () => (await queue(page)).n).toBe(2);
  const sent: string[] = [];
  let answer: Record<string, unknown> = {};
  page.on('request', (r) => { const p = new URL(r.url()).pathname; if (r.method() === 'POST' && (p === '/api/consent' || p === '/api/checkin')) { sent.push(p); if (p === '/api/consent') answer = r.postDataJSON(); } });
  await context.setOffline(false); // the browser's online event flushes the queue
  await expect.poll(() => sent.length).toBeGreaterThanOrEqual(2);
  expect(sent.slice(0, 2)).toEqual(['/api/consent', '/api/checkin']);
  // SG2: his answer carries its one-time reference, how long it waited, and the version of the words on his screen
  expect(answer).toMatchObject({ purpose: 'research', granted: true, queuedSeconds: expect.any(Number), clientRef: expect.stringMatching(/^[0-9a-f-]{36}$/), wordingVersion: expect.stringMatching(/^[0-9a-f]{16}$/) });
  await expect.poll(async () => (await queue(page)).n).toBe(0);
});
});

test.describe('queued writes belong to the man who made them (L94; pre-mortem B3, Amendment 02 Phase 1 item 14)', () => {
test.use({ serviceWorkers: 'block' });
test('another man signs in on the same phone before signal returns: nothing queued by the first is sent under his name', async ({ page, context }) => {
  await join(page); // man A
  await open(page, '?screen=privacy&overlay=checkin');
  await context.setOffline(true);
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click(); // A's check-in, kept on the phone
  await expect(page.locator('[data-host-screen="queued"]')).toContainText('not sent yet');
  expect((await queue(page)).n).toBe(1);
  // still offline, and without A logging out, man B signs up on this browser: his session cookie replaces A's,
  // while the open page still believes A is signed in (the stale-page case the server check exists for)
  const su = await page.request.post('/api/auth/signup', { data: { handle: 'oqb_' + Math.random().toString(36).slice(2, 10), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }, headers: { origin: new URL(page.url()).origin } });
  expect(su.status()).toBe(200);
  const answers: number[] = [];
  page.on('response', (r) => { if (new URL(r.url()).pathname === '/api/checkin' && r.request().method() === 'POST') answers.push(r.status()); });
  await context.setOffline(false); // the online event flushes, with B's cookie
  await expect.poll(async () => (await queue(page)).n).toBe(0); // A's item is gone from the phone…
  for (const s of answers) expect(s, 'any send of it was refused, never stored').toBe(409);
  expect((await server(page, '/api/me')).checkedInToday).toBe(false); // …and nothing landed on B's account
});
});

test.describe('with the consent endpoint faked by request routing', () => {
// L77: see slow-response.spec.ts — on WebKit a service-worker-controlled page bypasses Playwright's routing,
// so the worker is off for this test; the queue under test lives in the page, not the worker.
test.use({ serviceWorkers: 'block' });
test('log-out wipes the queue and its key (approved storage policy)', async ({ page }) => {
  await join(page);
  await open(page, '?screen=settings');
  // the consent endpoint alone is unreachable: the write is queued, and every later flush retries
  await page.route('**/api/consent', (route) => (route.request().method() === 'POST' ? route.abort('internetdisconnected') : route.continue()));
  await open(page, '?screen=privacy');
  await page.locator('[data-action="c.toggle"]').nth(2).click();
  await expect(page.locator('[data-host-screen="queued"]')).toBeVisible();
  expect((await queue(page)).n).toBe(1);

  await open(page, '?screen=settings'); // the flush on open retries, fails, keeps it
  expect((await queue(page)).n).toBe(1);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect((await queue(page)).exists).toBe(false);
});
});
