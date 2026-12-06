import { test, expect } from '@playwright/test';
import fs from 'node:fs';

/**
 * L917 (crisis path): on a slow link the "I'm not safe right now" button is on screen before the app is live. A tap in
 * that gap did nothing. Now, until the app is live, the tap opens the plain help card (numbers first), and the page asks
 * the browser to fetch Kit 3's root error module early, so the app goes live as soon as it did under Kit 2.
 */
const LINES = JSON.parse(fs.readFileSync(new URL('../../docs/extracted/crisis-lines.json', import.meta.url), 'utf8')) as { name: string; href: string }[];
const TELS = LINES.filter((l) => l.href.startsWith('tel:'));
test.use({ serviceWorkers: 'block' }); // the routed scripts must be the ones the page asks for

test('the app never goes live (its scripts hang): a tap on "I\'m not safe" still shows the numbers', async ({ page }) => {
  let held = 0;
  await page.route('**/_app/immutable/**/*.js', () => { held++; return new Promise<void>(() => {}); });
  await page.goto('/?screen=crisis', { waitUntil: 'commit' });
  const button = page.locator('[data-action="crisisNotSafe"]');
  await expect(button).toBeVisible({ timeout: 15_000 });
  await button.click();
  for (const l of TELS) await expect(page.locator(`a[href="${l.href}"]`).first(), l.name).toBeVisible({ timeout: 5000 });
  expect(held, 'the app\'s scripts really were held back').toBeGreaterThan(0);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('once the app is live, the tap is the app\'s own (the fallback steps aside)', async ({ page }) => {
  await page.goto('/?screen=crisis');
  await expect.poll(() => page.evaluate(() => Boolean((window as unknown as { __mcsaLive?: boolean }).__mcsaLive))).toBe(true);
  await page.locator('[data-action="crisisNotSafe"]').click();
  await expect(page.locator(`a[href="${TELS[0].href}"]`).first()).toBeVisible();
  expect(new URL(page.url()).pathname, 'still the app, not the /help page').toBe('/');
});

test('production: the page asks for the root error module early', async ({ request }) => {
  test.skip(!(process.env.CI || process.env.E2E_PREVIEW), 'production build only (dev has no built node)');
  const html = await (await request.get('/?screen=crisis')).text();
  expect(html).toMatch(/<link rel="modulepreload" href="\/_app\/immutable\/nodes\/1\.[\w-]+\.js">/);
});
