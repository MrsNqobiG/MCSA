import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';

/**
 * L133 (worklist N2; operator 24 Oct: "'I'm not safe' without crisis-features consent: ask in the moment … The verified
 * numbers are always shown. Clinician and lawyer to confirm."). Signed in with Crisis features OFF: the numbers first,
 * then the question under them. Yes → this one request goes as his (the server records a single-use consent first) and
 * "Sent to the on-call team" appears only after the server confirms. No → nothing is sent. Signed out → never asked.
 */
const signup = (page: Page, consents: boolean[]) => page.evaluate(async ([c]) => {
  const handle = 'an_' + Math.random().toString(36).slice(2, 8);
  const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: c }) });
  return r.status;
}, [consents] as const);

async function signedInSwitchOff(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  expect(await signup(page, [true, false, false, false])).toBe(200); // Crisis features OFF
  { const me = page.waitForResponse((r) => r.url().endsWith('/api/me')).catch(() => null); await page.goto('/?screen=crisis'); await me; } // listen BEFORE the open: Firefox answered first (29 Nov)
}

test('switch off, Yes: numbers first, then the question; Yes sends it as his, and "Sent" only after the server confirms', async ({ page }) => {
  await signedInSwitchOff(page);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  const ask = page.locator('[data-host="ask-now"]');
  await expect(ask).toBeVisible();
  // the numbers come before the question on the screen
  const [numY, askY] = await Promise.all([page.locator(NUMBERS).first().boundingBox(), ask.boundingBox()]);
  expect(numY!.y).toBeLessThan(askY!.y);
  const req = page.waitForRequest((r) => r.url().endsWith('/api/crisis/tickets') && r.method() === 'POST');
  const res = page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.request().method() === 'POST');
  await page.locator('[data-action="askNowYes"]').click();
  expect((await req).postDataJSON()).toMatchObject({ askedNow: true, consented: true, hint: 'not_safe' });
  expect((await res).status()).toBe(200);
  await expect(page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team');
  await expect(ask).toHaveCount(0);
});

test('switch off, No: the question goes, nothing is sent, the numbers stay', async ({ page }) => {
  await signedInSwitchOff(page);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator('[data-host="ask-now"]')).toBeVisible();
  const sent = page.waitForRequest((r) => r.url().endsWith('/api/crisis/tickets'), { timeout: 2500 }).then(() => true).catch(() => false);
  await page.locator('[data-action="askNowNo"]').click();
  await expect(page.locator('[data-host="ask-now"]')).toHaveCount(0);
  expect(await sent).toBe(false);
  await expect(page.locator(NUMBERS).first()).toBeVisible();
});

test('switch on: no question — the request goes at once, as before', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  expect(await signup(page, [true, true, false, false])).toBe(200);
  { const me = page.waitForResponse((r) => r.url().endsWith('/api/me')).catch(() => null); await page.goto('/?screen=crisis'); await me; } // listen BEFORE the open: Firefox answered first (29 Nov)
  const res = page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.request().method() === 'POST');
  await page.locator('[data-action="crisisNotSafe"]').click();
  expect((await res).status()).toBe(200);
  await expect(page.locator('[data-host="ask-now"]')).toHaveCount(0);
});

// L133 review: the phone still thinks the switch is ON, but he switched it off elsewhere (the server says off). The
// server refuses the request as his (403 consent_required) — and he is asked in the moment, never left in silence.
test('the phone thought the switch was on, the server says off: he is asked, not left in silence', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  expect(await signup(page, [true, true, false, false])).toBe(200);
  { const me = page.waitForResponse((r) => r.url().endsWith('/api/me')).catch(() => null); await page.goto('/?screen=crisis'); await me; } // listen BEFORE the open: Firefox answered first (29 Nov)
  // switched off on another device: the server knows, this page does not
  const off = await page.evaluate(async () => (await fetch('/api/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purpose: 'crisis_features', granted: false }) })).status);
  expect(off).toBe(200);
  const refused = page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.request().method() === 'POST');
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  const r = await refused;
  expect(r.status()).toBe(403);
  expect((await r.json()).reason).toBe('consent_required');
  await expect(page.locator('[data-host="ask-now"]')).toBeVisible();
  await expect(page.locator('#ask-now-q')).toHaveAttribute('role', 'alert');
});

test('signed out: never asked; numbers only', async ({ page }) => {
  { const me = page.waitForResponse((r) => r.url().endsWith('/api/me')).catch(() => null); await page.goto('/?screen=crisis'); await me; } // listen BEFORE the open: Firefox answered first (29 Nov)
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.waitForTimeout(800);
  await expect(page.locator('[data-host="ask-now"]')).toHaveCount(0);
});
