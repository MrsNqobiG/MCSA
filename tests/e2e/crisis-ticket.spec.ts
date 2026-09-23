import { test, expect, type Page } from '@playwright/test';

/**
 * A7 "I'm not safe right now" (operator decision 23 Sep): the numbers show at once for everyone; a
 * signed-in man whose Crisis-features consent is on ALSO raises a Tier-1 ticket to the on-call
 * experts. Signed out, or consent off: numbers only, no request at all (the help path stays data-free,
 * Data-Lifecycle type 6). Needs the database for the ticket itself.
 */
const NUMBERS = 'a[href="tel:0800567567"]';
const signup = (page: Page, consents: boolean[]) => page.evaluate(async ([c]) => {
  const handle = 'a7_' + Math.random().toString(36).slice(2, 8);
  const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: c }) });
  return r.status;
}, [consents] as const);

async function pressNotSafe(page: Page) {
  await page.goto('/?screen=crisis');
  const sent: Promise<number | null> = page.waitForResponse((r) => r.url().endsWith('/api/crisis/tickets') && r.request().method() === 'POST', { timeout: 4000 }).then((r) => r.status()).catch(() => null);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  return sent;
}

test('signed in with Crisis features on: numbers at once AND a Tier-1 ticket', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  expect(await signup(page, [true, true, false, false])).toBe(200);
  await page.goto('/?screen=home');
  await page.reload(); // the host reads his switches from the server on load
  expect(await pressNotSafe(page)).toBe(200);
});

test('signed in with Crisis features OFF: numbers only, no request', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  expect(await signup(page, [true, false, false, false])).toBe(200);
  await page.goto('/?screen=home');
  await page.reload();
  expect(await pressNotSafe(page)).toBeNull();
});

test('signed out: numbers only, no request — the help path stays data-free', async ({ page }) => {
  expect(await pressNotSafe(page)).toBeNull();
});
