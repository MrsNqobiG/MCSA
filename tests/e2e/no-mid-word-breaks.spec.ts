import { test, expect } from '@playwright/test';
import { MOCKUP_SCREENS } from './targets';

/**
 * U1 (UI/UX audit, 6 Dec: "peak mastery"): no heading, button or chip on any screen breaks a word in the middle
 * ("Notificatio-ns", "Relationship-s" were on screen). Measured, not read: each word's text range must render on ONE line
 * box. Long handles and the help screens' own rules are untouched (help and crisis stay plain; a word longer than the
 * whole line may still wrap: that case is listed by width, never hidden). Runs at 375 and 320 px.
 */
const SEL = '[role="heading"], h1, h2, h3, button, [role="button"], a.lk-btn, .lk-chip, .pick';
for (const width of [375, 320]) {
  test(`no word is broken mid-word in headings, buttons and chips at ${width} px`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height: 760 });
    const broken: string[] = [];
    for (const screen of MOCKUP_SCREENS) {
      await page.goto(`/?screen=${screen}`);
      await page.waitForTimeout(150);
      const found = await page.evaluate((sel) => {
        const out: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>(sel)) {
          if (!el.offsetParent) continue;
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const text = n.textContent ?? '';
            for (const m of text.matchAll(/\S+/g)) {
              const r = document.createRange();
              r.setStart(n, m.index!); r.setEnd(n, m.index! + m[0].length);
              const lines = new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top)));
              // Only a HANDLE or a code (it has an underscore or a digit: handles are [A-Za-z0-9_], never copy) may wrap when
              // it is longer than its line. An ordinary word never may, however narrow its box was squeezed (review: measuring
              // against the box let the squeezed title itself pass).
              if (lines.size > 1 && !/[_\d]/.test(m[0])) out.push(`"${m[0]}" in <${el.tagName.toLowerCase()}>`);
            }
          }
        }
        return out;
      }, SEL);
      for (const f of found) broken.push(`${screen}: ${f}`);
    }
    expect(broken, 'words broken mid-word').toEqual([]);
  });
}
