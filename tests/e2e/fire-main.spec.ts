import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G122: Settings, Your data, Room settings, the expert list and the first choice, without cards (docs/design/fire-2026-12-25). Only the look
    changed; the consent box on Your data keeps its frame, and the expert's page and Book a session keep their cards (operator, 26 Dec). */
test.use({ serviceWorkers: 'block' });
const SCREENS = [['settings', 'S1 Settings'], ['privacy', 'S2 Privacy centre'], ['roomSettings', 'A18 Room settings'], ['experts', 'A22 Find an expert'], ['expertProfile', 'A23 Expert profile'], ['book', 'A24 Book a session'], ['role', 'A1 Role fork']] as const;
const open = async (page: Page, s: string, label: string) => { await page.goto('/?screen=' + s); const root = page.locator(`[data-screen-label="${label}"]`); await expect(root).toBeVisible(); await settled(page); return root; };
for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes but the few that are one thing, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    const found: string[] = [];
    for (const [s, label] of SCREENS) {
      const root = await open(page, s, label);
      found.push(...(await root.evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h2, p, b, .lk-title, b, small, .lk-label, .role, .bio, .t, .n, .d, input')) { const b = e.getBoundingClientRect(); if (b.width <= 1 || e.closest('.tabs')) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button') && e.scrollWidth > e.clientWidth + 1) out.push('words cut inside: ' + e.textContent?.trim());
          if (e.matches('button, a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('.lk-card:not(.feelings), .lk-rows, .mode, .sounds, .ex, .held')) if (!el.matches('[data-screen-label^="A23"], [data-screen-label^="A24"]') && getComputedStyle(e).boxShadow.split(/,(?![^(]*\))/).some((x) => x !== 'none' && !x.includes('inset'))) out.push('a box: ' + e.className);
        for (const e of el.querySelectorAll('.facts, .how, .row .pick, .times .pick')) if (!e.matches('.off, [aria-pressed="true"]') && getComputedStyle(e).boxShadow === 'none') out.push('lost its card: ' + e.className);
        const rows = [...el.querySelectorAll('.pick:not(.times *, .row *), .mode, .ex, .lk-row')].map((e) => e.getBoundingClientRect()); // no row lies over the next one
        if (rows.some((r, i) => i && r.top < rows[i - 1].bottom - 1 && r.bottom > rows[i - 1].top + 1)) out.push('one row lies over another');
        for (const e of el.querySelectorAll<HTMLElement>('.pick, .mode, .ex')) if (e.scrollHeight > e.clientHeight + 1) out.push('words fall out of: ' + e.textContent?.trim().slice(0, 30));
        if (/invalid date|undefined|\[object/i.test(el.textContent ?? '')) out.push('broken words');
        return out; })).map((x) => `${s}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include(`[data-screen-label="${label}"]`).analyze()).violations.map((v) => `${s}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

test('each screen has its one strong thing: his mode, the switches, the first question', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  for (const [s, label, sel, least] of [['settings', 'S1 Settings', '.mode b', 26], ['roomSettings', 'A18 Room settings', '.mod b', 26], ['role', 'A1 Role fork', '.head .lk-title', 46]] as const) {
    const root = await open(page, s, label);
    expect(await root.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), s).toBeGreaterThanOrEqual(least);
  }
});
