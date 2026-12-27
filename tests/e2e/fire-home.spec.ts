import { test, expect, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G87 "Pull up to the fire" (operator, 25 Dec 2026: docs/design/fire-2026-12-25): Home's ring and fire, and the room bands. */
test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
const HOME = '[data-screen-label="A4 Home feed"]';
const send = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);
const setUp = (page: Page, store: Record<string, string>) => page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, store);
const front = (page: Page) => page.locator('[data-ring-post]');
const ids = (page: Page, sel: string, key: string) => page.locator(sel).evaluateAll((l, k) => l.map((e) => (e as HTMLElement).dataset[k as string]), key);
async function home(page: Page) { await page.goto('/?screen=home'); await expect(front(page)).toBeVisible(); }
async function man(browser: Browser, size = { width: 390, height: 844 }) {
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: size }), page = await ctx.newPage();
  await page.goto('/help'); const handle = 'fire_' + Math.random().toString(36).slice(2, 9);
  expect(await send(page, '/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).toBe(200);
  return { ctx, page, handle };
}

test('the ring holds the first six posts of the list below it, and nothing asks the server for more', async ({ page }) => {
  const asked: string[] = []; page.on('request', (r) => { if (/\/api\//.test(r.url())) asked.push(new URL(r.url()).pathname); });
  await home(page);
  const list = await ids(page, `${HOME} .post`, 'post'), seen: (string | undefined)[] = [];
  const men = Math.min(6, list.length);
  await expect(page.locator('[data-action="ring.man"]')).toHaveCount(men);
  for (let i = 0; i < men; i++) {
    seen.push((await ids(page, '[data-ring-post]', 'ringPost'))[0]);
    await page.locator('[data-action="ring.next"]').click(); await expect(front(page)).not.toHaveAttribute('data-ring-post', seen[i]!); // it turns, it does not jump
  }
  expect(seen).toEqual(list.slice(0, men));
  await expect(front(page)).toHaveAttribute('data-ring-post', list[0]!); // round once
  const known = asked.length; await page.waitForTimeout(500); expect(asked.slice(known)).toEqual([]);
});

test('arrows, the arrow keys, a tap on a man and dragging all turn it; he is told once who is in front', async ({ page }) => {
  await home(page);
  const list = await ids(page, `${HOME} .post`, 'post'), told = page.locator(`${HOME} .fire [role="status"]`), last = Math.min(6, list.length) - 1;
  await expect(told).toHaveText(''); // nothing is read out before he turns it
  await page.locator('[data-action="ring.next"]').click();
  await expect(front(page)).toHaveAttribute('data-ring-post', list[1]!);
  await expect(told).toContainText((await front(page).locator('[data-action="ring.member"]').textContent())!);
  await page.locator('[data-action="ring.man"][tabindex="0"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(front(page)).toHaveAttribute('data-ring-post', list[2]!);
  await expect(page.locator('[data-action="ring.man"][aria-current="true"]')).toBeFocused();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  await expect(front(page)).toHaveAttribute('data-ring-post', list[last]!);
  await page.locator('[data-action="ring.man"][data-seat="0"]').click();
  await expect(front(page)).toHaveAttribute('data-ring-post', list[0]!);
  const box = (await page.locator('[data-action="ring.man"][aria-current="true"]').boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.waitForTimeout(700); // the turn has ended
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 50, y, { steps: 4 }); await page.mouse.move(x - 96, y, { steps: 4 }); await page.mouse.up();
  await expect(front(page)).toHaveAttribute('data-ring-post', list[1]!); // a drag is not a tap on the man under his thumb
  expect(page.url()).toContain('screen=home');
});

test('while his finger turns the ring the words hold still, and change once when he lifts it (G129)', async ({ page }) => {
  await home(page);
  const list = await ids(page, `${HOME} .post`, 'post');
  const box = (await page.locator('[data-action="ring.man"][aria-current="true"]').boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.locator('.say').evaluate((el) => { const w = window as unknown as { said: string[] }; w.said = []; new MutationObserver(() => w.said.push((el as HTMLElement).dataset.ringPost!)).observe(el, { attributes: true, attributeFilter: ['data-ring-post'], childList: true, subtree: true, characterData: true }); });
  const said = () => page.evaluate(() => [...new Set((window as unknown as { said: string[] }).said)]);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 100, y, { steps: 6 });
  await expect(page.locator('[data-action="ring.man"][aria-current="true"]')).toHaveAttribute('data-seat', '1'); // the ring itself does turn
  await page.mouse.move(x - 192, y, { steps: 6 });
  await expect(page.locator('[data-action="ring.man"][aria-current="true"]')).toHaveAttribute('data-seat', '2');
  expect(await said()).toEqual([]);
  await expect(front(page)).toHaveAttribute('data-ring-post', list[0]!);
  await page.mouse.up();
  await expect(front(page)).toHaveAttribute('data-ring-post', list[2]!);
  expect(await said()).toEqual([list[2]]);
});

test('Help is still the first thing the keyboard reaches, and everything Home had is there in the order it had', async ({ browser }) => {
  const a = await man(browser); expect(await send(a.page, '/api/posts', { roomId: 'father', body: 'By the fire ' + a.handle })).toBe(200);
  await home(a.page); await expect(a.page.locator('#today-h')).toBeVisible();
  await a.page.locator('body').press('Tab');
  expect(await a.page.evaluate(() => (document.activeElement as HTMLAnchorElement).getAttribute('href'))).toBe('/help');
  const tops = await a.page.evaluate(() => ['.lk-title', '.lk-hand', '#today-h', '[data-action="openCheckin"]', '[data-action="goLearn"]', '.doors', '.thread'].map((s) => document.querySelector(`[data-screen-label="A4 Home feed"] ${s}`)!.getBoundingClientRect().top));
  expect(tops).toEqual([...tops].sort((x, y) => x - y));
  await a.ctx.close();
});

test('Respect in the ring is the same Respect as in the list; the fire answers only what was saved', async ({ browser }) => {
  const a = await man(browser), text = 'Fixed the roof ' + a.handle; expect(await send(a.page, '/api/posts', { roomId: 'father', body: text })).toBe(200);
  await a.page.addInitScript(() => { (window as any).__thrown = 0; addEventListener('mcsa:reacted', () => { (window as any).__thrown++; }); });
  await home(a.page);
  const mine = a.page.locator('[data-action="ring.man"]'), post = a.page.locator(`${HOME} .post`, { hasText: text }), id = await post.getAttribute('data-post');
  for (let i = 0; i < await mine.count() && await front(a.page).getAttribute('data-ring-post') !== id; i++) await a.page.locator('[data-action="ring.next"]').click();
  await expect(front(a.page)).toHaveAttribute('data-ring-post', id!);
  await a.page.route('**/react', (r) => r.fulfill({ status: 500, json: { ok: false } }));
  const no = a.page.waitForResponse(/react/); await front(a.page).locator('[data-action="ring.solidarity"]').click(); await no; await a.page.waitForTimeout(200);
  expect(await a.page.evaluate(() => (window as any).__thrown)).toBe(0);
  await a.page.unroute('**/react');
  const yes = a.page.waitForResponse(/react/); await front(a.page).locator('[data-action="ring.respect"]').click(); expect((await yes).ok()).toBe(true);
  await expect(post.locator('[data-action="p.respect"]')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => a.page.evaluate(() => (window as any).__thrown)).toBe(1);
  // taken down: it leaves the ring with the list
  await a.page.route('**/api/feed*', async (r) => { const res = await r.fetch(), j = await res.json(); await r.fulfill({ response: res, json: { ...j, posts: j.posts.filter((p: { body: string }) => p.body !== text) } }); });
  await a.page.goto('/?screen=home'); await expect(a.page.locator('#today-h')).toBeVisible();
  await expect(a.page.locator(HOME)).not.toContainText(text);
  await a.page.unrouteAll({ behavior: 'ignoreErrors' }); await a.ctx.close();
});

/** Can this browser draw at all? Asked with plain settings on a canvas of its own, so a fault in the app's fire still fails here. */
const canDraw = (page: Page) => page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; });

for (const [name, store, reduced, best] of [
  ['Best experience', {}, false, 'live'], ['Offline-ready', { 'mcsa.mode.v1': 'offline' }, false, 'live'], ['Battery saver', { 'mcsa.mode.v1': 'saver' }, false, 'still'],
  ['Calm screen', { 'mcsa.access.v1': '{"calm":true}' }, false, 'still'], ['reduced motion', {}, true, 'still']
] as const) test(`${name}: the fire is ${best}, and photographs come in Best experience only`, async ({ page }) => {
  const got: string[] = []; page.on('request', (r) => got.push(new URL(r.url()).pathname));
  await setUp(page, store); if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  // the computer that runs this has no graphics chip: a slow frame here must not look like a slow phone
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let t = 0; (window as any).__draws = 0; window.requestAnimationFrame = (f) => raf(() => f((t += 34))); const d = WebGLRenderingContext.prototype.drawArrays; WebGLRenderingContext.prototype.drawArrays = function (...a) { (window as any).__draws++; return d.apply(this, a as any); }; });
  await home(page);
  // a browser with no WebGL (headless Firefox can be one) must show the still flame, like a phone without it
  const want = best === 'live' && !(await canDraw(page)) ? 'still' : best;
  if (want !== best) console.log(`${name}: this browser has no WebGL, so the still flame is what is checked`);
  const fire = page.locator('[data-fire]'), draws = () => page.evaluate(() => (window as any).__draws as number);
  if (want === 'live') await expect(fire).toHaveAttribute('data-fire', 'live'); else { await page.waitForTimeout(1200); await expect(fire).toHaveAttribute('data-fire', 'still'); expect(await draws()).toBe(0); if (best === 'still') expect(got.some((g) => /fire\.[\w-]+\.js/i.test(g) && !/FireRing/.test(g))).toBe(false); }
  await expect(fire.locator('img')).toBeVisible({ visible: want === 'still' });
  if (name === 'Best experience') expect(got.some((g) => g.startsWith('/look/'))).toBe(true); else if (store !== undefined && 'mcsa.mode.v1' in store) expect(got.filter((g) => g.startsWith('/look/'))).toEqual([]);
  if (want === 'live') { // out of view: it stops, and starts again
    await page.locator(`${HOME} .lk-scroll`).evaluate((e) => { e.scrollTop = e.scrollHeight; }); await page.waitForTimeout(300);
    const n = await draws(); await page.waitForTimeout(400); expect(await draws()).toBe(n);
    await page.locator(`${HOME} .lk-scroll`).evaluate((e) => { e.scrollTop = 0; }); await expect.poll(draws).toBeGreaterThan(n);
  }
});

test('no WebGL, a lost picture or a phone that can\'t keep up: the still flame, and the ring still works', async ({ page, browser }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...a: unknown[]) { return k === 'webgl' ? null : (get as any).call(this, k, ...a); } as any; });
  await home(page); await page.waitForTimeout(900);
  await expect(page.locator('[data-fire] img')).toBeVisible();
  const was = await front(page).getAttribute('data-ring-post'); await page.locator('[data-action="ring.next"]').click(); await expect(front(page)).not.toHaveAttribute('data-ring-post', was!);
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, serviceWorkers: 'block' }), slow = await ctx.newPage();
  await slow.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let t = 0; window.requestAnimationFrame = (f) => raf(() => f((t += 120)));
    // it is live for a dozen frames only, too short for a look from outside on a busy machine: the page keeps what it showed
    const w = window as any; w.fires = []; new MutationObserver(() => { const f = document.querySelector('[data-fire]')?.getAttribute('data-fire'); if (f && f !== w.fires.at(-1)) w.fires.push(f); }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-fire'] }); });
  await home(slow); const fire = slow.locator('[data-fire]');
  if (await canDraw(slow)) await expect.poll(() => slow.evaluate(() => (window as any).fires.includes('live'))).toBe(true);
  await expect(fire).toHaveAttribute('data-fire', 'still'); // it steps down by itself
  await ctx.close();
});

