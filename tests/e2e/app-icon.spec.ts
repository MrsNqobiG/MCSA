import { test, expect, type Page } from '@playwright/test';

/** ST-24 (L1120): the name and icon he picks are what the browser itself would put on the home screen. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 700 } });
const main = (page: Page) => page.locator('main[data-screen-code="ST-24"]');
const manifest = (page: Page) => page.locator('link[rel="manifest"]').getAttribute('href');
/** what Chrome reads: the manifest it parsed, its faults, and why it could not be added */
async function read(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const m = await cdp.send('Page.getAppManifest');
  return { ...JSON.parse(m.data ?? '{}'), url: m.url, faults: m.errors } as { name: string; id?: string; url: string; faults: unknown[]; icons: { src: string }[] };
}

test('he picks Notes: every page then offers that name and icon, and picking MCSA puts it back', async ({ page, browserName }) => {
  await page.goto('/settings/app-icon');
  await expect(main(page).getByRole('radio', { name: 'MCSA' })).toBeChecked();
  await expect(main(page).getByRole('button', { name: 'In use' })).toBeDisabled();
  await main(page).getByRole('radio', { name: 'Notes' }).check();
  expect(await manifest(page)).toBe('/manifest.webmanifest'); // looking is not picking
  await main(page).getByRole('button', { name: 'Use this' }).click();
  await expect(main(page).getByRole('status')).toContainText('it will be called Notes');
  expect(await manifest(page)).toBe('/plain.webmanifest');
  await main(page).getByRole('link', { name: 'Add it to my home screen' }).click();
  await page.waitForURL('**/welcome/install');
  await expect(page.locator('main .tile-txt strong')).toHaveText('Notes');
  expect(await manifest(page)).toBe('/plain.webmanifest');
  if (browserName === 'chromium') {
    const m = await read(page);
    expect([m.name, m.id, m.faults]).toEqual(['Notes', '/plain', []]); // its own id: one that is added never turns back into MCSA
    expect(JSON.stringify(m)).not.toMatch(/MCSA|conference|majita/i);
    for (const i of m.icons) expect((await page.request.get(i.src)).status(), i.src).toBe(200);
  }
  await page.goto('/settings/shared-phone'); await expect(page.locator('[data-row="icon"]')).toContainText('You picked Notes');
  await page.locator('[data-row="icon"]').click();
  await main(page).getByRole('radio', { name: 'MCSA' }).check(); await main(page).getByRole('button', { name: 'Use this' }).click();
  await expect(main(page)).toHaveAttribute('data-icon', 'mcsa');
  await page.goto('/'); expect(await manifest(page)).toBe('/manifest.webmanifest');
});

test('a phone that keeps nothing: it says so and changes nothing; help comes first', async ({ page }) => {
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
  await page.goto('/settings/app-icon');
  await main(page).getByRole('radio', { name: 'Notes' }).check(); await main(page).getByRole('button', { name: 'Use this' }).click();
  await expect(main(page).getByRole('alert')).toContainText('Nothing changed'); await expect(main(page)).toHaveAttribute('data-icon', 'mcsa');
  expect(await manifest(page)).toBe('/manifest.webmanifest');
  await expect(page.locator('a[href="/help"]').first()).toBeAttached();
});
