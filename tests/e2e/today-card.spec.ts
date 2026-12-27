import { test, expect, type Page } from '@playwright/test';
import { pressInView } from './targets';
import AxeBuilder from '@axe-core/playwright';

/** F31 (A4, C33): the Today card is the first thing on Home: what waits on him, each going once he has dealt with it. Needs the database. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 760 } });
const db = async (page: Page) => (await (await page.request.get('/api/health')).json()).accounts;
const name = (p: string) => p + Math.random().toString(36).slice(2, 10);
const send = (page: Page, url: string, body: unknown) => page.evaluate(async ([u, b]) => { const r = await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json() }; }, [url, body] as const);
async function signup(page: Page, handle: string) {
  await page.goto('/help');
  expect((await send(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
}
const card = (page: Page) => page.getByRole('region', { name: 'Today' });
const clean = async (page: Page) => {
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).include('.today-card').options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};

test('what waits on him is on Home, opens where he deals with it, and then is gone', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('td_'), bro = name('tb_');
  const ctx = await browser.newContext(); const b = await ctx.newPage();
  await signup(page, me); await signup(b, bro);
  await page.goto('/?screen=home');
  await expect(card(page).getByRole('listitem')).toHaveText(['Your welcome card is ready. Share it, or not']);
  await clean(page);
  const top = (await send(page, '/api/posts', { roomId: 'father', body: 'a line to rally on' })).body.postId as string;
  expect((await send(b, '/api/rally/' + top, { on: true })).status).toBe(200);
  // he comes back to the app: the card asks again by itself
  await page.waitForTimeout(2100);
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
  const ask = card(page).getByRole('link', { name: /Brothers want to rally on your post/ });
  await expect(ask).toBeVisible();
  expect(await card(page).innerText()).not.toContain(bro);
  await ask.click();
  await expect(page).toHaveURL(new RegExp('/rally/confirm\\?post=' + top));
  await page.getByRole('button', { name: /not now/i }).click();
  await expect.poll(async () => page.evaluate(async () => (await (await fetch('/api/today')).json()).items.map((i: { kind: string }) => i.kind))).toEqual(['card']);
  await page.goto('/?screen=home');
  await expect(card(page).getByRole('listitem')).toHaveCount(1);
  await ctx.close();
});

test('his next step comes from his phone only, never with his words, and goes when today is ticked', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  await signup(page, name('ts_'));
  const sent: string[] = []; page.on('request', (r) => { if (r.url().includes('/api/')) sent.push(r.url() + (r.postData() ?? '')); });
  await page.goto('/goals');
  await page.getByRole('button', { name: 'Set a goal' }).click();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('zebra words of mine');
  await page.getByLabel('When (a time or a place)').fill('after supper'); await page.getByLabel('I will (one tiny step)').fill('walk to the gate');
  await pressInView(page.getByRole('button', { name: 'Save my goal' }));
  await expect(page.getByRole('status')).toHaveText('Goal saved on this phone.');
  await page.goto('/?screen=home');
  const step = card(page).getByRole('link', { name: 'Your next step' });
  await expect(step).toBeVisible();
  expect(await card(page).innerText()).not.toMatch(/zebra|walk to the gate/);
  await step.click();
  await page.getByRole('button', { name: 'Done today' }).click();
  await expect(page.getByText('Today: done.')).toBeVisible();
  await page.goto('/?screen=home');
  await expect(card(page).getByRole('listitem')).toHaveText(['Your welcome card is ready. Share it, or not']);
  await expect(step).toHaveCount(0);
  expect(sent.join(' ')).not.toMatch(/zebra|gate/);
});

test('no answer: it says so, keeps what is on the screen, and Try again works; a visitor sees no card', async ({ page }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/?screen=home');
  await expect(page.locator('[data-screen-label="A4 Home feed"]')).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  await signup(page, name('tn_'));
  await page.route('**/api/today', (r) => r.abort());
  await page.goto('/?screen=home');
  await expect(card(page).getByText('We could not get what is waiting for you. Check your signal.')).toBeVisible();
  await clean(page);
  await page.unroute('**/api/today');
  await card(page).getByRole('button', { name: 'Try again' }).click();
  await expect(card(page).getByRole('listitem')).toHaveCount(1);
  await page.route('**/api/today', (r) => r.abort());
  await page.waitForTimeout(2100);
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(300);
  await expect(card(page).getByRole('listitem')).toHaveCount(1);
});

