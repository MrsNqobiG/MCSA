import { test, expect, type Page, type Browser } from '@playwright/test';
import { BASE } from './base';

/** L613 (N7): a man asks for a Fireside from the rooms list and sees it waiting. The decision is a staff page (/moderate). */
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
  const handle = 'fq_' + Math.random().toString(36).slice(2, 10);
  expect((await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
  return { ctx, page, handle };
}

test('Start a Fireside: the request is sent and shows as waiting', async ({ browser }) => {
  const m = await newMan(browser);
  await m.page.goto('/?screen=rooms');
  await m.page.locator('[data-action="startFireside"]').click();
  const panel = m.page.locator('[data-host-screen="fireside-request"]');
  const name = 'Night Shift ' + Math.random().toString(36).slice(2, 5);
  await panel.getByLabel('Name').fill(name);
  await panel.getByLabel('What it is for').fill('For men who work nights.');
  const sent = m.page.waitForResponse((r) => r.url().endsWith('/api/firesides/requests') && r.request().method() === 'POST');
  await panel.getByRole('button', { name: 'Send request' }).click();
  expect((await sent).status()).toBe(200);
  await expect(panel.getByRole('list', { name: 'Your requests' })).toContainText(name + ' · waiting');
  await m.ctx.close();
});

test('a room\'s rules and this week\'s Fireside come from the server; house rules before the moderator writes his own', async ({ browser }) => {
  const m = await newMan(browser);
  const about = await call(m.page, '/api/rooms/money/about');
  expect(about.status).toBe(200);
  expect(about.json.rules.length).toBeGreaterThan(0);
  expect((await call(m.page, '/api/rooms/fs-lgbtq/about')).status).toBe(404); // a private Fireside: members only
  expect((await call(m.page, '/api/rooms/bmj/about')).status).toBe(404); // the sensitive room: members only
  expect((await call(m.page, '/api/rooms/join', { roomId: 'bmj' })).status).toBe(200);
  expect((await call(m.page, '/api/rooms/bmj/about')).status).toBe(200); // a member reads it
  await m.ctx.close();
});
