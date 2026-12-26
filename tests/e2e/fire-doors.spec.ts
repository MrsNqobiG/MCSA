import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G119: his first pages, the lock, his bookings, Partners and his picture without cards (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE: this test DID NOT RUN'); });
const PRO = 'synthetic_with_long_name';
const PAGES = ['/lock/unlock', '/lock/pin', ...['story', 'tour', 'tour?at=2', 'install', 'install/iphone', 'card', 'ready', 'walkout', 'about'].map((p) => '/welcome/' + p),
  ...['', '/reminders?id=b1', '/questions?id=b1', '/change?id=b1', '/confirmation?id=b1', '/after?id=b2'].map((p) => '/bookings' + p), '/partners', '/partners/partner-coach-1', '/avatar/scene', '/avatar/gallery'];
const at = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
async function join(page: Page) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).ok, 'fd_' + Math.random().toString(36).slice(2, 10))).toBe(true);
  const b = { expertHandle: PRO, mode: 'Video call', day: 'Tue 29', time: '10:00', status: 'confirmed', askFirst: true };
  await page.route('**/api/bookings', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: { ok: true, bookings: [{ ...b, id: 'b1', startsAt: at(72) }, { ...b, id: 'b2', startsAt: at(-72), rating: 'good' }] } }) : r.fallback()));
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes but the few he holds, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    await join(page); const found: string[] = [];
    for (const url of PAGES) {
      await page.goto(url); await page.waitForLoadState('networkidle'); await expect(page.locator('main h1')).toBeVisible(); await expect(page.locator('main[data-state="loading"]')).toHaveCount(0); await settled(page);
      found.push(...(await page.locator('main').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, li, legend, textarea, .who, .handle, .name, .stage-name')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button:not(.lk-switch, .lk-switch *), a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('section, .panel, li, ul, article, .stage, .step-card, label:not(:has(input:checked)), .tile:not([aria-checked="true"])')) { const c = getComputedStyle(e); if (c.boxShadow !== 'none' && !c.boxShadow.includes('inset') && !e.matches('.card, .stage, .welcome-card, [data-tour-stop], .tour .panel, main[data-booking-status] .panel, [data-screen-code="N29"] .panel, .scene-btn, .tile')) out.push('a box: ' + e.className); }
        if (/invalid date|undefined|\[object/i.test(el.textContent ?? '')) out.push('broken words');
        return out; })).map((x) => `${url}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${url}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

const px = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
test('one thing he holds or picks keeps its card: the slide, his welcome card, a booking, the scene', async ({ page }) => {
  await join(page);
  for (const [url, sel] of [['/welcome/story', '.card'], ['/welcome/card', '.welcome-card'], ['/bookings/confirmation?id=b1', '.panel'], ['/bookings', 'li.panel'], ['/avatar/scene', '.stage'], ['/avatar/scene', '.scene-btn:not(:has(input:checked))']] as const) {
    await page.goto(url); const c = page.locator('main ' + sel).first(); await expect(c).toBeVisible();
    expect(await c.evaluate((e) => getComputedStyle(e).boxShadow), url + ' ' + sel).not.toBe('none');
  }
  await expect(page.locator('input[name="scene"]:checked')).toHaveCount(1);
});
