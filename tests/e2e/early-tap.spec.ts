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

// L917b (gate: blocker): EVERY control that leads to help, not only "I'm not safe". Production build only: the held
// pattern (_app/immutable) exists only there.
const ROWS: [string, string, number, boolean?][] = [
  ['/?screen=crisis', 'crisisNotSafe', 0],
  ['/?screen=crisis', 'goHelp', 0], // Talk to a human now
  ['/?screen=crisis', 'goHelp', 1], // Text instead of calling
  ['/?screen=crisis', 'goHelp', 2], // Someone else is in danger
  ['/?screen=popia', 'goHelp', 0], // Not now — just show me the help numbers
  ['/?screen=landing', 'goHelp', 0]
  // NOT here (recorded limit, L917b): home and composer render NO help control before the app is live (the HELP badge
  // and "Talk to someone" appear only once it is); the server-rendered page holds only the focus-revealed help link.
];
for (const [url, action, nth, signedIn] of ROWS) {
  test(`the app is not live (its scripts hang): ${url} ${action}[${nth}] still shows the numbers`, async ({ page }) => {
    test.skip(!(process.env.CI || process.env.E2E_PREVIEW), 'production build only');
    if (signedIn) {
      const health = await (await page.request.get('/api/health')).json();
      test.skip(!health.accounts, 'NO DATABASE — this row DID NOT RUN');
      await page.goto('/help');
      const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })
      })).status, 'et_' + Math.random().toString(36).slice(2, 10));
      expect(status).toBe(200);
    }
    let held = 0;
    let tickets = 0;
    await page.route('**/_app/immutable/**/*.js', () => { held++; return new Promise<void>(() => {}); });
    await page.route('**/api/crisis/tickets', (r) => { tickets++; return r.continue(); });
    await page.goto(url, { waitUntil: 'commit' });
    const control = page.locator(`[data-action="${action}"]`).nth(nth);
    await expect(control).toBeVisible({ timeout: 15_000 });
    await control.click();
    for (const l of TELS) await expect(page.locator(`a[href="${l.href}"]`).first(), l.name).toBeVisible({ timeout: 5000 });
    expect(new URL(page.url()).pathname, 'the fallback opened the plain card').toBe('/help');
    expect(held, 'the app\'s scripts really were held back').toBeGreaterThan(0);
    expect(tickets, 'an early tap makes no ticket (recorded limit)').toBe(0);
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });
}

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
