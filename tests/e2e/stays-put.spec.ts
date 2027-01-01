import { randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';

/** F518 — "Back to …" stood right under "Loading…" and jumped when the list landed, so a tap there hit something in the list (on "Where you are
 *  signed in": a button that signs a phone out). While a page waits, what is under the wait starts below the screen (.lk-wait). Needs the database. */
const PAGES = ['/challenges', '/challenges/new', '/crews/browse', '/goals', '/majita/map', '/majita/new-brothers', '/messages', '/messages/notices', '/pass-it-down', '/posts/held', '/profile/avatar', '/profile/days', '/profile/man-power', '/profile/pros',
  '/settings/blocked', '/settings/contact', '/settings/devices', '/settings/kept', '/settings/messages', '/settings/reminders', '/shoutouts', '/wins'];

for (const [part, pages] of [['first half', PAGES.slice(0, 11)], ['second half', PAGES.slice(11)]] as const)
  test(`nothing he can press on the screen moves when the answer comes: ${part}`, async ({ browser, baseURL }) => {
    test.setTimeout(120_000);
    const ctx = await browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' });
    test.skip(!(await (await ctx.request.get('/api/health')).json()).accounts, 'NO DATABASE — this test DID NOT RUN');
    expect((await ctx.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: 'sp_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBe(true);
    // every frame: where each thing he can press is. One that was on the screen for a moment and then stands somewhere else has moved
    await ctx.addInitScript(() => {
      const seen = new Map<Element, { top: number; at: number }>(), moved: string[] = []; (window as unknown as { moved: string[] }).moved = moved;
      const look = () => {
        for (const e of document.querySelectorAll('main :is(a[href], button, select, input, textarea, summary)')) {
          const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
          const top = Math.round(r.top + scrollY), was = seen.get(e), now = performance.now();
          if (was && Math.abs(was.top - top) > 12 && now - was.at > 150 && was.top - scrollY < innerHeight - 24) moved.push(`"${(e.textContent ?? '').trim().slice(0, 40)}" by ${top - was.top}px`);
          if (was?.top !== top) seen.set(e, { top, at: was?.at ?? now });
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    const page = await ctx.newPage(); let held = 0;
    await page.route('**/api/**', async (r) => { held++; await new Promise((ok) => setTimeout(ok, 600)); await r.continue().catch(() => {}); });
    const found: Record<string, string[]> = {};
    for (const p of pages) {
      await page.goto(p); await page.waitForLoadState('networkidle'); await expect(page.locator('.lk-wait'), p).toHaveCount(0);
      const m = await page.evaluate(() => new Promise<string[]>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok((window as unknown as { moved: string[] }).moved))))); if (m.length) found[p] = m;
    }
    expect(found).toEqual({}); expect(held).toBeGreaterThan(pages.length / 2); await ctx.close();
  });
