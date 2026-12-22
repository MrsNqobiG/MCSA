import { test, expect, type Page, type Browser } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * F1 (N8, MJ-10..MJ-13): two men use one real post. Every check reads the saved result back from the server: from the
 * other man's phone, or after a reload.
 */
const send = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ([m, p, b]) => {
  const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: b === undefined ? undefined : JSON.stringify(b) });
  return { status: r.status, body: await r.json().catch(() => null) };
}, [method, path, body] as const);

async function man(browser: Browser, baseURL: string) {
  const ctx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  await page.goto('/help');
  const handle = 'op_' + Math.random().toString(36).slice(2, 10);
  expect((await send(page, 'POST', '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  return { page, handle, ctx };
}
async function posted(page: Page, body: string, extra = {}): Promise<string> {
  const r = await send(page, 'POST', '/api/posts', { roomId: 'father', body, ...extra });
  expect(r.status).toBe(200);
  return r.body.postId;
}
test.beforeEach(async ({ request }) => {
  const health = await (await request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
});

test('he opens a post from the feed, answers it, and the author sees the answer; reactions and Save hold after a reload', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const id = await posted(a.page, 'synthetic post by ' + a.handle);
  await b.page.goto('/?screen=home');
  await b.page.locator('[data-screen-label="A4 Home feed"] .post', { hasText: a.handle }).locator('.body').click();
  await expect(b.page).toHaveURL(new RegExp('/posts/' + id));
  const n8 = b.page.locator('main[data-screen-code="N8"]');
  await expect(n8.locator('.body')).toHaveText('synthetic post by ' + a.handle);
  await expect(n8.locator('[data-counts]')).toHaveCount(0); // counts are the author's alone

  await b.page.getByRole('button', { name: 'Post reply' }).click();
  await expect(b.page.getByText('Write a reply first.')).toBeVisible();
  await b.page.getByLabel('Write a reply').fill('I hear you, mfethu');
  await b.page.getByRole('button', { name: 'Post reply' }).click();
  await expect(n8.locator('.rep-item')).toContainText('I hear you, mfethu');
  await expect(b.page.getByLabel('Write a reply')).toHaveValue('');
  for (const [action, name] of [['n8.respect', 'Respect'], ['n8.solidarity', 'Solidarity'], ['n8.save', 'Saved']] as const) {
    await n8.locator(`[data-action="${action}"]`).click();
    await expect(n8.locator(`[data-action="${action}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(n8.locator(`[data-action="${action}"]`)).toContainText(name);
  }
  await b.page.reload();
  for (const action of ['n8.respect', 'n8.solidarity', 'n8.save']) await expect(n8.locator(`[data-action="${action}"]`)).toHaveAttribute('aria-pressed', 'true');

  await a.page.goto('/posts/' + id);
  await expect(a.page.locator('.rep-item')).toContainText(b.handle);
  await expect(a.page.locator('.rep-item')).toContainText('I hear you, mfethu');
  await expect(a.page.locator('[data-counts="own"]')).toContainText('1 Respect · 1 Solidarity');
  for (const [words, seen] of [['Show the reaction counts to everyone', 1], ['Hide the reaction counts', 0]] as const) {
    await a.page.locator('[data-action="n8.more"]').click();
    await a.page.getByRole('button', { name: words }).click();
    await expect(a.page.locator('[data-counts="own"]')).toContainText(seen ? 'You show these' : 'Only you');
    await b.page.goto('/posts/' + id);
    await expect(n8.locator('.body')).toBeVisible();
    await expect(n8.locator('[data-counts="shown"]')).toHaveCount(seen);
  }
  await b.page.goto('/?screen=saved');
  await b.page.locator('[data-action="sv.open"]').click();
  await expect(b.page).toHaveURL(new RegExp('/posts/' + id));
  await a.ctx.close(); await b.ctx.close();
});

test('the author edits, turns replies off and on, and deletes; the other man sees each one', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const id = await posted(a.page, 'the first words');
  await a.page.goto('/posts/' + id);
  await a.page.locator('[data-action="n8.more"]').click();
  await expect(a.page.locator('[data-screen-code="MJ-11"]')).toBeVisible();
  await a.page.locator('[data-action="mj11.edit"]').click();
  await expect(a.page.getByLabel('Your words')).toHaveValue('the first words');
  await a.page.getByLabel('Your words').fill('the better words');
  await a.page.getByRole('button', { name: 'Save changes' }).click();
  await expect(a.page.getByRole('status')).toContainText('marked Edited');
  await b.page.goto('/posts/' + id);
  await expect(b.page.locator('.body')).toHaveText('the better words');
  await expect(b.page.locator('.post-head')).toContainText('Edited');

  await a.page.goto('/posts/' + id);
  await a.page.locator('[data-action="n8.more"]').click();
  await a.page.locator('[data-action="mj11.toggleReplies"]').click();
  await expect(a.page.locator('[data-replies-locked]')).toBeVisible();
  // he was still writing when they closed: told so, and his words are kept until he has read why
  await b.page.getByLabel('Write a reply').fill('too late');
  await b.page.getByRole('button', { name: 'Post reply' }).click();
  await expect(b.page.locator('[data-replies-locked]')).toBeVisible();
  await expect(b.page.locator('[data-kept-words] textarea')).toHaveValue('too late');
  await a.page.locator('[data-action="n8.more"]').click();
  await a.page.locator('[data-action="mj11.toggleReplies"]').click();
  await expect(a.page.getByLabel('Write a reply')).toBeVisible();

  await a.page.locator('[data-action="n8.more"]').click();
  await a.page.locator('[data-action="mj11.delete"]').click();
  await a.page.locator('[data-action="mj13.delete"]').click();
  await a.page.getByRole('button', { name: 'Keep my post' }).click(); // the safe choice changes nothing
  expect((await send(b.page, 'GET', '/api/posts/' + id)).status).toBe(200);
  await a.page.locator('[data-action="mj13.delete"]').click();
  await a.page.getByRole('alertdialog').getByRole('button', { name: 'Delete post' }).click();
  await expect(a.page.locator('main[data-state="done"]')).toContainText('Nobody can see it any more');
  await b.page.reload();
  await expect(b.page.locator('[data-page-state="not_found"]')).toBeVisible();
  await a.ctx.close(); await b.ctx.close();
});

test('a reply has its own menu: he deletes his own; the other man can report it and block the writer', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const id = await posted(a.page, 'mine');
  await posted(b.page, 'one to delete', { parentId: id });
  await posted(b.page, 'one that stays', { parentId: id });
  await b.page.goto('/posts/' + id);
  await b.page.locator('.rep-item', { hasText: 'one to delete' }).locator('.dots').click();
  await b.page.locator('[data-action="mj11.delete"]').click();
  await b.page.locator('[data-action="mj13.delete"]').click();
  await b.page.getByRole('alertdialog').getByRole('button', { name: 'Delete reply' }).click();
  await expect(b.page.locator('main[data-state="done"]')).toBeVisible();

  await a.page.goto('/posts/' + id);
  await expect(a.page.locator('.rep-item')).toHaveCount(1);
  await a.page.locator('.rep-item .dots').click();
  await a.page.locator('[data-action="mj10.report"]').click();
  await a.page.getByRole('button', { name: /Harassment/ }).click();
  await a.page.getByRole('button', { name: /Send report/ }).click();
  await expect(a.page.locator('[data-screen-code="MS-15"]')).toBeVisible();
  await a.page.getByRole('link', { name: /Also block/ }).click();
  await a.page.getByRole('button', { name: /^Block/ }).first().click();
  await a.page.getByRole('alertdialog').getByRole('button', { name: 'Block' }).click();
  await expect(a.page.getByRole('status')).toContainText(/blocked/i);
  await a.page.goto('/posts/' + id);
  await expect(a.page.locator('.rep-item')).toHaveCount(0);
  await b.page.goto('/posts/' + id);
  await expect(b.page.locator('[data-page-state="not_found"]')).toBeVisible();
  await a.ctx.close(); await b.ctx.close();
});

test('when it cannot be done it says so and loses nothing', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!);
  const id = await posted(a.page, 'steady words');
  await a.page.route('**/api/posts/' + id, (r) => r.fulfill({ status: 500, json: { ok: false } }));
  await a.page.goto('/posts/' + id);
  await expect(a.page.locator('[data-page-state="error"]')).toBeVisible();
  await a.page.unroute('**/api/posts/' + id);
  await a.page.getByRole('button', { name: 'Try again' }).click();
  await expect(a.page.locator('.body')).toHaveText('steady words');
  await a.page.route('**/api/posts', (r) => r.abort());
  await a.page.getByLabel('Write a reply').fill('do not lose me');
  await a.page.getByRole('button', { name: 'Post reply' }).click();
  await expect(a.page.getByRole('alert')).toContainText("didn't answer");
  await expect(a.page.getByLabel('Write a reply')).toHaveValue('do not lose me');
  await expect(a.page.locator('.rep-item')).toHaveCount(0);
  await a.page.goto('/posts/' + id + '/edit');
  await a.page.getByLabel('Your words').fill('new words');
  await a.page.route('**/api/posts/' + id, (r) => r.abort());
  await a.page.getByRole('button', { name: 'Save changes' }).click();
  await expect(a.page.getByRole('alert')).toContainText("didn't answer");
  await expect(a.page.getByLabel('Your words')).toHaveValue('new words');
  await a.ctx.close();
});

test('the composer: a post with no replies; a post that is not saved says so and gives the words back', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const write = async (words: string) => {
    await a.page.locator('[data-screen-label="A5 Composer + routing"] textarea').fill(words);
    await a.page.locator('[data-action="r.pick"]').first().click();
  };
  await a.page.goto('/?screen=composer');
  await write('quiet ' + a.handle);
  await a.page.locator('[data-action="toggleNoReplies"]').click();
  await expect(a.page.locator('[data-action="toggleNoReplies"]')).toHaveAttribute('aria-checked', 'true');
  const saved = a.page.waitForResponse((r) => r.url().endsWith('/api/posts') && r.request().method() === 'POST');
  await a.page.locator('[data-action="share"]').click();
  const id = (await (await saved).json()).postId;
  await b.page.goto('/posts/' + id);
  await expect(b.page.locator('[data-replies-locked]')).toBeVisible();

  await a.page.goto('/?screen=composer');
  await write('lost ' + a.handle);
  await a.page.route('**/api/posts', (r) => r.fulfill({ status: 400, json: { ok: false, reason: 'bad_request' } }));
  await a.page.locator('[data-action="share"]').click();
  await expect(a.page.getByText('Not posted. Your words are still here')).toBeVisible();
  await expect(a.page.locator('.post', { hasText: 'lost ' + a.handle })).toHaveCount(0);
  await a.ctx.close(); await b.ctx.close();
});

test('signed out: each page asks him to sign in, with help still there', async ({ page }) => {
  for (const tail of ['', '/edit', '/delete']) {
    await page.goto('/posts/00000000-0000-4000-8000-000000000000' + tail);
    await expect(page.locator('[data-page-state="signed_out"]')).toBeVisible();
    await expect(page.locator('a[href="/help"]').first()).toBeAttached();
  }
});

test('each page at 320 px, in light and dark, at large text: nothing cut off, axe clean, help first', async ({ browser, baseURL }) => {
  const a = await man(browser, baseURL!), b = await man(browser, baseURL!);
  const id = await posted(a.page, 'A long synthetic post '.repeat(12) + 'x'.repeat(80));
  await posted(b.page, 'an answer', { parentId: id });
  await a.page.setViewportSize({ width: 320, height: 640 });
  for (const scheme of ['light', 'dark'] as const) for (const tail of ['', '/edit', '/delete']) {
    await a.page.evaluate((t) => localStorage.setItem('mcsa.theme.v1', t), scheme);
    await a.page.goto('/posts/' + id + tail);
    expect(await a.page.locator('html').getAttribute('data-theme')).toBe(scheme === 'dark' ? 'dark' : null);
    await expect(a.page.locator('main[data-state="ok"]')).toBeVisible();
    await a.page.keyboard.press('Tab');
    await expect(a.page.locator(':focus')).toHaveAttribute('href', '/help');
    const axe = await new AxeBuilder({ page: a.page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`), scheme + tail).toEqual([]);
    for (const text of ['1', '1.6']) {
      await a.page.evaluate((t) => document.documentElement.style.setProperty('--access-text', t), text);
      expect(await a.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), scheme + tail + text).toBeLessThanOrEqual(0);
    }
  }
  await a.ctx.close(); await b.ctx.close();
});
