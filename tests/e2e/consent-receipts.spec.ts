import { test, expect, type Page } from '@playwright/test';

/**
 * GH1 — N34 / ST-19 "Your consent receipts", as a man meets it. Signed out: asks him to sign in, help first, no-store.
 * Signed in: his sign-up consents are listed with the words he saw; a withdrawal is added on top and the yes stays;
 * the page carries no account id. G44: kept on the F35 page, which lists every receipt and so has no page cursor.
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
  await expect(page.locator('main')).toContainText('Sign in to see your receipts.');
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
});

test('signed in: his receipts with the words he saw; a withdrawal goes on top; no account id; the address cannot change the list', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = 'cr_man_' + Math.random().toString(36).slice(2, 8);
  const su = await post(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  expect(su.status).toBe(200);

  const rows = page.getByRole('list', { name: 'Your receipts' }).getByRole('listitem');
  await page.goto('/privacy/receipts');
  const before = await rows.count();
  await expect(rows.filter({ hasText: 'Crisis features: yes' })).toHaveCount(1);
  await rows.filter({ hasText: 'Crisis features: yes' }).getByRole('link').click();
  await expect(page.locator('blockquote')).not.toBeEmpty();

  const w = await post(page, '/api/consent', { purpose: 'crisis_features', granted: false });
  expect(w.status).toBe(200);
  await page.goto('/privacy/receipts');
  await expect(rows).toHaveCount(before + 1);
  await expect(rows.first()).toContainText('Crisis features: no');
  await expect(rows.filter({ hasText: 'Crisis features: yes' })).toHaveCount(1);

  const me = await (await page.request.get('/api/me')).json();
  const data = await (await page.request.get('/privacy/receipts/__data.json')).text();
  if (me.accountId) { expect(data).not.toContain(me.accountId); expect(await page.content()).not.toContain(me.accountId); }

  // nothing in the address picks a different list: a made-up cursor changes nothing
  await page.goto('/privacy/receipts?before=nonsense');
  await expect(rows).toHaveCount(before + 1);
});

test('works with JavaScript off (signed out view)', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto('/privacy/receipts');
  await expect(p.locator('main')).toContainText('Sign in to see your receipts.');
  await ctx.close();
});
