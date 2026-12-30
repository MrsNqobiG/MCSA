import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BUSY_HTML } from '../../src/lib/server/busy-page';

/** N81 (F261): the server put his request aside (when, and what never is: tests/unit/load-shed.test.ts). The real page, pressed as he would, with scripts off. */
test('busy: help is the first thing he reaches, and Try again brings the page he wanted', async ({ browser, baseURL }) => {
  const c = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', javaScriptEnabled: false, viewport: { width: 320, height: 640 } }), page = await c.newPage(); let busy = true;
  await page.route('**/directory**', (r) => (busy ? r.fulfill({ status: 503, contentType: 'text/html; charset=utf-8', body: BUSY_HTML }) : r.continue()));
  await page.goto('/directory?from=x'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('The app is busy right now'); await expect(page.getByRole('link').first()).toHaveAttribute('href', '/help');
  await page.getByRole('link', { name: 'Try again' }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('The app is busy right now'); // still busy: the same page, not an error
  busy = false; await page.getByRole('link', { name: 'Try again' }).click(); await expect(page).toHaveURL(/\/directory\?from=x$/); await expect(page.getByText('busy right now')).toHaveCount(0);
  await c.close();
  const seen = await (await browser.newContext()).newPage(); await seen.setViewportSize({ width: 320, height: 640 }); await seen.setContent(BUSY_HTML);
  expect(await seen.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); expect((await seen.getByRole('link').first().boundingBox())!.height).toBeGreaterThanOrEqual(24);
  expect((await new AxeBuilder({ page: seen }).analyze()).violations.map((v) => v.id)).toEqual([]); await seen.context().close();
});
