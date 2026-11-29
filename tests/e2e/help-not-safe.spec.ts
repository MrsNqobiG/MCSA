import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';

/**
 * L305 (operator, 10 Nov: "I'm not safe" under HELP on Home): HELP went straight to the numbers with no way to tell the
 * on-call team, so a man who reached help from Home could not ask for a person. Now, under the numbers (they stay first
 * and unchanged), a signed-in man has the same "I'm not safe right now" as A7: the same ticket, the same consent rules,
 * "Sent to the on-call team" only after the server confirms. Signed out it is not shown (it could tell nobody).
 */
test.use({ serviceWorkers: 'block' });
const BUTTON = '[data-host="help-not-safe"] button';
const STATUS = '[data-host="ticket-status"]';

async function join(page: Page, consents: boolean[]) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const status = await page.evaluate(async ([h, c]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: c }) })).status, ['hn_' + Math.random().toString(36).slice(2, 10), consents] as const);
  expect(status).toBe(200);
}
async function openHelpFromHome(page: Page) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); // Home's own HELP tab
  await expect(page.locator(NUMBERS).first()).toBeVisible();
}

test('from Home, HELP: the numbers first, then "I\'m not safe right now", which reaches the on-call team', async ({ page }) => {
  await join(page, [true, true, false, false]); // Crisis features on
  await openHelpFromHome(page);
  const numberBox = await page.locator(NUMBERS).first().boundingBox();
  const btnBox = await page.locator(BUTTON).boundingBox();
  expect(numberBox && btnBox && btnBox.y > numberBox.y, 'the numbers stay first, the button is below them').toBe(true);
  const sent = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/api/crisis/tickets'));
  await page.locator(BUTTON).click();
  expect((await sent).status()).toBe(200);
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team');
  await expect(page.locator(NUMBERS).first()).toBeVisible(); // the numbers never leave
  // while a request is sending or kept the button is hidden (a second tap cannot start a second request); once it is
  // sent he may ask again, as on A7
  await page.locator('[data-action="back"]').first().click();
  await expect(page.locator(NUMBERS)).toHaveCount(0); // one Back leaves help: no second "help" was pushed
});

test('Crisis features off: the same question as A7, asked in the moment', async ({ page }) => {
  await join(page, [true, false, false, false]);
  await openHelpFromHome(page);
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) posts.push(r.url()); });
  await page.locator(BUTTON).click();
  await expect(page.locator('[data-host="ask-now"]')).toBeVisible();
  await expect(page.locator(BUTTON), 'hidden while the question is asked').toHaveCount(0);
  await page.waitForTimeout(500);
  expect(posts, 'nothing sent before he answers').toEqual([]);
});

test('signed out: HELP shows the numbers and no button that could tell nobody', async ({ page }) => {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click(); // Home's own HELP tab
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.locator(BUTTON)).toHaveCount(0);
});

test('while a request is still going (no answer yet), the button is hidden: one tap, one request', async ({ page }) => {
  await join(page, [true, true, false, false]);
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const posts: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) posts.push(r.url()); });
  await page.route('**/api/crisis/tickets', async (route) => { await gate; await route.continue(); });
  await openHelpFromHome(page);
  await page.locator(BUTTON).click();
  await expect(page.locator(BUTTON), 'hidden while it is sending').toHaveCount(0);
  release();
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team');
  expect(posts).toHaveLength(1);
});

// L652 (operator, 29 Nov, relayed by the supervisor: a help request still in flight at log-out — "Let it complete").
// Before this a log-out cancelled the request and deleted its kept copy: the on-call team never heard from him.
async function toSettingsInApp(page: Page) {
  await page.locator('[data-action="back"]').first().click(); // leave help, in the app (no reload: the request lives in this page)
  await page.locator('[data-action="tb.go"]', { hasText: 'You' }).click();
  await page.locator('[data-action="goSettings"]').first().click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'settings');
}

test('L652: log-out waits for a help request still being sent; it reaches the team, he is told it was sent, THEN he is signed out', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  let release: () => void = () => {};
  const held = new Promise<void>((r) => { release = r; });
  let signouts = 0;
  const ticketStatus: number[] = [];
  await page.route('**/api/crisis/tickets', async (r) => { await held; await r.continue(); });
  page.on('response', (r) => { if (r.request().method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) ticketStatus.push(r.status()); });
  page.on('request', (r) => { if (r.url().endsWith('/api/auth/signout')) signouts++; });
  await page.locator(BUTTON).click();
  await toSettingsInApp(page);
  await page.locator('[data-action="logOut"]').click();
  const wait = page.locator('[data-host-screen="logout-help-first"]');
  await expect(wait).toBeVisible();
  await expect(wait.locator('a[href="/help"]')).toBeVisible();
  await page.waitForTimeout(1500);
  expect(signouts, 'no sign-out while his request is still going').toBe(0);
  release();
  await expect(wait).toContainText('Sent to the on-call team', { timeout: 15_000 }); // he is told, before the page moves on
  await wait.getByRole('button', { name: 'Log out now' }).click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(ticketStatus).toEqual([200]); // one request, accepted, as his (the session was still his)
  expect(signouts).toBe(1);
  expect((await (await page.request.get('/api/me')).json()).signedIn).toBe(false);
});

