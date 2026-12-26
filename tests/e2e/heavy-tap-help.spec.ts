import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import { NUMBERS } from './lines';

/**
 * #30 (Amendment 02 Phase 1 item 5; START 2a; PreMortem A4): right after the heaviest-face tap, the help card, numbers
 * first, with no scrolling, signed in or not, online or not, whatever the server does. The numbers never wait for anything.
 * Which face counts is config/triage.v0.json, CLINICIAN-UNSIGNED. His Net and "Breathe with me" are not built yet (row note).
 * The worker is off so that the holds below reach the page's own requests on every engine.
 */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 568 } });

const HEAVIEST = '[data-action="m.pickAndClose"]';
const AT_ONCE = { ratio: 1, timeout: 1500 };

async function join(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'ht_' + Math.random().toString(36).slice(2, 10));
  expect(status).toBe(200);
}

async function openCheckin(page: Page) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home&overlay=checkin')]);
}

test('the config still names the face these tests tap: a change here needs them looked at', () => {
  const triage = JSON.parse(fs.readFileSync(new URL('../../config/triage.v0.json', import.meta.url), 'utf8'));
  expect(triage.checkinEscalates).toEqual(['heavy']);
});

test('signed out: the numbers are on screen at once, with no scrolling, and nothing is sent', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.url().endsWith('/api/checkin')) sent.push(r.method()); });
  await openCheckin(page);
  await page.locator(HEAVIEST).first().click();
  await expect(page.locator(NUMBERS).first()).toBeInViewport(AT_ONCE);
  await page.locator(NUMBERS).first().click({ trial: true, timeout: 1500 }); // nothing covers it: a tap would land on it
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.waitForTimeout(500);
  expect(sent).toEqual([]);
});

test('signed in: the numbers at once, and the check-in still reaches the server', async ({ page }) => {
  await join(page);
  await openCheckin(page);
  const saved = page.waitForRequest((r) => r.url().endsWith('/api/checkin'));
  await page.locator(HEAVIEST).first().click();
  await expect(page.locator(NUMBERS).first()).toBeInViewport(AT_ONCE);
  expect((await saved).postDataJSON().moodId).toBe('heavy');
  await expect.poll(async () => (await (await page.request.get('/api/me')).json()).checkedInToday, { timeout: 15_000 }).toBe(true);
});

test('the session check never answers: the numbers do not wait for it', async ({ page }) => {
  await join(page);
  let entered!: () => void;
  const mounted = new Promise<void>((r) => { entered = r; });
  await page.route('**/api/me', () => { entered(); /* then held for the whole test */ });
  await page.goto('/?screen=home&overlay=checkin');
  await mounted; // the page's own session check reached the route: mounted, so the tap lands
  await page.locator(HEAVIEST).first().click();
  await expect(page.locator(NUMBERS).first()).toBeInViewport(AT_ONCE);
});

test('the check-in fails on the server: the numbers stay', async ({ page }) => {
  await join(page);
  await page.route('**/api/checkin', (route) => route.fulfill({ status: 500, body: '{}' }));
  await openCheckin(page);
  const refused = page.waitForResponse((r) => r.url().endsWith('/api/checkin') && r.status() === 500);
  await page.locator(HEAVIEST).first().click();
  await expect(page.locator(NUMBERS).first()).toBeInViewport(AT_ONCE);
  await refused;
  await page.waitForTimeout(500);
  await expect(page.locator(NUMBERS).first()).toBeInViewport({ ratio: 1 });
  await page.locator(NUMBERS).first().click({ trial: true, timeout: 1500 }); // no notice sits on top of the numbers
});

test('no signal at the tap: the numbers at once', async ({ page, context }) => {
  await join(page);
  await openCheckin(page);
  await context.setOffline(true);
  await page.locator(HEAVIEST).first().click();
  await expect(page.locator(NUMBERS).first()).toBeInViewport(AT_ONCE);
  await page.waitForTimeout(500); // long enough for the kept check-in's notice
  await page.locator(NUMBERS).first().click({ trial: true, timeout: 1500 }); // no notice sits on top of the numbers
  await page.locator('[data-action="back"]').first().click();
  await expect(page.locator('body')).toContainText('Saved on this phone'); // he is still told, once he leaves the card
  await context.setOffline(false);
  await openCheckin(page); // the kept check-in goes through at the next open with signal
  await expect.poll(async () => (await (await page.request.get('/api/me')).json()).checkedInToday, { timeout: 15_000 }).toBe(true);
});

test('Back from the card returns to the screen he was on, with the check-in closed', async ({ page }) => {
  await join(page); // F40: only a check-in that was really saved says "See you tomorrow"
  await openCheckin(page);
  await page.locator(HEAVIEST).first().click();
  await expect(page.locator(NUMBERS).first()).toBeInViewport(AT_ONCE);
  await page.locator('[data-action="back"]').first().click();
  await expect(page.locator(NUMBERS)).toHaveCount(0);
  await expect(page.locator(HEAVIEST)).toHaveCount(0);
  await expect(page.locator('body')).toContainText('See you tomorrow');
});

test('every other face stays where it was: the card is not pushed on a man who did not need it', async ({ page }) => {
  await openCheckin(page);
  const faces = await page.locator(HEAVIEST).count();
  expect(faces).toBeGreaterThan(1);
  for (let i = 1; i < faces; i++) {
    await openCheckin(page);
    await page.locator(HEAVIEST).nth(i).click();
    await expect(page.locator(NUMBERS), `face ${i}, picked`).toHaveCount(0);
    await page.locator('[data-action="checkIn"]').click(); // 25 Dec: every face but the heaviest waits for "Check in"
    await expect(page.locator(HEAVIEST)).toHaveCount(0);
    await expect(page.locator(NUMBERS), `face ${i}`).toHaveCount(0);
  }
});
