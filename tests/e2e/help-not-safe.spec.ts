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
