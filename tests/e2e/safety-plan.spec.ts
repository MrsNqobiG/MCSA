import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';
import { test as signalTest, openFresh } from './signal';

/** F152 (N24, HP-19): his own safety plan. Kept encrypted on his phone, never sent; the help lines are always on the page. */
test.use({ viewport: { width: 320, height: 700 } });
const main = (p: Page) => p.locator('main'), box = (p: Page) => p.getByRole('textbox');
const open = async (p: Page) => { await p.goto('/safety-plan'); await expect(main(p)).toHaveAttribute('data-state', 'ready'); };
const step = (p: Page, key: string) => p.locator(`li[data-step="${key}"]`);
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished.catch(() => null))));
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
/** what the browser holds for the plan, as it lies on the phone: a look, which never makes a store */
const raw = (page: Page) => page.evaluate(async () => {
  const d = (await indexedDB.databases()).filter((x) => x.name?.startsWith('mcsa-safety-plan'));
  let out = '';
  for (const { name } of d) out += await new Promise<string>((ok, no) => { const o = indexedDB.open(name!); o.onerror = () => no(o.error); o.onsuccess = () => { const g = o.result.transaction('entries').objectStore('entries').getAll(); g.onsuccess = () => { o.result.close(); ok(JSON.stringify((g.result as { ct: Uint8Array }[]).map((r) => String.fromCharCode(...r.ct)))); }; }; });
  return { stores: d.length, out };
});

test('empty, he fills in two steps, they are there after a reload; encrypted, nothing sent, help lines always there', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET' || /QUOKKA|NUMBAT/.test(decodeURIComponent(r.url()))) sent.push(`${r.method()} ${r.url()}`); });
  await open(page);
  await expect(main(page)).toContainText('Make your plan, one small step at a time.');
  await expect(page.locator('li[data-step]')).toHaveCount(6);
  expect(await page.locator('main a[href^="tel:"]').count()).toBeGreaterThan(3);
  expect((await raw(page)).stores).toBe(0); // looking leaves nothing on the phone
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
  await clean(page);

  await page.getByRole('button', { name: "Fill in: How I know it's getting heavy" }).click();
  await expect(page.getByRole('heading', { name: "How I know it's getting heavy" })).toBeFocused();
  await expect(main(page)).toHaveAttribute('data-screen-code', 'HP-19');
  await clean(page);
  await box(page).fill('QUOKKA I stop answering');
  await page.getByRole('button', { name: 'Save, then the next step' }).click();
  await expect(page.getByRole('heading', { name: 'What I can do on my own' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
  await expect(box(page)).toHaveValue('');
  await box(page).fill('NUMBAT walk to the shop\nand back');
  await page.getByRole('button', { name: 'Save and close' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved on this phone.');

  await open(page);
  await expect(step(page, 'signs')).toContainText('QUOKKA I stop answering');
  await expect(step(page, 'alone')).toContainText('NUMBAT walk to the shop');
  await expect(step(page, 'space')).toContainText('Not filled in yet.');
  await clean(page);
  const held = await raw(page);
  expect(held.stores).toBe(1); expect(held.out.length).toBeGreaterThan(20); expect(held.out).not.toMatch(/QUOKKA|NUMBAT|signs|alone/);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toMatch(/QUOKKA|NUMBAT/);
  expect(sent).toEqual([]);

  // the step with the lines shows them too, and an emptied step is blank again
  await page.getByRole('button', { name: 'Fill in: Professionals and help lines' }).click();
  expect(await page.locator('main a[href^="tel:"]').count()).toBeGreaterThan(3);
  await page.getByRole('button', { name: 'Back to my plan' }).click();
  await page.getByRole('button', { name: "Change: How I know it's getting heavy" }).click();
  await box(page).fill('');
  await page.getByRole('button', { name: 'Save and close' }).click();
  await expect(step(page, 'signs')).toContainText('Not filled in yet.');
  await expect(step(page, 'alone')).toContainText('NUMBAT');

  // deleted: asked first, then really gone from the phone
  await page.getByRole('button', { name: 'Delete my plan' }).click();
  await page.getByRole('button', { name: 'Keep it' }).click();
  await expect(step(page, 'alone')).toContainText('NUMBAT');
  await page.getByRole('button', { name: 'Delete my plan' }).click();
  await page.getByRole('button', { name: 'Yes, delete my plan' }).click();
  await expect(page.getByRole('status')).toHaveText('Your plan is deleted from this phone.');
  await expect(main(page)).toContainText('Make your plan, one small step at a time.');
  expect((await raw(page)).stores).toBe(0);
});

test('words he has not saved are kept and named; "Leave now" hides the page at once and keeps them, on a slow phone too', async ({ page }) => {
  await page.addInitScript(() => { const real = crypto.subtle.encrypt.bind(crypto.subtle); crypto.subtle.encrypt = async (...a: Parameters<typeof real>) => { await new Promise((r) => setTimeout(r, (window as unknown as { slow?: number }).slow ?? 0)); return real(...a); }; });
  await open(page);
  await page.getByRole('button', { name: 'Fill in: People I can ask for help' }).click();
  await box(page).fill('my cousin');
  await page.getByRole('button', { name: 'Back to my plan' }).click();
  await expect(step(page, 'ask')).toContainText("You have words here you didn't save.");
  await expect(step(page, 'ask')).not.toContainText('my cousin'); // not in his plan until he saves it
  await page.getByRole('button', { name: 'Fill in: People I can ask for help' }).click();
  await expect(box(page)).toHaveValue('my cousin');
  await page.evaluate(() => { (window as unknown as { slow: number }).slow = 700; });
  await box(page).fill('my cousin and my coach');
  const seen = await page.evaluate(async () => {
    ([...document.querySelectorAll('button')].find((b) => b.textContent === 'Leave now') as HTMLElement).click();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return { at: location.pathname, shown: [...document.querySelectorAll('main, main *')].filter((e) => getComputedStyle(e).visibility !== 'hidden').length, title: document.title };
  });
  expect(seen).toEqual({ at: '/safety-plan', shown: 0, title: "Men's Conference SA" });
  await expect(page).not.toHaveURL(/safety-plan/);
  await page.waitForLoadState();
  await open(page);
  await page.getByRole('button', { name: 'Fill in: People I can ask for help' }).click();
  await expect(box(page)).toHaveValue('my cousin and my coach');
});

test('a phone that cannot keep anything says so, and the help lines are still there', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'indexedDB', { value: undefined, configurable: true }); });
  await page.goto('/safety-plan');
  await expect(main(page)).toHaveAttribute('data-state', 'unavailable');
  await expect(page.getByRole('alert')).toContainText("your plan can't open here");
  expect(await page.locator('main a[href^="tel:"]').count()).toBeGreaterThan(3);
  await clean(page);
});

