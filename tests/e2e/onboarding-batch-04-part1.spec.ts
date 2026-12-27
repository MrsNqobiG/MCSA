import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { openGate } from './gate';

/** Shared Tier-2 smoke for one native page: help is the first Tab stop, no 320 px overflow, axe (incl. target-size) clean. */
async function smoke(page: Page, url: string, code: string) {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(url);
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveAttribute('href', '/help');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow, `${code} overflows at 320 px`).toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}

/* Batch 04 part 1 (reviewed 19 Dec): N99 walk-out, N100 welcome card. N2/N3/N98/ON-15 dropped. */

const ROUTES = [
  ['/welcome/walkout', 'N99'],
  ['/welcome/card', 'N100']
] as const;

for (const [url, code] of ROUTES) {
  test(`${code} (${url}): help first, fits 320 px, axe clean`, async ({ page }) => smoke(page, url, code));
}

test('N100: signed out, the card asks him to sign in and shares nothing', async ({ page }) => {
  await page.goto('/welcome/card');
  await expect(page.locator('main[data-screen-code="N100"]')).toHaveAttribute('data-state', 'signed_out');
  await expect(page.locator('[data-action="n100.share"]')).toHaveCount(0);
});

test('F22: he taps I am 18 or older, reads or skips the story, joins, and gets his walk-out once, with his own name', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('MCSA is for men 18 and over.')).toBeVisible();
  await page.getByRole('button', { name: /^I'm 18 or older/ }).click();
  await page.getByRole('link', { name: /here for the majita/ }).click();
  const story = page.locator('main[data-screen-code="ON-28"]');
  await expect(story).toHaveAttribute('data-panel-index', '0');
  for (let i = 1; i <= 3; i++) { await page.locator('[data-action="on28.next"]').click(); await expect(story).toHaveAttribute('data-panel-index', String(i)); }
  await page.locator('[data-action="on28.finish"]').click();
  const phone = page.locator('.phone'); await expect(phone).toHaveAttribute('data-screen', 'popia');
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click();
  await page.locator('[data-action="goAvatar"]').click();
  const handle = 'walk_' + Math.random().toString(36).slice(2, 9);
  await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', 'correct horse battery');
  await page.locator('[data-host-screen="join"] button.primary').click();
  await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check();
  await page.locator('[data-host-screen="codes"] button.primary').click();
  await page.locator('[data-action="goHome"]:visible').first().click();
  await expect(page).toHaveURL(/\/welcome\/walkout$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Make some noise for @${handle}!`);
  await page.locator('[data-action="n99.firstStep"]').click();
  await expect(page.locator('main[data-screen-code="N100"]')).toHaveAttribute('data-shared', 'false'); // his card is offered, never posted for him
  // once: choosing an avatar again later leads home, not to the walk-out
  await page.goto('/?screen=avatar'); await page.locator('[data-action="goHome"]:visible').first().click();
  await expect(phone).toHaveAttribute('data-screen', 'home'); await page.waitForTimeout(1500); expect(new URL(page.url()).pathname).toBe('/');
});

/** From the notice to the recovery codes. @returns his handle */
const toCodes = async (page: Page) => { await page.goto('/?screen=popia'); return fromHere(page); };
async function fromHere(page: Page) {
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  const handle = 'back_' + Math.random().toString(36).slice(2, 9);
  await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', 'correct horse battery');
  await page.locator('[data-host-screen="join"] button.primary').click();
  await expect(page.locator('.codes li')).toHaveCount(5);
  return handle;
}
/** Back, as many times as the browser will take, never moves the codes. */
async function backKeepsCodes(page: Page) {
  const first = await page.locator('.codes li').allInnerTexts(); expect(first).toHaveLength(5);
  for (let i = 0; i < 3; i++) { await page.evaluate(() => history.back()); await page.waitForTimeout(400); expect(await page.locator('.codes li').allInnerTexts()).toEqual(first); }
}
async function finish(page: Page) {
  await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check(); await page.locator('[data-host-screen="codes"] button.primary').click();
  await page.locator('[data-host-screen="describe"] [data-action="goHome"]').click(); // not the old builder's, which is there but hidden
}

test('F22: Back on the recovery codes keeps them on screen, every time; a refresh after joining opens the app, not the notice', async ({ page }) => {
  await page.goto('/welcome/story'); await page.locator('[data-action="on28.skip"]').click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'popia');
  await fromHere(page);
  await backKeepsCodes(page);
  await finish(page);
  await expect(page).toHaveURL(/walkout$/); await page.goBack();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home'); expect(new URL(page.url()).search).toBe('');
  await page.reload(); await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
});

test('F22: a refused handle, then Back, then a good one: the codes are still safe from Back', async ({ page }) => {
  await page.goto('/welcome/story'); await page.locator('[data-action="on28.skip"]').click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'popia');
  let refuse = true;
  await page.route('**/api/auth/signup', (r) => (refuse ? r.fulfill({ status: 409, json: { ok: false, reason: 'handle_taken' } }) : r.continue()));
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  await page.fill('input[name="handle"]', 'taken_one'); await page.fill('input[name="passphrase"]', 'correct horse battery');
  const go = page.locator('[data-host-screen="join"] button.primary');
  await go.click(); await expect(page.getByText('That handle is taken. Try another.')).toBeVisible();
  await page.evaluate(() => history.back()); await page.waitForTimeout(400);
  refuse = false; await page.fill('input[name="handle"]', 'again_' + Math.random().toString(36).slice(2, 9)); await go.click();
  await expect(page.locator('.codes li')).toHaveCount(5); await backKeepsCodes(page);
});

test('F22: his first tap on Home wins over the walk-out, and Help is never held up while the codes show', async ({ page }) => {
  await toCodes(page);
  let answer = () => {}; const gate = new Promise<void>((ok) => { answer = ok; });
  await page.route('**/api/profile/avatar', async (r) => { await gate; await r.continue(); });
  await finish(page);
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
  await page.route('**/help', async (r) => { answer(); await new Promise((ok) => setTimeout(ok, 1200)); await r.continue(); }); // the save answers while the numbers are on their way
  await page.locator('a.help-first').first().focus(); await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/help$/); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  // with the codes up, Help opens at once: no "leave this page?" question
  await page.context().clearCookies(); let asked = 0; page.on('dialog', (d) => { asked += 1; void d.accept(); });
  await toCodes(page); await page.locator('a.help-first').first().focus(); await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/help$/); expect(asked).toBe(0);
});

test('F22: he opened Help before the story: he joins with no fanfare, and no note of it stays', async ({ page }) => {
  await page.goto('/'); await page.locator('[data-action="goHelp"]').first().click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'help');
  await page.locator('[data-action="back"]').first().click(); await page.locator('[data-action="goRole"]').click();
  await page.getByRole('link', { name: /here for the majita/ }).click(); await page.locator('[data-action="on28.skip"]').click();
  await expect(page).toHaveURL(/\/\?screen=popia$/); // nothing about Help in the address
  await toCodes(page); const saved = page.waitForResponse('**/api/profile/avatar'); await finish(page); await saved;
  await page.waitForTimeout(1500); expect(new URL(page.url()).pathname).toBe('/');
  expect(await page.evaluate(() => sessionStorage.getItem('mcsa.quiet'))).toBeNull();
});

test('F22: when the avatar cannot be saved he stays on Home; the walk-out never lands him on the help card', async ({ page }) => {
  await toCodes(page); await page.route('**/api/profile/avatar', (r) => r.abort());
  await finish(page); await page.waitForTimeout(1500); expect(new URL(page.url()).pathname).toBe('/');
});

test('F22: the walk-out shows the avatar he picked', async ({ page }) => {
  await toCodes(page);
  await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check(); await page.locator('[data-host-screen="codes"] button.primary').click();
  await page.fill('#describe-text', 'grey hair and glasses'); await page.getByRole('button', { name: 'Find my avatar' }).click();
  const saved = page.waitForRequest('**/api/profile/avatar'); await page.getByRole('button', { name: "That's me" }).click(); // it comes with the pictures
  const n = Object.values((await saved).postDataJSON().recipe)[0];
  await expect(page).toHaveURL(/\/welcome\/walkout$/); await expect(page.locator('main img.face')).toHaveAttribute('src', new RegExp(`${n}\\.png$`));
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('F22: with no signal the story opens and leads on to the notice', async ({ browser }) => {
  // a connection the test can really cut: no engine's worker can get round it (gate.ts)
  const gate = await openGate(); const ctx = await browser.newContext({ baseURL: gate.url, serviceWorkers: 'allow' }); const page = await ctx.newPage();
  await page.goto('/'); await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/welcome/story'))), { timeout: 30_000 }).toBe(true); // G63: saved after the help card
  await page.goto('/welcome/about'); gate.cut();
  // from the page, as his browser does (Playwright's own goto fails on WebKit while offline)
  await page.evaluate(() => { setTimeout(() => { location.href = '/welcome/story'; }, 0); });
  await page.locator('[data-action="on28.skip"]').click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'popia');
  await ctx.close(); await gate.close();
});

test('ON-30: Back from a real screen brings him to the same stop of the tour', async ({ page }) => {
  await page.goto('/welcome/tour'); await page.locator('[data-action="on30.start"]').click();
  await expect(page.locator('[data-tour-stop="1"]')).toBeVisible(); await page.locator('[data-action="on30.next"]').click();
  await expect(page.locator('[data-tour-stop="2"] h1')).toBeFocused();
  await page.locator('[data-tour-stop="2"] a').click(); await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
  await page.goBack(); await expect(page.locator('[data-tour-stop="2"]')).toBeVisible();
});

for (const slow of [false, true]) test(`ON-07: under 18, one tap from the landing to the help numbers; no account, nothing kept${slow ? ', though the app is still asking who is here' : ''}`, async ({ page }) => {
  let asked = false; await page.route('**/api/me', async (r) => { asked = true; if (slow) await new Promise((ok) => setTimeout(ok, 1500)); await r.continue().catch(() => {}); });
  await page.goto('/'); if (slow) await expect.poll(() => asked).toBe(true);
  await page.getByRole('link', { name: "I'm under 18" }).click();
  await expect(page.locator('main[data-screen-code="ON-07"]')).toBeVisible();
  // F24: every phone notes, whoever holds it, that the help card is saved on it; nothing else may stay. G94: the app marks the phone
  // while it asks who is here, and takes the mark away with the answer or with the page.
  await expect.poll(async () => (await page.evaluate(() => Object.keys(localStorage))).filter((k) => k !== 'mcsa.kept.v1')).toEqual([]);
  await expect(page.locator('main')).not.toContainText('⟦');
  await page.locator('main a[href="/help"]').first().click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

test('N99: a name in the address is never shown; signed out, it asks him to sign in', async ({ page }) => {
  await page.goto('/welcome/walkout?handle=Sipho');
  const main = page.locator('main[data-screen-code="N99"]');
  await expect(main).toHaveAttribute('data-state', 'signed_out'); await expect(main).not.toContainText('Sipho');
});
