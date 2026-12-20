import { test, expect, type Page } from '@playwright/test';
import { TARGETS } from './targets';

/**
 * Screens tester (gemini/screens-tests, 19 Dec 2026). The screens builder (gemini/screens-build) added 126 routes from
 * the Gemini batches and set 107 rows of the 612 tracker by hand (config/screens-612.v0.json). Each screen it claims
 * gets five checks here, the way docs/plan/screens-612-tracker.json and CLAUDE.md §7 Tier-2 ask:
 *   1. route: it answers (no 4xx/5xx), stays on its own path (no silent redirect), has an h1, and its help route is the
 *      FIRST Tab stop (CLAUDE.md appendix 17);
 *   2. axe (target-size on) at 320 px: every route here is in tests/e2e/targets.ts (the tester added the id routes and
 *      five plan routes the builder left out), so a11y.spec.ts axes it, and early-tap and scan-steps sweep it too;
 *   3. 320 px, no horizontal overflow;
 *   4. large font: his own "Biggest (double)" setting (mcsa.access.v1 textScale 2, the app's seam) — the text really
 *      grows, nothing scrolls sideways at 320 px, and the help route is still on screen;
 *   5. primary action: in screens-actions.spec.ts (routes no builder spec acts on).
 * Routes that need a signed-in member with a Plan (plans/[id], plans/[id]/journal, grootman/[id]/cosign/[shareId])
 * are left to tests/e2e/plans-batch-12-part2.spec.ts, which signs in and builds that state; they are listed here as
 * NOT covered by this file, not claimed.
 * /better-man/tools/box-breathing and cyclic-sighing redirect (307) to the calm shell /tools/box, /tools/sigh by design
 * (src/routes/better-man/tools/[id]/+page.ts), which the shared sweep covers; grounding stands for the tool page here.
 * Mechanical: these checks catch what they check. Real phones, TalkBack and a native speaker's read are human tasks.
 */

const KEY = 'mcsa.access.v1';
const SWEPT = new Set(TARGETS.map((t) => t.url));

/** Every route the builder added (git diff --diff-filter=A origin/build/quality-tools … src/routes), with demo ids. */
const CLAIMED_ROUTES: string[] = [
  '/appeals/new', '/appeals/outcome', '/ask-expert', '/ask-expert/mine', '/ask-expert/sent', '/ask-expert/q-demo-1',
  '/avatar/gallery', '/avatar/scene', '/better-man', '/better-man/brothers-fund', '/better-man/challenges',
  '/better-man/challenges/ch-walk', '/better-man/courses', '/better-man/courses/extra',
  '/better-man/courses/fatherhood-steady', '/better-man/courses/fatherhood-steady/complete',
  '/better-man/courses/fatherhood-steady/finished', '/better-man/courses/fatherhood-steady/lesson/l1',
  '/better-man/journal/privacy', '/better-man/lookback', '/better-man/man-power/terms', '/better-man/plans',
  '/better-man/plans/cosign/answer', '/better-man/plans/cosign/choose', '/better-man/plans/cosign/sent',
  '/better-man/plans/done', '/better-man/plans/from-lesson', '/better-man/plans/new', '/better-man/pros',
  '/better-man/tasks/confirm', '/better-man/tasks/offer', '/better-man/tools', '/better-man/tools/is-this-normal',
  '/better-man/tools/grounding', '/better-man/tools/grounding/after', '/better-man/tools/grounding/evidence',
  '/better-man/welcome', '/bookings', '/bookings/change', '/bookings/confirmation', '/challenges/demo-1',
  '/challenges/invite', '/challenges/join', '/challenges/leaderboard', '/challenges/new', '/challenges/result',
  '/challenges/scoring', '/challenges/walkthrough', '/crews', '/crews/browse', '/crews/charter', '/crews/join',
  '/crews/start', '/crews/crew-dads-gp', '/crews/crew-dads-gp/awards', '/crews/crew-dads-gp/awards/suggest',
  '/crews/crew-dads-gp/goal', '/crews/crew-dads-gp/huddle', '/crews/crew-dads-gp/leave', '/crews/crew-dads-gp/merge',
  '/events', '/events/evt-indaba-cpt', '/events/evt-indaba-cpt/rsvp', '/events/linkups', '/events/linkups/new',
  '/firesides/request', '/firesides/ritual', '/firesides/rules', '/firesides/timeout', '/for-family', '/goodbye',
  '/lock/pin', '/lock/unlock', '/majita/map', '/majita/new-brothers', '/majita/week', '/messages/notices',
  '/messages/notices/decision', '/messages/why', '/milestones/first-crew', '/partners', '/partners/partner-faith-1',
  '/pass-it-down', '/posts/demo-1', '/posts/demo-1/delete', '/posts/demo-1/edit', '/posts/held', '/posts/report',
  '/profile/avatar', '/profile/days', '/profile/milestones', '/profile/preview', '/rally/confirm', '/rally/request',
  '/recover/cant-get-in', '/safety/block', '/session-expired', '/settings/about', '/settings/download-data',
  '/settings/language', '/settings/phone-mode', '/shoutouts', '/shoutouts/new', '/system/maintenance',
  '/system/storage-cleared', '/system/update-available', '/webinars', '/welcome/about', '/welcome/access',
  '/welcome/age', '/welcome/card', '/welcome/install', '/welcome/install/iphone', '/welcome/no-signal',
  '/welcome/someone-else', '/welcome/story', '/welcome/tour', '/welcome/under-18', '/welcome/walkout', '/wins',
  '/wins/new', '/worried'
];

