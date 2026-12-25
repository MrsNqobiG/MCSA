import { test, expect, type Page, type Browser } from '@playwright/test';
import { BASE } from './base';

/**
 * Respect / Solidarity saved for real, and explicit join / leave — through the design's
 * own controls, two separate men, real backend (CI).
 */
const call = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: res.status, json: await res.json().catch(() => null) };
  }, [path, body] as const);

async function newMan(browser: Browser, prefix: string) {
  const ctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = prefix + '_' + Math.random().toString(36).slice(2, 10);
  const su = await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
  expect(su.status).toBe(200);
  return { ctx, page, handle };
}

async function openHome(page: Page) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/feed')), page.goto('/?screen=home')]);
  await page.waitForTimeout(200);
}

const mine = async (page: Page, postId: string) =>
  ((await call(page, '/api/feed')).json.posts as { id: string; respectN: number | null; solidarityN: number | null; myRespect: boolean }[]).find((p) => p.id === postId)!;

test('Respect is saved: one man gives it, the author sees the count, it survives a reload, and it can be taken back', async ({ browser }) => {
  const a = await newMan(browser, 'xa');
  const b = await newMan(browser, 'xb');
  const body = 'Three weeks sober ' + Math.random().toString(36).slice(2, 8);
  const postId = (await call(a.page, '/api/posts', { roomId: 'father', body })).json.postId as string;
  // L77: HIS post's button, found by its text — not "the first post", which any other test's post can be
  const respectOn = (page: Page) => page.locator('[data-action="p.open"]', { hasText: body }).locator('xpath=..').locator('[data-action="p.respect"]');

  await openHome(b.page);
  let saved = b.page.waitForResponse((r) => r.url().endsWith(`/api/posts/${postId}/react`));
  await respectOn(b.page).click();
  expect((await saved).status()).toBe(200);
  expect(await mine(b.page, postId)).toMatchObject({ respectN: null, myRespect: true }); // F4: the count is the author's
  expect(await mine(a.page, postId)).toMatchObject({ respectN: 1, myRespect: false }); // the author sees it; it isn't his

  await openHome(b.page); // reload: his reaction is kept, with no number
  const first = respectOn(b.page);
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(first).toHaveText('Respect');
  await openHome(a.page);
  await expect(respectOn(a.page)).toContainText('1');

  saved = b.page.waitForResponse((r) => r.url().endsWith(`/api/posts/${postId}/react`));
  await first.click(); // take it back
  await saved;
  expect(await mine(b.page, postId)).toMatchObject({ respectN: null, myRespect: false });
  expect(await mine(a.page, postId)).toMatchObject({ respectN: 0 });

  // there is no other kind of reaction
  expect((await call(b.page, `/api/posts/${postId}/react`, { kind: 'downvote', on: true })).status).toBe(400);
  await a.ctx.close(); await b.ctx.close();
});

test('join and leave: the JOIN pill on the room, and the design\'s own "Leave this room" button in room settings', async ({ browser }) => {
  const m = await newMan(browser, 'jm');
  await Promise.all([m.page.waitForResponse((r) => r.url().endsWith('/api/feed')), m.page.goto('/?screen=rooms')]);
  await m.page.locator('[data-action="r.open"]', { hasText: 'Fatherhood' }).click();
  expect((await call(m.page, '/api/me')).json.rooms).toEqual([]); // opening a room is not joining it

  let done = m.page.waitForResponse((r) => r.url().endsWith('/api/rooms/join'));
  await m.page.locator('[data-action="joinRoom"]').click();
  await done;
  expect((await call(m.page, '/api/me')).json.rooms).toEqual(['father']);
  await expect(m.page.locator('[data-action="joinRoom"]')).toHaveCount(0);

  await m.page.locator('[data-action="goRoomSettings"]').first().click();
  const btn = m.page.locator('[data-action="toggleRoomMembership"]');
  await expect(btn).toHaveText('Leave this room'); // the design's own words
  done = m.page.waitForResponse((r) => r.url().endsWith('/api/rooms/leave'));
  await btn.click();
  await done;
  await expect(btn).toHaveText('Join this room');
  expect((await call(m.page, '/api/me')).json.rooms).toEqual([]);

  done = m.page.waitForResponse((r) => r.url().endsWith('/api/rooms/join'));
  await btn.click(); // and back in from the same button
  await done;
  await expect(btn).toHaveText('Leave this room');
  await m.ctx.close();
});

test('signed out: JOIN asks him to sign in', async ({ page }) => {
  await page.goto('/?screen=rooms');
  await page.locator('[data-action="r.open"]').first().click();
  await page.locator('[data-action="joinRoom"]').click();
  await expect(page.locator('[data-host-screen="delete-signin"]')).toBeVisible();
});
