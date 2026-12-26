import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G91: a room, Learn and You in open rows (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
for (const [screen, label] of [['room', 'A10 Room'], ['learn', 'L1 Learn'], ['profile', 'A14 Profile']] as const)
  for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 320, 2, 'saver']] as const)
    test(`${label}: ${theme}, ${width}px, text at ${text * 100}%, ${mode}: nothing is cut off or covered, every control is 48px, axe finds nothing`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
      await page.goto('/?screen=' + screen); const root = page.locator(`[data-screen-label="${label}"]`); await expect(root).toBeVisible(); await settled(page);
      expect(await root.evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h2, p, .lk-title, .txt, .tt, .blurb, input')) { const b = e.getBoundingClientRect(); if (!b.width || e.closest('.tabs')) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim()); if (e.matches('button, a') && b.height < 47.5) out.push(`small: ${e.textContent?.trim()} ${b.height}`); }
        const mark = el.querySelector('.bmark')?.getBoundingClientRect(), face = el.querySelector('.me .ring')?.getBoundingClientRect(); if (mark && face && mark.bottom > face.top) out.push('his picture covers the brand');
        return out; })).toEqual([]);
      if (screen === 'profile') expect(await root.locator('.me .lk-title').evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((b) => Math.round(b.top))).size; })).toBe(1); // "RiseTogether" is one word on one line
      expect((await new AxeBuilder({ page }).include(`[data-screen-label="${label}"]`).analyze()).violations.map((v) => v.id + ' ' + v.nodes[0]?.target)).toEqual([]);
    });

test('Learn keeps its tracks in the order they had, and each opens', async ({ page }) => {
  await page.goto('/?screen=learn'); const tracks = page.locator('[data-action="tr.open"]'); await expect(tracks.first()).toContainText('Sleep first');
  await tracks.nth(1).click(); await expect(page.locator('[data-screen-label="L1 Learn"]')).toHaveCount(0);
});
