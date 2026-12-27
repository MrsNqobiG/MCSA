import { test, expect, type Page } from '@playwright/test';
import { PARTS } from '../../src/lib/offline-ready';
import AxeBuilder from './axe';
import { pressInView } from './targets';
import { readFile } from 'node:fs/promises';

/** G34: MS-05 conversation info, N32 notifications, ON-03 ready without signal, ST-16 backup — recovered from Gemini. */
async function shell(page: Page, code: string) {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), `${code} overflows at 320 px`).toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}
const hasDb = async (page: Page) => (await (await page.request.get('/api/health')).json()).accounts;
const name = (p: string) => p + Math.random().toString(36).slice(2, 10);
const send = (page: Page, url: string, data: unknown) =>
  page.evaluate(async ({ url, data }) => { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }); return { status: r.status, body: await r.json() }; }, { url, data });
async function signUp(page: Page, handle: string) {
  await page.goto('/help');
  expect((await send(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200);
}
test.use({ viewport: { width: 320, height: 640 } });

test('signed out: MS-05 and N32 say so, name nobody and send nothing but reads', async ({ page }) => {
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(r.url()); });
  for (const [url, code] of [['/messages/00000000-0000-4000-8000-000000000000/info', 'MS-05'], ['/settings/notifications', 'N32']] as const) {
    await page.goto(url);
    await expect(page.locator('main')).toHaveAttribute('data-state', /signed_out|error/);
    await expect(page.getByRole('switch')).toHaveCount(0);
    await shell(page, code);
  }
  expect(writes).toEqual([]);
});

test('MS-05: opened from the message screen, names no room, leaves messages unread; Block leads to the real block', async ({ page, browser }) => {
  test.skip(!(await hasDb(page)), 'NO DATABASE — this test DID NOT RUN');
  const me = name('ci_'), bro = name('cb_');
  const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const b = await ctx.newPage();
  await signUp(b, bro);
  await signUp(page, me);
  await send(page, '/api/posts', { roomId: 'father', body: 'me one' });
  const top = (await send(page, '/api/posts', { roomId: 'father', body: 'me two' })).body.postId;
  expect((await send(b, '/api/posts', { roomId: 'father', body: 'bro here', parentId: top })).status).toBe(200);
  const asked = await send(page, '/api/dm/requests', { handle: bro });
  const id = (await send(b, `/api/dm/requests/${asked.body.requestId}`, { say: 'yes' })).body.threadId as string;
  expect((await send(page, `/api/dm/${id}`, { body: 'howzit' })).status).toBe(200);

  await b.goto(`/messages/${id}/info`);
  await expect(b.getByRole('heading', { name: me })).toBeVisible();
  await expect(b.locator('main')).toContainText('Met in a Fireside');
  await expect(b.locator('main')).not.toContainText('Fatherhood');
  expect((await (await b.request.get('/api/dm')).json()).threads[0].unread, 'opening info marks nothing read').toBe(true);
  await ctx.close();

  await page.goto('/messages');
  await page.getByRole('link', { name: new RegExp(bro) }).click();
  await page.getByRole('link', { name: /Report, block and more/ }).click();
  await expect(page.getByRole('heading', { name: bro })).toBeVisible();
  await shell(page, 'MS-05');
  await page.locator('[data-action="ms05.report"]').click();
  await expect(page.getByRole('dialog')).toContainText('Report a rule break');
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: `Block ${bro}` }).click();
  await expect(page).toHaveURL(new RegExp(`/safety/block\\?handle=${bro}$`));
  expect((await send(page, '/api/dm', { block: bro, on: true })).status).toBe(200);
  await page.goto(`/messages/${id}/info`);
  await expect(page.getByRole('link', { name: `You blocked ${bro}. Unblock` })).toBeVisible();
});

test('N32: a failed save leaves the switch alone; a real one is still off after a reload', async ({ page }) => {
  test.skip(!(await hasDb(page)), 'NO DATABASE — this test DID NOT RUN');
  await signUp(page, name('nt_'));
  await page.goto('/settings/notifications');
  await expect(page.locator('main')).toContainText("You haven't joined a room yet.");
  expect((await send(page, '/api/rooms/join', { roomId: 'father' })).status).toBe(200);
  await page.goto('/?screen=settings');
  await page.locator('[data-notifications-link]').click();
  const sw = page.getByRole('switch', { name: 'Fatherhood' });
  await expect(sw).toBeChecked();
  await shell(page, 'N32');
  await page.route('**/api/rooms/prefs', (r) => r.fulfill({ status: 500, body: '{}' }));
  await sw.click();
  await expect(page.getByRole('alert')).toContainText("Couldn't save that for Fatherhood");
  await expect(sw).toBeChecked();
  await page.unroute('**/api/rooms/prefs');
  await sw.click();
  await expect(sw).not.toBeChecked();
  await expect(page.locator('.said')).toHaveText('Saved. Fatherhood: off.');
  await page.reload();
  await expect(sw).not.toBeChecked();
  await expect(page.locator('[data-not-built]')).toContainText('Quiet hours');
});

