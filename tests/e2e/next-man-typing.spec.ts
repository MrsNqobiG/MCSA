import { test, expect, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { signInAsDemoModerator } from './targets';

/** F320: another man signs in on this phone while the first man's journal is still open in another tab. That tab starts again as his, and
 *  nothing the first man was typing may be in it: Firefox puts what stood in a page's boxes back when the page is reloaded. */
test.use({ serviceWorkers: 'block' });
test.beforeEach(async ({ request }) => { test.skip(!(await (await request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN'); });
const PASS = 'correct horse battery';
const tag = (handle: string) => createHash('sha256').update('mcsa-whose|' + handle.toLowerCase()).digest('hex').slice(0, 16);
const someone = () => 'ph_' + Math.random().toString(36).slice(2, 10);
async function signUp(page: Page, handle = someone()) {
  await page.goto('/help');
  expect(await page.evaluate(async ([h, p]) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: p, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, [handle, PASS])).toBe(200);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]);
  // the app has written down whose records these are (a sign-in does so with a cookie, a sign-up on this page)
  await expect.poll(() => page.evaluate(() => { const w = JSON.parse(localStorage.getItem('mcsa.whose.v1') ?? '{"men":[]}'); return String(w.men[w.now] ?? ''); }), { timeout: 20_000 }).toBe(tag(handle));
  return handle;
}

test('the next man never gets what the first man was still typing', async ({ page, context }) => {
  await signUp(page); await page.goto('/journal');
  const box = page.getByLabel('Write what you want'); await expect(page.locator('main.journal')).toHaveAttribute('data-state', 'ready');
  await box.fill('Not finished, and not for anybody'); await page.waitForTimeout(600); // kept as his draft, in his own place
  const beside = await context.newPage(); await beside.goto('/help'); await context.clearCookies({ name: 'mcsa_session' });
  const again = page.waitForEvent('load'); await signUp(beside); await again; // the tab he left open starts again
  await expect(page.locator('main.journal')).toHaveAttribute('data-state', 'ready'); await page.waitForTimeout(1500);
  await expect(box).toHaveValue(''); await expect(page.locator('body')).not.toContainText('Not finished');
});

test('nor with the Back button, in the tab the first man used', async ({ page, context }) => {
  await signUp(page); await page.goto('/journal');
  const box = page.getByLabel('Write what you want'); await expect(page.locator('main.journal')).toHaveAttribute('data-state', 'ready');
  await box.fill('Not finished, and not for anybody'); await page.waitForTimeout(600);
  await page.goto('/help'); await context.clearCookies({ name: 'mcsa_session' });
  const next = await context.newPage(); await signUp(next); await next.goto('/journal'); await expect(next.locator('main.journal')).toHaveAttribute('data-state', 'ready'); await next.close();
  await page.goBack(); await expect(page.locator('main.journal')).toHaveAttribute('data-state', 'ready'); await page.waitForTimeout(1500);
  await expect(box).toHaveValue(''); await expect(page.locator('body')).not.toContainText('Not finished');
});

test('nor whoever holds the phone after he has logged out', async ({ page }) => {
  await signUp(page); await page.goto('/journal');
  const box = page.getByLabel('Write what you want'); await expect(page.locator('main.journal')).toHaveAttribute('data-state', 'ready');
  await box.fill('Not finished, and not for anybody'); await page.waitForTimeout(600);
  await page.goto('/?screen=settings'); await page.waitForLoadState('networkidle');
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await expect.poll(() => page.evaluate(() => fetch('/api/me').then((r) => r.json()).then((m) => m.signedIn)).catch(() => null), { timeout: 15_000 }).toBe(false); await page.waitForTimeout(1500);
  for (let i = 0; i < 4 && !page.url().endsWith('/journal'); i++) { await page.goBack().catch(() => {}); await page.waitForTimeout(700); }
  await expect(page).toHaveURL(/\/journal$/); await page.waitForTimeout(1500);
  await expect(page.locator('body')).not.toContainText('Not finished'); await expect(box).toHaveValue('');
});

/** the first box on a page, once the page has it */
const first = (page: Page) => page.locator('textarea:visible, input[type="text"]:visible, input:not([type]):visible').first();
const SECRET = 'Not for the next man';
const typeIn = async (page: Page, path: string) => { await page.goto(path); await expect(first(page), path).toBeVisible({ timeout: 10_000 }); await first(page).fill(SECRET); await page.waitForTimeout(400); };
const shown = (page: Page) => page.evaluate((s) => document.body.innerText.includes(s) || [...document.querySelectorAll('textarea, input')].some((b) => (b as HTMLInputElement).value.includes(s)), SECRET);

// the pages a man can open that have a box in them from the start (a browser fills no box that is made later: measured, L-F320)
for (const path of ['/ask-expert', '/avatar/gallery', '/better-man/lookback', '/better-man/plans/new', '/better-man/plans/from-lesson', '/crews/start', '/events/linkups/new', '/firesides/request', '/wins/new', '/?screen=composer', '/?screen=room', '/signin'])
  test(`page by page: ${path}`, async ({ page, context }) => {
    await signUp(page); await typeIn(page, path);
    await page.goto('/help'); await context.clearCookies({ name: 'mcsa_session' });
    const next = await context.newPage(); await signUp(next); await next.close();
    await page.goBack(); await page.waitForTimeout(1200); expect(await shown(page), 'Back').toBe(false);
    await page.reload(); await page.waitForTimeout(800); expect(await shown(page), 'and again').toBe(false);
  });

test('his sign-in ran out by itself: emptied once MCSA says so, and not for a question that gets no answer', async ({ page, context }) => {
  await signUp(page); await typeIn(page, '/ask-expert'); await page.goto('/help'); await context.clearCookies({ name: 'mcsa_session' });
  await page.route('**/api/me', (r) => r.abort()); await page.goBack(); await page.waitForTimeout(1200); expect(await shown(page), 'no answer').toBe(true);
  await page.goto('/help'); await page.unroute('**/api/me'); await page.goBack(); await expect.poll(() => shown(page)).toBe(false);
});

test('never signed in, and then somebody signed in and out again: emptied', async ({ page, context }) => {
  await typeIn(page, '/signin'); await page.goto('/help');
  const other = await context.newPage(); await signUp(other); await other.goto('/?screen=settings'); await other.waitForLoadState('networkidle');
  await other.locator('[data-action="logOut"]').click(); await other.locator('[data-action="logOutNow"]').click();
  await expect.poll(() => other.evaluate(() => localStorage.getItem('mcsa.whose.v1')).catch(() => 'x'), { timeout: 15_000 }).toBe(null); await other.close();
  await page.goBack(); await page.waitForTimeout(1200); expect(await shown(page)).toBe(false);
});

test('a moderator at a shared computer: what stood in a box is gone after the log-out', async ({ page, context }) => {
  test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await typeIn(page, '/moderate'); await page.goto('/help'); await context.clearCookies({ name: 'mcsa_session' });
  const next = await context.newPage(); expect(await signInAsDemoModerator(next)).toBeTruthy(); await next.goto('/moderate'); await expect(first(next)).toHaveValue(''); await next.close();
  await page.goBack(); await page.waitForTimeout(1200); console.log('MOD same person back, kept:', await shown(page));
  await page.goto('/help'); await page.evaluate(() => { localStorage.removeItem('mcsa.typed.life'); }); // what every log-out does
  await page.goBack(); await page.waitForTimeout(1200); expect(await shown(page)).toBe(false);
});

test('a page the browser kept whole starts again for another man, and stays for the same one', async ({ page, context }) => {
  await signUp(page); await typeIn(page, '/ask-expert');
  const back = () => page.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }).catch(() => {});
  await back(); await page.waitForTimeout(800); expect(await shown(page), 'he is still here').toBe(true);
  await context.clearCookies({ name: 'mcsa_session' }); const next = await context.newPage(); await signUp(next); await next.close();
  await back(); await expect.poll(() => shown(page).catch(() => true)).toBe(false);
});

test('his own words are still there when he goes Back himself, signed in or never signed in; not half a day later', async ({ page }) => {
  await typeIn(page, '/signin'); await page.goto('/help'); await page.goBack(); await page.waitForTimeout(1000); expect(await shown(page), 'never signed in').toBe(true);
  await signUp(page); await typeIn(page, '/ask-expert'); await page.goto('/help'); await page.goBack(); await page.waitForTimeout(1000); expect(await shown(page), 'signed in').toBe(true);
  await page.goto('/help'); await page.evaluate(() => { const k = 'mcsa.typed./ask-expert', [at, by] = sessionStorage.getItem(k)!.split(' '); sessionStorage.setItem(k, (+at - 13 * 3600_000) + ' ' + by); });
  await page.goBack(); await page.waitForTimeout(1000); expect(await shown(page), '13 hours later').toBe(false);
});

test('a phone that cannot make a random id (before Chrome 92 and Safari 15.4): his own Back keeps his words, and the next man gets nothing', async ({ page, context }) => {
  await page.addInitScript(() => { Reflect.deleteProperty(Crypto.prototype, 'randomUUID'); });
  await signUp(page); await typeIn(page, '/ask-expert'); expect(await page.evaluate(() => typeof crypto.randomUUID)).toBe('undefined');
  await page.goto('/help'); await page.goBack(); await page.waitForTimeout(1000); expect(await shown(page), 'his own Back').toBe(true);
  await page.goto('/help'); await context.clearCookies({ name: 'mcsa_session' }); const next = await context.newPage(); await signUp(next); await next.close();
  await page.goBack(); await page.waitForTimeout(1000); expect(await shown(page), 'the next man').toBe(false);
});

test('typed before the page\'s own script has started: still his when he goes Back', async ({ page }) => {
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await signUp(page); await page.route(/_app\/immutable\/.*\.js/, async (r) => { await held; await r.continue().catch(() => {}); });
  await page.goto('/ask-expert', { waitUntil: 'commit' }); await first(page).fill(SECRET); await page.locator('body').click({ position: { x: 2, y: 2 } }); go();
  await page.waitForLoadState('load'); await page.waitForTimeout(1500); expect(await shown(page), 'the page keeps what he typed early').toBe(true);
  await page.goto('/help'); await page.goBack(); await page.waitForTimeout(1200); expect(await shown(page)).toBe(true);
});

test('typed before the page\'s own script has started, on a page this tab has had before: his words stay in every box', async ({ page, context }) => {
  await page.goto('/signin'); await page.locator('input[name="handle"]').fill('somebody'); await page.waitForTimeout(400); // the first visit leaves its note
  const a = await signUp(page); await context.clearCookies();
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; });
  await page.route(/_app\/immutable\/.*\.js/, async (r) => { await held; await r.continue().catch(() => {}); });
  await page.goto('/signin', { waitUntil: 'commit' }); await page.locator('input[name="handle"]').fill(a); await page.locator('input[name="passphrase"]').fill(PASS); go();
  await page.waitForLoadState('load'); await page.waitForTimeout(1500);
  await expect(page.locator('input[name="handle"]')).toHaveValue(a); await expect(page.locator('input[name="passphrase"]')).toHaveValue(PASS);
});

