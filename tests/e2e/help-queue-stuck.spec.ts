import { test, expect, type Page, type Request } from '@playwright/test';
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
const BEACON = '/api/telemetry/net';
const PROXY_503 = { status: 503, contentType: 'text/html; charset=utf-8', body: '<!doctype html><title>Unavailable</title><p>Try later.</p>' };

async function joinWithCrisisConsent(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const ok = await page.evaluate(async () => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: 'hq_' + Math.random().toString(36).slice(2, 9), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status);
  expect(ok).toBe(200);
}
const flushNow = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event('online')));

test('a help request that will not drain: one beacon per age bucket, content-free; none while there is no signal', async ({ page, context }) => {
  const base = Date.now();
  await page.clock.setFixedTime(base);
  await joinWithCrisisConsent(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  /** beacons that reached the server (finished), and their bodies */
  const reached: Record<string, unknown>[] = [];
  page.on('requestfinished', (r: Request) => { if (new URL(r.url()).pathname === BEACON && r.method() === 'POST') reached.push(r.postDataJSON()); });

  await context.setOffline(true);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();

  // six minutes on, still no signal: flushes run, nothing reaches the server, nothing throws, the numbers stay
  await page.clock.setFixedTime(base + 6 * 60_000);
  await flushNow(page);
  await flushNow(page);
  await page.waitForTimeout(1000);
  expect(reached, 'no signal: no beacon reached the server').toEqual([]);
  await expect(page.locator(NUMBERS).first()).toBeVisible();

  // signal back, but the help request still cannot be delivered: exactly one beacon for the 5-minute bucket
  await page.route('**' + TICKET, (route) => route.fulfill(PROXY_503));
  await context.setOffline(false);
  await expect.poll(() => reached.length, { timeout: 10_000 }).toBe(1);
  expect(reached[0]).toEqual({ event: 'help_queue_stuck', deviceClass: 'desktop', ageBucket: '5m' });
  await flushNow(page);
  await flushNow(page);
  await page.waitForTimeout(1500);
  expect(reached, 'the same bucket is said once: a flush per backoff tick is not a stream').toHaveLength(1);

  // two hours on, still stuck: one more, for the next bucket that has passed
  await page.clock.setFixedTime(base + 2 * 3600_000 + 60_000);
  await flushNow(page);
  await expect.poll(() => reached.length, { timeout: 10_000 }).toBe(2);
  expect(reached[1]).toEqual({ event: 'help_queue_stuck', deviceClass: 'desktop', ageBucket: '2h' });
  expect(errors).toEqual([]);
});

test('a help request that drains says nothing', async ({ page, context }) => {
  const base = Date.now();
  await page.clock.setFixedTime(base);
  await joinWithCrisisConsent(page);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  const beacons: string[] = [];
  page.on('request', (r) => { if (new URL(r.url()).pathname === BEACON) beacons.push(r.postData() ?? ''); });
  await context.setOffline(true);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await page.clock.setFixedTime(base + 6 * 60_000);
  const landed = page.waitForResponse((r) => new URL(r.url()).pathname === TICKET && r.request().method() === 'POST' && r.status() === 200, { timeout: 30_000 });
  await context.setOffline(false);
  await landed;
  await page.waitForTimeout(1500);
  expect(beacons.filter((b) => b.includes('help_queue_stuck'))).toEqual([]);
});
