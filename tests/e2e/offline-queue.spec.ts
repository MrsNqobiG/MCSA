import { test, expect, type Page } from '@playwright/test';
import { submitForm } from './targets';
import { leftOf } from './left';
import { saysNoSignal } from './offline';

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
  await page.locator('[data-host-screen="queued"] button').first().click(); // he dismisses the notice ("Sharp"), as he would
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
test('a yes that did not count is named, each once, however many; one he has moved again since is left alone', async ({ page, context }) => {
  await join(page); await open(page, '?screen=privacy'); await context.setOffline(true);
  const flip = page.locator('[data-action="c.toggle"]'), panel = page.locator('[data-host-screen="queued"]'), sharp = async () => { await expect(panel).toBeVisible(); await panel.locator('button').first().click(); };
  await flip.nth(2).click(); await sharp(); await flip.nth(3).click(); await sharp(); await expect.poll(async () => (await queue(page)).n).toBe(2); // Research and Messages: on
  await page.route('**/api/consent', (r) => { const b = r.request().postDataJSON(); return r.fulfill({ json: { ok: true, consents: { [b.purpose]: false } } }); });
  await context.setOffline(false);
  await expect(panel).toContainText('A yes you gave on this phone was not taken. Still off: Research, Messages from us. Turn it on again if you still want it.');
  expect((await panel.innerText()).match(/was not taken/g)).toHaveLength(1); await expect(panel.getByRole('heading')).toHaveText('Not taken'); await panel.locator('button').first().click();
  // the answer to a yes that waited comes late: by then he has said no and yes again, and the last one is what counts
  await page.unroute('**/api/consent'); await context.setOffline(true); await flip.nth(2).click(); await sharp(); await expect.poll(async () => (await queue(page)).n).toBe(1);
  let late: (() => void) | undefined; await page.route('**/api/consent', async (r) => { const b = r.request().postDataJSON(), waited = 'queuedSeconds' in b; if (waited) await new Promise<void>((ok) => { late = ok; }); return r.fulfill({ json: { ok: true, consents: { [b.purpose]: waited ? false : b.granted } } }); });
  await context.setOffline(false); await expect.poll(() => !!late).toBe(true); await flip.nth(2).click(); await flip.nth(2).click(); await page.waitForTimeout(300); late!();
  await page.waitForTimeout(500); await expect(panel).toHaveCount(0); await expect(flip.nth(2)).toHaveAttribute('aria-checked', 'true');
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
  expect(await leftOf(page, /^mcsa-queue$/)).toEqual([]);
});
});

