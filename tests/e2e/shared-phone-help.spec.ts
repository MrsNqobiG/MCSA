import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';
import { saysNoSignal } from './offline';

/**
 * F41 — two men, one phone. The first man's page is still open when the second man signs in in another tab. The first man
 * presses "I'm not safe": a person is told at once, without a name; he is told they cannot reply to him in the app, with
 * the numbers first; and nothing of it shows anywhere for the second man.
 */
const BUTTON = '[data-host="help-not-safe"] button';
const STATUS = '[data-host="ticket-status"]';
const signUp = (page: Page, handle: string) => page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle);

async function twoMen(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  const n = Math.random().toString(36).slice(2, 9);
  await page.goto('/help');
  expect(await signUp(page, 'one_' + n)).toBe(200);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  await expect(page.locator(BUTTON)).toBeVisible();
  const second = await page.context().newPage();
  await second.goto('/help');
  expect(await signUp(second, 'two_' + n)).toBe(200);
  return { second, handle: 'two_' + n };
}

test('two men, one phone: a person is told without a name, he is told they cannot reply, and the second man sees nothing', async ({ page }) => {
  const { second, handle } = await twoMen(page);
  const sent = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/api/crisis/tickets'));
  await page.locator(BUTTON).click();
  expect(await (await sent).json()).toEqual({ ok: true, tier: 1, named: false, line: 'sentNoName', helpUrl: '/help' });
  await expect(page.locator(STATUS)).toContainText('Sent to the on-call team, without your name');
  await expect(page.locator(STATUS)).toContainText('cannot reply to you in the app');
  await expect(page.locator('a[href="/care"]'), 'no link to a thread that is not his').toHaveCount(0);
  const [numbers, line] = [await page.locator(NUMBERS).first().boundingBox(), await page.locator(STATUS).boundingBox()];
  expect(numbers!.y, 'the numbers stay first').toBeLessThan(line!.y);

  expect((await (await second.request.get('/api/me')).json()).handle).toBe(handle);
  for (const path of ['/care', '/privacy/access', '/?screen=notifs', '/?screen=home']) {
    await second.goto(path);
    await second.waitForTimeout(500);
    const text = await second.locator('body').innerText();
    expect(text, path).not.toMatch(/on-call team, without|not sent yet|someone has opened/i);
    await expect(second.locator('a[href^="/care?"], a[href^="/care/"], [data-host="care-thread"]'), path).toHaveCount(0);
  }
  const notices = await (await second.request.get('/api/notifications')).json();
  expect(notices.notifications).toEqual([]);
});

test('pressed with no signal, and it comes back: the kept copy being refused never silences the live request', async ({ page, context }) => {
  await twoMen(page);
  await page.route('**/api/crisis/tickets', (r) => r.abort());
  await saysNoSignal(page); await page.locator(BUTTON).click();
  await expect(page.locator(STATUS)).toContainText('not sent yet');
  await page.unroute('**/api/crisis/tickets');
  // the kept copy's refusal is let through first; the live request answers after it
  await page.route('**/api/crisis/tickets', async (r) => {
    if (!(r.request().postDataJSON() as { queuedBy?: string }).queuedBy) await new Promise((x) => setTimeout(x, 1200));
    await r.continue();
  });
  await context.setOffline(true);
  await context.setOffline(false);
  await expect(page.locator(STATUS)).toContainText('without your name', { timeout: 15_000 });
});
