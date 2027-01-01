import { test, expect, type Page } from '@playwright/test';

/**
 * U9 (operator 6 Dec: make the mock-up screens fully work): A17 Saved against the real backend. He saves a real post on
 * A4 (the button changes only once the server said yes), finds it on A17, takes it out again. Loading, error and empty
 * are said in words. A failed save says so and changes nothing.
 */
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);

async function realPost(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/help');
  const handle = 'sv_' + Math.random().toString(36).slice(2, 10);
  expect(await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toBe(200);
  const body = 'synthetic saved check ' + handle;
  expect(await post(page, '/api/posts', { roomId: 'father', body })).toBe(200);
  await page.goto('/?screen=home');
  const card = page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: body });
  await card.waitFor({ timeout: 10000 });
  return { card, body };
}

test('A4 → A17: he saves a real post, finds it on Saved, and takes it out', async ({ page }) => {
  const { card, body } = await realPost(page);
  const save = card.locator('[data-action="p.save"]');
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await expect(save).toHaveAccessibleName('Save');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  expect((await save.boundingBox())!.height).toBeGreaterThanOrEqual(47.5);
  await page.reload(); // it came from the server, not the phone
  await expect(page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: body }).locator('[data-action="p.save"]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/?screen=saved');
  const a17 = page.locator('[data-screen-label="A17 Saved"]');
  await expect(a17.locator('article', { hasText: body })).toBeVisible({ timeout: 10000 });
  await expect(a17).not.toContainText('Dr Mokoena'); // never the design's rows once signed in
  await a17.locator('article', { hasText: body }).getByRole('button', { name: 'Remove' }).click();
  await expect(a17.locator('[data-empty]')).toContainText('Nothing saved yet.');
  await expect(a17.locator('.list')).toBeFocused(); // review U9: focus never lost with the removed row
  await page.goto('/?screen=home');
  await expect(page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: body }).locator('[data-action="p.save"]')).toHaveAttribute('aria-pressed', 'false');
});

test('A4: a save the server refused says so and changes nothing', async ({ page }) => {
  const { card } = await realPost(page);
  await page.route('**/api/saved', (r) => r.fulfill({ status: 404, json: { ok: false, reason: 'not_found' } })); // F516: a clear no; no answer at all waits on his phone (save-offline.spec.ts)
  await card.locator('[data-action="p.save"]').click();
  await expect(page.getByText("That didn't save. Try again when you have signal.")).toBeVisible();
  await expect(card.locator('[data-action="p.save"]')).toHaveAttribute('aria-pressed', 'false');
});

test('A17, F521: a post he took out with no answer from MCSA stays out while his press waits, and is really out once it has gone', async ({ page }) => {
  const { card, body } = await realPost(page); await card.locator('[data-action="p.save"]').click(); await expect(card.locator('[data-action="p.save"]')).toHaveAttribute('aria-pressed', 'true');
  await page.route('**/api/saved', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue())); // the list can be read; his press can't get through
  await page.goto('/?screen=saved'); const a17 = page.locator('[data-screen-label="A17 Saved"]'), row = a17.locator('article', { hasText: body });
  await row.getByRole('button', { name: 'Remove' }).click(); await expect(a17.locator('[data-empty]')).toBeVisible();
  const read = page.waitForResponse((r) => r.url().endsWith('/api/saved') && r.request().method() === 'GET'); await page.reload();
  expect(JSON.stringify(await (await read).json())).toContain(body); // MCSA still has it
  await expect(a17.locator('[data-empty]')).toContainText('Nothing saved yet.'); await expect(row).toHaveCount(0);
  await page.unrouteAll({ behavior: 'wait' }); await page.reload();
  await expect.poll(async () => JSON.stringify(await (await page.request.get('/api/saved')).json())).not.toContain(body); await expect(row).toHaveCount(0);
});

test('A17: a list that cannot load says so, offers Try again, and recovers', async ({ page }) => {
  await realPost(page);
  let fail = true;
  await page.route('**/api/saved', (r) => (fail ? r.fulfill({ status: 500, json: { ok: false } }) : r.continue()));
  await page.goto('/?screen=saved');
  const a17 = page.locator('[data-screen-label="A17 Saved"]');
  await expect(a17.locator('[data-state="error"]')).toContainText("Couldn't load your saved posts.", { timeout: 10000 });
  await expect(a17.locator('[data-empty]')).toHaveCount(0); // an error is never shown as "nothing saved"
  fail = false;
  await a17.getByRole('button', { name: 'Try again' }).click();
  await expect(a17.locator('[data-empty]')).toContainText('Nothing saved yet.');
});

test('A4: demo posts have no Save (nothing to save to); signed out, A17 keeps the design rows', async ({ page }) => {
  await page.goto('/?screen=home');
  await expect(page.locator('[data-screen-label="A4 Home feed"] .post').first()).toBeVisible();
  await expect(page.locator('[data-action="p.save"]')).toHaveCount(0);
  await page.goto('/?screen=saved');
  await expect(page.locator('[data-screen-label="A17 Saved"] article').first()).toBeVisible();
});
