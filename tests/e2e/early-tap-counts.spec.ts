import { test, expect, type Page } from '@playwright/test';

/** F27: a button tapped before the page's code runs (a slow phone, a slow line) counts once it does; only the last one, and only if he tapped nothing else since. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 760 } });
/** opens a page whose code has not arrived; @returns lets it arrive */
async function asleep(page: Page, path: string) {
  let wake = () => {}; const held = new Promise<void>((ok) => { wake = ok; });
  await page.route('**/_app/immutable/**/*.js', async (r) => { await held; await r.continue(); });
  await page.goto(path, { waitUntil: 'commit' });
  return wake;
}
const mode = (page: Page) => page.locator('html');
/** F44: a tap on a mode opens the sheet that says what changes; the early tap must open the right one */
const sheet = (page: Page, name: string) => expect(page.locator('.mode-sheet h2')).toHaveText(`Switch to ${name}?`);
const yes = (page: Page) => page.locator('[data-action="mode.switch"]').click();

test('Settings: Battery saver tapped early is chosen once the page is ready, and only once', async ({ page }) => {
  const wake = await asleep(page, '/?screen=settings');
  await page.locator('[data-mode-pick="offline"]').click();
  await page.locator('[data-mode-pick="saver"]').click(); // he changed his mind: the last tap counts
  await expect(mode(page)).not.toHaveAttribute('data-mode', /./); // nothing yet: no code is running
  wake();
  await sheet(page, 'Battery saver'); await yes(page);
  await expect(mode(page)).toHaveAttribute('data-mode', 'saver');
  await page.locator('[data-mode-pick="offline"]').click(); await yes(page);
  await expect(mode(page)).toHaveAttribute('data-mode', 'offline');
  await page.waitForTimeout(400);
  await expect(mode(page)).toHaveAttribute('data-mode', 'offline'); // the early tap does not come back
});

test('Help tapped early opens the numbers', async ({ page }) => {
  const wake = await asleep(page, '/?screen=home');
  await page.locator('[data-action="goHelp"], [data-action="tb.go"]:has-text("Help")').first().click();
  wake();
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

test('a tap somewhere else after it means he moved on: nothing is chosen for him', async ({ page }) => {
  const wake = await asleep(page, '/?screen=settings');
  await page.locator('[data-mode-pick="saver"]').click();
  await page.locator('.phone h1, .phone [role="heading"]').first().click();
  wake();
  await page.waitForLoadState('networkidle'); await page.waitForTimeout(400); // the code is running
  await expect(page.locator('.mode-sheet')).toHaveCount(0);
  await page.locator('[data-mode-pick="offline"]').click(); await yes(page);
  await expect(mode(page)).toHaveAttribute('data-mode', 'offline');
  await page.goto('/?screen=settings');
  await expect(page.locator('[data-mode-pick="offline"]')).toHaveAttribute('aria-checked', 'true');
});

test('a tap made while the code is starting wins over the older one', async ({ page }) => {
  // the moment the code is up, before anything else runs, the waiting tap lands: this is where the browser puts it
  await page.addInitScript(() => { let up = false; Object.defineProperty(window, 'mcsaAwake', { get: () => up, set: (x: boolean) => { up = x; document.querySelector<HTMLButtonElement>('[data-mode-pick="offline"]')?.click(); } }); });
  const wake = await asleep(page, '/?screen=settings');
  await page.locator('[data-mode-pick="saver"]').click();
  wake();
  await sheet(page, 'Offline-ready');
  await page.waitForTimeout(400);
  await sheet(page, 'Offline-ready');
});

test('a switch first shown as off that was really on is not turned off for him', async ({ page }) => {
  await page.route('**/_app/immutable/**/*.js', (r) => r.continue()); // from the first visit, or Safari reuses the code it has and nothing is held back
  await page.goto('/?screen=settings'); await page.waitForLoadState('networkidle');
  const sounds = page.getByRole('switch', { name: /sound/i });
  if (await sounds.getAttribute('aria-checked') !== 'true') await sounds.click();
  await expect(sounds).toHaveAttribute('aria-checked', 'true');
  const wake = await asleep(page, '/?screen=settings');
  await expect(sounds).toHaveAttribute('aria-checked', 'false'); // the page as it first arrives
  expect(await page.evaluate(() => Boolean((window as unknown as { mcsaAwake?: boolean }).mcsaAwake)), 'the code is not running yet').toBe(false);
  await sounds.click();
  wake();
  await expect(sounds).toHaveAttribute('aria-checked', 'true');
  await page.waitForTimeout(400);
  await expect(sounds).toHaveAttribute('aria-checked', 'true');
});
