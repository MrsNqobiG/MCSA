import { test, expect, type Page, type Route } from '@playwright/test';

/**
 * L302 (post-demo prompt, workstream 1 item 3): the same race as L159 (check-in) and L165 (consent), at the composer's
 * post, a lesson step and the avatar save. Tapped before the start-up session check (/api/me) answered, he counted as
 * signed out: the post, step or avatar was silently never saved, and the screen moved on as if it had been. A post can
 * carry distress words, so a silently lost post matters. The worker is off so the hold reaches the page's own request.
 */
test.use({ serviceWorkers: 'block' });
const NOT_SENT = 'could not check it is you';
const COMPOSER = '[data-screen-label^="A5"]';
const NEXT = /^(Next|Done)$/;

async function join(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'sr_' + Math.random().toString(36).slice(2, 10));
  expect(status).toBe(200);
}
/** Route /api/me; `mounted` resolves once the page's own session check reaches it. */
async function routeMe(page: Page, handler: (route: Route) => Promise<void> | void) {
  let entered!: () => void;
  const mounted = new Promise<void>((r) => { entered = r; });
  await page.route('**/api/me', async (route) => { entered(); await handler(route); });
  return { mounted };
}
async function holdMe(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  const { mounted } = await routeMe(page, async (route) => { await gate; await route.continue(); });
  return { mounted, release: () => release() };
}
function posts(page: Page, path: string) {
  const seen: unknown[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === path) seen.push(r.postDataJSON()); });
  return seen;
}
/** Write, pick the first room (no swallowed failure), optionally ask for a rally, share; the composer must close. */
async function share(page: Page, text: string, rally = false) {
  await page.locator(`${COMPOSER} textarea`).first().fill(text);
  if (rally) await page.locator('[data-action="toggleReqRally"]').click();
  await page.locator('[data-action="r.pick"]').first().click();
  await page.locator('[data-action="share"]').click();
  await expect(page.locator(COMPOSER), 'the share went through the design: the composer closed').toHaveCount(0);
}

test('a post shared before the session check answers reaches the server once, with his room, words and rally ask', async ({ page }) => {
  await join(page);
  const sent = posts(page, '/api/posts');
  const hold = await holdMe(page);
  await page.goto('/?screen=composer');
  await hold.mounted;
  const room = await page.locator('[data-action="r.pick"]').first().getAttribute('data-room-id').catch(() => null);
  const marker = 'race post ' + Math.random().toString(36).slice(2, 8);
  await share(page, marker, true);
  const answered = page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/posts', { timeout: 15_000 });
  hold.release();
  expect((await answered).status(), 'the server took it').toBe(200);
  await page.waitForTimeout(1000);
  expect(sent, 'exactly once').toHaveLength(1);
  expect(sent[0]).toMatchObject({ body: marker, rally: true });
  expect(typeof (sent[0] as { roomId: unknown }).roomId, 'a room, captured at the tap').toBe('string');
  if (room) expect((sent[0] as { roomId: string }).roomId).toBe(room);
});

test('signed in, the session check fails: a shared post is not lost silently, he is told, and nothing is sent', async ({ page }) => {
  await join(page);
  const sent = posts(page, '/api/posts');
  const { mounted } = await routeMe(page, (route) => route.abort());
  await page.goto('/?screen=composer');
  await mounted;
  await share(page, 'race post, no session check');
  await expect(page.locator('body')).toContainText(NOT_SENT);
  expect(sent).toEqual([]);
});

test('signed out: sharing sends nothing and shows no false notice', async ({ page }) => {
  const sent = posts(page, '/api/posts');
  const hold = await holdMe(page);
  await page.goto('/?screen=composer');
  await hold.mounted;
  await share(page, 'race post, signed out');
  const answered = page.waitForResponse((r) => r.url().endsWith('/api/me'));
  hold.release();
  await answered;
  await page.waitForTimeout(800);
  expect(sent).toEqual([]);
  await expect(page.locator('body')).not.toContainText(NOT_SENT);
});

test('a lesson step taken before the session check answers is saved, as step 1', async ({ page }) => {
  await join(page);
  const sent = posts(page, '/api/learn/progress');
  const hold = await holdMe(page);
  await page.goto('/?screen=lesson');
  await hold.mounted;
  await page.getByRole('button', { name: NEXT }).first().click();
  const answered = page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/learn\/progress$/.test(r.url()), { timeout: 15_000 });
  hold.release();
  expect((await answered).status()).toBe(200);
  await page.waitForTimeout(800);
  expect(sent).toHaveLength(1);
  const { trackId, done } = sent[0] as { trackId: string; done: number };
  expect(done, 'the first step, not off by one').toBe(1);
  await expect.poll(async () => (await (await page.request.get('/api/learn/progress')).json()).progress?.[trackId], { timeout: 15_000 }).toBe(1);
});

test('a lesson step: the session check fails, he is told once; signed out, nothing and no notice', async ({ page, browser }) => {
  await join(page);
  const sent = posts(page, '/api/learn/progress');
  const { mounted } = await routeMe(page, (route) => route.abort());
  await page.goto('/?screen=lesson');
  await mounted;
  await page.getByRole('button', { name: NEXT }).first().click();
  await expect(page.locator('body')).toContainText(NOT_SENT);
  expect(sent).toEqual([]);

  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const out = await ctx.newPage();
  const outSent = posts(out, '/api/learn/progress');
  const hold = await holdMe(out);
  await out.goto('/?screen=lesson');
  await hold.mounted;
  await out.getByRole('button', { name: NEXT }).first().click();
  const answered = out.waitForResponse((r) => r.url().endsWith('/api/me'));
  hold.release();
  await answered;
  await out.waitForTimeout(800);
  expect(outSent).toEqual([]);
  await expect(out.locator('body')).not.toContainText(NOT_SENT);
  await ctx.close();
});

test('an avatar chosen before the session check answers is saved (the deep link /?screen=avatar)', async ({ page }) => {
  await join(page);
  const sent = posts(page, '/api/profile/avatar');
  const hold = await holdMe(page);
  await page.goto('/?screen=avatar');
  await hold.mounted;
  // L418 (session B): the new look (build/ui-refresh, L150) hides the old A3 builder and asks him to describe his avatar
  // instead. Choose through whichever the screen shows; what is checked after the choice is unchanged.
  const builder = page.locator('[data-action="o.pick"]').nth(1);
  if (await builder.isVisible()) {
    await builder.click();
    await page.locator('[data-action="goHome"]:visible').first().click();
  } else {
    await page.getByLabel('What does he look like?').fill('a beard and short hair');
    await page.getByRole('button', { name: 'Find my avatar' }).click();
    await page.getByRole('button', { name: "That's me" }).click(); // chooses and leaves the screen, as goHome did
  }
  const answered = page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/profile/avatar', { timeout: 15_000 });
  hold.release();
  expect((await answered).status()).toBe(200);
  await page.waitForTimeout(800);
  expect(sent).toHaveLength(1);
  expect((sent[0] as { recipe: unknown }).recipe).toBeTruthy();
});
