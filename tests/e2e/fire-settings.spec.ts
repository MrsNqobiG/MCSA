import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G117: Settings, his receipts, mute and block without cards (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE: this test DID NOT RUN'); });
const BRO = 'synthetic_with_long_name';
const PAGES = [...['low-battery', 'area', 'download-data', 'shared-phone', 'waiting', 'notifications', 'blocked', 'blocked/unblock?handle=' + BRO, 'contact', 'messages', 'backup', 'about', 'devices', 'language', 'phone-mode/mix', 'phone-mode'].map((p) => '/settings/' + p), '/privacy/receipts', '/safety/mute?handle=' + BRO, '/safety/block?handle=' + BRO];
async function join(page: Page) {
  const me = 'fs_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).ok, me)).toBe(true);
  const list = (k: string, more = {}) => (r: import('@playwright/test').Route) => (r.request().method() === 'GET' ? r.fulfill({ json: { ok: true, me, [k]: [BRO], ...more } }) : r.fallback());
  await page.route('**/api/dm/blocks', list('handles')); await page.route('**/api/mutes', list('muted', { counts: true }));
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    await join(page); const found: string[] = [];
    for (const url of PAGES) {
      await page.goto(url); await page.waitForLoadState('networkidle'); await expect(page.locator('main h1')).toBeVisible(); await expect(page.locator('main[data-state="loading"]')).toHaveCount(0); await settled(page);
      found.push(...(await page.locator('main').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, li, legend, textarea, .who, .lname, .m-head')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button:not(.lk-switch, .lk-switch *), a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('section, .panel, li, ul, [role="radio"]:not([aria-checked="true"]), li button')) { const c = getComputedStyle(e); if (c.boxShadow !== 'none' && !e.matches('.chip, .help')) out.push('a box: ' + e.className); }
        if (/invalid date|undefined|\[object/i.test(el.textContent ?? '')) out.push('broken words');
        return out; })).map((x) => `${url}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${url}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

test('the language and the phone mode he chose are marked by words and a ring, never by colour alone', async ({ page }) => {
  for (const url of ['/settings/language', '/settings/phone-mode']) {
    await page.goto(url); const on = page.locator('main [role="radio"][aria-checked="true"]'); await expect(on).toHaveCount(1);
    expect(await on.evaluate((e) => getComputedStyle(e).boxShadow)).toContain('inset');
    expect(await page.locator('main [role="radio"]').evaluateAll((all) => all.filter((e) => getComputedStyle(e).boxShadow !== 'none').length)).toBe(1);
  }
});
