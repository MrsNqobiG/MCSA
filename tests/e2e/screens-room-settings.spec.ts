import { test, expect, type Page, type Browser } from '@playwright/test';
import { BASE } from './base';

/** L607 (W6, A18): his switches per room survive a reload; the DM switch saves nothing and says why. */
const call = (page: Page, path: string, body?: unknown) =>
  page.evaluate(async ([p, b]) => {
    const res = await fetch(p as string, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    return { status: res.status, json: await res.json().catch(() => null) };
  }, [path, body] as const);

async function newMan(browser: Browser) {
  const ctx = await browser.newContext({ baseURL: BASE, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const handle = 'rs_' + Math.random().toString(36).slice(2, 10);
  expect((await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
  return { ctx, page, handle };
}
const sw = (page: Page, title: RegExp) => page.locator('[data-action="rs.toggle"]', { hasText: title });

test('Notify me is saved for this room and survives a reload; the colour starts off', async ({ browser }) => {
  const m = await newMan(browser);
  const openSettings = async () => {
    await m.page.goto('/?screen=rooms');
    await m.page.locator('[data-action="r.open"]', { hasText: 'Money & Work' }).click();
    await Promise.all([m.page.waitForResponse((r) => r.url().includes('/api/rooms/prefs?roomId=money')), m.page.locator('[data-action="goRoomSettings"]').first().click()]);
  };
  await openSettings();
  await expect(sw(m.page, /colour/)).toHaveAttribute('aria-checked', 'false');
  await expect(sw(m.page, /Notify/)).toHaveAttribute('aria-checked', 'true');
  const saved = m.page.waitForResponse((r) => r.url().endsWith('/api/rooms/prefs') && r.request().method() === 'POST');
  await sw(m.page, /Notify/).click();
  expect((await saved).status()).toBe(200);
  await expect(sw(m.page, /Notify/)).toHaveAttribute('aria-checked', 'false');
  expect((await call(m.page, '/api/rooms/prefs?roomId=money')).json.prefs).toEqual({ notify: false, moodRing: false, showOnProfile: true });
  expect((await call(m.page, '/api/rooms/prefs?roomId=father')).json.prefs.notify).toBe(true); // per room
  await openSettings(); // after a reload
  await expect(sw(m.page, /Notify/)).toHaveAttribute('aria-checked', 'false');
  await m.ctx.close();
});

test('"Let members message me" saves nothing and says why', async ({ browser }) => {
  const m = await newMan(browser);
  await m.page.goto('/?screen=roomSettings');
  let posted = false;
  m.page.on('request', (r) => { if (r.url().endsWith('/api/rooms/prefs') && r.method() === 'POST') posted = true; });
  await sw(m.page, /message me/).click();
  await expect(m.page.locator('[data-host-screen="info"]')).toContainText("Messages aren't set per room");
  expect(posted).toBe(false);
  await m.ctx.close();
});
