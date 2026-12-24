import { test, expect, type Page } from '@playwright/test';

/**
 * F76: a pick-list he uses BEFORE the page's code has arrived must keep his choice when the code takes the page over
 * (the F72 fault on the brother's fund page, looked for in the shared Picker). The code is held back, he picks, the
 * code is let go, and the page must still show, and act on, what he chose.
 */
async function heldPage(page: Page, url: string) {
  let go!: () => void;
  const held = new Promise<void>((r) => { go = r; });
  await page.route('**/_app/immutable/**/*.js', async (route) => { await held; await route.continue(); });
  await page.goto(url, { waitUntil: 'commit' });
  return async () => { go(); await page.waitForLoadState('networkidle'); await page.unroute('**/_app/immutable/**/*.js'); };
}

test('N121 partners: a kind picked before the code arrives stays picked, and the list is filtered by it', async ({ page }) => {
  await page.goto('/partners'); await page.waitForLoadState('networkidle');
  const kind = page.getByLabel('Kind of partner', { exact: true }), rows = page.locator('main ul.list > li');
  const all = await rows.count();
  const value = await kind.locator('option').nth(1).getAttribute('value') as string;
  await kind.selectOption(value);
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeVisible();
  const filtered = await rows.count();
  expect(filtered).toBeLessThan(all); // the filter is a real one, so the check below can tell

  const release = await heldPage(page, '/partners');
  await expect(kind).toBeVisible();
  await kind.selectOption(value);
  await release();
  await expect(kind).toHaveValue(value);
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeVisible();
  await expect(rows).toHaveCount(filtered);
});

test('N7 Start a Fireside: a language picked before the code arrives stays picked', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.PG_URL_OPERATIONAL, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/firesides');
  const su = await page.evaluate(async (handle) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'Ep_' + Math.random().toString(36).slice(2, 10));
  expect(su).toBe(200);

  const release = await heldPage(page, '/firesides/request');
  const lang = page.locator('select[name="language"]');
  await expect(lang).toBeVisible();
  const value = await lang.locator('option').nth(2).getAttribute('value') as string;
  expect(value).toBeTruthy();
  await lang.selectOption(value);
  await release();
  await expect(lang).toHaveValue(value);
});
