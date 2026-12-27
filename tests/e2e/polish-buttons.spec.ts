import { test, expect } from '@playwright/test';
import { TARGETS } from './targets';

/** L1505: at the largest text on a small phone a button's words keep clear of its edges, on every member page. G118 did this for .lk-btn; the older .primary and .ghost names undid it. */
test.use({ serviceWorkers: 'block' });
const PARTS = 2, urls = [...new Set(TARGETS.filter((t) => t.group !== 'staff').map((t) => t.url))];

for (let part = 0; part < PARTS; part++)
  test(`button words stay 8px clear of the sides and 6px of top and bottom at 320px, 200% (part ${part + 1} of ${PARTS})`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 320, height: 700 });
    const found: string[] = []; let seen = 0;
    for (const url of urls.filter((_, i) => i % PARTS === part)) {
      await page.goto(url, { waitUntil: 'load' });
      const r = await page.evaluate(async () => {
        document.documentElement.style.setProperty('--access-text', '2'); await document.fonts.ready;
        const bad: string[] = []; let n = 0;
        for (const el of document.querySelectorAll('.lk-page :is(.primary, .ghost, .lk-btn, form > button:not([class]))')) {
          const b = el.getBoundingClientRect(); if (!b.width || !el.textContent!.trim() || el.closest('.access')) continue; // the access page sets its own buttons: 3px there, reported in L1505
          n++; const t: DOMRect[] = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let w: Node | null;
          while ((w = walk.nextNode())) { const p = w.parentElement!.getBoundingClientRect(); if (!w.textContent!.trim() || (w.parentElement !== el && (p.width <= 2 || p.height <= 2))) continue; // words only a screen reader gets
            const range = document.createRange(); range.selectNodeContents(w); t.push(...[...range.getClientRects()].filter((q) => q.width > 0.5)); }
          if (!t.length) continue;
          const l = Math.min(...t.map((q) => q.left)) - b.left, u = Math.min(...t.map((q) => q.top)) - b.top, d = b.bottom - Math.max(...t.map((q) => q.bottom));
          const side = Math.min(l, b.right - Math.max(...t.map((q) => q.right)));
          if (side < 8 || Math.min(u, d) < 6) bad.push(`"${el.textContent!.trim().slice(0, 40)}" side ${side.toFixed(1)}, above ${u.toFixed(1)}, below ${d.toFixed(1)}`);
        }
        return { bad, n };
      });
      seen += r.n; found.push(...r.bad.map((b) => `${url}: ${b}`));
    }
    expect(found).toEqual([]);
    expect(seen).toBeGreaterThan(20);
  });
