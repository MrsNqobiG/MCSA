import { test, expect } from '@playwright/test';

/** F515 (ON-12): the picture he picks as he joins. When it was not saved he used to be told nothing, and later found himself without one. Needs the database. */
for (const [what, answer] of [['no answer', null], ['a fault at MCSA', 500]] as const) {
  test(`the picture he picked was not saved (${what}): he is told, and where to pick it again`, async ({ page }) => {
    test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
    await page.goto('/?screen=popia');
    for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
    await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
    await page.fill('input[name="handle"]', 'pl_' + Math.random().toString(36).slice(2, 10)); await page.fill('input[name="passphrase"]', 'correct horse battery');
    await page.locator('[data-host-screen="join"] button.primary').click(); await expect(page.locator('.codes li')).toHaveCount(5);
    await page.route('**/api/profile/avatar', (r) => (answer ? r.fulfill({ status: answer, json: { ok: false, reason: 'error' } }) : r.abort()));
    await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check(); await page.locator('[data-host-screen="codes"] button.primary').click();
    await page.locator('[data-action="goHome"]:visible').first().click();
    await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
    const bar = page.locator('[data-notice="pictureLost"]'); await expect(bar).toContainText('Your picture was not saved');
    await page.unroute('**/api/profile/avatar');
    await bar.getByRole('link', { name: 'Pick it again' }).click(); await expect(page).toHaveURL(/\/profile\/avatar$/);
  });
}
