import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';

/**
 * L77 — slow, hung and failing SERVERS, on every browser project (Chromium, Firefox, WebKit and the two
 * phone profiles). slow-network.spec.ts throttles the LINK with Chromium's DevTools protocol, which no
 * other engine has; this spec makes the same promises hold in every engine by delaying, hanging or
 * failing the responses themselves (Playwright `route`, available everywhere).
 *
 * Hard checks: the numbers from docs/extracted/crisis-lines.json (never typed here) are on screen as
 * links, whatever the server does; "I'm not safe right now" shows them straight after the tap; and no
 * on-screen text claims help was sent when the request did not land. Needs the database only to sign a
 * synthetic man up (the ticket path needs a signed-in man with the Crisis-features switch on).
 */
const LINES = JSON.parse(fs.readFileSync(new URL('../../docs/extracted/crisis-lines.json', import.meta.url), 'utf8')) as { name: string; href: string }[];
const TELS = LINES.filter((l) => l.href.startsWith('tel:'));
// the same list as slow-network.spec.ts: phrases that would PROMISE contact or claim a request was sent
const CLAIMS = /\b(alerted|notified|on (his|its|their) way|we('ve| have) (told|sent|contacted)|someone will (call|contact|reach)|request (was )?sent|help is coming)\b/i;

// L77: these tests fake the SERVER with Playwright's request routing. On WebKit, a page controlled by a service
// worker sends its requests past that routing entirely (probed 1 Oct: page.route and context.route saw 0 of 1
// POSTs), so the fake server would never be reached. The worker is switched off here, in every engine, so the
// routed server is the one the page talks to; the worker's own offline behaviour is tested in crisis-path.spec.ts.
test.use({ serviceWorkers: 'block' });

const hang = () => new Promise<void>(() => {}); // a server that never answers

async function signUp(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })
  })).status, 'sr_' + Math.random().toString(36).slice(2, 10));
  expect(status).toBe(200);
}

async function numbersShown(page: Page, timeout: number) {
  for (const l of TELS) await expect(page.locator(`a[href="${l.href}"]`).first(), l.name).toBeVisible({ timeout });
}

async function tapNotSafe(page: Page): Promise<void> {
  await page.goto('/?screen=crisis');
  const button = page.locator('[data-action="crisisNotSafe"]');
  await expect(button).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { __mcsaLive?: boolean }).__mcsaLive)), { timeout: 60_000 }).toBe(true); // L917b: the app is live, so the tap tests ITS handler, not app.html's early fallback
  await button.click();
  expect(new URL(page.url()).pathname, 'the app answered the tap, not the early fallback').toBe('/');
}

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: 'ignoreErrors' }); // release the hung requests
});

test('every API request hangs: a cold /help still shows every line as its link', async ({ page }) => {
  await page.route('**/api/**', hang);
  await page.goto('/help');
  await numbersShown(page, 10_000);
});

test('every request is 2 s slow: "I\'m not safe" shows the numbers within 3 s of the tap', async ({ page }) => {
  test.setTimeout(120_000);
  await signUp(page);
  await page.route('**/*', async (route) => { await new Promise((r) => setTimeout(r, 2000)); await route.continue().catch(() => {}); });
  await tapNotSafe(page);
  await numbersShown(page, 3000); // the first line has 3 s from the tap; the rest are already there with it
});

test('every API call fails with 500: the numbers show, and nothing claims help was sent', async ({ page }) => {
  test.setTimeout(120_000);
  await signUp(page);
  await page.route('**/api/**', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false}' }));
  await tapNotSafe(page);
  await numbersShown(page, 3000);
  await page.waitForTimeout(1500); // let the failed ticket call settle
  const text = await page.locator('body').innerText();
  expect(text.match(CLAIMS)?.[0] ?? null, 'on-screen text must never claim help was sent').toBeNull();
});

test('the crisis-ticket request hangs: the numbers stay, and nothing claims help was sent', async ({ page }) => {
  test.setTimeout(120_000);
  await signUp(page);
  let asked = false;
  await page.route('**/api/crisis/tickets', (route) => { asked = true; return hang(); });
  await tapNotSafe(page);
  await numbersShown(page, 3000);
  await expect.poll(() => asked, { timeout: 15_000, message: 'a signed-in, consenting man\'s tap asks for a ticket' }).toBe(true);
  await page.waitForTimeout(1500);
  await numbersShown(page, 1000);
  const text = await page.locator('body').innerText();
  expect(text.match(CLAIMS)?.[0] ?? null, 'on-screen text must never claim help was sent').toBeNull();
});
