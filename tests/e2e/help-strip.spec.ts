import { test, expect, type Page } from '@playwright/test';

/** G123 (operator, 26 Dec): "the dark fill goes all the way around the background of the I need help now". The strip behind the help link is
    painted by the page behind it, so it is read here as pixels: beside the link, above it, and in the page below, all one colour. */
test.use({ serviceWorkers: 'block' });
/** the colour behind everything, which is all he sees past the page's top or end; and the page's own */
const behind = (page: Page) => page.evaluate(() => ['html', '.phone'].map((q) => getComputedStyle(document.querySelector(q)!).backgroundColor.replace(/[^\d,]/g, '')));
for (const theme of ['light', 'dark'] as const)
  test(`${theme}: one fill behind the help link and the page, and the link itself is unchanged`, async ({ page, context }) => {
    const reader = await context.newPage(); // the app's own rules refuse a picture from a data: address
    await page.setViewportSize({ width: 390, height: 700 });
    await page.addInitScript((t) => localStorage.setItem('mcsa.theme.v1', t), theme);
    for (const url of ['/goodbye', '/welcome/about', '/crews', '/webinars']) {
      await page.goto(url);
      await expect(page.locator('.lk-page')).toBeVisible();
      const link = page.locator('.help-link'), b = (await link.boundingBox())!;
      const png = (await page.screenshot()).toString('base64');
      const seen = await reader.evaluate(async ([src, spots]) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + src; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d')!; x.drawImage(img, 0, 0);
        const k = img.width / 390;
        return spots.map(([a, d]) => [...x.getImageData(Math.round(a * k), Math.round(d * k), 1, 1).data].slice(0, 3).join(','));
      }, [png, [[4, b.y + b.height / 2], [195, 4], [386, b.y + b.height / 2], [4, b.y + b.height + 12], ...[4, 8, 12, 378, 382, 386].flatMap((a) => [[a, b.y + b.height - 2], [a, b.y + b.height + 2]])]] as [string, number[][]]);
      if (theme === 'light') expect(new Set(seen).size, `${url}: ${seen.join(' | ')}`).toBe(1);
      // dark: the warm light falls off from the top right, so what must never show is an edge beside the link and just below it
      const px = seen.map((s) => s.split(',').map(Number)), steps = [4, 6, 8, 10, 12, 14].map((i) => Math.max(...px[i].map((n, c) => Math.abs(n - px[i + 1][c]))));
      expect(Math.max(...steps), `${url}: an edge under the help link: ${seen.slice(4).join(' | ')}`).toBeLessThanOrEqual(3);
      expect(seen[0].split(',').map(Number).every((n) => (theme === 'dark' ? n < 130 : n > 200)), `${url}: ${seen[0]}`).toBe(true);
      expect((await behind(page)).join(' '), `${url}: what shows when he pulls the page down past its top`).toBe(theme === 'light' ? `${seen[0]} ${seen[0]}` : '12,8,6 0,0,0,0'); // dark: the page lets the one light through
      expect(await link.evaluate((e) => { const s = getComputedStyle(e); return [s.backgroundColor, s.minHeight, s.borderTopWidth].join(' '); }), url).toMatch(/^rgb\(25[0-5], 25[0-5], 25[0-5]\) 48px 1/);
    }
  });

test('the help pages keep their own plain background when he comes to them from a dark page', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mcsa.theme.v1', 'dark'));
  const under = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  await page.goto('/goodbye'); await expect.poll(under).toBe('rgb(12, 8, 6)');
  await page.locator('.help-link').click(); await expect(page).toHaveURL(/\/help/); await expect.poll(under).toBe('rgb(240, 232, 222)');
  await page.goto('/help/numbers'); expect(await under()).toBe('rgb(240, 232, 222)');
});

test('the main screens too: dark behind home and Settings, plain behind the help numbers', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mcsa.theme.v1', 'dark'));
  for (const screen of ['home', 'settings', 'rooms']) { await page.goto('/?screen=' + screen); await expect.poll(async () => new Set(await behind(page)).size, { message: screen }).toBe(1); }
  await page.goto('/?screen=help');
  await expect(page.locator('.phone[data-screen="help"]')).toBeVisible();
  expect((await behind(page))[0]).toBe('240,232,222');
});