test('no signal: Home shows the posts this phone last saw, says so, and lets him press nothing that could not be saved; gone once he is signed out', async ({ page, browser }) => {
  test.skip(!(await db(page)), 'NO DATABASE — this leg DID NOT RUN');
  const me = name('tk_'), bro = name('tl_'), loud = name('tm_'), words = 'kept words ' + name(''), hush = 'hushed words ' + name('');
  const ctx = await browser.newContext(); const b = await ctx.newPage(); await signup(b, bro); await send(b, '/api/posts', { roomId: 'father', body: words }); await ctx.close();
  const ctx2 = await browser.newContext(); const c = await ctx2.newPage(); await signup(c, loud); await send(c, '/api/posts', { roomId: 'father', body: hush }); await ctx2.close();
  await signup(page, me);
  const home = page.locator('[data-screen-label="A4 Home feed"]');
  const post = home.locator('.post', { hasText: words });
  await page.goto('/?screen=home');
  await expect(post.getByRole('button', { name: 'Report', exact: true })).toBeVisible();
  await expect(home.locator('.post', { hasText: hush })).toBeVisible();
  await page.waitForLoadState('networkidle');
  // F88: wait for the app's own store, and never make an empty one here: the app could then save nothing in it
  await expect.poll(() => page.evaluate(async () => (await indexedDB.databases()).some((d) => d.name === 'mcsa-messages'))).toBe(true);
  // the phone has written them down: on a busy machine that can come after the page is quiet, and a page he leaves before it keeps nothing
  await expect.poll(() => page.evaluate(async () => { if (!(await indexedDB.databases()).some((d) => d.name === 'mcsa-messages')) return 0; // a look must not make it
    const d = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('mcsa-messages'); r.onsuccess = () => ok(r.result); r.onerror = no; });
    const n = d.objectStoreNames.contains('entries') ? await new Promise<number>((ok) => { const r = d.transaction('entries').objectStore('entries').count(); r.onsuccess = () => ok(r.result); }) : 0; d.close(); return n; })).toBeGreaterThan(0);
  // the store is closed to anyone who looks at the phone
  expect(await page.evaluate(async () => { const d = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('mcsa-messages'); r.onupgradeneeded = () => r.transaction?.abort(); r.onsuccess = () => ok(r.result); r.onerror = no; });
    let all = ''; for (const s of Array.from(d.objectStoreNames)) all += JSON.stringify(await new Promise((ok) => { const r = d.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result); }), (_k, v) => (v instanceof ArrayBuffer || ArrayBuffer.isView(v) ? new TextDecoder().decode(v as ArrayBuffer) : v)); d.close(); return all; })).not.toContain(words);
  // F77: the posts are saved behind the page, after the phone has recorded who he is, and nothing on the page says when. On CI's
  // Firefox he left Home before that was done, and there was nothing saved to show. So it is looked for the way he would find it.
  const off = await page.context().newPage();
  await off.route('**/api/**', (r) => r.abort());
  await expect(async () => { await off.goto('/?screen=home'); await expect(off.locator('[data-screen-label="A4 Home feed"]')).toContainText('These are the ones this phone last saw', { timeout: 2500 }); }).toPass({ timeout: 15_000 });
  await off.close();
  await page.goto('/safety/mute?handle=' + loud);
  await page.getByRole('button', { name: /^Mute/ }).first().click();
  await expect(page.getByRole('status').filter({ hasText: loud })).toBeVisible();
  await page.route('**/api/**', (r) => r.abort());
  await page.goto('/?screen=home');
  await expect(home).toContainText('These are the ones this phone last saw');
  await expect(post).toBeVisible();
  await expect(post.getByRole('button')).toHaveText([bro, /./]); // his profile and the room: places to go, nothing that saves
  await expect(home).not.toContainText(hush);
  await expect(page.locator('[data-action="goHelp"]:visible, a[href="/help"]:visible').first()).toBeVisible();
  expect((await new AxeBuilder({ page }).include('[data-screen-label="A4 Home feed"]').analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  // signal comes back: the real ones, with everything on them
  await page.unroute('**/api/**');
  await home.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(post.getByRole('button', { name: 'Report', exact: true })).toBeVisible();
  await expect(home).not.toContainText('this phone last saw');
  // his session ended: they are not for whoever is here now
  await page.context().clearCookies();
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  await page.waitForTimeout(500); // the phone writes that down
  await expect(page.locator('body')).not.toContainText(words);
  await page.route('**/api/**', (r) => r.abort());
  await page.goto('/?screen=home');
  await page.waitForTimeout(1500);
  await expect(page.locator('body')).not.toContainText(words);
});
