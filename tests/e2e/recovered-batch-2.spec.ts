import { test, expect, type Page } from '@playwright/test';
import { PARTS } from '../../src/lib/offline-ready';
import AxeBuilder from './axe';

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
  await expect(page.locator('[data-not-built]')).toContainText('SMS reminders');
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

test('ST-16 (F69): no Plans, nothing to export; with Plans, he is warned, and the file holds his Plan, its day and its journal', async ({ page }) => {
  await page.goto('/settings/backup');
  const panel = page.locator('[data-plans]');
  await expect(panel).toHaveAttribute('data-plans', 'none');
  await expect(panel).toContainText('There are no Plans on this phone, so there is nothing to export.');
  await expect(page.getByRole('button', { name: 'Export my Plans to a file' })).toHaveCount(0);

  await page.goto('/better-man/plans/new');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Walk every morning');
  await page.getByLabel('When…').fill('before work');
  await page.getByLabel('I will…').fill('walk to the taxi rank');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveURL(/\/better-man\/plans\/\d+\?started=1$/);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('main')).toContainText('Days you showed up on this Plan: 1');
  await page.getByRole('link', { name: 'Open the guided journal' }).click();
  await page.getByLabel(/^Wish:/).fill('feel fitter');
  await page.getByLabel('What did you learn?').fill('mornings are easier\n=== not a Plan');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved on this phone.')).toBeVisible();

  await page.goto('/settings/backup');
  await expect(panel).toHaveAttribute('data-plans', 'ready');
  const sent: string[] = [];
  page.on('request', (r) => sent.push(r.url())); // any request at all, from here on
  await page.getByRole('button', { name: 'Export my Plans to a file' }).click();
  const q = page.locator('#st16-q');
  await expect(q).toBeFocused();
  await expect(q).toContainText('The file is not locked.');
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByRole('button', { name: 'Export my Plans to a file' })).toBeFocused();

  await page.getByRole('button', { name: 'Export my Plans to a file' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Yes, make the file' }).click()]);
  expect(file.suggestedFilename()).toBe('my-plans.txt');
  const text = await (await import('node:fs/promises')).readFile(await file.path(), 'utf8');
  expect(text).toContain('1 Plan. Only you have this file.');
  expect(text).toContain('=== Walk every morning');
  expect(text).toContain('Step: When before work, I will walk to the taxi rank');
  expect(text).toMatch(/Days I showed up: 1 \(\d{4}-\d\d-\d\d\)/);
  expect(text).toContain('What do you want from this Plan?\n  feel fitter');
  expect(text).toContain('What did you learn?\n  mornings are easier\n  === not a Plan');
  expect(text).not.toContain('NOT COMPLETE');
  await expect(panel.getByRole('status')).toHaveText('Your Plans file should download now: my-plans.txt. 1 Plan.');
  await expect(page.getByRole('button', { name: 'Export my Plans to a file' })).toBeFocused();
  expect(sent.filter((u) => !u.startsWith('blob:'))).toEqual([]); // made on the phone: nothing was asked for, nothing sent
  await shell(page, 'ST-16');
});

test('ST-16 (F69): the Plan is deleted elsewhere before he asks: no file, and he is told; storage refused: said so, and Try again works', async ({ page, context }) => {
  await page.goto('/better-man/plans/new');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Gone soon');
  await page.getByLabel('When…').fill('before work');
  await page.getByLabel('I will…').fill('walk');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveURL(/\/better-man\/plans\/\d+\?started=1$/);
  const plan = page.url();

  await page.goto('/settings/backup');
  const panel = page.locator('[data-plans]');
  await expect(panel).toHaveAttribute('data-plans', 'ready');
  const other = await context.newPage();
  await other.goto(plan);
  await other.getByRole('button', { name: 'Delete' }).click();
  await other.getByRole('button', { name: 'Yes, delete it' }).click();
  await expect(other).toHaveURL(/\/better-man\/plans$/);
  await other.close();

  let got = false;
  page.on('download', () => { got = true; });
  await page.getByRole('button', { name: 'Export my Plans to a file' }).click();
  await expect(panel).toHaveAttribute('data-plans', 'none');
  await expect(panel.getByRole('status')).toHaveText('There are no Plans on this phone now, so no file was made.');
  await expect(page.locator('#st16-plans')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Yes, make the file' })).toHaveCount(0);
  expect(got).toBe(false);

  // a saved item this phone cannot open: said on the page, in the file, and in the success line
  await page.goto('/better-man/plans/new');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Still here');
  await page.getByLabel('When…').fill('before work');
  await page.getByLabel('I will…').fill('walk');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveURL(/\/better-man\/plans\/\d+\?started=1$/);
  await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok) => { const r = indexedDB.open('mcsa-goals'); r.onsuccess = () => ok(r.result); });
    const os = db.transaction('entries', 'readwrite').objectStore('entries');
    await new Promise<void>((ok) => { const q = os.add({ iv: new Uint8Array(12), ct: new Uint8Array(40) }); q.onsuccess = () => ok(); }); // bytes no key opens
    db.close();
  });
  await page.goto('/settings/backup');
  await expect(panel).toHaveAttribute('data-plans', 'ready');
  await expect(panel.locator('[data-lost]')).toContainText('This phone could not open 1 saved item. It will not be in the file');
  await page.getByRole('button', { name: 'Export my Plans to a file' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Yes, make the file' }).click()]);
  const text = await (await import('node:fs/promises')).readFile(await file.path(), 'utf8');
  expect(text).toContain('NOT COMPLETE: 1 saved item on the phone could not be opened');
  expect(text).toContain('=== Still here');
  await expect(panel.getByRole('status')).toHaveText('Your Plans file should download now: my-plans.txt. 1 Plan. Not complete: 1 saved item could not be opened.');

  // the browser refuses its private storage
  await page.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { get() { throw new Error('refused'); } }); });
  await page.reload();
  await expect(panel).toHaveAttribute('data-plans', 'unavailable');
  await expect(panel.getByRole('alert')).toContainText("won't open its private storage");
  await expect(page.getByRole('button', { name: 'Export my Plans to a file' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(panel).toHaveAttribute('data-plans', 'unavailable'); // still refused: still said, never "no Plans"
  await expect(page.locator('#st16-plans')).toBeFocused();
});
