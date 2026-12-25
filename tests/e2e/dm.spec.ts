import { test, expect, type Page } from '@playwright/test';

/**
 * M5.4 through the real screens: a locked inbox (A21) for a new man; after two posts in a room the
 * inbox opens; he messages a brother from the same room (A15 → A20); the brother sees it on A19;
 * Block stops the thread; Report is on the header. Needs the database.
 */
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  return page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle);
}
const post = (page: Page, body: string) => page.request.post('/api/posts', { headers: { origin: new URL(page.url()).origin }, data: { roomId: 'father', body } });

test('DMs: locked → earned → met in a room → thread → block', async ({ page, browser }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  const me = 'dm_' + Math.random().toString(36).slice(2, 10);
  const bro = 'db_' + Math.random().toString(36).slice(2, 10);
  expect(await signup(page, me)).toBe(200);

  // locked: the design's A21 wall, from the server
  await page.goto('/?screen=dms');
  await expect(page.locator('[data-screen-label="A21 DM locked"]')).toBeVisible();
  const locked = await (await page.request.get('/api/dm')).json();
  expect(locked.unlocked).toBe(false);

  // the brother exists and posted in Fatherhood; I post twice → unlocked
  const broCtx = await browser.newContext();
  const b = await broCtx.newPage();
  expect(await signup(b, bro)).toBe(200);
  expect((await post(b, 'bro in fatherhood ' + bro)).status()).toBe(200);
  expect((await post(page, 'me one')).status()).toBe(200);
  expect((await post(page, 'me two')).status()).toBe(200);
  await page.goto('/?screen=dms');
  await expect(page.locator('[data-screen-label="A21 DM locked"]')).toHaveCount(0);

  // open a thread from the server's rule (the design's A15 Message button leads here for a real man)
  const opened = await (await page.request.post('/api/dm', { headers: { origin: new URL(page.url()).origin }, data: { handle: bro } })).json();
  expect(opened).toMatchObject({ ok: true, metIn: 'Fatherhood' });
  await page.goto('/?screen=dms');
  await page.locator('[data-screen-label="A19 DM list"] button', { hasText: bro }).click();
  const thread = page.locator('[data-screen-label="A20 DM conversation"]');
  await expect(thread).toContainText(bro);
  await expect(thread).toContainText('Met in Fatherhood');
  await expect(thread.getByRole('button', { name: 'Report' })).toBeVisible();
  await expect(thread.getByRole('button', { name: 'Block' })).toBeVisible();
  await page.getByPlaceholder('Message').fill('howzit bra, saw your post');
  const sent = page.waitForResponse((r) => /\/api\/dm\/[0-9a-f-]+$/.test(r.url()) && r.request().method() === 'POST');
  await page.locator('[data-action="sendDm"]').click();
  expect((await sent).status()).toBe(200);
  await expect(thread).toContainText('howzit bra, saw your post');

  // the brother sees it on A19, then blocks; nothing gets through either way
  await b.goto('/?screen=dms');
  await expect(b.locator('[data-screen-label="A19 DM list"]')).toContainText('howzit bra, saw your post');
  await b.locator('[data-screen-label="A19 DM list"] button', { hasText: me }).click();
  await b.locator('[data-screen-label="A20 DM conversation"]').getByRole('button', { name: 'Block' }).click();
  await expect(b.locator('[data-screen-label="A20 DM conversation"]').getByRole('button', { name: 'Unblock' })).toBeVisible();
  const again = await (await page.request.post(`/api/dm/${opened.threadId}`, { headers: { origin: new URL(page.url()).origin }, data: { body: 'still there?' } })).json();
  expect(again).toEqual({ ok: false, reason: 'unavailable' });
  // G35: my screen is still open on the conversation: the message is refused, and nothing says I was blocked
  await page.getByPlaceholder('Message').fill('you there?');
  await page.locator('[data-action="sendDm"]').click();
  await expect(page.getByText("Not sent. You can't message this person now.")).toBeVisible();
  await expect(page.locator('body')).not.toContainText(/blocked/i);
  await expect(page.getByRole('button', { name: 'Unblock' })).toHaveCount(0);
  await broCtx.close();
});
