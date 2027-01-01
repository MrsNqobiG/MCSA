import { test, expect } from '@playwright/test';

/**
 * The server answers, but could not look his session up (a database fault). His phone used to be told "signed out", and
 * nothing asked again until his signal dropped and came back. Now it asks again by itself, and "I'm not safe" is there meanwhile.
 */
test.use({ serviceWorkers: 'block' });
for (const [why, answer] of [['our server says it does not know', { status: 503, contentType: 'application/json', body: '{"ok":false,"reason":"unavailable"}' }], ['something in between answers with its own page', { status: 502, contentType: 'text/html', body: '<h1>Bad gateway</h1>' }]] as const) test(`the session check fails (${why}), then works: he is himself again without doing anything`, async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  const handle = 'sl_' + Math.random().toString(36).slice(2, 10);
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle);
  expect(status).toBe(200);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.waitForTimeout(500); // the phone keeps that he is signed in here

  let asked = 0;
  await page.route('**/api/me', (r) => (++asked === 1 ? r.fulfill(answer) : r.continue()));
  await page.goto('/?screen=help');
  await expect(page.locator('[data-host="help-not-safe"] button'), 'known on this phone, so he can still ask for a person').toBeVisible();
  const again = await page.waitForResponse((r) => r.url().endsWith('/api/me') && r.status() === 200, { timeout: 20_000 });
  expect((await again.json()).handle).toBe(handle);
  await page.locator('[data-host="help-not-safe"] button').click();
  await expect(page.locator('[data-host="ticket-status"]'), 'his switch is on, so nothing more is asked').toContainText('Sent to the on-call team.');
});

test('it asks again after 10, 30 and 90 seconds, then stops; a good answer ends it, and signal coming back asks at once', async ({ page }) => {
  await page.clock.install();
  let asked = 0, ok = false;
  await page.route('**/api/me', (r) => { asked++; return r.fulfill(ok ? { json: { signedIn: false } } : { status: 503, contentType: 'application/json', body: '{"ok":false,"reason":"unavailable"}' }); });
  const settle = async (n: number) => { await expect.poll(() => asked).toBe(n); await page.clock.runFor(2_000); }; // 2 s: the wait for what this phone remembers
  await page.goto('/?screen=home');
  await settle(1);
  for (const [wait, n] of [[10, 2], [30, 3], [90, 4]] as const) {
    await page.clock.runFor((wait - 6) * 1000); // the clock also runs by itself while a slow machine works: room for that
    expect(asked, `not before ${wait} s`).toBe(n - 1);
    await page.clock.runFor(6_000);
    await settle(n);
  }
  await page.clock.runFor(3600_000);
  expect(asked, 'no loop').toBe(4);
  // gate 19, 6: he comes back to the app. Once, however often he looks, and not again within half a minute
  const look = () => page.evaluate(() => { for (let i = 0; i < 3; i++) document.dispatchEvent(new Event('visibilitychange')); }); await look(); await settle(5); await look(); await page.clock.runFor(5000); expect(asked).toBe(5);
  await page.clock.runFor(3600_000); expect(asked, 'and that is no loop either').toBe(5); asked = 4;
  ok = true;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => asked).toBe(5);
  await page.clock.runFor(3600_000);
  expect(asked).toBe(5);
});

test('gate 19, 7: one more check that fails, because he came back to the app, does not call off the timed one that was still to come', async ({ page }) => {
  await page.clock.install(); let asked = 0; await page.route('**/api/me', (r) => { asked++; return r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false}' }); });
  const settle = async (n: number) => { await expect.poll(() => asked).toBe(n); await page.clock.runFor(2_000); };
  await page.goto('/?screen=home'); await settle(1); await page.clock.runFor(10_000); await settle(2); await page.clock.runFor(30_000); await settle(3);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await settle(4); await page.clock.runFor(90_000); await settle(5); await page.clock.runFor(3600_000); expect(asked).toBe(5);
});
