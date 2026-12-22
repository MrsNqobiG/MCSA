import { test, expect } from '@playwright/test';
import { NUMBERS } from './lines';

/** F29: a screen that comes later must never take Help away from under his finger. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 640 } });

test('he is pressing Help when the screen arrives: the tap still counts, and he gets the numbers', async ({ page }) => {
  let come = () => {}; const held = new Promise<void>((ok) => { come = ok; });
  let holds = 0;
  await page.route('**/_app/immutable/**/*.js', async (r) => {
    const res = await r.fetch(), body = await res.text();
    if (body.includes('Three documents. Reviewed by hand')) { holds++; await held; }
    await r.fulfill({ response: res, body });
  });
  await page.goto('/?screen=pro2');
  const help = page.locator('.wait a[href="/help"]');
  await expect(help).toBeVisible();
  await expect.poll(() => holds).toBeGreaterThan(0); // the screen really is on its way
  const at = (await help.boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  come();
  await page.waitForTimeout(700);
  await page.mouse.up();
  await page.waitForURL('**/help');
  await expect(page.locator(NUMBERS)).toBeVisible();
});

test('when he is not pressing anything, the screen comes as soon as it is here', async ({ page }) => {
  await page.goto('/?screen=pro2');
  await expect(page.getByRole('heading', { name: 'Verify your credentials' })).toBeVisible();
  await expect(page.getByText('Getting this page…')).toHaveCount(0);
});
