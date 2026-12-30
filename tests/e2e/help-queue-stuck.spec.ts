import { test, expect, type BrowserContext, type Page, type Response } from '@playwright/test';
import { goTrulyOffline } from './offline';
import { NUMBERS } from './lines';

/**
 * O6 (supervisor's offline list: "Queue health for staff: an alert when queued help requests stop draining; counts and
 * ages only, never content"). A help request kept on his phone that is still unsent after a flush tells the server so in
 * ONE content-free beacon per age bucket (event, bucket, device class). With no signal nothing reaches the server and
 * nothing breaks; the numbers stay on his screen. The server half (endpoint and detector) is tests/tier1/help-queue-stuck.
 * The worker is off: these are the page's own requests. The clock is fixed so "five minutes later" needs no waiting.
 */
test.use({ serviceWorkers: 'block' });
const TICKET = '/api/crisis/tickets';
const signalBack = async (c: BrowserContext, browserName: string) => { await c.unroute('**/*'); if (browserName !== 'firefox') await c.setOffline(false); };
const BEACON = '/api/telemetry/net';
const PROXY_503 = { status: 503, contentType: 'text/html; charset=utf-8', body: '<!doctype html><title>Unavailable</title><p>Try later.</p>' };

async function joinWithCrisisConsent(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const ok = await page.evaluate(async () => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: 'hq_' + Math.random().toString(36).slice(2, 9), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status);
  expect(ok).toBe(200);
}
/** the class each project's browser should report (written out, not computed with the app's own function) */
const CLASS: Record<string, string> = { 'mobile-chrome': 'android', 'mobile-safari': 'ios' };
const flushNow = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event('online')));

