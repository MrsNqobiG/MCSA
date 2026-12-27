import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, signInAsDemoModerator } from './targets';

/** G89: the rally's line of men (operator, 25 Dec 2026: docs/design/fire-2026-12-25, "Check-in and rally"). A man is drawn only if he really stood. */
const RALLY = '[data-screen-label="A12 Rally moment"]';
const call = (page: Page, path: string, body: unknown, method = 'POST') => page.evaluate(async ([p, b, m]) => { const r = await fetch(p as string, { method: m as string, headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; }, [path, body, method] as const);
const stand = (page: Page) => page.locator('[data-action="rallyPost.solidarity"]');
const men = (page: Page, n: number) => expect(page.locator(`${RALLY} [data-men]`)).toHaveAttribute('data-men', String(n));
// the drawn men show in Offline-ready and Battery saver; Best experience has photographs (its own test below)
async function man(browser: Browser, store: Record<string, string> = { 'mcsa.mode.v1': 'offline' }, size = { width: 390, height: 844 }) {
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: size }), page = await ctx.newPage();
  await page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, store);
  await page.goto('/help'); const handle = 'line_' + Math.random().toString(36).slice(2, 9);
  expect((await call(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })).status).toBe(200);
  return { ctx, page, handle };
}
/** a rally that a moderator has opened after the author's own yes */
async function rally(browser: Browser, shown = true) {
  const author = await man(browser), marker = 'Stand by me ' + author.handle;
  const { postId } = await call(author.page, '/api/posts', { roomId: 'father', body: marker, rally: true });
  if (shown) expect((await call(author.page, '/api/posts/' + postId, { showCounts: true }, 'PATCH')).status).toBe(200);
  const mod = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  expect(await signInAsDemoModerator(mod)).toBe(true);
  await mod.goto('/moderate?why=e2e%20rally');
  await mod.locator('article.rally', { hasText: marker }).getByRole('button', { name: /^Open words/ }).click();
  await expect(mod.getByRole('status').first()).toContainText(/opened/);
  await mod.context().close();
  return { author, marker, postId: postId as string };
}
async function open(page: Page, marker: string) {
  await page.goto('/?screen=home');
  await page.locator('[data-screen-label^="A4"] .post [data-action="p.open"]', { hasText: marker }).first().click();
  await expect(page.locator(RALLY)).toContainText(marker);
}
test.beforeEach(async ({ request }) => { test.skip(!(await (await request.get('/api/health')).json()).accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE: this DID NOT RUN'); });

test('1, 2 and 5 men: the line is only who really stood; his own man comes after the server says yes, never on a failure; "Step back" undoes it', async ({ browser }) => {
  test.setTimeout(120_000);
  const { marker, postId } = await rally(browser), me = await man(browser), page = me.page;
  await open(page, marker); await men(page, 1); // the man himself, nobody made up
  await expect(page.locator(RALLY)).toContainText('0 majita have his back');

  await page.route('**/react', (r) => r.fulfill({ status: 500, json: { ok: false } }));
  await stand(page).click();
  await expect(page.locator(`${RALLY} .told`)).toContainText('did not save'); await men(page, 1); await expect(stand(page)).toHaveText('Stand with him');
  await page.unroute('**/react'); await page.route('**/react', (r) => r.abort());
  await stand(page).click(); await expect(page.locator(`${RALLY} .told`)).toContainText('did not save'); await men(page, 1);
  await page.unroute('**/react');

  let answer = () => {}; const held = new Promise<void>((ok) => { answer = ok; });
  await page.route('**/react', async (r) => { await held; await r.continue(); });
  await stand(page).click(); await page.waitForTimeout(300); await men(page, 1); // not saved yet, so he is not there yet
  answer(); await men(page, 2); await expect(page.locator(`${RALLY} .told`)).toHaveText("He's not standing alone.");
  await expect(stand(page)).toHaveText('Step back'); await expect(page.locator(RALLY)).toContainText('1 majita have his back');
  await page.unroute('**/react');

  for (let i = 0; i < 3; i++) { const b = await man(browser); expect((await call(b.page, `/api/posts/${postId}/react`, { kind: 'solidarity', on: true })).status).toBe(200); await b.ctx.close(); }
  await open(page, marker); await men(page, 5); await expect(stand(page)).toHaveText('Step back'); // still there after coming back
  await page.route('**/react', (r) => r.fulfill({ status: 500, json: { ok: false } }));
  await stand(page).click(); await expect(page.locator(`${RALLY} .told`)).toContainText('still standing with him'); await men(page, 5);
  await page.unroute('**/react');
  await stand(page).click(); await men(page, 4); await expect(stand(page)).toHaveText('Stand with him');
});

test('when the author keeps his counts private, nobody else is drawn and no number is said; on his own rally there is no "Stand with him"', async ({ browser }) => {
  const { author, marker, postId } = await rally(browser, false), b = await man(browser), page = (await man(browser)).page;
  expect((await call(b.page, `/api/posts/${postId}/react`, { kind: 'solidarity', on: true })).status).toBe(200);
  await open(page, marker); await men(page, 1); await expect(page.locator(RALLY)).toContainText('Majita have his back.');
  await expect(page.locator(RALLY)).not.toContainText(/\d majita have/);
  await open(author.page, marker); await men(author.page, 2); await expect(stand(author.page)).toHaveCount(0);
});

test('Best experience: a photograph and no drawn men; the second is fetched only when he stands and the server has said yes, and goes when he steps back', async ({ browser }) => {
  const { marker } = await rally(browser), { page } = await man(browser, {}), got: string[] = [], shot = page.locator(`${RALLY} [data-photo]`);
  page.on('request', (r) => { if (/\/(look\/rally|men\/)/.test(r.url())) got.push(new URL(r.url()).pathname); });
  await open(page, marker); await expect(shot).toHaveAttribute('data-photo', 'before'); await expect(page.locator(`${RALLY} [data-men]`)).toHaveCount(0);
  await expect.poll(() => got).toContain('/look/rally-hard.avif');
  await page.route('**/react', (r) => r.fulfill({ status: 500, json: { ok: false } })); await stand(page).click();
  await expect(page.locator(`${RALLY} .told`)).toContainText('did not save'); await expect(shot).toHaveAttribute('data-photo', 'before'); await page.unroute('**/react');
  expect(got.filter((u) => /together|\/men\//.test(u))).toEqual([]);
  await stand(page).click(); await expect(shot).toHaveAttribute('data-photo', 'together'); await expect(page.locator(RALLY)).toContainText('1 majita have his back'); // the words count, not the picture
  await stand(page).click(); await expect(shot).toHaveAttribute('data-photo', 'before');
});

test('Best experience, the page opened by its address: the photograph shows, not the drawn men', async ({ page }) => {
  await page.goto('/?screen=rally'); await expect.poll(() => page.locator('[data-photo] img').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(720);
  await page.waitForTimeout(500); await expect(page.locator('[data-men]')).toHaveCount(0);
});

test('Best experience, but the photograph does not come: the men are drawn', async ({ browser }) => {
  const { marker } = await rally(browser), { page } = await man(browser, {});
  await page.route('**/look/rally-*', (r) => r.abort()); await open(page, marker); await men(page, 1); await stand(page).click(); await men(page, 2);
});

for (const [theme, width, height, text, mode] of [['light', 320, 568, 1, 'best'], ['dark', 320, 640, 2, 'offline'], ['light', 390, 844, 1.5, 'saver']] as const)
  test(`${theme}, ${width}x${height}, text at ${text * 100}%, ${mode}: nothing is cut off, axe finds nothing, and the keyboard can stand with him`, async ({ browser }) => {
    const { marker } = await rally(browser);
    const { page } = await man(browser, { 'mcsa.theme.v1': theme, 'mcsa.mode.v1': mode, 'mcsa.access.v1': JSON.stringify({ textScale: text }) }, { width, height });
    await open(page, marker);
    await stand(page).focus(); await page.keyboard.press('Enter');
    if (mode === 'best') await expect(page.locator(`${RALLY} [data-photo]`)).toHaveAttribute('data-photo', 'together'); else await men(page, 2); await settled(page); await page.waitForTimeout(400);
    if (mode === 'saver') expect(await page.locator('[data-men]').evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await page.locator(RALLY).evaluate((root) => { const w = document.documentElement.clientWidth, out: string[] = [];
      for (const e of root.querySelectorAll<HTMLElement>('button, .lk-title, p, input')) { const b = e.getBoundingClientRect(); if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim()); if (e.matches('button') && b.height < 47.5) out.push(`small: ${e.textContent?.trim()} ${b.height}`); }
      return out; })).toEqual([]);
    expect((await new AxeBuilder({ page }).include(RALLY).analyze()).violations.map((x) => x.id + ' ' + x.nodes[0]?.target)).toEqual([]);
  });
