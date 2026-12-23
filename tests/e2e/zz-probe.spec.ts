import { test, type Page } from '@playwright/test';

test.use({ serviceWorkers: process.env.PROBE_SW === 'block' ? 'block' : 'allow' });

async function go(page: Page, to: string, step: string) {
  const t = Date.now();
  let why = '';
  await page.goto(to, { timeout: 100_000 }).catch((e: Error) => { why = e.message.split('\n')[0]; });
  const s = Math.round((Date.now() - t) / 1000);
  if (s >= 10 || why) console.log(`PROBE SLOW-OR-FAILED ${step} ${s}s ${why || 'loaded'} worker=${await page.evaluate(() => !!navigator.serviceWorker?.controller).catch(() => 'unreadable')}`);
  return !why;
}

test('the PR 24 steps', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await go(page, '/access', '1-access');
  await page.evaluate(() => { localStorage.removeItem('mcsa.mode.v1'); localStorage.removeItem('mcsa.theme.v1'); });
  await go(page, '/?screen=rooms', '2-rooms-best');
  await page.locator('.lk-photo').first().waitFor({ state: 'attached' });
  await go(page, '/?screen=settings', '3-settings');
  await page.locator('[data-mode-pick="saver"]').click();
  const ok = await go(page, '/?screen=rooms', '4-rooms-after-saver');
  if (!ok) console.log(`PROBE a second try straight after: ${await go(page, '/?screen=rooms', '5-second-try')}`);
});

// the control: the same page loads with no change of mode, so a stall here clears the mode switch
test('the same loads, mode never touched', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const s of ['rooms', 'settings', 'rooms', 'home', 'rooms']) await go(page, `/?screen=${s}`, `control-${s}`);
});
