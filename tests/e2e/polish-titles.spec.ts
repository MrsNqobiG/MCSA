import { test, expect } from '@playwright/test';
import { TARGETS } from './targets';

/** L1502: a page title wraps between words or gets smaller; it is never broken inside a word or cut at the side of the phone.
 *  Every page of the shared list, signed out, at 3 phone widths and 4 text sizes. A man's own name may break: it is one word of any length. */
test.use({ serviceWorkers: 'block' });
const PARTS = 4, urls = [...new Set(TARGETS.filter((t) => t.group !== 'staff').map((t) => t.url))];

for (let part = 0; part < PARTS; part++)
  test(`page titles stay whole at 320, 360 and 412 px and 100, 130, 150 and 200% text (part ${part + 1} of ${PARTS})`, async ({ page }) => {
    test.setTimeout(300_000);
    const found: string[] = []; let titles = 0;
    for (const url of urls.filter((_, i) => i % PARTS === part)) {
      await page.goto(url, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 360, 412]) {
        await page.setViewportSize({ width, height: 700 });
        for (const scale of [1, 1.3, 1.5, 2]) {
          const r = await page.evaluate((x) => {
            document.documentElement.style.setProperty('--access-text', String(x));
            const w = document.documentElement.clientWidth, bad: string[] = []; let n = 0;
            for (const el of document.querySelectorAll('h1, [role="heading"][aria-level="1"], .etitle')) {
              if (!el.getClientRects().length) continue;
              n++; const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t: Node | null;
              while ((t = walk.nextNode())) for (const m of (t as Text).data.matchAll(/[^\s\-–—/]+/g)) {
                if (/[_@\d]/.test(m[0])) continue; // a man's name
                const range = document.createRange(); range.setStart(t, m.index); range.setEnd(t, m.index + m[0].length);
                const q = [...range.getClientRects()].filter((b) => b.width > 0.5);
                if (new Set(q.map((b) => Math.round(b.top))).size > 1) bad.push(`"${m[0]}" is broken`);
                else if (q.some((b) => b.right > w + 1 || b.left < -1)) bad.push(`"${m[0]}" is cut`);
              }
            }
            return { bad, n };
          }, scale);
          titles += r.n; found.push(...r.bad.map((b) => `${url} at ${width}px, ${scale * 100}%: ${b}`));
        }
      }
    }
    expect(found).toEqual([]);
    expect(titles).toBeGreaterThan(300); // it really looked: 12 measurements a page
  });
