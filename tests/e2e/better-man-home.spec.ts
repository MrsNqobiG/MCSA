import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, turn } from './targets';

/** F421 (N114, BM-01): what the Better Man home shows on the day it matters, and where each door goes. All of it is read on his phone. */
test.use({ viewport: { width: 320, height: 640 } });
test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); });
const WED = new Date('2026-12-30T12:00:00+02:00'), SUN = new Date('2027-01-03T12:00:00+02:00');
const clean = async (page: Page) => {
  for (const theme of ['light', 'dark'] as const) {
    await turn(page, theme); await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'fits').toBe(true);
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
  await turn(page, 'light');
};
const ready = async (page: Page) => { await page.goto('/better-man'); await expect(page.getByRole('heading', { name: 'Days you showed up' })).toBeVisible(); };

test('a lesson he asked to see again and the look-back come on their day, and go once he has done them; nothing is sent', async ({ page }) => {
  const sent: string[] = []; page.on('request', (r) => { if (r.method() !== 'GET') sent.push(r.url()); });
  await page.clock.setFixedTime(WED);
  await page.goto('/better-man/courses/fatherhood-steady/lesson/l1'); await page.getByRole('link', { name: 'Done with this lesson' }).click(); await page.waitForURL('**/complete?*');
  const later = page.getByRole('button', { name: 'Show me this again in a few days' }); await later.click(); await expect(later).toHaveAttribute('aria-pressed', 'true');
  await ready(page); const again = page.getByRole('region', { name: 'Come back to this' });
  await expect(again).toHaveCount(0); await expect(page.getByRole('link', { name: 'Weekly look-back' })).toBeVisible(); await expect(page.getByText("It's your look-back day.")).toHaveCount(0);

  await page.clock.setFixedTime(SUN);
  await ready(page); await expect(again).toBeVisible(); await expect(page.getByText("It's your look-back day.")).toBeVisible(); await clean(page);
  await again.getByRole('link').click(); await page.waitForURL('**/fatherhood-steady/lesson/l1'); await page.getByRole('link', { name: 'Done with this lesson' }).click(); await page.waitForURL('**/complete?*'); await expect(later).toHaveAttribute('aria-pressed', 'false');
  await ready(page); await expect(page.getByText("It's your look-back day.")).toBeVisible(); await expect(again).toHaveCount(0);

  await page.getByRole('link', { name: 'Look back at your week' }).click(); await page.waitForURL('**/lookback'); await page.locator('#lb-did').fill('I fixed the gate with my son'); await page.getByRole('button', { name: 'Save on this phone' }).click();
  await expect(page.getByText('Saved on this phone, in your journal.')).toBeVisible();
  await ready(page); await expect(page.getByText("It's your look-back day.")).toHaveCount(0); expect(sent).toEqual([]);
});

test('each door on the home opens its page', async ({ page }) => {
  for (const [name, to] of [['Every day you were here', '/profile/days'], ['Ask my crew', '/crews'], ['Ask a grootman', '/?screen=bigbro'], ['Find a lesson', '/better-man/courses'], ['See all my Plans', '/better-man/plans'], ['Solo challenges', '/better-man/challenges']] as const) {
    await ready(page); await page.getByRole('link', { name, exact: true }).click(); await expect(page, name).toHaveURL((u) => u.pathname + u.search === to); await expect(page.getByRole('heading').first()).toBeVisible();
  }
  for (const [id, to] of [['N91', '/better-man/plans'], ['BM-35', '/better-man/tools'], ['N119', '/journal'], ['L1', '/better-man/courses'], ['BM-40', '/better-man/pros']] as const) {
    await ready(page); const part = page.getByRole('navigation', { name: 'Better Man' }).locator(`a[href="${to}"]`); await expect(part, id).toBeVisible(); await part.click(); await expect(page).toHaveURL((u) => u.pathname === to);
  }
});

test('BM-01: a new man is offered the short explanation once; its three doors open, and he can read it again later', async ({ page }) => {
  await ready(page); const first = page.getByRole('link', { name: 'First time here? See what Better Man is' }); await expect(first).toBeVisible();
  await first.click(); await page.waitForURL('**/better-man/welcome'); await expect(page.getByRole('main')).toContainText('unless you send a journal entry to a professional yourself'); await clean(page);
  await page.getByRole('link', { name: 'Later' }).click(); await page.waitForURL((u) => u.pathname === '/better-man'); await expect(page.getByRole('heading', { name: 'Days you showed up' })).toBeVisible(); await expect(first).toHaveCount(0);
  await page.reload(); await expect(page.getByRole('heading', { name: 'Days you showed up' })).toBeVisible(); await expect(first).toHaveCount(0);
  for (const [name, to] of [['Show me a course', '/better-man/courses'], ['Start a small Plan', '/better-man/plans/new']] as const) {
    await page.goto('/better-man'); await page.getByRole('link', { name: 'What is Better Man?' }).click(); await page.waitForURL('**/better-man/welcome'); await page.getByRole('link', { name }).click(); await expect(page).toHaveURL((u) => u.pathname === to);
  }
});
