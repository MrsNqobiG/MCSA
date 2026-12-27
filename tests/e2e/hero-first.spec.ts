import { test, expect } from '@playwright/test';

/** L893: the first screen a man opens is there at once, and its photo is asked for before the style files, not after them. */
test.use({ serviceWorkers: 'block' });

test('Home: its photo is asked for while the later script that also asks is still on its way', async ({ page }) => {
  let free = () => {}; const held = new Promise<void>((ok) => { free = ok; });
  await page.route('**/hero-boot.js', async (r) => { await held; await r.continue(); });
  const photo = page.waitForRequest((r) => r.url().includes('/look/room-faith.'), { timeout: 10_000 });
  await page.goto('/?screen=home', { waitUntil: 'commit' });
  try { expect((await photo).url()).toContain('/look/room-faith.avif'); } finally { free(); }
});

test('the first page has no photo, so none is downloaded (L1123)', async ({ page }) => {
  const photos: string[] = []; page.on('request', (r) => { if (r.url().includes('/look/')) photos.push(r.url()); });
  await page.goto('/'); await expect(page.locator('.phone .landing, .landing').first()).toBeVisible(); await expect(page.locator('html')).toHaveAttribute('data-ready');
  await page.waitForLoadState('networkidle'); expect(photos).toEqual([]);
});

for (const at of ['/', '/?screen=home']) test(`${at}: the first screen does not fade in from nothing`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/_app/**/*.js', (r) => r.abort()); // the page as the server sent it, before the app's code
  await page.addInitScript(() => {
    const w = window as unknown as { __seen: number[] }; w.__seen = [];
    const look = () => { const el = document.querySelector('.phone .lk'); if (el) w.__seen.push(Number(getComputedStyle(el).opacity)); if (w.__seen.length < 12) requestAnimationFrame(look); };
    requestAnimationFrame(look);
  });
  await page.goto(at);
  await expect.poll(() => page.evaluate(() => (window as unknown as { __seen: number[] }).__seen.length)).toBeGreaterThanOrEqual(12);
  expect(await page.evaluate(() => (window as unknown as { __seen: number[] }).__seen.filter((o) => o < 1)), 'frames in which he could not see it whole').toEqual([]);
});
