import { test, expect, type Page } from '@playwright/test';

/**
 * U11 (operator 6 Dec, via supervisor: "make the mock-up screens fully work"): A15 Member profile against the real backend.
 * Block is his real block (the same as A20's), its label from the server's answer, held by the server; Give Respect
 * says where respect lives; the rooms say when they fail, with Try again. Synthetic men only.
 */
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);
async function signUp(page: Page) {
  await page.goto('/help');
  const handle = 'mp_' + Math.random().toString(36).slice(2, 10);
  expect(await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toBe(200);
  return handle;
}

test('A15: a real man\'s profile — Block and Unblock are real (held by the server), Give Respect says where respect lives, a failed load says so', async ({ browser, page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  // he posts in Fatherhood
  const otherCtx = await browser.newContext();
  const other = await otherCtx.newPage();
  const his = await signUp(other);
  const body = 'synthetic profile check ' + his;
  expect(await post(other, '/api/posts', { roomId: 'father', body })).toBe(200);
  await otherCtx.close();

  // the viewer finds him from the feed
  await signUp(page);
  await page.route('**/api/members/*', (r) => r.fulfill({ status: 500, json: { ok: false } }));
  await page.goto('/?screen=home');
  const card = page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: body });
  await card.locator('[data-action="p.openMember"]').click();
  const a15 = page.locator('[data-screen-label="A15 Member profile"]');
  await expect(a15.getByRole('heading', { name: his })).toBeVisible();
  await expect(a15.locator('[data-state="error"]')).toContainText("Couldn't load his rooms");
  await expect(a15.locator('[data-action="member.block"]')).toBeDisabled(); // nothing guessed before the server answers
  await page.unroute('**/api/members/*');
  await a15.locator('[data-action="member.retry"]').click();
  await expect(a15.locator('[data-state="error"]')).toHaveCount(0);
  await expect(a15.getByRole('heading', { name: 'Rooms you share' })).toBeFocused(); // review U11: focus is not dropped to the page

  const block = a15.locator('[data-action="member.block"]');
  await expect(block).toHaveText('Block');
  await block.click();
  await expect(block).toHaveText('Unblock');
  await expect(a15.locator('.said')).toContainText('Blocked.');
  const truth = () => page.evaluate(async (h) => (await (await fetch('/api/members/' + h)).json()).blockedByMe, his);
  expect(await truth()).toBe(true); // the server holds it, not just the phone
  await block.click();
  await expect(block).toHaveText('Block');
  await expect(a15.locator('.said')).toContainText('Unblocked.');
  expect(await truth()).toBe(false);

  await a15.locator('[data-action="member.respect"]').click();
  await expect(page.getByText('Tap Respect under one of his posts')).toBeVisible();
});

test('A15: a failed block says so and changes nothing', async ({ browser, page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  const otherCtx = await browser.newContext();
  const other = await otherCtx.newPage();
  const his = await signUp(other);
  const body = 'synthetic block fail ' + his;
  expect(await post(other, '/api/posts', { roomId: 'father', body })).toBe(200);
  await otherCtx.close();
  await signUp(page);
  await page.goto('/?screen=home');
  await page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: body }).locator('[data-action="p.openMember"]').click();
  const block = page.locator('[data-screen-label="A15 Member profile"] [data-action="member.block"]');
  await expect(block).toBeEnabled();
  await page.route('**/api/dm', (r) => r.request().method() === 'POST' ? r.fulfill({ status: 500, json: { ok: false } }) : r.continue());
  await block.click();
  await expect(page.locator('[data-screen-label="A15 Member profile"] .said')).toContainText("didn't go through");
  await expect(block).toHaveText('Block');
});

test('A15: a demo person — Block says there is no one to block', async ({ page }) => {
  await page.goto('/?screen=member');
  await page.locator('[data-screen-label="A15 Member profile"] [data-action="member.block"]').click();
  await expect(page.getByText('This is a demo person, so there is no one to block.')).toBeVisible();
});
