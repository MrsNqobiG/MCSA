import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

/** F314: the way to help in the tab bar, for a man who needs large text. The word was cut off from 130% on phones up to 360 px wide, and the bar could push the page sideways. */
const SIZES = [1, 1.3, 1.5, 2];
for (const width of [320, 360, 412]) for (const theme of ['light', 'dark']) for (const mode of ['best', 'offline', 'saver']) test(`the whole HELP tab is on the screen and takes the press at every text size: ${width} px, ${theme}, phone mode ${mode}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 640 });
  await page.goto('/works-offline.html'); await page.evaluate(([t, m]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); }, [theme, mode]);
  for (const textScale of SIZES) {
    const at = `at ${Math.round(textScale * 100)}%`;
    await page.evaluate((t) => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: t })), textScale);
    await page.goto('/?screen=dms'); await expect(page.locator('.tabbar .tab.help')).toBeVisible();
    await expect.poll(() => page.locator('.tabbar .hb').evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), `${at}: HELP is as large as he asked for`).toBeCloseTo(10 * textScale, 1);
    const got = await page.evaluate(() => {
      const words = (el: Element, of: DOMRect) => { const r = document.createRange(); r.selectNodeContents(el); const a = r.getBoundingClientRect(); return a.left >= of.left - 0.5 && a.right <= of.right + 0.5; };
      const bar = document.querySelector('.tabbar')!, box = bar.parentElement!, tabs = [...bar.querySelectorAll<HTMLElement>('.tab')], help = bar.querySelector<HTMLElement>('.tab.help')!, hb = help.querySelector('.hb')!, h = help.getBoundingClientRect(), b = hb.getBoundingClientRect();
      const size = (e: Element) => parseFloat(getComputedStyle(e).fontSize), press = (x: number) => help.contains(document.elementFromPoint(x, b.top + b.height / 2));
      box.scrollLeft = 99; document.documentElement.scrollLeft = 99; const pushed = box.scrollLeft + document.documentElement.scrollLeft; box.scrollLeft = 0;
      return {
        last: tabs.at(-1) === help, atTheRight: innerWidth - h.right < 6 && innerHeight - h.bottom < 14, inScreen: h.left >= 0 && h.right <= innerWidth + 0.5, badgeInTab: b.left >= h.left - 0.5 && b.right <= h.right + 0.5, wordInBadge: words(hb, b),
        cut: tabs.filter((t) => !words(t.querySelector('.lb')!, t.getBoundingClientRect())).map((t) => t.innerText.trim()), pushed, press: press(b.left + 2) && press(b.right - 2),
        small: tabs.filter((t) => { const r = t.getBoundingClientRect(); return r.width < 48 || r.height < 48; }).length, word: size(help.querySelector('.lb')!), others: tabs.filter((t) => t !== help).map((t) => size(t.querySelector('.lb')!))
      };
    });
    expect(got, at).toMatchObject({ last: true, atTheRight: true, inScreen: true, badgeInTab: true, wordInBadge: true, cut: [], pushed: 0, press: true, small: 0 });
    expect(got.word, at).toBeCloseTo(11 * textScale, 1); for (const o of got.others) expect(o, `${at}: the other tabs' words are never smaller than before`).toBeGreaterThanOrEqual(11);
  }
  expect((await new AxeBuilder({ page }).include('.tabbar').analyze()).violations.map((x) => x.id)).toEqual([]);
  await page.locator('.tabbar .tab.help').click(); await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
});
