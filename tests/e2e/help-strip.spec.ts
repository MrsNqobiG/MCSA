import { test, expect } from '@playwright/test';

/** G123 (operator, 26 Dec): "the dark fill goes all the way around the background of the I need help now". The strip behind the help link is
    painted by the page behind it, so it is read here as pixels: beside the link, above it, and in the page below, all one colour. */
test.use({ serviceWorkers: 'block' });
for (const theme of ['light', 'dark'] as const)
  test(`${theme}: one colour behind the help link and the page, and the link itself is unchanged`, async ({ page, context }) => {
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
        return (spots as number[][]).map(([a, d]) => [...x.getImageData(Math.round(a * k), Math.round(d * k), 1, 1).data].slice(0, 3).join(','));
      }, [png, [[4, b.y + b.height / 2], [195, 4], [386, b.y + b.height / 2], [4, b.y + b.height + 12]]] as const);
      expect(new Set(seen).size, `${url}: ${seen.join(' | ')}`).toBe(1);
      expect(seen[0].split(',').map(Number).every((n) => (theme === 'dark' ? n < 60 : n > 200)), `${url}: ${seen[0]}`).toBe(true);
      expect(await link.evaluate((e) => { const s = getComputedStyle(e); return [s.backgroundColor, s.minHeight, s.borderTopWidth].join(' '); }), url).toMatch(/^rgb\(25[0-5], 25[0-5], 25[0-5]\) 48px 1/);
    }
  });

test('the help pages keep their own plain background when he comes to them from a dark page', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mcsa.theme.v1', 'dark'));
  const behind = () => page.locator('.phone.lk-page').count();
  await page.goto('/goodbye'); expect(await behind()).toBe(1);
  await page.locator('.help-link').click(); await expect(page).toHaveURL(/\/help/); expect(await behind()).toBe(0);
  await page.goto('/help/numbers'); expect(await behind()).toBe(0);
});
