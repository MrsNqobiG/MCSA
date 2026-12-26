import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsDemoModerator } from './targets';

/**
 * M5.3 through the real screens: a man posts with "Ask for a rally on this"; the moderator opens it
 * on /moderate (the design's D2 decision, for real); the feed card becomes a rally card; a brother
 * opens A12 and writes a word that shows "In review" until the moderator shows it. Needs the database
 * and SEED_MOD_PASSPHRASE (CI).
 */
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  return page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle);
}

test('F6: a brother asks for a rally; the man says yes; only then can the moderator open it', async ({ browser }) => {
  const ctx = async () => (await browser.newContext({ viewport: { width: 320, height: 640 } })).newPage();
  const man = await ctx(), bro = await ctx();
  const health = await (await man.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  const him = 'ry_' + Math.random().toString(36).slice(2, 10), his = 'rz_' + Math.random().toString(36).slice(2, 10), marker = 'back me ' + him;
  expect(await signup(man, him)).toBe(200);
  expect(await signup(bro, his)).toBe(200);
  const id = await man.evaluate(async (body) => (await (await fetch('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father', body }) })).json()).postId, marker);
  const clean = async (p: Page) => {
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => v.id)).toEqual([]);
  };

  await bro.goto('/posts/' + id);
  await bro.locator('[data-action="n8.rally"]').click();
  await expect(bro.locator('main')).toContainText('Nothing goes public without his yes.');
  await clean(bro);
  await bro.getByRole('button', { name: 'Send request' }).click();
  await expect(bro.locator('main')).toContainText('Your request is with a moderator.');
  await bro.reload();
  await expect(bro.locator('main[data-screen-code="MJ-15"]')).toHaveAttribute('data-rally-ask', 'asked');

  const mod = await (await browser.newContext()).newPage();
  expect(await signInAsDemoModerator(mod)).toBe(true);
  await mod.goto('/moderate?why=e2e');
  const rq = mod.locator('article.rally', { hasText: marker });
  await expect(rq.locator('[data-said-yes="false"]')).toBeVisible();
  await expect(rq.getByRole('button', { name: /^Open words/ })).toBeDisabled();

  // the brother can't answer for him
  await bro.goto('/rally/confirm?post=' + id);
  await expect(bro.locator('main')).toHaveAttribute('data-state', 'not_found');

  await man.goto('/?screen=notifs');
  await man.locator('[data-notif-open]', { hasText: 'Brothers want to back you' }).click();
  const ask = man.locator('main[data-screen-code="MJ-16"]');
  await expect(ask).not.toContainText(his);
  await clean(man);
  await man.getByRole('button', { name: 'Not now' }).click();
  await expect(ask).toHaveAttribute('data-answer', 'no');
  await man.getByRole('button', { name: 'Yes', exact: true }).click();
  await expect(ask).toHaveAttribute('data-answer', 'yes'); // shown only once the server saved it; a reload before that cancels the save (Firefox, CI on 35b6c31)
  await man.reload();
  await expect(ask).toHaveAttribute('data-answer', 'yes');

  await mod.goto('/moderate?why=e2e');
  await rq.getByRole('button', { name: /^Open words/ }).click();
  await expect(mod.getByRole('status').first()).toContainText(/opened/);
  await bro.goto('/posts/' + id);
  await expect(bro.locator('main')).toContainText('A rally is open');
});

