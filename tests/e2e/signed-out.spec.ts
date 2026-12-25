import { randomBytes } from 'node:crypto';
import { test, expect } from '@playwright/test';

/**
 * F123, N6: a man whose sign-in ended (it timed out, or it was ended from another phone) is told so and sent to the
 * "You're signed out" page; a man who never signed in on this phone is only asked to sign in. The phone knows the
 * difference from the tag it already keeps while he is signed in (offline-queue rememberSignedIn), never from his handle.
 */
const join = (h: string) => fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) }).then((r) => r.ok);

test('N6: his sign-in ended while he was away: the page says so, and the link takes him to "You\'re signed out"', async ({ page, context }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  expect(await page.evaluate(join, 'so_' + randomBytes(4).toString('hex'))).toBe(true);
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => indexedDB.databases().then((d) => d.map((x) => x.name).join(',')))).toContain('mcsa'); // the phone has noted he is signed in
  await page.goto('/bookings');
  await expect(page.locator('main[data-state="ok"], main [data-page-state]').first()).toBeAttached();
  await expect(page.locator('[data-page-state="signed_out"]')).toHaveCount(0);

  await context.clearCookies(); // the session is gone, as after a timeout or a sign-out from another phone
  await page.goto('/bookings');
  const state = page.locator('[data-page-state="signed_out"]');
  await expect(state).toContainText('Your sign-in on this phone has ended.');
  await expect(state).toContainText('Help never needs an account.');
  const link = page.getByRole('link', { name: 'Sign in again' });
  await expect(link).toHaveAttribute('href', '/session-expired?reason=ended&next=%2Fbookings');
  await link.click();
  await expect(page.locator('main[data-screen-code="N6"]')).toHaveAttribute('data-reason', 'ended');
  await expect(page.locator('main')).toContainText('It timed out, or it was ended from another phone, or the passphrase was changed.');
  await expect(page.locator('main')).not.toContainText(/right where you were/i); // sign-in does not take him back yet, so it is not promised
  await expect(page.locator('[data-action="n6.signin"]')).toHaveAttribute('href', '/signin?next=%2Fbookings');
  await expect(page.locator('main a[href="/help"]')).toBeVisible();
});

test('N6: a man who never signed in on this phone is only asked to sign in', async ({ page }) => {
  await page.goto('/bookings');
  const state = page.locator('[data-page-state="signed_out"]');
  await expect(state).toContainText('Sign in to see your bookings.');
  await expect(state).not.toContainText('has ended');
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toHaveAttribute('href', '/signin');
});

test('N6: the page never sends him anywhere but this site', async ({ page }) => {
  await page.goto('/session-expired?reason=ended&next=https%3A%2F%2Fexample.org%2Fx');
  await expect(page.locator('[data-action="n6.signin"]')).toHaveAttribute('href', '/signin?next=%2F%3Fscreen%3Dhome');
});
