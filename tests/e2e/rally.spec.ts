import { test, expect, type Page } from '@playwright/test';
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
  await broCtx.close();
  await modCtx.close();
});
