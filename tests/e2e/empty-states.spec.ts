import { test, expect, type Page } from '@playwright/test';

/**
 * U3 (UI audit 6 Dec, gap 4): A19 Inbox, A26 Notifications, A20 Conversation and A17 Saved never show a blank card or a
 * blank screen. An empty list says so in words, with the next step only when one exists; a filter that empties the list
 * offers "Show all". A20: Report and Block sit on their own row, equal, each a full 48px target, and the conversation sits
 * by the message box. Wording: config/copy-overrides.v0.json additions (COPY-UNREVIEWED).
 */
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  return page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle);
}

test('A26: a new member sees "All quiet", and an empty filter offers Show all', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  expect(await signup(page, 'es_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await page.goto('/?screen=notifs');
  const screen = page.locator('[data-screen-label="A26 Notifications"]');
  await expect(screen.locator('[data-empty]')).toHaveText(/All quiet for now\./, { timeout: 10000 });
  await expect(screen.locator('.lk-rows')).toHaveCount(0); // never an empty card
  await screen.getByRole('button', { name: 'Mentions' }).click();
  await expect(screen.locator('[data-empty]')).toContainText('Nothing under Mentions right now.');
  await screen.getByRole('button', { name: 'Show all' }).click();
  await expect(screen.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(screen.locator('[data-empty]')).toContainText('All quiet for now.');
});

test('A19: an open inbox with no conversations says so and points to a Fireside', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  expect(await signup(page, 'es_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  for (const body of ['one', 'two']) expect(await page.evaluate(async (b) => (await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father', body: b }) })).status, body)).toBe(200); // the real unlock
  await page.goto('/messages');
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ok');
  await expect(page.getByRole('status').filter({ hasText: 'No conversations yet.' })).toBeVisible();
  await expect(page.locator('.list')).toHaveCount(0); // never an empty card
  await page.getByRole('link', { name: 'Find a Fireside' }).click();
  await expect(page.locator('[data-screen-label^="A11"]')).toBeVisible();
});

test('A20: Report and Block share their own row as equal 48px buttons; the conversation sits by the message box', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto('/?screen=dm');
  const screen = page.locator('[data-screen-label="A20 DM conversation"]');
  await expect(screen.locator('[data-action="reportDm"]')).toBeVisible();
  // measured in one moment: between two readings a page still settling can move by a pixel
  const [report, block, name] = await screen.evaluate((el) => ['[data-action="reportDm"]', '[data-action="blockDm"]', '.nm'].map((q) => { const r = el.querySelector(q)?.getBoundingClientRect(); return r ? { y: r.y, width: r.width, height: r.height } : null; }));
  expect(report && block && name).toBeTruthy();
  expect(report!.height).toBeGreaterThanOrEqual(47.5); // 48 CSS px; sub-pixel layout can read 47.99
  expect(Math.abs(report!.y - block!.y)).toBeLessThan(1); // one row
  expect(Math.abs(report!.width - block!.width)).toBeLessThan(2); // equal
  expect(report!.y).toBeGreaterThan(name!.y + name!.height - 1); // under the name, not squeezed beside it
  await expect(screen.locator('[data-empty]')).toHaveCount(0); // the demo thread has messages
  const last = await screen.locator('.bub').last().boundingBox();
  const box = await screen.locator('.compose').boundingBox();
  expect(box!.y - (last!.y + last!.height)).toBeLessThan(140); // by the message box, not stranded at the top
});

test('A20 at 320px: Report and Block are both fully on screen, never pushed off or clipped', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/?screen=dm');
  const screen = page.locator('[data-screen-label="A20 DM conversation"]');
  await expect(screen.getByRole('button', { name: 'Report' })).toBeInViewport({ ratio: 1 });
  await expect(screen.locator('[data-action="blockDm"]')).toBeInViewport({ ratio: 1 });
});