test('a help request that will not drain: one beacon per age bucket, content-free; none while there is no signal', async ({ page, context, browserName }, testInfo) => {
  const device = CLASS[testInfo.project.name] ?? 'desktop';
  const base = Date.now();
  await page.clock.setFixedTime(base);
  await joinWithCrisisConsent(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  /** beacons the server answered, and their bodies. L327: the answer, not "finished": the beacon's answer is no-store
   *  and never read, so Chromium never reports it finished (it did while the browser read it into its cache) */
  const reached: Record<string, unknown>[] = [];
  page.on('response', (r: Response) => { if (new URL(r.url()).pathname === BEACON && r.request().method() === 'POST') reached.push(r.request().postDataJSON()); });
  /** gate 5: every beacon the page TRIED to send, answered or not (with the network cut nothing is answered, so `reached`
   *  alone could not fail there) */
  const tried: number[] = [];
  page.on('request', (r) => { if (new URL(r.url()).pathname === BEACON && r.method() === 'POST') tried.push(Date.now()); });

  await goTrulyOffline(context, page, browserName);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();

  // six minutes on, still no signal. The two synthetic 'online' events are fired on purpose while the network is still
  // cut: two flushes with no signal. Nothing reaches the server, nothing throws, the numbers stay, and the page tries at
  // most one beacon per flush (not a stream).
  // gate 6 (#10): counted after each flush on its own, so two beacons from one flush cannot hide behind none from the next
  await page.clock.setFixedTime(base + 6 * 60_000);
  for (const flush of ['first', 'second']) {
    const before = tried.length;
    await flushNow(page);
    await page.waitForTimeout(800);
    expect(tried.length - before, `no signal: at most one beacon tried on the ${flush} flush`).toBeLessThanOrEqual(1);
  }
  expect(reached, 'no signal: no beacon reached the server (this checks the cut)').toEqual([]);
  await expect(page.locator(NUMBERS).first()).toBeVisible();

  // signal back, but the help request still cannot be delivered: exactly one beacon for the 5-minute bucket
  await page.route('**' + TICKET, (route) => route.fulfill(PROXY_503));
  await signalBack(context, browserName);
  await expect.poll(() => reached.length, { timeout: 10_000 }).toBe(1);
  expect(reached[0]).toEqual({ event: 'help_queue_stuck', deviceClass: device, ageBucket: '5m' });
  await flushNow(page);
  await flushNow(page);
  await page.waitForTimeout(1500);
  expect(reached, 'the same bucket is said once: a flush per backoff tick is not a stream').toHaveLength(1);

  // two hours on, still stuck: one more, for the next bucket that has passed
  await page.clock.setFixedTime(base + 2 * 3600_000 + 60_000);
  await flushNow(page);
  await expect.poll(() => reached.length, { timeout: 10_000 }).toBe(2);
  expect(reached[1]).toEqual({ event: 'help_queue_stuck', deviceClass: device, ageBucket: '2h' });
  expect(errors).toEqual([]);
});

test('a help request that drains says nothing', async ({ page, context, browserName }) => {
  const base = Date.now();
  await page.clock.setFixedTime(base);
  await joinWithCrisisConsent(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  const beacons: string[] = [];
  page.on('request', (r) => { if (new URL(r.url()).pathname === BEACON) beacons.push(r.postData() ?? ''); });
  await goTrulyOffline(context, page, browserName);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await page.clock.setFixedTime(base + 6 * 60_000);
  const landed = page.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && r.status() === 200, { timeout: 30_000 });
  await signalBack(context, browserName);
  await landed;
  await page.waitForTimeout(1500);
  expect(beacons.filter((b) => b.includes('help_queue_stuck'))).toEqual([]);
});

test('signal comes back and the very first try still fails: it is tried once more before staff are told that it is stuck, and goes', async ({ page }) => {
  const base = Date.now(); await page.clock.setFixedTime(base); await joinWithCrisisConsent(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  const beacons: string[] = []; page.on('request', (r) => { if (new URL(r.url()).pathname === BEACON) beacons.push(r.postData() ?? ''); });
  let tries = 0, on = false; await page.route('**' + TICKET, (r) => { if (on) tries++; return on && tries > 2 ? r.continue() : r.abort(); }); // the page's own try and the queue's both fail once
  await page.locator('[data-action="crisisNotSafe"]').click(); await page.waitForTimeout(500);
  await page.clock.setFixedTime(base + 6 * 60_000); on = true;
  const landed = page.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && r.status() === 200, { timeout: 10_000 });
  await flushNow(page); await landed; await page.waitForTimeout(500);
  expect(beacons.filter((b) => b.includes('help_queue_stuck'))).toEqual([]);
});

/** pressed on an earlier visit, six minutes ago by the phone's clock, and still kept: only the queue tries it on this page */
async function keptFromBefore(page: Page) {
  const base = Date.now(); await page.clock.setFixedTime(base); await joinWithCrisisConsent(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  await page.route('**' + TICKET, (r) => r.abort()); await page.locator('[data-action="crisisNotSafe"]').click(); await page.waitForTimeout(700);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); await page.waitForTimeout(700);
  const beacons: string[] = []; page.on('request', (r) => { if (new URL(r.url()).pathname === BEACON) beacons.push(r.postData() ?? ''); });
  await page.clock.setFixedTime(base + 6 * 60_000); return () => beacons.filter((b) => b.includes('help_queue_stuck'));
}
test('the line comes back a moment after the phone says so: the queue waits before its second try, so staff are told nothing', async ({ page }) => {
  const stuck = await keptFromBefore(page); const at: number[] = [];
  await page.unroute('**' + TICKET); await page.route('**' + TICKET, (r) => { at.push(Date.now()); return at.length === 1 ? r.abort() : r.continue(); });
  const landed = page.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.status() === 200, { timeout: 10_000 });
  await flushNow(page); await landed; await page.waitForTimeout(500); expect(at).toHaveLength(2); expect(at[1] - at[0]).toBeGreaterThanOrEqual(1900); expect(stuck()).toEqual([]);
});
test('nobody could check who he is, and the first check after signal comes back fails too: staff are told only if the timed check that follows fails as well', async ({ page }) => {
  await keptFromBefore(page); const late = await page.evaluate(() => Date.now()); let answers = 0;
  await page.route('**/api/me', (r) => { answers++; return r.abort(); }); const beacons: string[] = []; page.on('request', (r) => { if ((r.postData() ?? '').includes('help_queue_stuck')) beacons.push(r.url()); });
  await page.clock.setFixedTime(late - 6 * 60_000); await page.goto('/?screen=home'); await expect.poll(() => answers).toBe(1); await page.waitForTimeout(700); await page.clock.setFixedTime(late);
  await flushNow(page); await expect.poll(() => answers).toBe(2); await page.waitForTimeout(1500); expect(beacons).toEqual([]);
  await expect.poll(() => beacons.length, { timeout: 40_000 }).toBe(1); expect(answers).toBeGreaterThan(2);
});
test('signal is back and his sign-in has ended meanwhile: the kept request cannot go, and staff are told once that one waits', async ({ page }) => {
  const stuck = await keptFromBefore(page); await page.context().clearCookies({ name: 'mcsa_session' }); await page.unroute('**' + TICKET);
  const no = page.waitForResponse((r) => new URL(r.url()).pathname === TICKET); await flushNow(page); expect((await no).status()).toBe(401);
  await expect.poll(() => stuck().length, { timeout: 8000 }).toBe(1); await page.waitForTimeout(1000); expect(stuck()).toHaveLength(1);
});

