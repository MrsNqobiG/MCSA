import { randomBytes } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { signedInNoted } from './signed-in-noted';

/**
 * F123, N6; F154: a page that finds nobody signed in says the same to everybody. It never tells the man holding the phone
 * that somebody was signed in here: on a shared phone that is another man's business. Whoever was signed in finds the
 * reason one tap away, on "You're signed out", and that page says "if" too.
 */
const SAME = 'Sign in to see your bookings. Help never needs an account.';
const join = (h: string) => fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) }).then((r) => r.ok);

test('N6: his sign-in ended while he was away: the page says no more than to a stranger, and the reason is one tap away', async ({ page, context }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  expect(await page.evaluate(join, 'so_' + randomBytes(4).toString('hex'))).toBe(true);
  await page.goto('/');
  await signedInNoted(page); // the phone has noted he is signed in
  await page.goto('/bookings');
  await expect(page.locator('main[data-state="ok"], main [data-page-state]').first()).toBeAttached();
  await expect(page.locator('[data-page-state="signed_out"]')).toHaveCount(0);

  await context.clearCookies(); // the session is gone, as after a timeout or a sign-out from another phone
  await page.goto('/bookings');
  const state = page.locator('[data-page-state="signed_out"]');
  await expect(state).toHaveText(SAME);
  await page.waitForTimeout(500); // the phone's tag, if anything still read it, has been read by now
  await expect(page.locator('main')).not.toContainText(/your sign-in on this phone has ended|sign in again/i);
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toHaveAttribute('href', '/signin');
  const link = page.getByRole('link', { name: 'Were you signed in here before?' });
  await expect(link).toHaveAttribute('href', '/session-expired?reason=ended&next=%2Fbookings');
  await link.click();
  await expect(page.locator('main[data-screen-code="N6"]')).toHaveAttribute('data-reason', 'ended');
  await expect(page.locator('main')).toContainText('If you were signed in on this phone, that has ended. It timed out, or it was ended from another phone, or the passphrase was changed.');
  await expect(page.locator('main')).not.toContainText(/right where you were/i); // sign-in does not take him back yet, so it is not promised
  await expect(page.locator('[data-action="n6.signin"]')).toHaveAttribute('href', '/signin?next=%2Fbookings');
  await expect(page.locator('main a[href="/help"]')).toBeVisible();
});

test('N6: a man who never signed in on this phone is only asked to sign in', async ({ page }) => {
  await page.goto('/bookings');
  const state = page.locator('[data-page-state="signed_out"]');
  await expect(state).toHaveText(SAME);
  await expect(page.getByRole('link', { name: 'Were you signed in here before?' })).toHaveAttribute('href', '/session-expired?reason=ended&next=%2Fbookings');
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toHaveAttribute('href', '/signin');
});

test('N6: the page never sends him anywhere but this site', async ({ page }) => {
  await page.goto('/session-expired?reason=ended&next=https%3A%2F%2Fexample.org%2Fx');
  await expect(page.locator('[data-action="n6.signin"]')).toHaveAttribute('href', '/signin?next=%2F%3Fscreen%3Dhome');
});
