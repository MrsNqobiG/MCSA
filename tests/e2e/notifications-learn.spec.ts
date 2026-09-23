import { test, expect, type Page } from '@playwright/test';

/**
 * M5.1/M5.2 through the real screens: a Respect on his post appears on A26 as the design's own
 * sentence with the real count; "Mark all read" clears the dot on the server; a Learn step
 * completed on L2 is still done after a reload. Needs the database.
 */
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  return page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle);
}

test('notifications carry the real count; learn progress survives a reload', async ({ page, browser }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  const author = 'nt_' + Math.random().toString(36).slice(2, 10);
  expect(await signup(page, author)).toBe(200);
  const post = await (await page.request.post('/api/posts', { headers: { origin: new URL(page.url()).origin }, data: { roomId: 'father', body: 'synthetic post for a notification ' + author } })).json();
  expect(post.ok).toBe(true);

  const other = await browser.newContext();
  const o = await other.newPage();
  expect(await signup(o, 'ot_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  const r = await o.request.post(`/api/posts/${post.postId}/react`, { headers: { origin: new URL(o.url()).origin }, data: { kind: 'respect', on: true } });
  expect(r.status()).toBe(200);
  await other.close();

  await page.goto('/?screen=notifs');
  const screen = page.locator('[data-screen-label="A26 Notifications"]');
  await expect(screen).toContainText('1 majita have your back on your Fatherhood post.', { timeout: 10000 });
  await expect(screen).not.toContainText('synthetic post'); // never the text
  await page.getByRole('button', { name: /Mark all read/ }).click();
  await expect.poll(async () => (await (await page.request.get('/api/notifications')).json()).notifications.every((n: { unread: boolean }) => !n.unread)).toBe(true);

  // Learn: one step forward on L2, then reload — still there
  await page.goto('/?screen=lesson');
  const before = (await (await page.request.get('/api/learn/progress')).json()).progress;
  await page.getByRole('button', { name: /^Next$|Done/ }).first().click();
  await expect.poll(async () => JSON.stringify((await (await page.request.get('/api/learn/progress')).json()).progress)).not.toBe(JSON.stringify(before));
  const saved = (await (await page.request.get('/api/learn/progress')).json()).progress;
  expect(Object.values(saved).some((v) => (v as number) >= 1)).toBe(true);
  await page.goto('/?screen=learn');
  await expect(page.locator('[data-screen-label="L1 Learn"]')).toContainText(/1 of|2 of|3 of|Done/);
});
