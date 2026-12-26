import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G97 (operator, 25 Dec): the first page opens with the website's logo moment. It plays by itself, Help never waits for it,
 *  and everything the page did before is still there. */
const enter = (p: Page) => p.locator('[data-action="goRole"]'), help = (p: Page) => p.locator('.landing [data-action="goHelp"]'), read = (p: Page) => p.locator('.landing [data-access-link]');
/** the reveal's own animations that have not finished */
const playing = (p: Page) => p.evaluate(() => document.querySelector('.landing')!.getAnimations({ subtree: true }).filter((a) => (a as CSSAnimation).animationName && a.playState !== 'finished').length);
const keep = (p: Page, store: Record<string, string>) => p.addInitScript((s) => { for (const k in s) localStorage.setItem(k, s[k]); }, store);

test('Help is there from the first moment, and with none of the app\'s code the other buttons still arrive and Help still opens', async ({ page }) => {
  await page.route('**/_app/**/*.js', (r) => r.abort());
  await page.goto('/', { waitUntil: 'commit' });
  await expect(help(page)).toBeVisible(); await expect(page.locator('#age')).toBeVisible();
  expect(await playing(page)).toBeGreaterThan(5); await expect(enter(page)).toBeHidden(); await expect(read(page)).toBeHidden();
  await expect(enter(page)).toBeVisible({ timeout: 6000 }); await expect(read(page)).toBeVisible();
  await help(page).click(); await expect(page).toHaveURL(/\/help/); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

test('one press on Help while the name is still opening opens the numbers', async ({ page }) => {
  await page.goto('/'); expect(await playing(page)).toBeGreaterThan(0);
  await help(page).click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});

for (const by of ['tap', 'key'] as const) test(`it plays by itself, and a ${by} finishes it early`, async ({ page }) => {
  await page.goto('/'); expect(await playing(page)).toBeGreaterThan(5);
  const at = Date.now(); if (by === 'tap') await page.locator('.landing .name').click(); else await page.keyboard.press('Shift');
  await expect(read(page)).toBeVisible({ timeout: 1500 }); await expect.poll(() => playing(page), { timeout: 1500 }).toBe(0); expect(Date.now() - at).toBeLessThan(2500);
});

test('it does not play again when he comes back from Help or the reading settings', async ({ page }) => {
  await page.goto('/'); await expect(read(page)).toBeVisible({ timeout: 6000 });
  await read(page).click(); await expect(page).toHaveURL(/\/access/); await page.goBack();
  await expect(enter(page)).toBeVisible({ timeout: 1000 }); expect(await playing(page)).toBe(0);
  await help(page).click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await page.goto('/'); await expect(enter(page)).toBeVisible({ timeout: 1000 }); expect(await playing(page)).toBe(0);
});

for (const [name, store, reduced] of [['Battery saver', { 'mcsa.mode.v1': 'saver' }, false], ['Calm screen', { 'mcsa.access.v1': '{"calm":true}' }, false], ['less motion', {}, true]] as const)
  test(`${name}: the finished name, still, and every button at once`, async ({ page }) => {
    const got: string[] = []; page.on('request', (r) => got.push(r.url()));
    await keep(page, store); if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/', { waitUntil: 'commit' }); await expect(enter(page)).toBeVisible({ timeout: 2000 }); expect(await playing(page)).toBe(0);
    await page.waitForTimeout(800); await expect(page.locator('.rays')).not.toHaveClass(/live/); expect(got.filter((u) => /rays\.[\w-]+\.js/.test(u))).toEqual([]);
  });

test('the live light is only for a phone with a graphics chip: the processor is never made to draw it', async ({ page }) => {
  await page.goto('/'); await page.waitForTimeout(1500);
const soft = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true }); const d = g?.getExtension('WEBGL_debug_renderer_info');
    return !g || (!!d && /swiftshader|llvmpipe|software/i.test(String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)))); });
  if (soft) await expect(page.locator('.rays')).not.toHaveClass(/live/);
  await expect(page.locator('.sun')).toBeVisible();
});