/** a slow phone: he is quicker than the page's own script */
const quick = (page: Page, handle: string, pass: string) => page.addInitScript(([h, p]) => {
  if (!sessionStorage.getItem('quick')) return;
  const seen = new MutationObserver(() => { const a = document.querySelector<HTMLInputElement>('input[name="handle"]'), b = document.querySelector<HTMLInputElement>('input[name="passphrase"]'); if (!a || !b) return; seen.disconnect(); a.value = h; b.value = p; });
  seen.observe(document, { childList: true, subtree: true });
}, [handle, pass] as const);
test('his sign-in has ended, and he signs in again after a wrong try: what he typed before the script stays, and gets him in', async ({ page, context }) => {
  const handle = await signUp(page); await context.clearCookies({ name: 'mcsa_session' }); await quick(page, handle, PASS);
  await page.goto('/signin'); await page.locator('input[name="handle"]').fill(handle); await page.locator('input[name="passphrase"]').fill('not his passphrase');
  await page.evaluate(() => sessionStorage.setItem('quick', '1'));
  await page.locator('form button').click(); await expect(page.locator('.err')).toBeVisible(); await page.waitForTimeout(1500);
  await expect(page.locator('input[name="handle"]')).toHaveValue(handle); await expect(page.locator('input[name="passphrase"]')).toHaveValue(PASS);
  await page.evaluate(() => sessionStorage.removeItem('quick'));
  await page.locator('form button').click(); await page.waitForURL(/screen=home/, { timeout: 20_000 });
});

test('Back never uses an old answer about who is signed in', async ({ page, context }) => {
  await signUp(page); await page.goto('/ask-expert'); await page.waitForLoadState('networkidle');
  const ask = () => page.evaluate(() => fetch('/api/me').then(async (r) => ({ in: (await r.json()).signedIn, keep: r.headers.get('cache-control') })));
  expect(await ask()).toEqual({ in: true, keep: 'no-store' });
  await page.goto('/help'); await context.clearCookies({ name: 'mcsa_session' });
  const said: unknown[] = []; page.on('response', async (r) => { if (r.url().endsWith('/api/me')) said.push((await r.json().catch(() => ({}))).signedIn); });
  await page.goBack(); await page.waitForTimeout(800); expect((await ask()).in).toBe(false); expect(said).not.toContain(true);
});

test('a page the browser kept whole is empty after a log-out', async ({ page }) => {
  await signUp(page); await typeIn(page, '/ask-expert');
  await page.evaluate(() => { localStorage.clear(); document.cookie = 'mcsa_named=; path=/; max-age=0; secure; samesite=strict'; dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }); // what a log-out leaves
  await expect.poll(() => shown(page)).toBe(false);
});
