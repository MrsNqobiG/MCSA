import { test, expect, type Page } from '@playwright/test';
import { NUMBERS } from './lines';
import { leftOf } from './left';
/* `hold`: WebKit forgets a stand-in put on `indexedDB` unless something keeps hold of it, and the test would check nothing (L1418) */

/**
 * F63 (operator, 23 Dec): "I'm not safe right now" pressed before the app's code is running. The numbers open at once, as
 * before; an encrypted note is kept for a few minutes, and the app asks him before anything is sent.
 */
test.use({ serviceWorkers: 'block' });

const call = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => { const r = await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return r.status; }, [path, body] as const);
const settle = (page: Page, url: string) => Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me'), { timeout: 30_000 }), page.goto(url)]);
const signUp = async (page: Page, crisisOn = true) => {
  const handle = 'en_' + Math.random().toString(36).slice(2, 9);
  expect(await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, crisisOn, false, false] })).toBe(200);
  return handle;
};
async function join(page: Page, crisisOn = true) {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  const handle = await signUp(page, crisisOn);
  await settle(page, '/?screen=home');
  await expect.poll(() => stored(page).then((s) => s.names.includes('hint') && s.names.includes('k'))).toBe(true);
  return handle;
}
/** what the phone holds, read raw: the names in the key box, and every readable character in it */
const stored = (page: Page) => page.evaluate(async () => {
  if (!(await indexedDB.databases()).some((d) => d.name === 'mcsa-queue')) return { exists: false, names: [] as string[], text: '' };
  const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('mcsa-queue'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const all = <T,>(q: IDBRequest<T>) => new Promise<T>((ok) => { q.onsuccess = () => ok(q.result); });
  const names = (await all(db.transaction('keys').objectStore('keys').getAllKeys())).map(String);
  const note = await all(db.transaction('keys').objectStore('keys').get('n'));
  db.close();
  return { exists: true, names, text: note ? Object.values(note as Record<string, unknown>).map((v) => (v instanceof Uint8Array ? new TextDecoder('latin1').decode(v) : JSON.stringify(v))).join(' ') : '' };
});
/** The page as it is before the app's code runs: its own start-up script is taken out of the page. Blocking the code files is
 *  not enough here: he has used the app already, and WebKit runs them from its memory without asking the network. */
const EARLY_PAGE = /\/\?screen=crisis$/;
const hold = (page: Page) => page.route(EARLY_PAGE, async (r) => {
  const res = await r.fetch();
  const html = await res.text();
  const without = html.replace(/<script\b[^>]*>(?:(?!<\/script>)[\s\S])*?import\((?:(?!<\/script>)[\s\S])*<\/script>/, '');
  expect(without.length, 'the start-up script was found').toBeLessThan(html.length);
  await r.fulfill({ response: res, body: without });
});
async function pressEarly(page: Page) {
  await hold(page);
  await page.goto('/?screen=crisis');
  await page.getByRole('button', { name: "I'm not safe right now" }).click();
  await page.waitForURL((u) => u.pathname === '/help');
  expect(new URL(page.url()).search.replace('?', '')).toBe('');
  await expect(page.locator(NUMBERS).first()).toBeVisible();
  await page.unroute(EARLY_PAGE);
}
const watchTickets = (page: Page) => { const sent: string[] = []; page.on('request', (r) => { if (r.url().endsWith('/api/crisis/tickets') && r.method() === 'POST') sent.push(r.postData() ?? ''); }); return sent; };
const ask = (page: Page) => page.locator('[data-host="ask-now"]');
const noteKept = async (page: Page) => (await stored(page)).names.includes('n');

for (const crisisOn of [true, false]) {
  test(`he comes back (crisis features ${crisisOn ? 'on' : 'off'}): the numbers first, then he is asked; only his Yes sends it`, async ({ page }) => {
    const handle = await join(page, crisisOn);
    const sent = watchTickets(page);
    await pressEarly(page);
    const kept = await stored(page);
    expect(kept.names).toContain('n');
    // L783: "tag" with its quotes, as it would stand if readable; three bare letters turn up in the scrambled bytes by chance
    expect(kept.text).not.toMatch(new RegExp(`${handle}|safe|crisis|"tag"|"at"|\\d{13}`, 'i'));
    await settle(page, '/');
    await expect(ask(page)).toContainText('That press has not been sent');
    await expect(page.locator(NUMBERS).first()).toBeVisible();
    const [numY, askY] = await Promise.all([page.locator(NUMBERS).first().boundingBox(), ask(page).boundingBox()]);
    expect(numY!.y).toBeLessThan(askY!.y);
    await page.waitForTimeout(500);
    expect(sent, 'nothing goes before he answers').toEqual([]);
    expect(await noteKept(page), 'asked once: the note is gone').toBe(false);
    await page.locator('[data-action="askNowYes"]').click();
    await expect(page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team');
    expect(sent).toHaveLength(1);
    expect(Boolean(JSON.parse(sent[0]).askedNow), 'a one-time consent only when his switch is off').toBe(!crisisOn);
  });
}

test('he pressed early, and again on the running app before it knew who he is: that press goes, once, and he never reads that nobody has been told', async ({ page }) => {
  await join(page); const sent = watchTickets(page); await pressEarly(page); let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/api/me', async (r) => { await held; await r.fallback(); });
  await page.goto('/?screen=crisis'); await expect(page.locator('html[data-ready]')).toBeAttached(); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(NUMBERS).first()).toBeVisible(); go();
  await expect(page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team'); await page.waitForTimeout(1500); await expect(ask(page)).toHaveCount(0); await expect(page.locator('body')).not.toContainText('That press has not been sent'); expect(sent).toHaveLength(1); expect(await noteKept(page)).toBe(false);
});
test('"Sent" stands here from an earlier press, he presses early on another page and comes Back to this one: that newer press is asked about, and not with "That press has not been sent"', async ({ page, context }) => {
  await join(page); await settle(page, '/?screen=crisis'); const sent = watchTickets(page); await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator('[data-host="ticket-status"]')).toContainText('Sent to the on-call team'); await page.waitForTimeout(1100);
  await pressEarly(await context.newPage()); await page.bringToFront(); await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))); await expect(ask(page)).toBeVisible(); await expect(page.locator('body')).not.toContainText('That press has not been sent'); expect(sent).toHaveLength(1);
});
test('Back brings the running page as it was, with no load: he is still asked', async ({ page, context }) => {
  await join(page);
  await settle(page, '/?screen=home');
  const other = await context.newPage();
  await pressEarly(other);
  await expect(ask(page)).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await expect(ask(page)).toContainText('That press has not been sent');
});

