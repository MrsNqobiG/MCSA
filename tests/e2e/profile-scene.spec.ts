import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BASE } from './base';
import { settled } from './targets';

/** F26 (ON-13, PF-02): the scene he picks is saved to his account and other men see it. Needs the database. */
const call = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) =>
  (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);
const join = (page: Page, handle: string) => call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
async function visitor(browser: Browser) {
  const ctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 760 } });
  const page = await ctx.newPage(); await page.goto('/');
  return { ctx, page, handle: 'sc_' + Math.random().toString(36).slice(2, 10) };
}
// Safari in CI measured a button part-way through the screen's fade and called it low contrast (PR 43, 23 Dec): wait for the fade to end
const axe = async (page: Page) => { await settled(page); expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]); };

test('he picks a scene from My avatar; it is there on another visit, and another man sees it', async ({ browser }) => {
  const a = await visitor(browser), b = await visitor(browser);
  expect(await join(a.page, a.handle)).toBe(200); expect(await join(b.page, b.handle)).toBe(200);
  await a.page.goto('/profile/avatar');
  await a.page.getByRole('link', { name: 'Pick a scene' }).click();
  await expect(a.page.getByText('Once you save it, other men see it when they open your profile.')).toBeVisible();
  await a.page.getByRole('radio', { name: /Mountain ridge/ }).click();
  await axe(a.page);
  await a.page.getByRole('button', { name: 'Use this scene' }).click();
  await expect(a.page.locator('main[data-screen-code="PF-02"]')).toBeVisible();
  await expect(a.page.locator('[data-backdrop="table-mountain"]')).toBeVisible();
  await axe(a.page);
  await a.page.getByRole('link', { name: 'Change my scene' }).click();
  await expect(a.page.getByRole('radio', { name: /Mountain ridge/ })).toBeChecked();
  await a.page.goto('/profile/preview');
  await expect(a.page.locator('[data-backdrop="table-mountain"]')).toBeVisible();
  await a.page.goto('/?screen=profile');
  await expect(a.page.locator('[data-screen-label="A14 Profile"] [data-backdrop="table-mountain"]')).toBeVisible();
  await b.page.goto('/?screen=member&man=' + a.handle);
  await expect(b.page.locator('[data-screen-label="A15 Member profile"] [data-backdrop="table-mountain"]')).toBeVisible();
  await axe(b.page);
  await b.page.goto('/?screen=member&man=' + b.handle);
  await expect(b.page.locator('.lk-scene')).toHaveCount(0); // nothing until he picks
  await a.ctx.close(); await b.ctx.close();
});

test('it does not say saved when it was not: his pick stays, and the next try saves it', async ({ browser }) => {
  const a = await visitor(browser); expect(await join(a.page, a.handle)).toBe(200);
  await a.page.goto('/avatar/scene?from=profile');
  await expect(a.page.getByText('Once you save it, other men see it')).toBeVisible();
  await a.page.getByRole('radio', { name: /Night shift/i }).click();
  await a.page.route('**/api/profile/scene', (r) => r.abort());
  await a.page.getByRole('button', { name: 'Use this scene' }).click();
  await expect(a.page.getByRole('alert')).toContainText('Not saved.');
  await expect(a.page.getByRole('radio', { name: /Night shift/i })).toBeChecked();
  await a.page.unroute('**/api/profile/scene');
  await a.page.getByRole('button', { name: 'Use this scene' }).click();
  await expect(a.page.locator('[data-screen-label="A14 Profile"] [data-backdrop="night-shift"]')).toBeVisible();
  await a.ctx.close();
});

test('before he joins it stays on his phone and says so; after, it is offered and then leaves the phone', async ({ browser }) => {
  const a = await visitor(browser);
  await a.page.goto('/avatar/scene');
  await expect(a.page.getByText('You are not signed in, so it stays on this phone.')).toBeVisible();
  await a.page.getByRole('radio', { name: /Workshop/i }).click();
  await a.page.getByRole('button', { name: 'Use this scene' }).click();
  await a.page.waitForURL(/screen=home/);
  expect(await join(a.page, a.handle)).toBe(200);
  await a.page.goto('/avatar/scene?from=profile');
  await expect(a.page.getByRole('radio', { name: /Workshop/i })).toBeChecked();
  await a.page.getByRole('button', { name: 'Use this scene' }).click();
  await expect(a.page.locator('[data-screen-label="A14 Profile"] [data-backdrop="workshop"]')).toBeVisible();
  expect(await a.page.evaluate(() => localStorage.getItem('mcsa.avatar-scene.v1'))).toBeNull();
  await a.ctx.close();
});

