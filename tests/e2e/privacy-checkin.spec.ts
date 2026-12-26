import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import { submitForm } from './targets';

/**
 * CLAUDE.md §6 audits `consent-gate` and `popia-endpoints`, plus the check-in, driven
 * through the converted mock-up's OWN controls (S1, S2, A9) against the real backend.
 * (The "deletion verified by direct DB read" half lives in tests/tier1/rights-checkin.test.ts.)
 * Needs a database: runs in CI; skips loudly elsewhere.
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
  const handle = 'pc_' + Math.random().toString(36).slice(2, 10);
  const su = await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  expect(su.status).toBe(200);
  return handle;
}

/** open a mock-up screen and wait until the host has restored his state from the server */
async function open(page: Page, query: string) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/' + query)]);
  await page.waitForTimeout(150);
}

test('A9 check-in: a mood tap is saved, and the day is remembered after a reload', async ({ page }) => {
  await join(page);
  await open(page, '?screen=home&overlay=checkin');
  await expect(page.locator('[data-screen-label="A9 Daily check-in"]')).toBeVisible();
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/checkin'));
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click(); await page.locator('[data-action="checkIn"]').click(); // "Okay"
  expect((await saved).status()).toBe(200);
  await expect(page.locator('[data-screen-label="A9 Daily check-in"]')).toHaveCount(0); // closes exactly as designed
  expect((await call(page, '/api/me')).json.checkedInToday).toBe(true);
  await open(page, '?screen=home');
  await expect(page.locator('[data-screen-label="A4 Home feed"]')).toContainText('Checked in. See you tomorrow.'); // L122: the design said "Sharp" whatever mood he picked
});

test('A9 "Not today": skipping saves nothing — no penalty, no nag (NODE A10)', async ({ page }) => {
  await join(page);
  await open(page, '?screen=home&overlay=checkin');
  await page.locator('[data-action="closeOverlay"]').first().click();
  expect((await call(page, '/api/me')).json.checkedInToday).toBe(false);
});

test('consent-gate: S2 switches record grant AND withdrawal; withdrawing the health consent shuts the check-in at once', async ({ page }) => {
  await join(page);
  await open(page, '?screen=privacy');
  const switches = page.locator('[data-action="c.toggle"]');
  await expect(switches).toHaveCount(4);

  let saved = page.waitForResponse((r) => r.url().endsWith('/api/consent') && r.request().method() === 'POST');
  await switches.nth(2).click(); // Research: off → on
  expect((await saved).status()).toBe(200);
  expect((await call(page, '/api/consent')).json.consents.research).toBe(true);

  saved = page.waitForResponse((r) => r.url().endsWith('/api/consent') && r.request().method() === 'POST');
  await switches.nth(2).click(); // and off again — a withdrawal is one tap, same place (s11(2)(b))
  await saved;
  expect((await call(page, '/api/consent')).json.consents.research).toBe(false);

  // the switches survive a reload because they are the server's truth, not the demo's
  saved = page.waitForResponse((r) => r.url().endsWith('/api/consent') && r.request().method() === 'POST');
  await switches.nth(3).click(); // Messages: off → on
  await saved;
  await open(page, '?screen=privacy');
  expect((await call(page, '/api/consent')).json.consents.messages).toBe(true);

  // health-data endpoint rejects without the specific consent
  expect((await call(page, '/api/checkin', { moodId: 'okay' })).status).toBe(200);
  expect((await call(page, '/api/consent', { purpose: 'special_info_feelings', granted: false })).status).toBe(200);
  expect((await call(page, '/api/checkin', { moodId: 'okay' })).status).toBe(403);
  // and signed-out callers are refused outright
  await call(page, '/api/auth/signout', {});
  expect((await call(page, '/api/checkin', { moodId: 'okay' })).status).toBe(401);
  expect((await call(page, '/api/me/export', {})).status).toBe(401);
});

