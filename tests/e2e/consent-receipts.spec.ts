import { test, expect, type Page } from '@playwright/test';

/**
 * GH1 — N34 / ST-19 "Your consent receipts", as a man meets it. Signed out: asks him to sign in, help first, no-store.
 * Signed in: his sign-up consents are listed with the words he saw; a withdrawal is added on top and the yes stays;
 * the page carries no account id; a bad page cursor says so and never shows the list from the start as if it were it.
 * Needs the database.
 */
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => {
  const r = await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  return { status: r.status, json: await r.json().catch(() => null) };
}, [path, body] as const);

test('signed out: asks him to sign in, help route first, never cached', async ({ page }) => {
  const res = await page.goto('/privacy/receipts');
  expect(res?.status()).toBe(200);
  expect(res?.headers()['cache-control']).toContain('no-store');
  await expect(page.locator('main')).toContainText('Sign in to see your consent receipts.');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
});

test('signed in: his receipts with the words he saw; a withdrawal goes on top; no account id; bad cursor is honest', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = 'cr_man_' + Math.random().toString(36).slice(2, 8);
  const su = await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  expect(su.status).toBe(200);

  await page.goto('/privacy/receipts');
  await expect(page.locator('li.line[data-purpose="crisis_features"]').first()).toContainText('Crisis features: Yes');
  await page.locator('li.line[data-purpose="crisis_features"]').first().locator('summary').click();
  await expect(page.locator('li.line[data-purpose="crisis_features"]').first().locator('.words')).not.toBeEmpty();

  const w = await post(page, '/api/consent', { purpose: 'crisis_features', granted: false });
  expect(w.status).toBe(200);
  await page.goto('/privacy/receipts');
  const cf = page.locator('li.line[data-purpose="crisis_features"]');
  await expect(cf.first()).toContainText('Crisis features: No');
  await expect(cf.nth(1)).toContainText('Crisis features: Yes');

  const me = await (await page.request.get('/api/me')).json();
  const data = await (await page.request.get('/privacy/receipts/__data.json')).text();
  if (me.accountId) { expect(data).not.toContain(me.accountId); expect(await page.content()).not.toContain(me.accountId); }

  await page.goto('/privacy/receipts?before=nonsense');
  await expect(page.locator('main [role="alert"]')).toContainText('could not be found');
  await expect(page.locator('li.line')).toHaveCount(0);
});

test('works with JavaScript off (signed out view)', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto('/privacy/receipts');
  await expect(p.locator('main')).toContainText('Sign in to see your consent receipts.');
  await ctx.close();
});
