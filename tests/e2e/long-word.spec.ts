import { test, expect, type Page } from '@playwright/test';

/** L1160: a post can hold one very long word, such as a link. Home shows all of it, on more lines, never cut off at the edge. */
test.use({ viewport: { width: 320, height: 700 }, serviceWorkers: 'block' });
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) =>
  (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);

test('a post with one very long word is read in full on Home', async ({ page, request }) => {
  test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
  const id = Math.random().toString(36).slice(2, 10), word = 'link' + id + 'a'.repeat(90);
  await page.goto('/help');
  expect(await post(page, '/api/auth/signup', { handle: 'lw_' + id, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).toBe(200);
  expect(await post(page, '/api/posts', { roomId: 'father', body: word })).toBe(200);
  await page.goto('/?screen=home');
  const body = page.locator('.post .body', { hasText: word });
  await expect(body).toBeVisible();
  expect(await body.evaluate((b) => b.scrollWidth <= b.clientWidth + 1)).toBe(true);
});