test('popia-endpoints: "Download your data" delivers his data; "Delete your data" asks first, then signs him out', async ({ page }) => {
  const handle = await join(page);
  await call(page, '/api/posts', { roomId: 'father', body: 'Took my boy fishing.' });
  await open(page, '?screen=privacy');

  await page.locator('[data-action="downloadData"]').click(); // F45: one place to download
  // SG3: his passphrase first; a wrong one gives nothing and says so
  const ask = page.getByLabel(/your passphrase/), go = page.locator('[data-action="n35.download"]');
  await ask.fill('not his words'); await go.click();
  await expect(page.locator('main [role="alert"]')).toContainText('That passphrase is not right.');
  await expect(page.locator('a[href="/help"]:visible').first()).toBeVisible(); // F131: a help link he can see, not only one in the page
  const download = page.waitForEvent('download');
  await ask.fill('correct horse battery'); await go.click();
  const file = await (await download).path();
  const data = JSON.parse(fs.readFileSync(file!, 'utf8'));
  await expect(ask).toHaveValue('');
  expect(data.account.handle).toBe(handle);
  expect(data.posts.map((p: { body: string }) => p.body)).toContain('Took my boy fishing.');
  expect(data.consentHistory.length).toBeGreaterThanOrEqual(7);
  expect(JSON.stringify(data)).not.toContain('$argon2');

  await open(page, '?screen=privacy');
  await page.locator('[data-action="deleteData"]').click();
  const panel = page.locator('[data-host-screen="delete-confirm"]');
  await expect(panel).toContainText('Gone in 30 days, or later if a help request is still open. Help page still works after.'); // the design's words, and the hold (G120)
  await expect(page.locator('.help-badge')).toBeVisible();
  // he can back out
  await panel.locator('button.ghost').click();
  await expect(panel).toHaveCount(0);
  expect((await call(page, '/api/me')).json.signedIn).toBe(true);

  await page.locator('[data-action="deleteData"]').click();
  await expect(panel.locator('input[name="passphrase"]'), 'what he typed before is not kept').toHaveValue('');
  await panel.locator('button.primary').click(); // empty: the browser asks for it, nothing is sent
  await expect(panel).toBeVisible();
  await panel.locator('input[name="passphrase"]').fill('correct horse battery');
  await panel.locator('button.primary').click();
  await expect(page.locator('[data-host-screen="delete-done"]')).toBeVisible();
  expect((await call(page, '/api/me')).json.signedIn).toBe(false);

  // inside the grace period he can sign back in and cancel
  await page.goto('/signin');
  await page.fill('input[name="handle"]', handle);
  await page.fill('input[name="passphrase"]', 'correct horse battery');
  await submitForm(page, page.locator('form button'));
  // F34: an account set to be deleted is told so first
  // if sign-in did not land, say what the page says instead of timing out silently
  expect(page.url(), `sign-in stayed on ${page.url()} — page says: ${(await page.locator('body').innerText()).slice(0, 300)}`).toMatch(/\/settings\/keep-account$/);
  const me = (await call(page, '/api/me')).json;
  expect(me.signedIn).toBe(true);
  expect(me.deletionRequestedAt).not.toBeNull();
  expect((await call(page, '/api/me/delete', { cancel: true })).json.cancelled).toBe(true);
  expect((await call(page, '/api/me')).json.deletionRequestedAt).toBeNull();
});

test.describe('the service worker itself', () => {
test.use({ serviceWorkers: 'allow' }); // L77: on in every engine for this test (WebKit projects default to off)
test('S1 "Log out": signs out, and the crisis card is STILL cached afterwards (approved storage policy)', async ({ page }) => {
  await join(page);
  await page.goto('/help'); // make sure the card is in the cache
  await open(page, '?screen=settings');
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect((await call(page, '/api/me')).json.signedIn).toBe(false);
  const cardCached = await page.evaluate(async () => Boolean(await caches.match('/help')));
  const sw = await page.evaluate(async () => Boolean(await navigator.serviceWorker?.getRegistration?.()));
  test.skip(!sw, 'no service worker (dev server) — the cache half DID NOT RUN');
  expect(cardCached).toBe(true);
});
});
