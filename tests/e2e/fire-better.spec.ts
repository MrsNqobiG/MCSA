import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G112: Better Man (his Plans, tools, courses, solo challenges) without cards (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
const B = '/better-man', C = `${B}/courses/fatherhood-steady`;
const PAGES = [B, `${B}/welcome`, `${B}/plans`, `${B}/tools`, `${B}/tools/is-this-normal`, `${B}/downloads`, `${B}/courses`, C, `${C}/finished`, `${B}/courses/extra`,
  `${B}/challenges`, `${B}/challenges/ch-walk`, `${B}/tasks/confirm`, `${B}/tasks/offer`, `${B}/man-power/terms`, `${B}/journal/privacy`];

async function startPlan(page: Page) {
  await page.goto(`${B}/plans/new`);
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Walk every morning');
  await page.getByLabel('When…').fill('before work');
  await page.getByLabel('I will…').fill('walk to the taxi rank');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveURL(/plans\/\d+\?started=1$/);
  return `${B}/plans/${/plans\/(\d+)/.exec(page.url())![1]}`;
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes but the few he holds, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    const plan = await startPlan(page), found: string[] = [];
    for (const path of [...PAGES, plan, `${plan}/journal`, `${B}/plans/done?plan=${plan.split('/').pop()}`]) {
      await page.goto(path); await expect(page.locator('main[data-screen-code]')).toBeVisible(); await page.waitForLoadState('networkidle'); await settled(page);
      found.push(...(await page.locator('main').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, li, strong, span')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button, a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('section, article, li, .part, .first')) if (getComputedStyle(e).boxShadow !== 'none' && !e.matches('.now, .steps li')) out.push('a box');
        for (const e of el.querySelectorAll<HTMLElement>('p:empty, [role="alert"]:empty')) if (e.offsetHeight && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)') out.push('an empty strip');
        return out; })).map((x) => `${path}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${path}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

test('his next step is the largest thing on his Plan after its name, and Done is the first button', async ({ page }) => {
  await page.goto(await startPlan(page));
  const step = page.locator('.step'); await expect(step).toHaveText('When before work, I will walk to the taxi rank.');
  const size = await step.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(await page.locator('main').evaluate((m) => Math.max(...[...m.querySelectorAll('h2, p:not(.step), button')].map((e) => parseFloat(getComputedStyle(e).fontSize))))).toBeLessThan(size);
  await expect(page.locator('main button').first()).toHaveText('Done');
  expect(await page.locator('.now').evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none'); // the one thing to do next keeps its card (operator, 26 Dec)
  expect(await page.locator('main section').evaluateAll((all) => new Set(all.map((e) => Math.round(e.getBoundingClientRect().left))).size)).toBe(1); // every part starts on one line, the reminder too
});
