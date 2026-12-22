import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Batch 05, part 2: Playwright behaviour tests for N7, MJ-04, MJ-25 and MJ-29 (the challenge itself: challenges.spec.ts).
 * Reviewed 19 Dec: MJ-05 dropped from the branch; N7 now posts to the real form action, which needs a session.
 */
const ROUTES = [
  ['/firesides/request', 'N7'],
  ['/firesides/rules?first=1', 'MJ-04'],
  ['/challenges/new', 'MJ-25'],
  ['/challenges/scoring', 'MJ-29']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): HelpLink first, fits 320 px with zero overflow, passes axe + target-size`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(url);
    await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '/help');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `${code} overflows at 320 px`).toBe(false);

    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}

test('N7 Start a Fireside: signed out, the page says so and a request is refused by the server, never faked', async ({ page }) => {
  await page.goto('/firesides/request');
  await expect(page.locator('[data-request-status="signed-out"]')).toBeVisible();
  await expect(page.locator('main').getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/signin');
  await expect(page.getByRole('button', { name: 'Send request' })).toHaveCount(0); // F10: no form that can only be refused
  const res = await page.request.post('/firesides/request', { form: { name: 'After the Loss', purpose: 'Brothers walking through grief and remembering loved ones.', language: 'English' }, headers: { origin: new URL(page.url()).origin, 'x-sveltekit-action': 'true' } });
  expect((await res.json()).status).toBe(401);
  await expect(page.locator('[data-request-status="pending"]')).toHaveCount(0);
});