test('L652: no signal, the request is kept on the phone: log-out does not cancel it; he stays signed in and is told why', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  let signouts = 0;
  await page.route('**/api/crisis/tickets', (r) => r.abort('internetdisconnected'));
  page.on('request', (r) => { if (r.url().endsWith('/api/auth/signout')) signouts++; });
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await toSettingsInApp(page);
  await page.locator('[data-action="logOut"]').click();
  const hold = page.locator('[data-host-screen="logout-help-first"]');
  await expect(hold).toContainText('has not gone yet', { timeout: 20_000 });
  await expect(hold.locator('a[href="/help"]')).toBeVisible();
  expect(signouts, 'not signed out: signing out would stop the request').toBe(0);
  expect((await (await page.request.get('/api/me')).json()).signedIn).toBe(true);
  await hold.getByRole('button', { name: 'Stay signed in' }).click();
  // the kept request is still there and still says so
  await page.locator('[data-action="goHelp"]').first().click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
});

// L653 (operator, 29 Nov, relayed): "Add 'log out anyway'" (an escape from the shared-phone trap: he may abandon a KEPT,
// not-yet-sent request, told plainly it will not be sent) and, for account deletion, "Let it complete too".
async function toPrivacyInApp(page: Page) {
  await page.locator('[data-action="back"]').first().click();
  await page.locator('[data-action="tb.go"]', { hasText: 'You' }).click();
  await page.locator('[data-action="goPrivacy"]').first().click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'privacy');
}

test('L653: kept request, no signal: "Log out anyway" signs him out, and he was told plainly it will not be sent', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  const accepted: number[] = [];
  await page.route('**/api/crisis/tickets', (r) => r.abort('internetdisconnected'));
  page.on('response', (r) => { if (r.request().method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) accepted.push(r.status()); });
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await toSettingsInApp(page);
  await page.locator('[data-action="logOut"]').click();
  const hold = page.locator('[data-host-screen="logout-help-first"]');
  await expect(hold).toContainText('has not gone yet', { timeout: 20_000 });
  const anyway = hold.locator('[data-action="logOutAnyway"]');
  await expect(anyway).toContainText('will not be sent'); // the consequence is on the button itself
  await expect(hold.locator('a[href="/help"]')).toBeVisible();
  await anyway.click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search, { timeout: 20_000 });
  expect((await (await page.request.get('/api/me')).json()).signedIn).toBe(false);
  expect(accepted, 'the abandoned request never reached the server').toEqual([]);
});

test('L653: deletion waits for a help request still being sent; it reaches the team first, and he is told', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  let release: () => void = () => {};
  const held = new Promise<void>((r) => { release = r; });
  let deletes = 0;
  const ticketStatus: number[] = [];
  await page.route('**/api/crisis/tickets', async (r) => { await held; await r.continue(); });
  page.on('response', (r) => { if (r.request().method() === 'POST' && r.url().endsWith('/api/crisis/tickets')) ticketStatus.push(r.status()); });
  page.on('request', (r) => { if (r.url().endsWith('/api/me/delete')) deletes++; });
  await page.locator(BUTTON).click();
  await toPrivacyInApp(page);
  await page.locator('[data-action="deleteData"]').click();
  await page.locator('[data-host-screen="delete-confirm"] button.primary').click();
  await page.waitForTimeout(1500);
  expect(deletes, 'no deletion while his request is still going').toBe(0);
  release();
  const done = page.locator('[data-host-screen="delete-done"]');
  await expect(done).toBeVisible({ timeout: 20_000 });
  await expect(done).toContainText('help request was sent to the on-call team');
  expect(ticketStatus).toEqual([200]);
  expect(deletes).toBe(1);
});

test('L653: deletion with a kept, unsent request: he is told, nothing is deleted until he chooses "Delete anyway"', async ({ page }) => {
  await join(page, [true, true, false, false]);
  await openHelpFromHome(page);
  let deletes = 0;
  await page.route('**/api/crisis/tickets', (r) => r.abort('internetdisconnected'));
  page.on('request', (r) => { if (r.url().endsWith('/api/me/delete')) deletes++; });
  await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('Saved on this phone, not sent yet');
  await toPrivacyInApp(page);
  await page.locator('[data-action="deleteData"]').click();
  const confirm = page.locator('[data-host-screen="delete-confirm"]');
  await confirm.locator('button.primary').click();
  await expect(confirm.getByRole('alert')).toContainText('has not gone yet', { timeout: 20_000 });
  expect(deletes).toBe(0);
  const anyway = confirm.locator('[data-action="deleteAnyway"]');
  await expect(anyway).toContainText('will not be sent');
  await anyway.click();
  await expect(page.locator('[data-host-screen="delete-done"]')).toBeVisible({ timeout: 20_000 });
  expect(deletes).toBe(1);
});
