import { randomBytes } from 'node:crypto';
import { test, expect } from '@playwright/test';

/**
 * F119: a man who has asked nothing is never told he has a question waiting. On the base branch the page was a demo and
 * counted its sample questions as his. This branch has the real page (F95), which reads his own saved questions; the
 * same promise is checked here for a man who has just joined. What happens once he HAS asked is in ask-expert.spec.ts.
 */
test('Ask an expert: a man who has asked nothing is not told he has a question waiting', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const h = 'ao_' + randomBytes(4).toString('hex');
  expect(await page.evaluate(async (x) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: x, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h)).toBe(200);
  await page.goto('/ask-expert');
  await expect(page.locator('main[data-screen-code="HP-20"]')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0); // he is signed in, so this is his own view
  await expect(page.locator('main')).not.toContainText(/You have a question waiting/i);
  await page.goto('/ask-expert/mine');
  await expect(page.locator('main')).not.toContainText(/synthetic|_demo/i); // no sample question is listed as his
});
