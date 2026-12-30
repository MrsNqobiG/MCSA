import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './settled';

/**
 * Batch 08 part 2 (reviewed 19 Dec 2026): N10 Block (real POST /api/dm, mocked here so each server answer can be
 * shown), MJ-14 Worried (plain, sends nothing) and ON-32 For the people who love him (public, no writes).
 */
const ROUTES = [
  ['/safety/block?handle=Member003_demo', 'N10'],
  ['/worried', 'MJ-14'],
  ['/for-family', 'ON-32']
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

    // G30: N10's button fades in as the page starts; measure the colours he reads, not a half-faded frame
    if (code === 'N10') await expect(page.locator('[data-action="n10.block"]')).toBeEnabled();
    // F127: the same on ON-32. Its Share button is off until the page's code runs, then fades in; Safari on a phone was read mid-fade (CI, 25 Dec).
    if (code === 'ON-32') await expect(page.locator('[data-action="on32.share"]')).toBeEnabled();
    await settled(page);
    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
  });
}

async function confirmBlock(page: import('@playwright/test').Page) {
  await page.locator('[data-action="n10.block"]').click();
  await page.getByRole('button', { name: 'Block', exact: true }).click();
}

test('N10 says "blocked" only when the server answers ok, and sends the real block request', async ({ page }) => {
  let sent: unknown = null;
  await page.route('**/api/dm', async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, blocked: true }) });
  });
  await page.goto('/safety/block?handle=Member003_demo');
  await expect(page.locator('[data-action="n10.block"]')).toBeEnabled();
  await confirmBlock(page);
  await expect(page.locator('main')).toHaveAttribute('data-block-state', 'blocked');
  expect(sent).toEqual({ block: 'Member003_demo', on: true });
});

test('N10 signed out, server error and no answer each say what is known, never "blocked"', async ({ page }) => {
  await page.route('**/api/dm', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: '{"ok":false,"reason":"signed_out"}' }));
  await page.goto('/safety/block?handle=Member003_demo');
  await confirmBlock(page);
  await expect(page.locator('main')).toHaveAttribute('data-block-state', 'signed_out');
  await expect(page.getByRole('alert')).toContainText('Nothing was changed');

  await page.unroute('**/api/dm');
  await page.route('**/api/dm', (route) => route.fulfill({ status: 500, body: 'boom' }));
  await confirmBlock(page);
  await expect(page.locator('main')).toHaveAttribute('data-block-state', 'failed');

  await page.unroute('**/api/dm');
  await page.route('**/api/dm', (route) => route.abort('internetdisconnected'));
  await confirmBlock(page);
  await expect(page.locator('main')).toHaveAttribute('data-block-state', 'failed');
  await expect(page.getByRole('alert')).toContainText("can't say if he is blocked"); // F30: nobody is signed in, so nothing can be kept
});

test('N10 with no usable handle asks nothing and sends nothing', async ({ page }) => {
  const calls: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/api/dm')) calls.push(r.url()); });
  await page.goto('/safety/block?handle=%3Cscript%3E');
  await expect(page.locator('[data-action="n10.block"]')).toHaveCount(0);
  expect(calls).toEqual([]);
});

test('MJ-14 Worried: says plainly it is not connected, points to /help, and sends nothing', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(`${r.method()} ${r.url()}`); });
  await page.goto('/worried');
  await expect(page.locator('main')).toHaveAttribute('data-connected', 'false');
  await expect(page.locator('main')).toContainText('not connected yet');
  await expect(page.locator('main .help-out a')).toHaveAttribute('href', '/help');
  await expect(page.locator('main form')).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('ON-32 For the people who love him: help link plain, share reports what really happened, no writes', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET' || r.url().includes('/api/')) writes.push(`${r.method()} ${r.url()}`); });
  await page.goto('/for-family');
  const help = page.locator('main .help-out a'); // F415: above the advice and again under it
  await expect(help).toHaveCount(2);
  for (const a of await help.all()) await expect(a).toHaveAttribute('href', '/help');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  });
  await page.locator('[data-action="on32.share"]').click();
  await expect(page.getByRole('status').filter({ hasText: "can't share from here" })).toBeVisible(); // the read-aloud control has a status line of its own
  expect(writes).toEqual([]);
});