test('N32: a kind he switches off stays off, a failed save says so, and what always comes is named (L1116)', async ({ page }) => {
  test.skip(!(await hasDb(page)), 'NO DATABASE — this test DID NOT RUN');
  await signUp(page, name('nk_'));
  await page.goto('/settings/notifications');
  const sw = page.getByRole('switch', { name: 'Shoutouts and welcomes' });
  await expect(sw).toBeChecked();
  await page.route('**/api/notifications/kinds', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback()));
  await sw.click();
  await expect(page.getByRole('alert')).toContainText("we can't say if that went through"); await expect(sw).toBeChecked();
  await page.unroute('**/api/notifications/kinds');
  await sw.click(); await expect(sw).not.toBeChecked();
  await shell(page, 'N32');
  await page.reload(); await expect(sw).not.toBeChecked();
  await expect(page.getByRole('switch', { name: 'Private messages' })).toBeChecked();
  await expect(page.locator('main')).toContainText("Bookings, a moderator's decision, and anything waiting for your answer always come through.");
});

// G37: WebKit projects block the service worker unless a test about it opts in (playwright.config.ts, L77)
test.describe('with the service worker', () => {
  test.use({ serviceWorkers: 'allow' });
  test('ON-03: says ready only for what is really kept, and drops a part that is gone', async ({ page }) => {
    await page.goto('/welcome/ready');
    await expect(async () => {
      await page.getByRole('button', { name: 'Check again' }).click();
      await expect(page.locator('main')).toHaveAttribute('data-state', 'ready', { timeout: 1000 });
    }).toPass();
    await expect(page.locator('[data-saved="true"]')).toHaveCount(PARTS.length);
    await shell(page, 'ON-03');
    await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-shell-')) await (await caches.open(k)).delete('/goals'); });
    await page.getByRole('button', { name: 'Check again' }).click();
    await expect(page.locator('main')).toHaveAttribute('data-state', 'partly');
    await expect(page.locator('[data-part="/goals"]')).toContainText('Not saved');
    await expect(page.locator('main')).toContainText('Help is saved');
  });
});

// G74: the check finishes under his thumb. The list used to push the links about 400 px down, and the tap was lost.
for (const state of ['none', 'saving', 'partly', 'ready', 'unsupported']) {
  test(`ON-03: a tap that is under way when the check ends (${state}) still opens the page he chose`, async ({ page }) => {
    await page.addInitScript((state) => {
      const gate = new Promise<void>((r) => { (window as any).endCheck = r; });
      const worker = state === 'none' ? undefined : state === 'saving' ? { installing: {} } : { active: {} };
      navigator.serviceWorker.getRegistration = async () => { await gate; if (state === 'unsupported') throw new Error('refused'); return worker as any; };
      CacheStorage.prototype.keys = async () => ['mcsa-shell-x'];
      CacheStorage.prototype.match = async (p) => (state === 'ready' || p === '/help' ? new Response('') : undefined);
    }, state);
    await page.goto('/welcome/ready');
    const main = page.locator('main'), link = page.locator('[data-custom-link]');
    await expect(main).toHaveAttribute('data-state', 'checking');
    await link.scrollIntoViewIfNeeded();
    // where the link sits, less its own press (a pressed button sinks and shrinks: 1.5 px here, which left half a pixel of the limit)
    const sits = () => link.evaluate((e: HTMLElement) => { const m = new DOMMatrix(getComputedStyle(e).transform); return e.getBoundingClientRect().top - m.f - e.offsetHeight * (1 - m.d) / 2; });
    const box = (await link.boundingBox())!, top = await sits();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.evaluate(() => (window as any).endCheck());
    await expect(main).toHaveAttribute('data-state', state);
    expect(Math.abs((await sits()) - top), 'the link moved').toBeLessThan(2);
    await page.mouse.up();
    await expect(page).toHaveURL(/\/welcome\/customise$/);
  });
}

test('ST-16: reached from the journal, says there is no backup, and offers nothing to switch on', async ({ page }) => {
  await page.goto('/journal');
  await page.getByRole('link', { name: 'About backup' }).click();
  await expect(page.locator('main')).toContainText('There is no backup yet.');
  await expect(page.getByRole('switch')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /turn on/i })).toHaveCount(0);
  await shell(page, 'ST-16');
});

test('ST-16: his goals go into a file on his phone, with the days and what he wrote; nothing is sent (L1121)', async ({ page }) => {
  await page.goto('/settings/backup');
  const save = page.getByRole('button', { name: 'Save my goals to a file' });
  await pressInView(save); await expect(page.locator('main')).toContainText('No goals on this phone, so there is nothing to save.');
  await page.goto('/goals');
  await page.getByRole('button', { name: 'Set a goal' }).click();
  await page.getByLabel('Fatherhood & relationships').check();
  await page.getByRole('button', { name: '15 minutes of phone-free time with my child' }).click();
  await page.getByLabel('When (a time or a place)').fill('after supper');
  await page.getByLabel('I will (one tiny step)').fill('put my phone in the kitchen');
  await pressInView(page.getByRole('button', { name: 'Save my goal' }));
  await page.getByRole('button', { name: 'Done today' }).click(); await expect(page.getByText('Today: done.')).toBeVisible();
  await page.goto('/settings/backup');
  const sent: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
  const file = page.waitForEvent('download'); await pressInView(save);
  const text = await readFile((await (await file).path())!, 'utf8');
  expect(text).toContain('1 goal.'); expect(text).toContain('When after supper, I will put my phone in the kitchen.'); expect(text).toMatch(/\d{4}-\d\d-\d\d: done/);
  await expect(page.locator('main')).toContainText('my-goals.txt'); expect(sent).toEqual([]);
});