/** The help route as he meets it: the first Tab stop must be a link to /help (or the shell's help control). */
async function firstTabIsHelp(page: Page): Promise<string> {
  await page.locator('body').focus().catch(() => {});
  await page.keyboard.press('Tab');
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return '(nothing focused)';
    const href = el.getAttribute('href') ?? '';
    if (href === '/help' || el.matches('[data-action="goHelp"]')) return 'help';
    return `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 40)}" href=${href}`;
  });
}

const overflows = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);

for (const url of CLAIMED_ROUTES) {
  test.describe(`claimed screen ${url}`, () => {
    test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 320, height: 640 }); });

    test('route, h1, help first, 320 px', async ({ page }) => {
      expect(SWEPT.has(url), `${url} is in tests/e2e/targets.ts, so axe, early-tap and scan-steps visit it`).toBe(true);
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const res = await page.goto(url);
      await page.waitForLoadState('networkidle').catch(() => {});
      expect(res?.status(), `${url} answers`).toBeLessThan(400);
      expect(new URL(page.url()).pathname, `${url} is not redirected away`).toBe(url);
      await expect(page.locator('h1').first(), `${url} has a visible h1`).toBeVisible();
      expect(await overflows(page), `${url}: horizontal overflow at 320 px`).toBe(false);
      expect(await firstTabIsHelp(page), `${url}: the first Tab stop is the help route`).toBe('help');
      expect(errors, `${url}: no uncaught page error`).toEqual([]);
    });

    test('large font (his Biggest setting) at 320 px', async ({ page }) => {
      await page.goto(url);
      await page.waitForLoadState('networkidle').catch(() => {});
      const h1 = page.locator('h1').first();
      const before = await h1.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      await page.evaluate(([k]) => localStorage.setItem(k, JSON.stringify({ textScale: 2 })), [KEY]);
      await page.reload();
      await page.waitForLoadState('networkidle').catch(() => {});
      await expect(page.locator('html')).toHaveAttribute('data-access-text', '2');
      const grown = await page.evaluate((b) => {
        const el = document.querySelector('h1');
        const zoom = parseFloat(getComputedStyle(document.body).zoom || '1');
        const size = el ? parseFloat(getComputedStyle(el).fontSize) * zoom : 0;
        return { ratio: b ? size / b : 0, zoom };
      }, before);
      expect(grown.ratio, `${url}: the h1 grows with his setting (×${grown.ratio.toFixed(2)}, zoom ${grown.zoom})`).toBeGreaterThanOrEqual(1.5);
      expect(await overflows(page), `${url}: horizontal overflow at 320 px with large text`).toBe(false);
      const help = page.locator('a[href="/help"], [data-action="goHelp"]').first();
      await expect(help, `${url}: a help route is still on the page with large text`).toHaveCount(1);
      const box = await help.boundingBox();
      // a skip-style help link may sit off-screen until focused; focus it and it must be inside the 320 px width
      await help.focus();
      const fbox = (await help.boundingBox()) ?? box;
      expect(fbox, `${url}: help route has a box`).not.toBeNull();
      expect(fbox!.x >= -1 && fbox!.x + fbox!.width <= 321, `${url}: help route inside the 320 px width when focused`).toBe(true);
    });
  });
}

test('directory/[id] with an unknown id gives a plain not-found page that keeps the help route', async ({ page }) => {
  // src/lib/generated/directory.json has no records yet, so every /directory/<id> is this page today
  await page.setViewportSize({ width: 320, height: 640 });
  const res = await page.goto('/directory/no-such-service');
  expect(res?.status()).toBe(404);
  await expect(page.locator('a[href="/help"]').first(), 'a not-found page still offers the help route').toHaveCount(1);
});
