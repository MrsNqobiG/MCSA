import { test, expect } from '@playwright/test';

// F64: Home's first paint waits for every style file linked in its head. It had 31 (one for each screen it can load later) and
// failed the page-speed check in CI at 2.9 s. This counts them on the served page; Lighthouse in CI measures the time itself.
test('Home links few style files in its head, and a screen loaded later still arrives styled', async ({ page, request }) => {
  const html = await (await request.get('/')).text();
  const sheets = html.match(/<link[^>]+rel="stylesheet"[^>]*>/g) ?? [];
  expect(sheets.length, sheets.join('\n')).toBeLessThanOrEqual(10);
  expect(html.length).toBeLessThan(20_000); // and they were not moved into the page itself

  await page.goto('/?screen=rally');
  const screen = page.locator('.lk-scroll').first();
  await expect(screen).toBeVisible();
  await expect(page.getByText('Getting this page…')).toHaveCount(0);
  // its own rules are in the page: at least one style element was added by the screen's script
  expect(await page.evaluate(() => [...document.querySelectorAll('style')].some((s) => /\.svelte-[a-z0-9]+/.test(s.textContent ?? '')))).toBe(true);
});