test('ask for a rally → moderator opens words → a peer word is in review until shown', async ({ page, browser }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this leg DID NOT RUN');
  const author = 'ra_' + Math.random().toString(36).slice(2, 10);
  expect(await signup(page, author)).toBe(200);
  const marker = 'rally e2e ' + author;

  // the composer with the design's own "Ask for a rally on this" switch
  await page.goto('/?screen=composer');
  // L725: "Post & route" does nothing until there is text AND a room is picked. Typed or clicked before the page is
  // hydrated, both were silently lost on WebKit (the switch click and a swallowed room-pick error), and the test then
  // waited 2 minutes for a post that was never sent. Each step is now repeated until the page itself shows it.
  const box = page.locator('[data-screen-label="A5 Composer + routing"] textarea, [data-screen-label^="A5"] textarea').first();
  const rally = page.locator('[data-action="toggleReqRally"]');
  const room = page.locator('[data-action="r.pick"]').first();
  await expect(async () => {
    if ((await box.inputValue()) !== marker) await box.fill(marker);
    if ((await rally.getAttribute('aria-checked')) !== 'true') await rally.click();
    if ((await room.getAttribute('aria-pressed')) !== 'true') await room.click();
    await expect(rally).toHaveAttribute('aria-checked', 'true', { timeout: 500 });
    await expect(room).toHaveAttribute('aria-pressed', 'true', { timeout: 500 });
    await expect(box).toHaveValue(marker, { timeout: 500 });
  }).toPass({ timeout: 15_000 });
  const posted = page.waitForResponse((r) => r.url().endsWith('/api/posts') && r.request().method() === 'POST');
  await page.locator('[data-action="share"]').click();
  const body = await (await posted).json();
  expect(body.ok).toBe(true);

  // the moderator opens words
  const modCtx = await browser.newContext();
  const mod = await modCtx.newPage();
  expect(await signInAsDemoModerator(mod)).toBe(true);
  await mod.goto('/moderate?why=e2e%20rally');
  const rq = mod.locator('article.rally', { hasText: marker });
  await expect(rq).toBeVisible();
  await expect(rq).toContainText('including him');
  await rq.getByRole('button', { name: /^Open words/ }).click();
  await expect(mod.getByRole('status').first()).toContainText(/opened/);

  // a brother sees the rally card, opens A12 and writes a word
  const bro = 'rb_' + Math.random().toString(36).slice(2, 10);
  const broCtx = await browser.newContext();
  const b = await broCtx.newPage();
  expect(await signup(b, bro)).toBe(200);
  await b.goto('/?screen=home');
  const card = b.locator('[data-screen-label^="A4"] [data-action="p.open"]', { hasText: marker }).first();
  await expect(card).toBeVisible({ timeout: 10000 });
  await expect(b.locator('[data-screen-label^="A4"]')).toContainText('Words open here');
  await card.click();
  await expect(b.locator('[data-screen-label="A12 Rally moment"]')).toContainText(marker);
  await expect(b.locator('[data-screen-label="A12 Rally moment"]')).toContainText(/asked for this rally/);
  await b.getByPlaceholder('Say something to him, bra').fill('holding you up, bra');
  const word = b.waitForResponse((r) => r.url().endsWith('/api/posts') && r.request().method() === 'POST');
  await b.locator('[data-action="sendComment"]').click();
  expect((await word).status()).toBe(200);
  await expect(b.locator('[data-screen-label="A12 Rally moment"]')).toContainText('holding you up, bra');
  await expect(b.locator('[data-screen-label="A12 Rally moment"]')).toContainText('In review');

  // F5: a word that was not saved is still in his box, and he is told why with a way to Help
  await b.route('**/api/posts', (r) => r.fulfill({ status: 400, json: { ok: false, reason: 'paused', message: 'Not posted: a moderator paused your posting in this room for now.' } }));
  await b.getByPlaceholder('Say something to him, bra').fill('second word');
  await b.locator('[data-action="sendComment"]').click();
  const why = b.locator('[data-host-screen="queued"]');
  await expect(why).toContainText('a moderator paused your posting');
  await expect(why.getByRole('link', { name: 'Help' })).toHaveAttribute('href', '/help');
  await why.getByRole('button', { name: 'Sharp' }).click();
  await expect(b.getByPlaceholder('Say something to him, bra')).toHaveValue('second word');
  await b.unroute('**/api/posts');

  // the moderator shows it; the badge goes
  await mod.goto('/moderate?why=e2e%20rally%20words');
  const w = mod.locator('article.item', { hasText: 'holding you up, bra' });
  await expect(w).toBeVisible();
  await w.getByRole('button', { name: /^Show / }).click();
  await expect(mod.getByRole('status').first()).toContainText('Word shown');
  await b.goto('/?screen=home');
  await b.locator('[data-screen-label^="A4"] [data-action="p.open"]', { hasText: marker }).first().click();
  await expect(b.locator('[data-screen-label="A12 Rally moment"]')).toContainText('holding you up, bra');
  await expect(b.locator('[data-screen-label="A12 Rally moment"]')).not.toContainText('In review');
  const note = b.getByText('Only the newest 200 show.');
  await expect(note).toHaveCount(0);

  // L879: past two hundred words it says that only the newest show
  await b.route('**/api/rally/*', async (r) => {
    const real = await r.fetch(), answer = await real.json();
    await r.fulfill({ response: real, json: { ...answer, more: true, words: Array.from({ length: 200 }, (_, n) => ({ ...answer.words[0], id: 'w' + n })) } });
  });
  await b.setViewportSize({ width: 320, height: 640 });
  await b.goto('/?screen=home');
  await b.locator('[data-screen-label^="A4"] [data-action="p.open"]', { hasText: marker }).first().click();
  await expect(note).toBeVisible();
  expect(await b.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page: b }).analyze()).violations.map((x) => x.id)).toEqual([]);
  await broCtx.close();
  await modCtx.close();
});
