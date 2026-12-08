import { test, expect } from '@playwright/test';
import { NUMBERS } from './lines';

/**
 * Onboarding, end to end through the converted mock-up's own controls, against the real
 * backend: A0 → A1 → A2 (three tick-boxes) → A2b (switches) → handle/passphrase (host
 * step) → recovery codes → A3 → home. Then the server is asked what it actually saved.
 * Needs a database: runs in CI; skips loudly elsewhere.
 */
test('a man can join: consent is recorded as chosen, codes shown once, avatar saved', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — the onboarding e2e DID NOT RUN');

  const handle = 'e2e_' + Math.random().toString(36).slice(2, 10);
  // a tap before hydration is lost (6f5cd5d): wait for the app's own start-up session check, which runs once it is live
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/')]);
  await page.locator('[data-action="goRole"]').click();
  await page.locator('[data-action="goPopiaMember"]').click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'popia');

  // the CTA does nothing until all three acknowledgements are ticked — AND it must LOOK inactive while so
  // (quality-gate F1, 21 Nov: the website-look restyle must not make the dead-tap button look enabled).
  const popiaCta = page.locator('[data-action="popiaContinue"]');
  await expect(popiaCta).toHaveAttribute('aria-disabled', 'true');
  // the user CAN physically tap the inactive CTA (force past Playwright's aria-disabled actionability gate);
  // the click gate (if(popiaOk)) must no-op — no navigation off A2, no error.
  await popiaCta.click({ force: true });
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'popia');
  const checks = page.locator('[data-action="pc.toggle"]');
  await expect(checks).toHaveCount(3);
  for (let i = 0; i < 3; i++) await checks.nth(i).click();
  await expect(popiaCta).toHaveAttribute('aria-disabled', 'false'); // now visibly active
  await popiaCta.click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'consent');

  // A2b defaults: app + crisis ON, research + messages OFF. Turn research ON (3rd switch).
  const switches = page.locator('[data-action="c.toggle"]');
  await expect(switches).toHaveCount(4);
  await switches.nth(2).click();
  await page.locator('[data-action="goAvatar"]').click();

  // host step: the mock-up has no handle screen
  await expect(page.locator('[data-host-screen="join"]')).toBeVisible();
  await expect(page.locator('.help-badge')).toBeVisible(); // help stays reachable here too
  await page.fill('input[name="handle"]', handle);
  await page.fill('input[name="passphrase"]', 'correct horse battery');
  await page.locator('[data-host-screen="join"] button.primary').click();

  const codes = page.locator('[data-host-screen="codes"] .codes li');
  await expect(codes).toHaveCount(5);
  const cta = page.locator('[data-host-screen="codes"] button.primary');
  await expect(cta).toBeDisabled(); // cannot continue until he confirms he saved them

  // asking for help mid-way must NOT discard the codes
  await page.locator('.help-badge').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.locator('[data-action="back"]').first().click();
  await expect(codes).toHaveCount(5);

  await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check();
  await cta.click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'avatar');
  await page.locator('[data-action="goHome"]').first().click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');

  // what did the SERVER save? Asked from inside the page, so the real browser cookie is used.
  const call = (path: string, body?: unknown) =>
    page.evaluate(async ([p, b]) => {
      const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
      return { status: res.status, json: await res.json() };
    }, [path, body] as const);

  const me = (await call('/api/me')).json;
  expect(me.signedIn).toBe(true);
  expect(me.handle).toBe(handle);
  expect(me.consents).toMatchObject({
    attest_18_plus: true, notice_read: true, special_info_feelings: true,
    app_experience: true, crisis_features: true, research: true, messages: false
  });

  // withdrawal propagates: withdraw the special-information consent → check-in refused
  expect((await call('/api/checkin', { moodId: 'okay' })).status).toBe(200);
  expect((await call('/api/consent', { purpose: 'special_info_feelings', granted: false })).status).toBe(200);
  expect((await call('/api/checkin', { moodId: 'okay' })).status).toBe(403);
});

test('API writes from another origin are refused', async ({ request }) => {
  const res = await request.post('/api/auth/signup', { data: {}, headers: { origin: 'https://evil.example' } });
  expect(res.status()).toBe(403);
});

// L117 (L88 note; Phase 4): a man who is already signed in opens the app on Home, not on the Landing page.
// A deep link (?screen=) is always honoured, and a signed-out visitor still sees Landing.
test('signed in: opening the app lands on Home; a deep link is honoured; signed out stays on Landing', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'landing'); // signed out
  const handle = 'home_' + Math.random().toString(36).slice(2, 10);
  const st = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle);
  expect(st).toBe(200);
  await page.goto('/');
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
  await page.goto('/?screen=rooms');
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'rooms'); // a deep link wins
});