test('No: nothing is sent, and he is not asked again', async ({ page }) => {
  await join(page);
  const sent = watchTickets(page);
  await pressEarly(page);
  await settle(page, '/');
  await page.locator('[data-action="askNowNo"]').click();
  await expect(ask(page)).toHaveCount(0);
  await settle(page, '/');
  await page.waitForTimeout(600);
  await expect(ask(page)).toHaveCount(0);
  expect(sent).toEqual([]);
});

test('a shared phone: the next man is not asked, sees nothing about it, and the note is deleted', async ({ page }) => {
  await join(page);
  const sent = watchTickets(page);
  await pressEarly(page);
  await signUp(page); // another man, from the help page; the first man's note is still on the phone
  expect(await noteKept(page)).toBe(true);
  await settle(page, '/');
  await expect.poll(() => noteKept(page)).toBe(false);
  await expect(ask(page)).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('That press has not been sent');
  expect(sent).toEqual([]);
});

test('signed out when the app opens: whoever holds the phone is asked, without a word of who pressed or what', async ({ page, context }) => {
  await join(page);
  await pressEarly(page);
  await context.clearCookies();
  await settle(page, '/');
  await expect(ask(page)).toContainText('Nobody is signed in on this phone now.');
  await expect(page.locator('body')).not.toContainText(/not safe|You pressed|That press has not been sent/i);
});

test('after its few minutes the note is deleted unasked', async ({ page }) => {
  await join(page);
  await pressEarly(page);
  expect(await noteKept(page)).toBe(true);
  await page.addInitScript(() => { const real = Date.now; Date.now = () => real() + 11 * 60_000; });
  await settle(page, '/');
  await expect.poll(() => noteKept(page)).toBe(false);
  await expect(ask(page)).toHaveCount(0);
});

test('log-out removes it with everything else of his', async ({ page, context }) => {
  await join(page);
  await settle(page, '/?screen=settings'); // this page is open and running
  const other = await context.newPage();
  await pressEarly(other);
  expect(await noteKept(page)).toBe(true);
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); // F93: on this branch log-out asks first (F20)
  await page.waitForURL((u) => u.pathname === '/' && !u.search);
  expect(await leftOf(page, /^mcsa-queue$/)).toEqual([]);
});

test('nobody has signed in on this phone: the numbers, and nothing is kept or created', async ({ page }) => {
  await pressEarly(page);
  expect((await stored(page)).exists).toBe(false);
});

test('storage that never answers cannot hold up the numbers', async ({ page }) => {
  await join(page);
  await page.addInitScript(() => { (globalThis as unknown as { hold: unknown }).hold = indexedDB; indexedDB.open = () => ({}) as IDBOpenDBRequest; });
  const t = Date.now();
  await pressEarly(page);
  expect(Date.now() - t).toBeLessThan(4000);
});
