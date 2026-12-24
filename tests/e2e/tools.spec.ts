import { test, expect } from '@playwright/test';

/**
 * L406 — Better Man → Tools, the calm shell (Coping Toolkit spec §2; worklist CT-SHELL, CT-T1-T2): help first, Stop
 * always visible, words for every step, nothing kept or sent, calm screen stops the movement.
 */
test('the tools list: help first, grouped by need, evidence shown', async ({ page }) => {
  await page.goto('/tools');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
  await expect(page.getByRole('link', { name: /A stressful moment\s*Box breathing/ })).toBeVisible();
  await expect(page.getByText(/Evidence: moderate/)).toBeVisible();
});

test('box breathing runs step by step in words, Stop is always there, and it ends with a question only his phone keeps', async ({ page }) => {
  await page.clock.install();
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
  await page.goto('/tools/box');
  await page.getByRole('button', { name: '1 minute' }).click();
  await expect(page.getByText('Breathe in', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
  await page.clock.runFor(4_100);
  await expect(page.getByText('Hold', { exact: true })).toBeVisible();
  await page.clock.runFor(4_000);
  await expect(page.getByText('Breathe out', { exact: true })).toBeVisible();
  // a minute is four whole rounds of 16 s = 64 s; 8.1 s have passed, so run to just past 64 s
  await page.clock.runFor(56_200);
  await expect(page.locator('.done')).toContainText('Done');
  await page.getByRole('button', { name: 'A bit' }).click();
  await expect(page.getByText('Kept on this phone only, for you.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'help card' })).toHaveAttribute('href', '/help');
  expect(sent).toEqual([]);
});

test('cyclic sighing: two in, one long out, in that order and timing', async ({ page }) => {
  await page.clock.install();
  await page.goto('/tools/sigh');
  await page.getByRole('button', { name: '1 minute' }).click();
  await expect(page.getByText('Breathe in', { exact: true })).toBeVisible();
  await page.clock.runFor(2_100);
  await expect(page.getByText('A little more in', { exact: true })).toBeVisible();
  await page.clock.runFor(1_000);
  await expect(page.getByText('Long breath out', { exact: true })).toBeVisible();
});

test('the buzz is his choice, and never under calm screen', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __buzz: number }).__buzz = 0;
    Object.defineProperty(navigator, 'vibrate', { value: () => { (window as unknown as { __buzz: number }).__buzz++; return true; } });
  });
  await page.clock.install();
  await page.goto('/tools/box');
  await page.getByLabel(/Buzz when/).check();
  await page.getByRole('button', { name: '1 minute' }).click();
  await page.clock.runFor(4_300);
  expect(await page.evaluate(() => (window as unknown as { __buzz: number }).__buzz)).toBeGreaterThanOrEqual(2);
  await page.evaluate(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ calm: true })));
  await page.reload();
  await page.getByLabel(/Buzz when/).check();
  await page.getByRole('button', { name: '1 minute' }).click();
  await page.clock.runFor(8_300);
  expect(await page.evaluate(() => (window as unknown as { __buzz: number }).__buzz)).toBe(0);
});

test('a tap before the page is ready is never a dead tap: the lengths cannot be pressed until they work', async ({ page }) => {
  let go = () => {};
  const held = new Promise<void>((r) => { go = r; });
  await page.route('**/_app/**/*.js', async (r) => { await held; await r.continue(); }); // a slow phone: the words first, the script later
  await page.goto('/tools/box', { waitUntil: 'commit' });
  const one = page.getByRole('button', { name: '1 minute' });
  await expect(one).toBeVisible();
  await expect(one).toBeDisabled();
  go();
  await one.click(); // waits until it can be pressed
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
});

test('moving to another tool mid-session never carries the session over', async ({ page }) => {
  await page.goto('/tools/box');
  await page.getByRole('button', { name: '1 minute' }).click();
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
  await page.evaluate(() => { const a = document.createElement('a'); a.href = '/tools/sigh'; document.body.append(a); a.click(); });
  await expect(page.getByRole('heading', { name: 'Cyclic sighing' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stop' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '5 minutes' })).toBeVisible();
});

test('Stop ends it at once and goes back to the start', async ({ page }) => {
  await page.goto('/tools/sigh');
  await page.getByRole('button', { name: '1 minute' }).click();
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByRole('button', { name: '5 minutes' })).toBeVisible();
  await expect(page.getByText('5 minutes is the length that was studied.')).toBeVisible();
});

test('with calm screen on, the square does not move', async ({ page }) => {
  await page.goto('/tools/box');
  await page.evaluate(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ calm: true })));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-access-calm', '');
  await page.getByRole('button', { name: '1 minute' }).click();
  const [t, tr] = await page.locator('.square').evaluate((el) => [getComputedStyle(el).transitionDuration, getComputedStyle(el).transform]);
  expect(t.split(',').every((d) => parseFloat(d) === 0)).toBe(true);
  expect(tr).toBe('none');
});

test('an unknown tool is a plain 404, not an error page with a stack', async ({ page }) => {
  const res = await page.goto('/tools/nope');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'I need help now' })).toHaveAttribute('href', '/help');
});
