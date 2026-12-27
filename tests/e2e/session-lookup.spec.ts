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
