import { test, expect, type Page } from '@playwright/test';

/**
 * L311 — "I'm not safe" was over its 200 ms budget at 4x CPU on every build (L308). A profile and a Chrome trace showed
 * the tap's own code takes 3–7 ms; nearly all the time is the browser's FIRST layout of the help screen's text
 * (`ShapeTextIncludingFirstLine`, 107–246 ms of one run): its sizes and weights are new to the page, so nothing is
 * cached. Same sitting, 10 runs each (scripts/dev/a311-ab3.log): cold 172 ms median, help opened first 84, this warm-up 100.
 *
 * So, once per page, when the phone is idle and he is not on HELP, the app lays out HELP's text once off-screen and
 * removes it in the same task. Written BEFORE the change. It must:
 *  - happen, and really lay the text out, in HELP's own font (otherwise the tap pays the cold cost);
 *  - leave nothing: never painted, never focusable, never read out, never a link or a number anyone can see or tap;
 *  - use exactly the rows HELP shows (never a typed, stale or withdrawn number);
 *  - not run on HELP, which is already laid out; and run once per page, not on every screen change.
 */
test.use({ serviceWorkers: 'block' });

type Seen = { added: number; removed: number; parts: string[]; ariaHidden: string | null; inert: boolean; focusable: number };
type Box = { w: number; font: string };
async function watch(page: Page, opts: { holdIdle?: boolean } = {}) {
  await page.addInitScript((holdIdle) => {
    const w = window as unknown as { __warm: Seen[]; __laid: Box[]; __idle: (() => void)[] };
    w.__warm = []; w.__laid = []; w.__idle = [];
    // every layout read inside the warm-up box, while it is still attached: proof the text was laid out, and in what font
    const gbcr = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () {
      const r = gbcr.call(this);
      if (this instanceof HTMLElement && this.parentElement?.dataset.warm === 'help') w.__laid.push({ w: r.width, font: getComputedStyle(this).fontFamily });
      return r;
    };
    // optionally hold the idle callbacks so the test decides when the phone is "idle"
    if (holdIdle) (window as unknown as { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback = (cb) => { w.__idle.push(cb); return 0; };
    new MutationObserver((recs) => {
      for (const r of recs) {
        for (const n of Array.from(r.addedNodes)) if (n instanceof HTMLElement && n.dataset.warm === 'help') w.__warm.push({ added: 1, removed: 0, parts: Array.from(n.children, (c) => c.textContent ?? ''), ariaHidden: n.getAttribute('aria-hidden'), inert: n.hasAttribute('inert'), focusable: n.querySelectorAll('a,button,input,[tabindex]').length });
        for (const n of Array.from(r.removedNodes)) if (n instanceof HTMLElement && n.dataset.warm === 'help') w.__warm.push({ added: 0, removed: 1, parts: [], ariaHidden: null, inert: false, focusable: 0 });
      }
    }).observe(document, { childList: true, subtree: true });
  }, opts.holdIdle === true);
}
const seen = (page: Page) => page.evaluate(() => (window as unknown as { __warm: Seen[] }).__warm);
const laid = (page: Page) => page.evaluate(() => (window as unknown as { __laid: Box[] }).__laid);
const runHeldIdle = (page: Page) => page.evaluate(() => { const w = window as unknown as { __idle: (() => void)[] }; for (const cb of w.__idle.splice(0)) cb(); });
const hasNumber = (s: string) => /\d{3}/.test(s);

test('on Home, when idle, HELP\'s exact rows are laid out once off-screen in HELP\'s font, then removed, leaving nothing', async ({ page }) => {
  await watch(page);
  await page.goto('/?screen=home');
  await expect.poll(() => seen(page).then((s) => s.filter((x) => x.removed).length), { timeout: 10_000, message: 'the warm-up ran and was removed' }).toBe(1);
  const s = await seen(page);
  expect(s.filter((x) => x.added)).toHaveLength(1);
  const added = s.find((x) => x.added)!;
  expect(added.ariaHidden).toBe('true');
  expect(added.inert, 'the inert attribute itself').toBe(true);
  expect(added.focusable).toBe(0);
  expect(await page.locator('[data-warm]').count(), 'nothing left behind').toBe(0);
  expect(await page.locator('a[href^="tel:"]').count(), 'Home shows no numbers').toBe(0);
  const boxes = await laid(page);
  expect(boxes.length, 'every row was laid out while attached').toBe(added.parts.length);
  for (const b of boxes) expect(b.w, 'laid out, not display:none').toBeGreaterThan(0);
  // HELP itself: its own font, and exactly the same numbers (no typed, stale or withdrawn one)
  await page.locator('[data-action="tb.go"]', { hasText: /help/i }).first().click();
  const helpScreen = page.locator('[data-screen-label="A8 Help"]');
  await expect(helpScreen.locator('a[href]').first()).toBeVisible();
  const helpFont = await helpScreen.locator('[role="heading"]').first().evaluate((e) => getComputedStyle(e).fontFamily);
  for (const b of boxes) expect(b.font, 'the warm-up shaped HELP\'s own font').toBe(helpFont);
  const shown = await helpScreen.locator('a[href]').allInnerTexts();
  const shownNumbers = shown.flatMap((r) => r.split('\n').map((p) => p.trim()).filter(hasNumber)).sort();
  const warmNumbers = added.parts.map((p) => p.trim()).filter(hasNumber).sort();
  expect(shownNumbers.length).toBeGreaterThan(0);
  expect(warmNumbers).toEqual(shownNumbers);
});

test('once per page: moving between screens never warms again', async ({ page }) => {
  await watch(page, { holdIdle: true });
  await page.goto('/?screen=home');
  await expect.poll(() => page.evaluate(() => (window as unknown as { __idle: unknown[] }).__idle.length), { message: 'the warm-up was scheduled' }).toBeGreaterThan(0);
  await runHeldIdle(page);
  await page.locator('[data-action="tb.go"]', { hasText: /rooms/i }).first().click();
  await page.locator('[data-action="tb.go"]', { hasText: /majita/i }).first().click();
  await runHeldIdle(page);
  expect((await seen(page)).filter((x) => x.added)).toHaveLength(1);
});

test('on HELP itself nothing is warmed (it is already laid out)', async ({ page }) => {
  await watch(page, { holdIdle: true });
  await page.goto('/?screen=help');
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __idle: unknown[] }).__idle.length), { message: 'the warm-up was scheduled' }).toBeGreaterThan(0);
  await runHeldIdle(page); // the phone is idle now: the warm-up's turn, and it must do nothing on HELP
  expect(await seen(page)).toEqual([]);
});

test('F73: on the crisis screen his next tap is the numbers, so the warm-up waits for no idle moment', async ({ page }) => {
  await watch(page, { holdIdle: true }); // the phone is never idle here
  await page.goto('/?screen=crisis');
  await expect.poll(() => seen(page).then((s) => s.filter((x) => x.removed).length), { timeout: 10_000, message: 'the warm-up ran without an idle moment' }).toBe(1);
  await runHeldIdle(page);
  expect((await seen(page)).filter((x) => x.added), 'still once per page').toHaveLength(1);
  expect(await page.locator('[data-warm]').count(), 'nothing left behind').toBe(0);
});
