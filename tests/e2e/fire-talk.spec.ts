import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G116: Inbox, a chat, another man's profile and Notifications in open rows (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
const SCREENS = [['dms', 'A19 DM list'], ['dm', 'A20 DM conversation'], ['member', 'A15 Member profile'], ['notifs', 'A26 Notifications']] as const;
const open = async (page: Page, s: string, label: string) => { await page.goto('/?screen=' + s); const root = page.locator(`[data-screen-label="${label}"]`); await expect(root).toBeVisible(); await settled(page); return root; };
for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    const found: string[] = [];
    for (const [s, label] of SCREENS) {
      const root = await open(page, s, label);
      found.push(...(await root.evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h2, p, b, .lk-title, .nm, .bub, .txt, .t, input')) { const b = e.getBoundingClientRect(); if (b.width <= 1 || e.closest('.tabs')) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button') && e.scrollWidth > e.clientWidth + 1) out.push('words cut inside: ' + e.textContent?.trim());
          if (e.matches('button, a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('.lk-rows, .post, .head, article')) if (getComputedStyle(e).boxShadow !== 'none') out.push('a box');
        if (/invalid date|undefined|\[object/i.test(el.textContent ?? '')) out.push('broken words');
        return out; })).map((x) => `${s}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include(`[data-screen-label="${label}"]`).analyze()).violations.map((v) => `${s}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

test('the man is the strong thing: his picture and his name; Report and Block stay in view in a chat', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  const him = await open(page, 'member', 'A15 Member profile');
  expect((await him.locator('.ring').boundingBox())!.width).toBeGreaterThanOrEqual(170);
  expect(await him.locator('.lk-title').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(38);
  const chat = await open(page, 'dm', 'A20 DM conversation');
  for (const a of ['reportDm', 'blockDm']) await expect(chat.locator(`[data-action="${a}"]`)).toBeInViewport({ ratio: 1 });
});