// The likeliest one to be stuck: his sign-in ended, so the request cannot go until he signs in again.
test('his sign-in has ended and a request is still kept: staff are told that one waits, and not whose it is', async ({ page }) => {
  const base = Date.now();
  await page.clock.setFixedTime(base);
  await joinWithCrisisConsent(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  await page.route('**' + TICKET, (r) => r.abort());
  await page.locator('[data-action="crisisNotSafe"]').click();
  // the request itself is stored, not only the database it goes in
  await expect.poll(() => page.evaluate(async () => !((await indexedDB.databases?.()) ?? []).some((d) => d.name === 'mcsa-queue') ? 0 : new Promise<number>((ok) => {
    const o = indexedDB.open('mcsa-queue');
    o.onerror = () => ok(0);
    o.onsuccess = () => { try { const c = o.result.transaction('items').objectStore('items').count(); c.onsuccess = () => { ok(c.result); o.result.close(); }; } catch { ok(0); o.result.close(); } };
  }))).toBeGreaterThan(0);
  await page.context().clearCookies({ name: 'mcsa_session' });
  await page.clock.setFixedTime(base + 6 * 60_000);
  const said = page.waitForRequest((r) => new URL(r.url()).pathname === BEACON && (r.postData() ?? '').includes('help_queue_stuck'));
  await page.goto('/?screen=home');
  expect(Object.keys((await said).postDataJSON()).sort()).toEqual(['ageBucket', 'deviceClass', 'event']);
});

// L945's own wiring in the app: nothing below fires 'online' or loads the page again. The page is simply left open.
test('the app is left open and the request will not go: it is tried again when it turns 30 minutes old, and only then is it reported', async ({ page }) => {
  await page.clock.install();
  await joinWithCrisisConsent(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  const happened: string[] = [];
  page.on('request', (r) => { const p = new URL(r.url()).pathname; if (r.method() !== 'POST') return; if (p === TICKET) happened.push('try'); if (p === BEACON) happened.push((r.postDataJSON() as { ageBucket?: string }).ageBucket ?? ''); });
  await page.route('**' + TICKET, (route) => route.fulfill(PROXY_503));
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect.poll(() => happened.includes('try')).toBe(true);
  // past every planned try (the last is at 5 minutes, give or take) and the first report
  for (let i = 0; i < 10; i++) { await page.clock.runFor(60_000); await page.waitForTimeout(100); }
  expect(happened.filter((h) => h !== 'try')).toEqual(['5m']);
  happened.length = 0;
  // the phone's store answers in real time, and has five seconds of the page's clock: near the mark the clock goes in short steps, so it can answer
  for (let i = 0; i < 17; i++) { await page.clock.runFor(60_000); await page.waitForTimeout(60); }
  for (let i = 0; i < 150; i++) { await page.clock.runFor(2_000); await page.waitForTimeout(25); }
  await expect.poll(() => happened, { timeout: 10_000 }).toEqual(['try', '30m']);
});

test('we cannot check who he is, again and again: the kept request is reported all the same', async ({ page }) => {
  await page.clock.install();
  await joinWithCrisisConsent(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  await page.route('**' + TICKET, (r) => r.fulfill(PROXY_503));
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator('[data-action="crisisNotSafe"]').or(page.locator(NUMBERS)).first()).toBeVisible();
  await page.waitForTimeout(500);
  await page.route('**/api/me', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false,"reason":"unavailable"}' }));
  await page.goto('/help'); await page.clock.fastForward(6 * 60_000);
  const said = page.waitForRequest((r) => new URL(r.url()).pathname === BEACON && (r.postData() ?? '').includes('help_queue_stuck'));
  await page.goto('/?screen=home');
  for (let i = 0; i < 4; i++) { await page.clock.runFor(10_000); await page.waitForTimeout(100); }
  expect(((await said).postDataJSON() as { ageBucket: string }).ageBucket).toBe('5m');
});