test.describe('our server refuses it: never shown as saved, never lost (F40)', () => {
  const NOTICE = '[data-host-screen="queued"]';
  async function signIn(page: Page, handle: string) {
    await page.goto('/signin');
    await page.fill('input[name="handle"]', handle);
    await page.fill('input[name="passphrase"]', 'correct horse battery');
    await submitForm(page, page.locator('form:has(input[name="handle"]) button').first());
    await expect.poll(async () => (await me(page)).handle).toBe(handle);
  }
  /** the session ends on the server while this page stays open: the 12-hour end, or signed out from another phone */
  const endSession = (page: Page) => call(page, '/api/auth/signout', {});
  const me = async (page: Page) => (await server(page, '/api/me'));

  test('signed out elsewhere, then a check-in: he is told, it is kept, and it goes when he signs in again', async ({ page }) => {
    await join(page);
    const handle = (await me(page)).handle;
    await open(page, '?screen=home&overlay=checkin');
    await endSession(page);
    await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
    await expect(page.locator(NOTICE)).toContainText("you're signed out");
    await expect(page.locator(NOTICE)).not.toContainText('no connection');
    await expect(page.locator(NOTICE).getByRole('button', { name: 'Sign in' })).toBeVisible();
    await expect(page.locator(NOTICE).getByRole('button', { name: 'See the help numbers' })).toBeVisible();
    expect((await queue(page)).n).toBe(1);
    await page.locator(NOTICE).getByRole('button', { name: 'Sharp' }).click();
    await expect(page.locator('[data-host="sync-status"]')).toContainText('sign in');
    await signIn(page, handle);
    await open(page, '?screen=home');
    await expect.poll(async () => (await me(page)).checkedInToday).toBe(true);
    await expect.poll(async () => (await queue(page)).n).toBe(0);
  });

  test('the heaviest face while signed out: the numbers at once, and under them that nothing was sent', async ({ page }) => {
    // a slow phone: the line comes first and must not wait for the copy to be kept (F60)
    await page.addInitScript(() => { const s = crypto.subtle, real = s.encrypt.bind(s); s.encrypt = async (...a) => { await new Promise((r) => setTimeout(r, 400)); return real(...a); }; });
    await join(page);
    await open(page, '?screen=home&overlay=checkin');
    await endSession(page);
    await page.locator('[data-action="m.pickAndClose"]').first().click(); // "heavy"
    await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
    await expect(page.locator('[data-host="ticket-status"]')).toContainText("Not sent: you're signed out");
    await expect.poll(async () => (await queue(page)).n).toBe(1); // and the copy is kept a moment later
  });

  test('taking back a yes while signed out: told it has not reached us, kept, and it lands when he signs in again', async ({ page }) => {
    await join(page);
    const handle = (await me(page)).handle;
    await open(page, '?screen=privacy');
    await endSession(page);
    await page.locator('[data-action="c.toggle"]').nth(1).click(); // Crisis features: on -> off
    await expect(page.locator(NOTICE)).toContainText("Not sent: you're signed out");
    expect((await queue(page)).n).toBe(1);
    await signIn(page, handle);
    await open(page, '?screen=privacy');
    await expect.poll(async () => (await server(page, '/api/consent')).consents.crisis_features).toBe(false);
  });

  test('a shared phone: another man has signed in since; the check-in is never saved as his', async ({ page }) => {
    await join(page);
    await open(page, '?screen=home&overlay=checkin');
    await endSession(page);
    const other = 'oq_' + Math.random().toString(36).slice(2, 10);
    expect((await call(page, '/api/auth/signup', { handle: other, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
    await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
    await expect(page.locator(NOTICE)).toContainText('someone else is signed in');
    await page.locator(NOTICE).getByRole('button', { name: 'See the help numbers' }).click();
    await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
    expect((await me(page)).checkedInToday).toBe(false);
    await open(page, '?screen=home');
    await page.waitForTimeout(800);
    expect((await me(page)).checkedInToday, 'nor on the next open').toBe(false);
  });

  for (const [what, status, body, line, kept] of [
    ['too many requests', 429, { ok: false, reason: 'rate_limited' }, 'not sent yet', 1],
    ['our server is busy', 503, { ok: false, reason: 'busy' }, 'not sent yet. It goes when you open the app and MCSA can be reached', 1], // never "no connection"
    ['a proxy page', 404, null, 'not sent yet', 1],
    ['his yes to health data is off', 403, { ok: false, reason: 'consent_required' }, 'Not saved', 0]
  ] as const) test(`a check-in answered with ${status} (${what}) is never shown as saved`, async ({ page }) => {
    await join(page);
    await open(page, '?screen=home&overlay=checkin');
    await page.route('**/api/checkin', (r) => r.fulfill(body ? { status, contentType: 'application/json', body: JSON.stringify(body) } : { status, contentType: 'text/html', body: '<h1>nope</h1>' }));
    await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
    await expect(page.locator(NOTICE)).toContainText(line);
    expect((await queue(page)).n).toBe(kept);
  });

  // Supervisor review of PR 30. A slow start: the page does not know who he is yet. Nothing may be refused as "someone else's".
  for (const [what, screen, tap, saved] of [
    ['an ordinary check-in', '?screen=home&overlay=checkin', (p: Page) => p.locator('[data-action="m.pickAndClose"]').nth(2).click(), async (p: Page) => (await me(p)).checkedInToday === true],
    ['the heaviest face', '?screen=home&overlay=checkin', (p: Page) => p.locator('[data-action="m.pickAndClose"]').first().click(), async (p: Page) => (await me(p)).checkedInToday === true],
    ['a withdrawal', '?screen=privacy', (p: Page) => p.locator('[data-action="c.toggle"]').nth(1).click(), async (p: Page) => (await server(p, '/api/consent')).consents.crisis_features === false]
  ] as const) {
    test(`a slow start, then ${what}: saved as his, never "someone else"`, async ({ page }) => {
      await join(page);
      let release!: () => void;
      const gate = new Promise<void>((r) => { release = r; });
      await page.route('**/api/me', async (r) => { await gate; await r.continue(); });
      await page.goto('/' + screen);
      await tap(page);
      const answered = page.waitForResponse((r) => /\/api\/(checkin|consent)$/.test(r.url()) && r.request().method() === 'POST');
      release();
      expect((await answered).status()).toBe(200);
      expect(await saved(page)).toBe(true);
      await expect(page.locator(NOTICE)).toHaveCount(0);
    });
    test(`the start-up check fails, then ${what}: told it was not sent, never "someone else", never shown as saved`, async ({ page }) => {
      await join(page);
      await page.route('**/api/me', (r) => r.fulfill({ status: 503, body: 'down' }));
      await open(page, screen);
      await tap(page);
      if (what === 'the heaviest face') { await expect(page.locator('a[href^="tel:"]').first()).toBeVisible(); await page.locator('[data-action="back"]').first().click(); }
      await expect(page.locator(NOTICE)).toContainText('could not check it is you');
      await expect(page.locator(NOTICE)).not.toContainText('no connection'); // our own server said 503
      await expect(page.locator('body')).not.toContainText('Checked in. See you tomorrow');
    });
  }

  test('no answer in 12 seconds: kept, and never blamed on his connection', async ({ page }) => {
    await join(page);
    await page.clock.install();
    await open(page, '?screen=home&overlay=checkin');
    await page.route('**/api/checkin', () => {}); // never answers
    const asked = page.waitForRequest((r) => r.url().endsWith('/api/checkin') && r.method() === 'POST');
    await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
    await asked;
    await page.clock.runFor(12_500);
    await expect(page.locator(NOTICE)).toContainText("Saved on this phone. We can't tell if it was sent yet. It goes again when you open the app and MCSA can be reached.");
    await expect(page.locator(NOTICE)).not.toContainText('no connection');
  });

  test('it arrived and the answer was lost: nowhere on the page is it called "not sent"; a definite no from us later is still "not sent"', async ({ page }) => {
    await join(page); await open(page, '?screen=home&overlay=checkin');
    await page.route('**/api/checkin', async (r) => { if (r.request().method() === 'POST') { await r.fetch(); await r.abort(); } else await r.continue(); });
    await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
    await expect(page.locator(NOTICE)).toContainText("We can't tell if it was sent yet"); await expect(page.locator('[data-host="sync-status"]')).toContainText("We can't tell if it was sent yet");
    await expect(page.locator('body')).not.toContainText(/not sent|hasn't been sent/i);
    await page.goto('/settings/waiting'); await expect(page.locator('main li')).toHaveCount(1); await expect(page.locator('main')).not.toContainText(/not sent|hasn't been sent|doesn't have/i);
  });

  test('a phone that keeps nothing: the same face again soon is the same check-in, and it stays "we can\'t tell"; another face, or ten minutes on, is a new one', async ({ page }) => {
    await join(page); await page.clock.install(); await open(page, '?screen=home&overlay=checkin');
    await page.evaluate(() => { IDBFactory.prototype.open = () => { throw new Error('blocked'); }; });
    const refs: string[] = []; let how: 'lost' | 'busy' = 'lost';
    await page.route('**/api/checkin', async (r) => { if (r.request().method() !== 'POST') return r.continue(); refs.push(r.request().postDataJSON().clientRef); if (how === 'busy') return r.fulfill({ status: 503, json: { ok: false, reason: 'busy' } }); if (refs.length === 1) await r.fetch(); await r.abort(); });
    const tap = async (n: number, line: string) => {
      const had = refs.length; if (!(await page.locator('[data-action="m.pickAndClose"]').first().isVisible())) await page.locator('[data-action="openCheckin"]').first().click();
      await page.locator('[data-action="m.pickAndClose"]').nth(n).click(); await expect.poll(() => refs.length).toBe(had + 1);
      await expect(page.locator(NOTICE)).toContainText(line); if (line.startsWith('We')) await expect(page.locator(NOTICE).getByRole('heading')).toHaveText('Not sure');
      await page.locator(NOTICE).getByRole('button', { name: 'Sharp' }).click();
    };
    const MAYBE = "We can't tell if it was saved. Try again later.";
    await tap(2, MAYBE); how = 'busy'; await tap(2, MAYBE); expect(refs[1]).toBe(refs[0]);
    await tap(3, 'Not saved. Try again later.'); expect(refs[2]).not.toBe(refs[0]);
    how = 'lost'; await tap(2, MAYBE); await page.clock.runFor(601_000); await tap(2, MAYBE); expect(refs[4]).not.toBe(refs[3]);
  });

  test('a visitor who is not signed in taps a face: told nothing was kept, with sign-in and the numbers, never "Checked in"', async ({ page }) => {
    await open(page, '?screen=home&overlay=checkin');
    await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
    await expect(page.locator(NOTICE)).toContainText("Not saved: you're not signed in, and nothing was kept");
    await expect(page.locator(NOTICE).getByRole('button', { name: 'Sign in' })).toBeVisible();
    await page.locator(NOTICE).getByRole('button', { name: 'Sharp' }).click();
    await expect(page.locator('body')).not.toContainText('Checked in. See you tomorrow');
  });

  test('signed out, and the phone cannot keep it: not blamed on the connection', async ({ page }) => {
    await join(page);
    await open(page, '?screen=home&overlay=checkin');
    await endSession(page);
    await page.evaluate(() => { IDBFactory.prototype.open = () => { throw new Error('blocked'); }; });
    await page.locator('[data-action="m.pickAndClose"]').nth(2).click();
    await expect(page.locator(NOTICE)).toContainText("Not saved: you're not signed in, and nothing was kept");
  });
});

test('F295: something of his is sent as the app opens, and another man has signed in on this phone before MCSA answers again: that man\'s rooms and switches do not land on his open page', async ({ page }) => {
  await join(page); await open(page, '?screen=privacy');
  const switches = page.locator('[data-action="c.toggle"]'), shown = async () => (await switches.evaluateAll((all) => all.map((b) => b.getAttribute('aria-checked') ?? b.getAttribute('aria-pressed')))).join();
  await page.route('**/api/**', (r) => r.abort()); await saysNoSignal(page); await switches.nth(2).click(); await expect(page.locator('[data-host-screen="queued"]')).toContainText('Saved on this phone, not sent yet');
  await page.goto('/works-offline.html'); await page.unroute('**/api/**'); expect((await queue(page)).n, 'it waits until the app opens').toBe(1);
  let asked = 0; await page.route('**/api/me', async (r) => {
    const res = await r.fetch(), me = await res.json(); // MCSA's own answer; from the second one on it is about another man, who has every switch on
    await r.fulfill({ response: res, json: ++asked > 1 ? { ...me, handle: 'another_man', consents: Object.fromEntries(Object.keys(me.consents).map((k) => [k, true])) } : me });
  });
  await open(page, '?screen=privacy'); await expect.poll(() => asked, { message: 'it asks again once his switch has gone' }).toBeGreaterThan(1); await page.waitForTimeout(700);
  expect((await server(page, '/api/consent')).consents.research, 'his own switch went').toBe(true); expect(await shown(), 'the other man\'s switches are not on this page').not.toBe('true,true,true,true');
});