test('what he sees is what is saved, even when the page did not know him yet; a sign-out is said as one', async ({ browser }) => {
  const a = await visitor(browser); expect(await join(a.page, a.handle)).toBe(200);
  expect(await call(a.page, '/api/profile/scene', { scene: 'workshop' })).toBe(200);
  await a.page.route('**/api/me', (r) => r.abort());
  await a.page.goto('/avatar/scene?from=avatar');
  await expect(a.page.getByRole('radio', { name: /Evening campfire/ })).toBeChecked(); // it could not find out what he has
  await a.page.waitForLoadState('networkidle');
  await a.page.unroute('**/api/me');
  await a.page.getByRole('button', { name: 'Use this scene' }).click();
  await expect(a.page.locator('main[data-screen-code="PF-02"] [data-backdrop="campfire"]')).toBeVisible();
  // arrow keys move the choice, as in any list of radios
  await a.page.getByRole('link', { name: 'Change my scene' }).click();
  await expect(a.page.getByRole('radio', { name: /Evening campfire/ })).toBeChecked();
  await a.page.getByRole('radio', { name: /Evening campfire/ }).focus(); await a.page.keyboard.press('ArrowDown');
  await expect(a.page.getByRole('radio', { name: /Mountain ridge/ })).toBeChecked();
  // F82: the page asks who he is as it opens. Only once it knows he is signed in (it then says where the pick is kept) is he signed
  // out behind its back; sooner, that question itself comes back "signed out" and the page rightly keeps the pick on the phone instead.
  await expect(a.page.locator('p.where')).not.toBeEmpty();
  await expect(a.page.getByRole('img', { name: 'Your avatar' })).toBeVisible(); // the page knows him by now: signed out before that answer, it is a visitor's page and rightly says nothing
  await a.ctx.clearCookies();
  await a.page.getByRole('button', { name: 'Use this scene' }).click();
  await expect(a.page.getByRole('alert')).toContainText('you have been signed out');
  await expect(a.page.getByText('it stays on this phone')).toBeVisible();
  await a.ctx.close();
});

test('from My avatar through the ready-made pictures and the scene, he ends back at My avatar; dark, at 320 px', async ({ browser }) => {
  const a = await visitor(browser); expect(await join(a.page, a.handle)).toBe(200);
  await a.page.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark'));
  await a.page.goto('/profile/avatar');
  await a.page.getByRole('link', { name: 'Pick a ready-made one' }).click();
  await expect(a.page).toHaveURL(/gallery\?from=avatar/);
  await a.page.locator('main button[data-action], main .lk-btn').last().click();
  await expect(a.page).toHaveURL(/scene\?avatar=\d+&saved=1&from=avatar/);
  await a.page.getByRole('radio', { name: /Coastal mist/ }).check();
  await axe(a.page);
  await a.page.getByRole('button', { name: 'Use this scene' }).click();
  await expect(a.page.locator('main[data-screen-code="PF-02"] [data-backdrop="coastal-mist"]')).toBeVisible();
  await axe(a.page);
  for (const u of ['/profile/avatar', '/profile/preview', '/?screen=profile']) {
    await a.page.goto(u); await expect(a.page.locator('[data-backdrop="coastal-mist"]')).toBeVisible();
    expect(await a.page.evaluate(() => document.documentElement.scrollWidth), u).toBeLessThanOrEqual(320);
  }
  await a.ctx.close();
});

test('F477: a scene picked before the code arrives is not put back to the one he saved earlier', async ({ browser }) => {
  const a = await visitor(browser), JS = '**/_app/immutable/**/*.js'; expect(await join(a.page, a.handle)).toBe(200);
  expect(await call(a.page, '/api/profile/scene', { scene: 'table-mountain' })).toBe(200);
  let go!: () => void; const held = new Promise<void>((r) => { go = r; });
  await a.page.route(JS, async (route) => { await held; await route.continue(); });
  await a.page.goto('/avatar/scene', { waitUntil: 'commit' });
  const pick = a.page.locator('[data-scene-opt] input').last(); await pick.check();
  const asked = a.page.waitForResponse('**/api/me'); go(); await (await asked).finished();
  await expect(a.page.locator('html')).toHaveAttribute('data-ready', ''); await a.page.waitForLoadState('networkidle');
  await expect(pick).toBeChecked(); await expect(a.page.getByRole('radio', { name: /Mountain ridge/ })).not.toBeChecked();
  await a.ctx.close();
});