test('the live light shows where the browser can draw it, and goes when it is lost; the name stays', async ({ page }) => {
  // test machines have no graphics chip: let the drawing itself be seen here all the same
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext as any, ext = WebGLRenderingContext.prototype.getExtension as any;
    (HTMLCanvasElement.prototype as any).getContext = function (k: string, o: any) { return get.call(this, k, { ...o, failIfMajorPerformanceCaveat: false }); };
    (WebGLRenderingContext.prototype as any).getExtension = function (n: string) { return n === 'WEBGL_debug_renderer_info' ? null : ext.call(this, n); };
  });
  await page.goto('/');
  const can = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl')), light = page.locator('.rays');
  if (can) { await expect(light).toHaveClass(/live/); await light.evaluate((c: HTMLCanvasElement) => c.getContext('webgl')!.getExtension('WEBGL_lose_context')!.loseContext()); }
  await expect(light).not.toHaveClass(/live/); await expect(page.locator('.sun')).toBeVisible(); await expect(page.getByRole('img', { name: 'Men’s Conference South Africa' })).toBeVisible();
});

test('photographs are not needed: the first page asks for none in any mode', async ({ page }) => {
  const got: string[] = []; page.on('request', (r) => got.push(new URL(r.url()).pathname));
  await page.goto('/'); await expect(read(page)).toBeVisible({ timeout: 6000 }); expect(got.filter((g) => g.startsWith('/look/') || g.startsWith('/avatars/'))).toEqual([]);
});

for (const [theme, width, text] of [['light', 320, 1], ['dark', 320, 1], ['light', 320, 2], ['dark', 390, 1.5]] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%: all it had is here, Help is on the first screen, axe finds nothing`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 }); await keep(page, { 'mcsa.theme.v1': theme, 'mcsa.access.v1': JSON.stringify({ textScale: text }) });
    await page.goto('/'); await settled(page); await expect(read(page)).toBeVisible({ timeout: 6000 });
    const box = (await help(page).boundingBox())!; expect(box.y + box.height).toBeLessThanOrEqual(640); expect(box.x).toBeGreaterThanOrEqual(0);
    const at = page.locator('.landing');
    for (const words of ['MCSA is for men 18 and over.', 'Help is always one tap away — no account needed.']) await expect(at.getByText(words)).toBeAttached();
    await expect(enter(page)).toHaveText(/^I'm 18 or older\. /);
    for (const [link, to] of [["I'm under 18", '/welcome/under-18'], ['What is MCSA?', '/welcome/about'], ["I'm here for someone else", '/welcome/someone-else'], ['Make it easier to read or hear', '/access']]) await expect(at.getByRole('link', { name: link })).toHaveAttribute('href', to);
    await expect(at.getByRole('group', { name: 'Language' }).getByRole('button')).toHaveCount(5);
    const [a, b] = await Promise.all([help(page), read(page)].map((l) => l.evaluate((e) => { const c = getComputedStyle(e); return [c.width, c.backgroundColor, c.boxShadow, c.fontFamily, c.fontSize, c.borderRadius].join(); }))); expect(b).toBe(a);
    const bad = await at.evaluate((root) => { const w = document.documentElement.clientWidth, out: string[] = []; if (document.documentElement.scrollWidth > w) out.push('page scrolls sideways');
      for (const e of root.querySelectorAll<HTMLElement>('button, a, .hl, .lines, .line2')) { const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > w + 1) out.push('off the side: ' + e.textContent?.trim().slice(0, 30)); if (e.matches('button, a') && (r.height < 47.5 || r.width < 47.5)) out.push(`small ${r.width}x${r.height}: ` + e.textContent?.trim().slice(0, 30)); } return out; });
    expect(bad).toEqual([]);
    expect((await new AxeBuilder({ page }).include('.landing').analyze()).violations.map((v) => v.id + ' ' + v.nodes[0]?.target)).toEqual([]);
  });