for (const [theme, width, text, mode] of [['light', 320, 1, 'best'], ['dark', 320, 1, 'best'], ['light', 320, 2, 'offline'], ['dark', 390, 1.5, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: nothing is cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await setUp(page, { 'mcsa.theme.v1': theme, 'mcsa.mode.v1': mode, 'mcsa.access.v1': JSON.stringify({ textScale: text }) });
    for (const [screen, label] of [['home', 'A4 Home feed'], ['rooms', 'A11 Room discovery'], ['room', 'A10 Room']]) {
      await page.goto('/?screen=' + screen); if (screen === 'home') await expect(front(page)).toBeVisible();
      await settled(page); await page.waitForTimeout(500);
      const at = page.locator(`[data-screen-label="${label}"]`);
      const bad = await at.evaluate((root) => { const w = document.documentElement.clientWidth, out: string[] = []; if (document.documentElement.scrollWidth > w) out.push('page scrolls sideways');
        for (const e of root.querySelectorAll<HTMLElement>('button, a, .words > *, .name, .desc, .lk-title')) { const b = e.getBoundingClientRect(); if (!b.width || e.closest('.tabs')) continue;
          if (b.left < -1 || b.right > w + 1) out.push('off the side: ' + e.textContent?.trim().slice(0, 30)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push('cut: ' + e.textContent?.trim().slice(0, 30));
          if (e.matches('button, a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small ${Math.round(b.width)}x${Math.round(b.height)}: ` + (e.getAttribute('aria-label') ?? e.textContent?.trim().slice(0, 30))); } return out; });
      expect(bad, screen).toEqual([]);
      if (screen === 'room') expect(await at.locator('.nm').evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))), 'a word of the room name is broken').toBeLessThanOrEqual((await at.locator('.nm').textContent())!.trim().split(/\s+/).length);
      expect((await new AxeBuilder({ page }).include(`[data-screen-label="${label}"]`).analyze()).violations.map((v) => v.id + ' ' + v.nodes[0]?.target), screen).toEqual([]);
    }
  });

test('a room: the band he taps opens it, and Help answers while it moves', async ({ page }) => {
  await page.goto('/?screen=rooms');
  await page.locator('[data-action="r.open"]', { hasText: 'Mental Health' }).click();
  await page.locator('[data-action="tb.go"], a[href="/help"]').last().waitFor();
  await expect(page.locator('[data-screen-label="A10 Room"]')).toContainText('Mental Health');
  await page.goto('/?screen=rooms');
  expect(await page.evaluate(async () => { // a press on Help in the middle of it reaches Help, not the moving picture
    document.querySelector<HTMLElement>('[data-action="r.open"]')!.click(); await new Promise((ok) => setTimeout(ok, 120));
    return getComputedStyle(document.documentElement, '::view-transition').pointerEvents;
  })).toBe('none');
});