test('log-out names the plan, and takes it', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).ok, 'sp_' + Math.random().toString(36).slice(2, 10))).toBe(true);
  await open(page);
  await page.getByRole('button', { name: 'Fill in: What I can do on my own' }).click();
  await box(page).fill('a synthetic step');
  await page.getByRole('button', { name: 'Save and close' }).click();
  await expect(step(page, 'alone')).toContainText('a synthetic step');
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=settings')]);
  await page.locator('[data-action="logOut"]').click();
  await expect(page.locator('[data-host-screen="delete-logout"]')).toContainText('You have a safety plan on this phone and nowhere else. Logging out deletes it for good.');
  await page.locator('[data-action="logOutNow"]').click();
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  await open(page);
  await expect(step(page, 'alone')).toContainText('Not filled in yet.');
});

test.describe('no signal', () => {
  signalTest.use({ serviceWorkers: 'allow', viewport: { width: 320, height: 700 } });
  signalTest('the plan opens, saves and shows the help lines with no signal', async ({ context, signal }) => {
    const page = await (context as BrowserContext).newPage();
    await page.goto('/');
    const worker = await page.evaluate(async () => { try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 8000))]); return true; } catch { return false; } });
    signalTest.skip(!worker, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
    await page.reload();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await expect.poll(() => page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mcsa-shell-') && (await (await caches.open(k)).match('/safety-plan'))) return true; return false; }), { timeout: 20_000 }).toBe(true);
    await signal.cut(page);
    await openFresh(page, '/safety-plan');
    await expect(main(page)).toHaveAttribute('data-state', 'ready');
    await page.getByRole('button', { name: 'Fill in: Making my space safer' }).click();
    await box(page).fill('my brother keeps the keys');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(step(page, 'space')).toContainText('my brother keeps the keys');
    expect(await page.locator('main a[href^="tel:"]').count()).toBeGreaterThan(3);
  });
});
